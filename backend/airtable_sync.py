"""
Airtable Sync Module — Bidirectional sync between TheFiberTowel MongoDB and Airtable.
Pushes product/supplier data TO Airtable, pulls enriched intelligence BACK.
"""
import os
import requests
import logging
from datetime import datetime, timezone

logger = logging.getLogger(__name__)

AIRTABLE_API_KEY = os.environ.get('AIRTABLE_API_KEY', '')
AIRTABLE_BASE_ID = os.environ.get('AIRTABLE_BASE_ID', '')


def _get_headers():
    key = os.environ.get('AIRTABLE_API_KEY', AIRTABLE_API_KEY)
    return {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json"
    }

def _get_base_url():
    base_id = os.environ.get('AIRTABLE_BASE_ID', AIRTABLE_BASE_ID)
    return f"https://api.airtable.com/v0/{base_id}"


def _get_records(table_name, max_records=100):
    """Fetch all records from an Airtable table."""
    records = []
    offset = None
    url = _get_base_url()
    headers = _get_headers()
    while True:
        params = {"maxRecords": max_records}
        if offset:
            params["offset"] = offset
        r = requests.get(f"{url}/{table_name}", headers=headers, params=params)
        if r.status_code != 200:
            logger.error(f"Airtable GET {table_name} failed: {r.status_code} {r.text}")
            break
        data = r.json()
        records.extend(data.get("records", []))
        offset = data.get("offset")
        if not offset:
            break
    return records


def _create_records(table_name, records_data):
    """Create records in Airtable (max 10 per request)."""
    created = []
    url = _get_base_url()
    headers = _get_headers()
    for i in range(0, len(records_data), 10):
        batch = records_data[i:i+10]
        payload = {"records": [{"fields": r} for r in batch]}
        r = requests.post(f"{url}/{table_name}", headers=headers, json=payload)
        if r.status_code == 200:
            created.extend(r.json().get("records", []))
        else:
            logger.error(f"Airtable CREATE {table_name} failed: {r.status_code} {r.text}")
    return created


def _update_records(table_name, updates):
    """Update records in Airtable (max 10 per request). Updates is list of {id, fields}."""
    updated = []
    url = _get_base_url()
    headers = _get_headers()
    for i in range(0, len(updates), 10):
        batch = updates[i:i+10]
        payload = {"records": batch}
        r = requests.patch(f"{url}/{table_name}", headers=headers, json=payload)
        if r.status_code == 200:
            updated.extend(r.json().get("records", []))
        else:
            logger.error(f"Airtable UPDATE {table_name} failed: {r.status_code} {r.text}")
    return updated


CATEGORY_MAP = {
    "microfiber": "Microfiber Towels",
    "bamboo": "Bamboo Towels",
    "cotton": "Cotton Towels",
}


def _map_product_to_airtable(product: dict) -> dict:
    """Map a MongoDB product document to Airtable field schema.

    Airtable Products table schema:
        Product Name    - Single line text
        SKU             - Single line text (unique key)
        Description     - Long text
        Category        - Single select: Microfiber Towels | Bamboo Towels | Cotton Towels
        Status          - Single select: Active | Inactive
        Base Landed Cost - Currency (USD)
        Sample Price    - Currency (first tier price)
        Bulk Price      - Currency (last/lowest tier price)
        MOQ             - Number (minimum order quantity)
        Lead Time Days  - Number
        GSM             - Number (grams per square meter)
        Size            - Single line text (e.g. "16x16")
        Material        - Single line text
        Weave Type      - Single line text
        Colors          - Long text (comma-separated)
        Wash Cycles     - Single line text
        Dry Time        - Single line text (if applicable)
        Certifications  - Long text (comma-separated, if applicable)
        Industry Tags   - Long text (comma-separated)
        Tier Pricing    - Long text (JSON-formatted tier breakdown)
    """
    specs = product.get("specifications", {})
    tiers = product.get("tier_pricing", [])
    sorted_tiers = sorted(tiers, key=lambda t: t["min_quantity"]) if tiers else []

    sample_price = sorted_tiers[0]["price"] if sorted_tiers else 0
    bulk_price = sorted_tiers[-1]["price"] if sorted_tiers else 0

    tier_summary = " | ".join(
        f"{t.get('label', str(t['min_quantity']) + '+')}: ${t['price']:.2f}"
        for t in sorted_tiers
    )

    colors = specs.get("colors", [])
    certs = specs.get("certifications", [])
    tags = product.get("industry_tags", [])

    fields = {
        "Product Name": product["title"],
        "SKU": product["sku"],
        "Description": product.get("description", ""),
        "Category": CATEGORY_MAP.get(product.get("category", ""), "Microfiber Towels"),
        "Status": "Active" if product.get("status") == "active" else "Inactive",
        "Base Landed Cost": product.get("base_landed_cost", 0),
        "Sample Price": sample_price,
        "Bulk Price": bulk_price,
        "MOQ": product.get("moq", 0),
        "Lead Time Days": product.get("lead_time_days", 0),
        "GSM": specs.get("gsm", 0),
        "Size": specs.get("size_inches", ""),
        "Material": specs.get("material", ""),
        "Weave Type": specs.get("weave_type", ""),
        "Colors": ", ".join(colors) if colors else "",
        "Wash Cycles": specs.get("wash_cycles", ""),
        "Industry Tags": ", ".join(tags) if tags else "",
        "Tier Pricing": tier_summary,
    }

    # Optional fields — only include when present
    dry_time = specs.get("dry_time")
    if dry_time:
        fields["Dry Time"] = dry_time

    if certs:
        fields["Certifications"] = ", ".join(certs)

    return fields


