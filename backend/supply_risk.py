"""
Supply Risk Score Engine — Proactive supply chain risk management.
Cross-references supplier performance scores from Airtable with order volume trends.
Auto-flags risks and suggests mitigations.
"""
import logging
from datetime import datetime, timezone, timedelta
from collections import defaultdict

logger = logging.getLogger(__name__)

RISK_THRESHOLD = 85  # Supplier score below this triggers alert


async def calculate_supply_risk(db, customer_id: str = None) -> dict:
    """Calculate supply risk scores by cross-referencing supplier data with volume trends."""

    suppliers = await db.suppliers.find({}, {"_id": 0}).to_list(100)
    products = await db.products.find({"status": "active"}, {"_id": 0}).to_list(100)

    # Get order volume trends
    query = {"customer_id": customer_id} if customer_id else {}
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)

    # Compute volume trend per SKU (last 90 days vs prior 90 days)
    now = datetime.now(timezone.utc)
    cutoff_recent = now - timedelta(days=90)
    cutoff_prior = now - timedelta(days=180)

    recent_volume = defaultdict(int)
    prior_volume = defaultdict(int)

    for order in orders:
        try:
            order_date = datetime.fromisoformat(order["created_at"].replace("Z", "+00:00"))
        except (KeyError, ValueError):
            continue
        for item in order.get("items", []):
            sku = item.get("sku", "")
            qty = item.get("quantity", 0)
            if order_date >= cutoff_recent:
                recent_volume[sku] += qty
            elif order_date >= cutoff_prior:
                prior_volume[sku] += qty

    # Map products to suppliers (by category/material pattern)
    supplier_product_map = _map_suppliers_to_products(suppliers, products)

    # Calculate risk for each supplier
    risk_assessments = []
    overall_risk = 0
    risk_count = 0

    for supplier in suppliers:
        score = supplier.get("performance_score", 100)
        name = supplier.get("name", "Unknown")
        intel = supplier.get("intelligence_notes", "")

        # Find products associated with this supplier
        associated_skus = supplier_product_map.get(name, [])

        # Calculate volume trend for this supplier's products
        supplier_recent = sum(recent_volume.get(sku, 0) for sku in associated_skus)
        supplier_prior = sum(prior_volume.get(sku, 0) for sku in associated_skus)

        volume_trend = "stable"
        volume_change_pct = 0
        if supplier_prior > 0:
            volume_change_pct = round(((supplier_recent - supplier_prior) / supplier_prior) * 100, 1)
            if volume_change_pct > 15:
                volume_trend = "growing"
            elif volume_change_pct < -15:
                volume_trend = "declining"

        # Risk calculation
        risk_score = _calculate_risk_score(score, volume_trend, volume_change_pct, associated_skus, recent_volume)
        risk_level = "critical" if risk_score >= 80 else "high" if risk_score >= 60 else "medium" if risk_score >= 40 else "low"

        # Generate alerts
        alerts = []
        mitigations = []

        if score < RISK_THRESHOLD:
            alerts.append({
                "type": "low_performance",
                "message": f"Supplier performance score ({score}/100) is below the {RISK_THRESHOLD} threshold",
                "severity": "high" if score < 70 else "medium"
            })
            mitigations.append(f"Diversify supply: identify backup supplier for {', '.join(associated_skus[:3])}")

        if score < RISK_THRESHOLD and volume_trend == "growing":
            alerts.append({
                "type": "growing_demand_weak_supplier",
                "message": f"Volume growing +{volume_change_pct}% while supplier score is declining ({score}/100)",
                "severity": "critical"
            })
            mitigations.append("URGENT: Negotiate backup supply agreement before volume exceeds supplier capacity")
            mitigations.append("Consider splitting orders across multiple suppliers to reduce concentration risk")

        if supplier_recent > 0 and len(associated_skus) <= 1:
            alerts.append({
                "type": "single_source",
                "message": "Single-source dependency — no alternative supplier identified",
                "severity": "medium"
            })
            mitigations.append("Qualify second source supplier within 30 days")

        if volume_change_pct > 30:
            alerts.append({
                "type": "rapid_growth",
                "message": f"Demand growing rapidly (+{volume_change_pct}%) — verify supplier capacity",
                "severity": "medium"
            })
            mitigations.append("Request supplier capacity confirmation for projected volume increase")

        # Find alternative suppliers
        alternatives = _find_alternatives(name, suppliers, supplier_product_map, associated_skus)

        assessment = {
            "supplier_name": name,
            "performance_score": score,
            "risk_score": risk_score,
            "risk_level": risk_level,
            "volume_trend": volume_trend,
            "volume_change_pct": volume_change_pct,
            "recent_volume": supplier_recent,
            "associated_skus": associated_skus,
            "alerts": alerts,
            "mitigations": mitigations,
            "alternatives": alternatives,
            "intelligence": intel[:200] if intel else "",
            "last_review": supplier.get("last_review", ""),
        }
        risk_assessments.append(assessment)
        overall_risk += risk_score
        risk_count += 1

    # Overall supply chain health
    avg_risk = round(overall_risk / risk_count) if risk_count > 0 else 0
    health_score = max(0, 100 - avg_risk)
    health_status = "excellent" if health_score >= 85 else "good" if health_score >= 70 else "at_risk" if health_score >= 50 else "critical"

    critical_alerts = sum(1 for a in risk_assessments for alert in a["alerts"] if alert.get("severity") == "critical")
    high_alerts = sum(1 for a in risk_assessments for alert in a["alerts"] if alert.get("severity") == "high")

    return {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "supply_chain_health": {
            "score": health_score,
            "status": health_status,
            "total_suppliers": len(suppliers),
            "at_risk_suppliers": sum(1 for a in risk_assessments if a["risk_level"] in ["high", "critical"]),
            "critical_alerts": critical_alerts,
            "high_alerts": high_alerts,
        },
        "risk_assessments": sorted(risk_assessments, key=lambda x: x["risk_score"], reverse=True),
        "airtable_fields_needed": _get_airtable_update_fields(),
    }


