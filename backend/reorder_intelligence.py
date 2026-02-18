"""
Reorder Intelligence Engine — Multi-layered analytics for consumption prediction,
optimal reorder timing, quantity optimization, and supplier intelligence aggregation.

Layers:
1. Consumption Analysis — order frequency, volume trends, SKU preferences
2. Reorder Timing — predict next order dates based on historical patterns
3. Quantity Optimization — suggest optimal quantities for best tier pricing
4. Supplier Intelligence — aggregate supplier performance and lead times
5. Cost Optimization — identify savings opportunities across tiers
"""
import logging
from datetime import datetime, timezone, timedelta
from collections import defaultdict
import math

logger = logging.getLogger(__name__)


async def get_customer_intelligence(db, customer_id: str) -> dict:
    """Generate comprehensive reorder intelligence for a customer."""

    # Fetch all customer orders
    orders = await db.orders.find(
        {"customer_id": customer_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(500)

    # Fetch active subscriptions
    subs = await db.subscriptions.find(
        {"customer_id": customer_id, "status": "active"},
        {"_id": 0}
    ).to_list(50)

    # Fetch all products for reference
    products = await db.products.find({"status": "active"}, {"_id": 0}).to_list(100)
    products_by_id = {p["id"]: p for p in products}

    # Fetch supplier intelligence from Airtable sync
    suppliers = await db.suppliers.find({}, {"_id": 0}).to_list(50)
    pricing_rules = await db.pricing_rules.find({"active": True}, {"_id": 0}).to_list(50)

    # Layer 1: Consumption Analysis
    consumption = _analyze_consumption(orders, products_by_id)

    # Layer 2: Reorder Timing Prediction
    timing = _predict_reorder_timing(orders, subs)

    # Layer 3: Quantity Optimization
    quantity_opts = _optimize_quantities(consumption, products_by_id)

    # Layer 4: Supplier Intelligence
    supplier_intel = _aggregate_supplier_intelligence(suppliers, products_by_id)

    # Layer 5: Cost Optimization
    cost_opts = _identify_cost_savings(consumption, products_by_id)

    # Generate actionable recommendations
    recommendations = _generate_recommendations(
        consumption, timing, quantity_opts, cost_opts, subs
    )

    return {
        "customer_id": customer_id,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "summary": {
            "total_orders": len(orders),
            "total_spent": sum(o.get("total", 0) for o in orders),
            "unique_skus": len(consumption.get("sku_breakdown", {})),
            "avg_order_value": consumption.get("avg_order_value", 0),
            "avg_order_frequency_days": timing.get("avg_frequency_days", 0),
            "potential_savings": cost_opts.get("total_potential_savings", 0),
        },
        "consumption": consumption,
        "timing": timing,
        "quantity_optimization": quantity_opts,
        "supplier_intelligence": supplier_intel,
        "cost_optimization": cost_opts,
        "recommendations": recommendations,
    }


def _analyze_consumption(orders, products_by_id):
    """Layer 1: Analyze consumption patterns from order history."""
    if not orders:
        return {
            "sku_breakdown": {},
            "category_breakdown": {},
            "total_units": 0,
            "avg_order_value": 0,
            "trend": "insufficient_data",
            "monthly_volume": []
        }

    sku_totals = defaultdict(lambda: {"quantity": 0, "spend": 0, "orders": 0})
    category_totals = defaultdict(lambda: {"quantity": 0, "spend": 0})
    monthly = defaultdict(lambda: {"quantity": 0, "spend": 0, "orders": 0})
    total_units = 0
    total_spend = 0

    for order in orders:
        order_date = order.get("created_at", "")[:7]  # YYYY-MM
        order_total = order.get("total", 0)
        total_spend += order_total
        monthly[order_date]["spend"] += order_total
        monthly[order_date]["orders"] += 1

        for item in order.get("items", []):
            sku = item.get("sku", "unknown")
            qty = item.get("quantity", 0)
            item_total = item.get("total", item.get("unit_price", 0) * qty)
            total_units += qty

            sku_totals[sku]["quantity"] += qty
            sku_totals[sku]["spend"] += item_total
            sku_totals[sku]["orders"] += 1

            product = products_by_id.get(item.get("product_id", ""), {})
            cat = product.get("category", "unknown")
            category_totals[cat]["quantity"] += qty
            category_totals[cat]["spend"] += item_total
            monthly[order_date]["quantity"] += qty

    # Calculate trend
    months_sorted = sorted(monthly.keys())
    trend = "stable"
    if len(months_sorted) >= 2:
        recent = monthly[months_sorted[-1]]["spend"]
        previous = monthly[months_sorted[-2]]["spend"]
        if previous > 0:
            change = (recent - previous) / previous
            if change > 0.1:
                trend = "growing"
            elif change < -0.1:
                trend = "declining"

    avg_order_value = round(total_spend / len(orders), 2) if orders else 0

    # Top SKUs by volume
    sku_breakdown = {}
    for sku, data in sorted(sku_totals.items(), key=lambda x: x[1]["quantity"], reverse=True):
        sku_breakdown[sku] = {
            "total_quantity": data["quantity"],
            "total_spend": round(data["spend"], 2),
            "order_count": data["orders"],
            "avg_quantity_per_order": round(data["quantity"] / data["orders"]) if data["orders"] > 0 else 0
        }

    return {
        "sku_breakdown": sku_breakdown,
        "category_breakdown": {k: {"quantity": v["quantity"], "spend": round(v["spend"], 2)} for k, v in category_totals.items()},
        "total_units": total_units,
        "total_spend": round(total_spend, 2),
        "avg_order_value": avg_order_value,
        "trend": trend,
        "monthly_volume": [{"month": m, **monthly[m]} for m in months_sorted[-12:]]
    }


def _predict_reorder_timing(orders, subs):
    """Layer 2: Predict optimal reorder timing based on order frequency patterns."""
    if not orders:
        return {
            "avg_frequency_days": 0,
            "next_predicted_order": None,
            "confidence": "low",
            "subscription_aligned": False
        }

    # Calculate intervals between orders
    dates = []
    for o in orders:
        try:
            dt = datetime.fromisoformat(o["created_at"].replace("Z", "+00:00"))
            dates.append(dt)
        except (KeyError, ValueError):
            continue

    dates.sort()
    intervals = []
    for i in range(1, len(dates)):
        delta = (dates[i] - dates[i-1]).days
        if delta > 0:
            intervals.append(delta)

    if not intervals:
        avg_freq = 30  # Default assumption
        confidence = "low"
    elif len(intervals) < 3:
        avg_freq = sum(intervals) / len(intervals)
        confidence = "medium"
    else:
        # Weighted average (recent intervals matter more)
        weights = list(range(1, len(intervals) + 1))
        avg_freq = sum(i * w for i, w in zip(intervals, weights)) / sum(weights)
        confidence = "high" if len(intervals) >= 5 else "medium"

    avg_freq = round(avg_freq)
    last_order_date = dates[-1] if dates else datetime.now(timezone.utc)
    next_predicted = last_order_date + timedelta(days=avg_freq)

    # Check subscription alignment
    sub_aligned = False
    for sub in subs:
        if abs(sub.get("frequency_days", 0) - avg_freq) <= 7:
            sub_aligned = True

    days_until_next = (next_predicted - datetime.now(timezone.utc)).days
    urgency = "overdue" if days_until_next < 0 else "urgent" if days_until_next <= 7 else "upcoming" if days_until_next <= 14 else "planned"

    return {
        "avg_frequency_days": avg_freq,
        "next_predicted_order": next_predicted.isoformat(),
        "days_until_next": days_until_next,
        "urgency": urgency,
        "confidence": confidence,
        "subscription_aligned": sub_aligned,
        "recommended_frequency": _recommend_frequency(avg_freq),
        "order_intervals": intervals[-10:]  # Last 10 intervals
    }


def _recommend_frequency(avg_days):
    """Map average order frequency to subscription frequency."""
    if avg_days <= 20:
        return 30
    elif avg_days <= 45:
        return 30
    elif avg_days <= 75:
        return 60
    else:
        return 90


def _optimize_quantities(consumption, products_by_id):
    """Layer 3: Suggest optimal order quantities for best tier pricing."""
    recommendations = []

    for sku, data in consumption.get("sku_breakdown", {}).items():
        avg_qty = data.get("avg_quantity_per_order", 0)
        if avg_qty == 0:
            continue

        # Find the product
        product = None
        for p in products_by_id.values():
            if p.get("sku") == sku:
                product = p
                break

        if not product or not product.get("tier_pricing"):
            continue

        tiers = sorted(product["tier_pricing"], key=lambda t: t["min_quantity"])

        # Find current tier
        current_tier = tiers[0]
        for t in tiers:
            if avg_qty >= t["min_quantity"]:
                current_tier = t

        # Find next tier up
        next_tier = None
        for t in tiers:
            if t["min_quantity"] > avg_qty:
                next_tier = t
                break

        if next_tier:
            # Calculate cost at current vs next tier
            current_cost = avg_qty * current_tier["price"]
            next_tier_qty = next_tier["min_quantity"]
            next_cost = next_tier_qty * next_tier["price"]

            # Is bumping to next tier worth it?
            marginal_units = next_tier_qty - avg_qty
            savings_per_unit = current_tier["price"] - next_tier["price"]
            total_savings = avg_qty * savings_per_unit
            extra_cost = marginal_units * next_tier["price"]
            net_benefit = total_savings - extra_cost

            recommendation = {
                "sku": sku,
                "product_title": product["title"],
                "current_avg_quantity": avg_qty,
                "current_tier": current_tier["label"],
                "current_unit_price": current_tier["price"],
                "suggested_quantity": next_tier_qty,
                "suggested_tier": next_tier["label"],
                "suggested_unit_price": next_tier["price"],
                "savings_per_unit": round(savings_per_unit, 2),
                "price_reduction_pct": round(savings_per_unit / current_tier["price"] * 100, 1),
                "worth_upgrade": net_benefit > 0 or marginal_units < avg_qty * 0.3,
            }
            recommendations.append(recommendation)

    return {"recommendations": recommendations}


def _aggregate_supplier_intelligence(suppliers, products_by_id):
    """Layer 4: Aggregate supplier performance and intelligence from Airtable."""
    if not suppliers:
        return {"suppliers": [], "avg_performance": 0, "total_suppliers": 0}

    supplier_list = []
    total_score = 0
    for s in suppliers:
        score = s.get("performance_score", 0)
        total_score += score
        supplier_list.append({
            "name": s.get("name", ""),
            "performance_score": score,
            "status": s.get("status", ""),
            "intelligence": s.get("intelligence_notes", ""),
            "last_review": s.get("last_review", ""),
        })

    return {
        "suppliers": sorted(supplier_list, key=lambda x: x["performance_score"], reverse=True),
        "avg_performance": round(total_score / len(suppliers), 1) if suppliers else 0,
        "total_suppliers": len(suppliers)
    }


def _identify_cost_savings(consumption, products_by_id):
    """Layer 5: Identify cost optimization opportunities."""
    opportunities = []
    total_savings = 0

    for sku, data in consumption.get("sku_breakdown", {}).items():
        avg_qty = data.get("avg_quantity_per_order", 0)
        total_qty = data.get("total_quantity", 0)
        order_count = data.get("order_count", 0)

        product = None
        for p in products_by_id.values():
            if p.get("sku") == sku:
                product = p
                break

        if not product or not product.get("tier_pricing"):
            continue

        tiers = sorted(product["tier_pricing"], key=lambda t: t["min_quantity"])

        # Find best possible tier for total volume
        best_tier = tiers[0]
        for t in tiers:
            if total_qty >= t["min_quantity"]:
                best_tier = t

        # Current average price paid
        if data["total_spend"] > 0 and total_qty > 0:
            actual_avg_price = data["total_spend"] / total_qty
        else:
            continue

        # What they'd pay at best tier if consolidated
        savings_if_consolidated = round((actual_avg_price - best_tier["price"]) * total_qty, 2)

        if savings_if_consolidated > 1:
            opportunities.append({
                "sku": sku,
                "product": product["title"],
                "current_avg_price": round(actual_avg_price, 2),
                "optimal_price": best_tier["price"],
                "optimal_tier": best_tier["label"],
                "potential_savings": max(0, savings_if_consolidated),
                "strategy": f"Consolidate {order_count} orders into bulk purchases at {best_tier['label']} tier"
            })
            total_savings += max(0, savings_if_consolidated)

    # Subscription savings
    sub_opportunity = {
        "type": "subscription",
        "description": "Auto-reorder subscriptions lock in tier pricing and reduce procurement overhead",
        "estimated_time_savings": "2-4 hours/month on reorder management"
    }

    return {
        "opportunities": sorted(opportunities, key=lambda x: x["potential_savings"], reverse=True),
        "total_potential_savings": round(total_savings, 2),
        "subscription_opportunity": sub_opportunity
    }


def _generate_recommendations(consumption, timing, quantity_opts, cost_opts, subs):
    """Generate prioritized, actionable recommendations."""
    recs = []

    # Priority 1: Overdue reorders
    if timing.get("urgency") == "overdue":
        recs.append({
            "priority": "critical",
            "type": "reorder_overdue",
            "title": "Reorder Overdue",
            "description": f"Your typical order frequency is every {timing['avg_frequency_days']} days. You're {abs(timing['days_until_next'])} days past your usual reorder window.",
            "action": "Place order now",
            "impact": "Prevent supply disruption"
        })

    # Priority 2: Urgent upcoming reorder
    elif timing.get("urgency") == "urgent":
        recs.append({
            "priority": "high",
            "type": "reorder_soon",
            "title": "Reorder Due Soon",
            "description": f"Based on your order pattern, your next reorder is predicted in {timing['days_until_next']} days.",
            "action": "Prepare next order",
            "impact": "Maintain supply continuity"
        })

    # Priority 3: Quantity optimization (tier upgrade)
    for opt in quantity_opts.get("recommendations", [])[:3]:
        if opt.get("worth_upgrade"):
            recs.append({
                "priority": "medium",
                "type": "tier_upgrade",
                "title": f"Upgrade to {opt['suggested_tier']} Tier — {opt['sku']}",
                "description": f"Increase from {opt['current_avg_quantity']} to {opt['suggested_quantity']} units to save {opt['price_reduction_pct']}% per unit (${opt['savings_per_unit']}/ea)",
                "action": f"Order {opt['suggested_quantity']}+ units next time",
                "impact": f"Save ${opt['savings_per_unit']}/unit"
            })

    # Priority 4: Cost savings
    if cost_opts.get("total_potential_savings", 0) > 10:
        recs.append({
            "priority": "medium",
            "type": "cost_optimization",
            "title": f"Potential Savings: ${cost_opts['total_potential_savings']:.2f}",
            "description": "Consolidating orders to hit higher tier breakpoints would reduce your total cost.",
            "action": "Review consolidation opportunities",
            "impact": f"Save ${cost_opts['total_potential_savings']:.2f}"
        })

    # Priority 5: Subscription recommendation
    if not subs and consumption.get("total_units", 0) > 0:
        freq = timing.get("recommended_frequency", 30)
        recs.append({
            "priority": "low",
            "type": "subscription_suggest",
            "title": f"Set Up Auto-Reorder ({freq}-Day Cycle)",
            "description": f"Your order pattern suggests a {freq}-day cycle. Subscriptions lock in pricing and automate procurement.",
            "action": f"Create {freq}-day subscription",
            "impact": "Save 2-4 hours/month + locked pricing"
        })

    # Priority 6: Trend insight
    trend = consumption.get("trend", "stable")
    if trend == "growing":
        recs.append({
            "priority": "info",
            "type": "trend_insight",
            "title": "Volume Trend: Growing",
            "description": "Your order volume is increasing. Consider negotiating enterprise contract pricing for locked-in rates at higher volumes.",
            "action": "Contact enterprise sales",
            "impact": "Lock in volume-based pricing"
        })

    return recs


async def generate_fleet_intelligence(db):
    """Generate platform-wide intelligence across all customers (admin view)."""
    all_orders = await db.orders.find({}, {"_id": 0}).to_list(10000)
    all_products = await db.products.find({"status": "active"}, {"_id": 0}).to_list(100)
    products_by_id = {p["id"]: p for p in all_products}
    suppliers = await db.suppliers.find({}, {"_id": 0}).to_list(50)

    # Aggregate metrics
    total_revenue = sum(o.get("total", 0) for o in all_orders)
    total_orders = len(all_orders)
    unique_customers = len(set(o.get("customer_id") for o in all_orders))

    # SKU popularity
    sku_counts = defaultdict(int)
    for o in all_orders:
        for item in o.get("items", []):
            sku_counts[item.get("sku", "unknown")] += item.get("quantity", 0)

    top_skus = sorted(sku_counts.items(), key=lambda x: x[1], reverse=True)[:10]

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "platform_metrics": {
            "total_revenue": round(total_revenue, 2),
            "total_orders": total_orders,
            "unique_customers": unique_customers,
            "avg_order_value": round(total_revenue / total_orders, 2) if total_orders > 0 else 0,
        },
        "top_skus": [{"sku": s, "total_units": q} for s, q in top_skus],
        "supplier_intelligence": _aggregate_supplier_intelligence(suppliers, products_by_id),
    }