async def sync_products_to_airtable(db):
    """Push MongoDB products to Airtable Products table with full field mapping."""
    existing = _get_records("Products")
    existing_skus = {r["fields"].get("SKU"): r["id"] for r in existing if r.get("fields", {}).get("SKU")}

    products = await db.products.find({"status": "active"}, {"_id": 0}).to_list(100)
    to_create = []
    to_update = []

    for p in products:
        fields = _map_product_to_airtable(p)

        if p["sku"] in existing_skus:
            to_update.append({"id": existing_skus[p["sku"]], "fields": fields})
        else:
            to_create.append(fields)

    created = _create_records("Products", to_create) if to_create else []
    updated = _update_records("Products", to_update) if to_update else []

    return {"created": len(created), "updated": len(updated), "total_synced": len(created) + len(updated)}


async def sync_suppliers_to_airtable(db):
    """Push default supplier data to Airtable Suppliers table."""
    existing = _get_records("Suppliers")
    if len(existing) > 0:
        return {"message": "Suppliers already exist", "count": len(existing)}

    suppliers = [
        {
            "Supplier Name": "Jiangsu MicroTex Industries",
            "Contact Email": "export@microtex-js.com",
            "Phone Number": "+86-512-8888-0001",
            "Website": "https://microtex-js.com",
            "Address": "Suzhou Industrial Park, Jiangsu, China",
            "Supplier Status": "Active",
            "Performance Score": 92,
            "Intelligence Notes": "Primary microfiber supplier. 80/20 PE/PA split-weave specialist. MOQ 5000 units. Lead time 14-21 days. Reliability score 9.2/10. OEKO-TEX certified facility."
        },
        {
            "Supplier Name": "Bamboo Textiles Co. Ltd",
            "Contact Email": "b2b@bambootextiles.cn",
            "Phone Number": "+86-571-8888-0002",
            "Website": "https://bambootextiles.cn",
            "Address": "Hangzhou, Zhejiang, China",
            "Supplier Status": "Active",
            "Performance Score": 88,
            "Intelligence Notes": "Bamboo viscose specialist. 70/30 bamboo-cotton blend expertise. OEKO-TEX Standard 100 & GOTS certified. MOQ 2000 units. Lead time 21-28 days. Growing capacity."
        },
        {
            "Supplier Name": "Denizli Premium Cotton Mills",
            "Contact Email": "wholesale@denizlicotton.com.tr",
            "Phone Number": "+90-258-888-0003",
            "Website": "https://denizlicotton.com.tr",
            "Address": "Denizli, Turkey",
            "Supplier Status": "Active",
            "Performance Score": 95,
            "Intelligence Notes": "Turkish & Egyptian cotton specialist. Long-staple ring-spun expertise. Highest quality tier. MOQ 1000 units. Lead time 21-28 days. Heritage manufacturer since 1985."
        }
    ]
    created = _create_records("Suppliers", suppliers)
    return {"created": len(created)}