def _calculate_risk_score(performance, volume_trend, volume_change, skus, recent_volumes):
    """Calculate composite risk score (0-100, higher = more risk)."""
    risk = 0

    # Performance risk (0-40 points)
    if performance < 60:
        risk += 40
    elif performance < 70:
        risk += 30
    elif performance < 80:
        risk += 20
    elif performance < RISK_THRESHOLD:
        risk += 10

    # Volume-performance mismatch risk (0-30 points)
    if volume_trend == "growing" and performance < RISK_THRESHOLD:
        risk += 30
    elif volume_trend == "growing" and performance < 90:
        risk += 10

    # Concentration risk (0-15 points)
    total_volume = sum(recent_volumes.values())
    supplier_volume = sum(recent_volumes.get(sku, 0) for sku in skus)
    if total_volume > 0:
        concentration = supplier_volume / total_volume
        if concentration > 0.6:
            risk += 15
        elif concentration > 0.4:
            risk += 10
        elif concentration > 0.2:
            risk += 5

    # SKU diversity risk (0-15 points)
    if len(skus) <= 1:
        risk += 15
    elif len(skus) <= 2:
        risk += 8

    return min(100, risk)


def _map_suppliers_to_products(suppliers, products):
    """Map suppliers to products based on material/category intelligence."""
    mapping = {}

    for s in suppliers:
        name = s.get("name", "")
        intel = (s.get("intelligence_notes", "") or "").lower()
        skus = []

        for p in products:
            material = (p.get("specifications", {}).get("material", "") or "").lower()
            category = (p.get("category", "") or "").lower()

            if "microfiber" in intel and "microfiber" in category:
                skus.append(p["sku"])
            elif "bamboo" in intel and "bamboo" in category:
                skus.append(p["sku"])
            elif ("cotton" in intel or "turkish" in intel or "egyptian" in intel) and "cotton" in category:
                skus.append(p["sku"])

        mapping[name] = skus

    return mapping


def _find_alternatives(current_name, all_suppliers, supplier_map, target_skus):
    """Find alternative suppliers that can cover the same product categories."""
    alternatives = []

    for s in all_suppliers:
        name = s.get("name", "")
        if name == current_name:
            continue

        alt_skus = supplier_map.get(name, [])
        overlap = set(target_skus) & set(alt_skus)

        if overlap:
            alternatives.append({
                "name": name,
                "score": s.get("performance_score", 0),
                "sku_coverage": list(overlap),
                "coverage_pct": round(len(overlap) / max(len(target_skus), 1) * 100)
            })

    return sorted(alternatives, key=lambda x: x["score"], reverse=True)


def _get_airtable_update_fields():
    """Return fields that should be maintained in Airtable for optimal risk scoring."""
    return {
        "Suppliers_table": [
            "Performance Score (0-100) — update monthly based on delivery accuracy, quality, and communication",
            "Last Performance Review — date of last audit/review",
            "Intelligence Notes — capacity constraints, certifications, lead time changes",
            "Supplier Status — Active/Under Review/Suspended/Inactive"
        ],
        "Contracts_table": [
            "Customer Name — company name for contract lookup",
            "Contract Start Date / End Date — for renewal tracking",
            "Contract Value — annual volume commitment",
            "Custom Pricing — JSON or comma-separated tier overrides",
            "Status — Active/Expired/Pending"
        ],
        "Pricing_Rules_table": [
            "Rule Name — descriptive identifier",
            "Rule Type — Volume Discount / Seasonal / Loyalty / Contract",
            "Active — boolean toggle",
            "Discount Percentage — applied to base tier pricing",
            "Minimum Quantity — threshold for rule activation",
            "Customer Segment — Hotel/Auto Detailing/University/Property Management/All",
            "Start Date / End Date — validity window"
        ]
    }