async def sync_customers_to_airtable(db):
    """Push MongoDB customers to Airtable Customers table."""
    existing = _get_records("Customers")
    existing_emails = {r["fields"].get("Contact Email"): r["id"] for r in existing if r.get("fields", {}).get("Contact Email")}

    customers = await db.customers.find({}, {"_id": 0}).to_list(200)
    to_create = []

    industry_map = {
        "hotel": "Hotel",
        "auto_detailing": "Auto Detailing Chain",
        "university": "University",
        "property_management": "Property Management Firm",
        "general": "Other"
    }

    for c in customers:
        if c.get("email") in existing_emails:
            continue
        fields = {
            "Customer Name": c.get("company_name", c.get("email", "")),
            "Company Type": industry_map.get(c.get("industry", "general"), "General"),
            "Primary Contact": c.get("company_name", ""),
            "Contact Email": c.get("email", ""),
            "Account Status": "Active",
        }
        to_create.append(fields)

    created = _create_records("Customers", to_create) if to_create else []
    return {"created": len(created)}


async def sync_orders_to_airtable(db):
    """Push MongoDB orders to Airtable Orders table."""
    existing = _get_records("Orders")
    existing_ids = {r["fields"].get("Order Number"): r["id"] for r in existing if r.get("fields", {}).get("Order Number")}

    orders = await db.orders.find({}, {"_id": 0}).to_list(500)
    to_create = []

    for o in orders:
        order_num = o["id"][:8]
        if order_num in existing_ids:
            continue
        fields = {
            "Order Number": order_num,
            "Order Date": o.get("created_at", "")[:10] if o.get("created_at") else None,
            "Order Status": "Processing" if o.get("status") == "confirmed" else "Pending",
            "Total Amount": o.get("total", 0),
            "Recurring Subscription": False,
            "Notes": f"Items: {len(o.get('items', []))} | Payment: {o.get('payment_status', 'unknown')}"
        }
        # Remove None values
        fields = {k: v for k, v in fields.items() if v is not None}
        to_create.append(fields)

    created = _create_records("Orders", to_create) if to_create else []
    return {"created": len(created)}


async def pull_supplier_intelligence(db):
    """Pull enriched supplier data from Airtable back to MongoDB."""
    suppliers = _get_records("Suppliers")
    synced = 0
    for s in suppliers:
        fields = s.get("fields", {})
        supplier_doc = {
            "airtable_id": s["id"],
            "name": fields.get("Supplier Name", ""),
            "email": fields.get("Contact Email", ""),
            "phone": fields.get("Phone Number", ""),
            "website": fields.get("Website", ""),
            "address": fields.get("Address", ""),
            "status": fields.get("Supplier Status", ""),
            "performance_score": fields.get("Performance Score", 0),
            "intelligence_notes": fields.get("Intelligence Notes", ""),
            "last_review": fields.get("Last Performance Review", ""),
            "synced_at": datetime.now(timezone.utc).isoformat()
        }
        await db.suppliers.update_one(
            {"airtable_id": s["id"]},
            {"$set": supplier_doc},
            upsert=True
        )
        synced += 1

    return {"synced": synced}


async def pull_pricing_rules(db):
    """Pull pricing rules from Airtable."""
    rules = _get_records("Pricing%20Rules")
    synced = 0
    for r in rules:
        fields = r.get("fields", {})
        rule_doc = {
            "airtable_id": r["id"],
            "name": fields.get("Rule Name", ""),
            "rule_type": fields.get("Rule Type", ""),
            "active": fields.get("Active", False),
            "discount_pct": fields.get("Discount Percentage", 0),
            "min_quantity": fields.get("Minimum Quantity", 0),
            "customer_segment": fields.get("Customer Segment", ""),
            "start_date": fields.get("Start Date", ""),
            "end_date": fields.get("End Date", ""),
            "notes": fields.get("Notes", ""),
            "synced_at": datetime.now(timezone.utc).isoformat()
        }
        await db.pricing_rules.update_one(
            {"airtable_id": r["id"]},
            {"$set": rule_doc},
            upsert=True
        )
        synced += 1
    return {"synced": synced}


async def sync_contracts_to_airtable(db):
    """Push MongoDB contracts to Airtable Contracts table."""
    existing = _get_records("Contracts")
    existing_ids = {r["fields"].get("Contract ID"): r["id"] for r in existing if r.get("fields", {}).get("Contract ID")}

    contracts = await db.contracts.find({}, {"_id": 0}).to_list(200)
    to_create = []

    for c in contracts:
        cid = c.get("id", "")[:8]
        if cid in existing_ids:
            continue
        status_map = {"pending_review": "Pending", "active": "Active", "expired": "Expired"}
        fields = {
            "Contract Name": f"{c.get('company_name', '')} - Enterprise",
            "Start Date": c.get("start_date", ""),
            "End Date": c.get("end_date", ""),
            "Status": status_map.get(c.get("status", ""), "Pending"),
            "Contract Value": c.get("annual_volume_target", 0),
            "Notes": c.get("notes", ""),
        }
        fields = {k: v for k, v in fields.items() if v}
        to_create.append(fields)

    created = _create_records("Contracts", to_create) if to_create else []
    return {"created": len(created)}


async def push_pricing_rules_to_airtable(db):
    """Push default pricing rules to Airtable if empty."""
    existing = _get_records("Pricing%20Rules")
    if len(existing) > 0:
        return {"message": "Rules already exist", "count": len(existing)}

    rules = [
        {
            "Rule Name": "Volume Discount - Hotels 5K+",
            "Rule Type": "Customer Segment Pricing",
            "Active": True,
            "Discount Percentage": 5,
            "Minimum Quantity": 5000,
            "Customer Segment": "Hotel",
            "Notes": "Standard volume discount for hotel accounts ordering 5K+ units"
        },
        {
            "Rule Name": "Enterprise Contract - 15%",
            "Rule Type": "Contract Pricing",
            "Active": True,
            "Discount Percentage": 15,
            "Minimum Quantity": 10000,
            "Customer Segment": "Other",
            "Notes": "Enterprise contract discount for 10K+ annual commitment"
        },
        {
            "Rule Name": "Auto Detailing Loyalty",
            "Rule Type": "Customer Segment Pricing",
            "Active": True,
            "Discount Percentage": 8,
            "Minimum Quantity": 1000,
            "Customer Segment": "Auto Detailing Chain",
            "Notes": "Loyalty pricing for repeat auto detailing customers"
        }
    ]
    created = _create_records("Pricing%20Rules", rules)
    return {"created": len(created)}


async def pull_contracts(db):
    """Pull contract data from Airtable."""
    contracts = _get_records("Contracts")
    synced = 0
    for c in contracts:
        fields = c.get("fields", {})
        name = fields.get("Contract Name", "")
        if not name:
            continue
        contract_doc = {
            "airtable_id": c["id"],
            "name": name,
            "start_date": fields.get("Contract Start Date", ""),
            "end_date": fields.get("Contract End Date", ""),
            "status": fields.get("Contract Status", ""),
            "value": fields.get("Contract Value", 0),
            "synced_at": datetime.now(timezone.utc).isoformat()
        }
        await db.airtable_contracts.update_one(
            {"airtable_id": c["id"]},
            {"$set": contract_doc},
            upsert=True
        )
        synced += 1
    return {"synced": synced}


async def full_sync(db):
    """Run full bidirectional sync."""
    results = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "push": {},
        "pull": {}
    }

    # Push to Airtable
    results["push"]["products"] = await sync_products_to_airtable(db)
    results["push"]["suppliers"] = await sync_suppliers_to_airtable(db)
    results["push"]["customers"] = await sync_customers_to_airtable(db)
    results["push"]["orders"] = await sync_orders_to_airtable(db)
    results["push"]["contracts"] = await sync_contracts_to_airtable(db)
    results["push"]["pricing_rules"] = await push_pricing_rules_to_airtable(db)

    # Pull from Airtable
    results["pull"]["suppliers"] = await pull_supplier_intelligence(db)
    results["pull"]["pricing_rules"] = await pull_pricing_rules(db)
    results["pull"]["contracts"] = await pull_contracts(db)

    # Store sync log
    await db.sync_logs.insert_one({
        "id": str(__import__('uuid').uuid4()),
        "results": {k: v for k, v in results.items() if k != "_id"},
        "created_at": datetime.now(timezone.utc).isoformat()
    })

    return results
