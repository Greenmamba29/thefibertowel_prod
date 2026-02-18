from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from emergentintegrations.payments.stripe.checkout import (
    StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest
)
from airtable_sync import full_sync, sync_products_to_airtable, pull_supplier_intelligence
from reorder_intelligence import get_customer_intelligence, generate_fleet_intelligence
from supply_risk import calculate_supply_risk
from invoice_pdf import generate_invoice_pdf
from fastapi.responses import Response
import csv
import io

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="TheFiberTowel B2B API")
api_router = APIRouter(prefix="/api")

JWT_SECRET = os.environ.get('JWT_SECRET', 'fibertile_default_secret')
JWT_ALGO = "HS256"
STRIPE_API_KEY = os.environ.get('STRIPE_API_KEY')

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ─── MODELS ────────────────────────────────────────────────────────────────────

class CustomerCreate(BaseModel):
    email: str
    password: str
    company_name: str
    industry: str = "general"
    role: str = "buyer"

class CustomerLogin(BaseModel):
    email: str
    password: str

class CartItem(BaseModel):
    product_id: str
    sku: str
    quantity: int
    variant_id: Optional[str] = None

class CartUpdate(BaseModel):
    items: List[CartItem]

class CheckoutRequest(BaseModel):
    origin_url: str
    cart_id: Optional[str] = None

class SubscriptionCreate(BaseModel):
    items: List[CartItem]
    frequency_days: int = 30

class ContactRequest(BaseModel):
    name: str
    email: str
    company: str
    industry: str
    message: str
    volume_estimate: Optional[str] = None

class ContractCreate(BaseModel):
    customer_id: Optional[str] = None
    company_name: str
    industry: str
    annual_volume_target: int
    pricing_overrides: Optional[Dict[str, float]] = None
    payment_terms: str = "standard"
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    notes: Optional[str] = None

class Net30Request(BaseModel):
    order_id: str
    reason: Optional[str] = None

# ─── AUTH HELPERS ──────────────────────────────────────────────────────────────

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(customer_id: str, role: str) -> str:
    payload = {
        "sub": customer_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)

async def get_current_customer(request: Request) -> Optional[dict]:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    try:
        payload = jwt.decode(auth[7:], JWT_SECRET, algorithms=[JWT_ALGO])
        customer = await db.customers.find_one({"id": payload["sub"]}, {"_id": 0})
        return customer
    except Exception:
        return None

async def require_auth(request: Request) -> dict:
    customer = await get_current_customer(request)
    if not customer:
        raise HTTPException(status_code=401, detail="Authentication required")
    return customer


async def require_admin(request: Request) -> dict:
    customer = await get_current_customer(request)
    if not customer or customer.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin privileges required")
    return customer

# ─── TIER PRICING ENGINE (Medusa-inspired) ────────────────────────────────────

def calculate_tier_price(tier_pricing: list, quantity: int) -> dict:
    """Server-side only price calculation - Medusa pattern"""
    applicable_tier = tier_pricing[0] if tier_pricing else None
    for tier in sorted(tier_pricing, key=lambda t: t["min_quantity"]):
        if quantity >= tier["min_quantity"]:
            applicable_tier = tier
    if not applicable_tier:
        return {"unit_price": 0, "total": 0, "tier_name": "N/A", "savings_pct": 0}
    
    base_price = tier_pricing[0]["price"] if tier_pricing else applicable_tier["price"]
    savings = round((1 - applicable_tier["price"] / base_price) * 100, 1) if base_price > 0 else 0
    
    return {
        "unit_price": applicable_tier["price"],
        "total": round(applicable_tier["price"] * quantity, 2),
        "tier_name": applicable_tier.get("label", f"{applicable_tier['min_quantity']}+"),
        "margin_pct": applicable_tier.get("margin_pct", 0),
        "savings_pct": savings
    }

# ─── AUTH ROUTES ───────────────────────────────────────────────────────────────

@api_router.post("/auth/register")
async def register(data: CustomerCreate):
    existing = await db.customers.find_one({"email": data.email})
    if existing:
        raise HTTPException(400, "Email already registered")
    
    customer = {
        "id": str(uuid.uuid4()),
        "email": data.email,
        "password_hash": hash_password(data.password),
        "company_name": data.company_name,
        "industry": data.industry,
        "role": data.role,
        "tier": "standard",
        "net_30_enabled": False,
        "credit_limit": 0,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.customers.insert_one(customer)
    token = create_token(customer["id"], customer["role"])
    return {
        "token": token,
        "customer": {
            "id": customer["id"],
            "email": customer["email"],
            "company_name": customer["company_name"],
            "industry": customer["industry"],
            "role": customer["role"],
            "tier": customer["tier"]
        }
    }

@api_router.post("/auth/login")
async def login(data: CustomerLogin):
    customer = await db.customers.find_one({"email": data.email}, {"_id": 0})
    if not customer or not verify_password(data.password, customer["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    
    token = create_token(customer["id"], customer["role"])
    return {
        "token": token,
        "customer": {
            "id": customer["id"],
            "email": customer["email"],
            "company_name": customer["company_name"],
            "industry": customer["industry"],
            "role": customer["role"],
            "tier": customer["tier"]
        }
    }

@api_router.get("/auth/me")
async def get_me(customer: dict = Depends(require_auth)):
    return {
        "id": customer["id"],
        "email": customer["email"],
        "company_name": customer["company_name"],
        "industry": customer["industry"],
        "role": customer["role"],
        "tier": customer["tier"]
    }

# ─── PRODUCT ROUTES ───────────────────────────────────────────────────────────

@api_router.get("/products")
async def list_products(
    category: Optional[str] = None,
    industry: Optional[str] = None,
    material: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 20
):
    query = {"status": "active"}
    if category:
        query["category"] = category
    if industry:
        query["industry_tags"] = {"$in": [industry]}
    if material:
        query["specifications.material"] = {"$regex": material, "$options": "i"}
    if search:
        query["$or"] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"sku": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    skip = (page - 1) * limit
    total = await db.products.count_documents(query)
    products = await db.products.find(query, {"_id": 0}).skip(skip).limit(limit).to_list(limit)
    
    return {"products": products, "total": total, "page": page, "pages": (total + limit - 1) // limit}

@api_router.get("/products/{product_id}")
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        product = await db.products.find_one({"handle": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(404, "Product not found")
    return product

@api_router.get("/b2b/pricing")
async def get_b2b_pricing(sku: str, quantity: int = 100):
    """Medusa-inspired server-side pricing endpoint"""
    product = await db.products.find_one({"sku": sku}, {"_id": 0})
    if not product:
        raise HTTPException(404, "SKU not found")
    
    pricing = calculate_tier_price(product.get("tier_pricing", []), quantity)
    return {
        "sku": sku,
        "quantity": quantity,
        "pricing": pricing,
        "all_tiers": product.get("tier_pricing", [])
    }

@api_router.get("/products/categories/list")
async def list_categories():
    categories = await db.products.distinct("category")
    materials = await db.products.distinct("specifications.material")
    industries = await db.products.distinct("industry_tags")
    return {"categories": categories, "materials": materials, "industries": industries}

# ─── CART ROUTES ───────────────────────────────────────────────────────────────

@api_router.post("/cart")
async def update_cart(data: CartUpdate, request: Request):
    customer = await get_current_customer(request)
    customer_id = customer["id"] if customer else request.headers.get("X-Session-Id", str(uuid.uuid4()))
    
    cart_items = []
    subtotal = 0.0
    for item in data.items:
        product = await db.products.find_one({"id": item.product_id}, {"_id": 0})
        if not product:
            continue
        pricing = calculate_tier_price(product.get("tier_pricing", []), item.quantity)
        cart_items.append({
            "product_id": item.product_id,
            "sku": item.sku,
            "title": product["title"],
            "quantity": item.quantity,
            "unit_price": pricing["unit_price"],
            "total": pricing["total"],
            "tier_name": pricing["tier_name"],
            "image": product.get("images", [None])[0]
        })
        subtotal += pricing["total"]
    
    cart = {
        "id": str(uuid.uuid4()),
        "customer_id": customer_id,
        "items": cart_items,
        "subtotal": round(subtotal, 2),
        "updated_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.carts.update_one(
        {"customer_id": customer_id},
        {"$set": cart},
        upsert=True
    )
    return cart

@api_router.get("/cart")
async def get_cart(request: Request):
    customer = await get_current_customer(request)
    customer_id = customer["id"] if customer else request.headers.get("X-Session-Id", "anonymous")
    cart = await db.carts.find_one({"customer_id": customer_id}, {"_id": 0})
    if not cart:
        return {"id": None, "items": [], "subtotal": 0, "customer_id": customer_id}
    return cart

# ─── STRIPE CHECKOUT ───────────────────────────────────────────────────────────

@api_router.post("/checkout/session")
async def create_checkout(data: CheckoutRequest, request: Request):
    customer = await get_current_customer(request)
    customer_id = customer["id"] if customer else request.headers.get("X-Session-Id", "anonymous")
    
    cart = await db.carts.find_one({"customer_id": customer_id}, {"_id": 0})
    if not cart or not cart.get("items"):
        raise HTTPException(400, "Cart is empty")
    
    amount = float(cart["subtotal"])
    if amount <= 0:
        raise HTTPException(400, "Invalid cart total")
    
    origin = data.origin_url.rstrip("/")
    success_url = f"{origin}/checkout/success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin}/checkout"
    
    metadata = {
        "customer_id": customer_id,
        "cart_id": cart["id"],
        "source": "fibertowel_b2b"
    }
    
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    checkout_req = CheckoutSessionRequest(
        amount=amount,
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata=metadata
    )
    session = await stripe_checkout.create_checkout_session(checkout_req)
    
    tx = {
        "id": str(uuid.uuid4()),
        "session_id": session.session_id,
        "customer_id": customer_id,
        "amount": amount,
        "currency": "usd",
        "status": "initiated",
        "payment_status": "pending",
        "metadata": metadata,
        "cart_snapshot": cart["items"],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(tx)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/checkout/status/{session_id}")
async def check_payment_status(session_id: str, request: Request):
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
    
    status = await stripe_checkout.get_checkout_status(session_id)
    
    tx = await db.payment_transactions.find_one({"session_id": session_id})
    if tx and tx.get("payment_status") != "paid":
        new_status = "completed" if status.payment_status == "paid" else status.status
        new_payment_status = status.payment_status
        
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"status": new_status, "payment_status": new_payment_status}}
        )
        
        if status.payment_status == "paid" and tx.get("payment_status") != "paid":
            order_id = str(uuid.uuid4())
            order = {
                "id": order_id,
                "customer_id": tx["customer_id"],
                "items": tx.get("cart_snapshot", []),
                "subtotal": tx["amount"],
                "total": tx["amount"],
                "status": "confirmed",
                "payment_status": "paid",
                "payment_session_id": session_id,
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.orders.insert_one(order)
            
            # Auto-generate invoice
            invoice = {
                "id": str(uuid.uuid4()),
                "invoice_number": f"INV-{order_id[:8].upper()}",
                "order_id": order_id,
                "customer_id": tx["customer_id"],
                "items": tx.get("cart_snapshot", []),
                "subtotal": tx["amount"],
                "tax": 0,
                "total": tx["amount"],
                "status": "paid",
                "payment_method": "stripe",
                "payment_session_id": session_id,
                "due_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.invoices.insert_one(invoice)
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency
    }

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    sig = request.headers.get("Stripe-Signature", "")
    try:
        host_url = str(request.base_url).rstrip("/")
        webhook_url = f"{host_url}/api/webhook/stripe"
        stripe_checkout = StripeCheckout(api_key=STRIPE_API_KEY, webhook_url=webhook_url)
        event = await stripe_checkout.handle_webhook(body, sig)
        
        if event.payment_status == "paid":
            await db.payment_transactions.update_one(
                {"session_id": event.session_id},
                {"$set": {"status": "completed", "payment_status": "paid"}}
            )
        return {"received": True}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"received": True}

# ─── SUBSCRIPTION ROUTES ──────────────────────────────────────────────────────

@api_router.post("/subscriptions")
async def create_subscription(data: SubscriptionCreate, customer: dict = Depends(require_auth)):
    items_with_pricing = []
    total = 0.0
    for item in data.items:
        product = await db.products.find_one({"id": item.product_id}, {"_id": 0})
        if not product:
            continue
        pricing = calculate_tier_price(product.get("tier_pricing", []), item.quantity)
        items_with_pricing.append({
            "product_id": item.product_id,
            "sku": item.sku,
            "title": product["title"],
            "quantity": item.quantity,
            "unit_price": pricing["unit_price"],
            "total": pricing["total"]
        })
        total += pricing["total"]
    
    sub = {
        "id": str(uuid.uuid4()),
        "customer_id": customer["id"],
        "items": items_with_pricing,
        "frequency_days": data.frequency_days,
        "total_per_cycle": round(total, 2),
        "next_order_date": (datetime.now(timezone.utc) + timedelta(days=data.frequency_days)).isoformat(),
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.subscriptions.insert_one(sub)
    return {k: v for k, v in sub.items() if k != "_id"}

@api_router.get("/subscriptions")
async def list_subscriptions(customer: dict = Depends(require_auth)):
    subs = await db.subscriptions.find(
        {"customer_id": customer["id"]}, {"_id": 0}
    ).to_list(100)
    return {"subscriptions": subs}

@api_router.patch("/subscriptions/{sub_id}")
async def update_subscription(sub_id: str, request: Request, customer: dict = Depends(require_auth)):
    body = await request.json()
    allowed = {"frequency_days", "status"}
    updates = {k: v for k, v in body.items() if k in allowed}
    if not updates:
        raise HTTPException(400, "No valid fields to update")
    
    result = await db.subscriptions.update_one(
        {"id": sub_id, "customer_id": customer["id"]},
        {"$set": updates}
    )
    if result.matched_count == 0:
        raise HTTPException(404, "Subscription not found")
    return {"updated": True}

# ─── ORDER ROUTES ──────────────────────────────────────────────────────────────

@api_router.get("/orders")
async def list_orders(customer: dict = Depends(require_auth)):
    orders = await db.orders.find(
        {"customer_id": customer["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return {"orders": orders}

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, customer: dict = Depends(require_auth)):
    order = await db.orders.find_one(
        {"id": order_id, "customer_id": customer["id"]}, {"_id": 0}
    )
    if not order:
        raise HTTPException(404, "Order not found")
    return order

# ─── DASHBOARD STATS ──────────────────────────────────────────────────────────

@api_router.get("/dashboard/stats")
async def dashboard_stats(customer: dict = Depends(require_auth)):
    order_count = await db.orders.count_documents({"customer_id": customer["id"]})
    sub_count = await db.subscriptions.count_documents({"customer_id": customer["id"], "status": "active"})
    
    orders = await db.orders.find({"customer_id": customer["id"]}, {"_id": 0, "total": 1}).to_list(1000)
    total_spent = sum(o.get("total", 0) for o in orders)
    
    return {
        "total_orders": order_count,
        "active_subscriptions": sub_count,
        "total_spent": round(total_spent, 2),
        "tier": customer.get("tier", "standard")
    }

# ─── CONTACT / ENTERPRISE ─────────────────────────────────────────────────────

@api_router.post("/contact")
async def submit_contact(data: ContactRequest):
    contact = {
        "id": str(uuid.uuid4()),
        "name": data.name,
        "email": data.email,
        "company": data.company,
        "industry": data.industry,
        "message": data.message,
        "volume_estimate": data.volume_estimate,
        "status": "new",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.contacts.insert_one(contact)
    return {"success": True, "message": "We'll be in touch within 24 hours."}

# ─── SEED DATA ─────────────────────────────────────────────────────────────────

@api_router.post("/admin/seed")
async def seed_data():
    existing = await db.products.count_documents({})
    if existing > 0:
        return {"message": f"Database already has {existing} products", "seeded": False}
    
    products = [
        {
            "id": str(uuid.uuid4()),
            "title": "Premium 300 GSM Microfiber Cloth",
            "handle": "premium-300gsm-microfiber-16x16",
            "sku": "MF-300-16x16",
            "description": "Professional-grade 300 GSM microfiber cleaning cloth. Split-weave construction for maximum absorption. Ideal for hotels, auto detailing, and facility management.",
            "category": "microfiber",
            "industry_tags": ["hotel", "auto_detailing", "university", "property_management"],
            "specifications": {
                "gsm": 300,
                "size_inches": "16x16",
                "size_cm": "41x41",
                "material": "80/20 Polyester/Polyamide Microfiber",
                "weave_type": "Split-weave terry",
                "colors": ["Blue", "Green", "Yellow", "Red", "White"],
                "wash_cycles": "500+"
            },
            "images": ["https://images.unsplash.com/photo-1724350967287-00640aa76852?w=600&q=80"],
            "base_landed_cost": 0.42,
            "moq": 100,
            "lead_time_days": 14,
            "tier_pricing": [
                {"min_quantity": 1, "price": 1.35, "margin_pct": 69, "label": "Sample"},
                {"min_quantity": 100, "price": 1.10, "margin_pct": 61, "label": "100+"},
                {"min_quantity": 500, "price": 0.95, "margin_pct": 55, "label": "500+"},
                {"min_quantity": 1000, "price": 0.85, "margin_pct": 50, "label": "1,000+"},
                {"min_quantity": 5000, "price": 0.75, "margin_pct": 44, "label": "5,000+"},
                {"min_quantity": 25000, "price": 0.68, "margin_pct": 38, "label": "25,000+"}
            ],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Ultra Plush 400 GSM Microfiber Towel",
            "handle": "ultra-plush-400gsm-microfiber-16x24",
            "sku": "MF-400-16x24",
            "description": "Ultra-plush 400 GSM microfiber hand towel with premium edge stitching. 7x water absorption capacity. Perfect for hotel bathrooms and premium auto detailing.",
            "category": "microfiber",
            "industry_tags": ["hotel", "auto_detailing"],
            "specifications": {
                "gsm": 400,
                "size_inches": "16x24",
                "size_cm": "41x61",
                "material": "80/20 Polyester/Polyamide Microfiber",
                "weave_type": "Dual-sided plush/terry",
                "colors": ["Navy", "Charcoal", "White", "Royal Blue"],
                "wash_cycles": "500+"
            },
            "images": ["https://images.unsplash.com/photo-1724350967287-00640aa76852?w=600&q=80"],
            "base_landed_cost": 0.78,
            "moq": 100,
            "lead_time_days": 14,
            "tier_pricing": [
                {"min_quantity": 1, "price": 2.25, "margin_pct": 65, "label": "Sample"},
                {"min_quantity": 100, "price": 1.85, "margin_pct": 57, "label": "100+"},
                {"min_quantity": 500, "price": 1.55, "margin_pct": 50, "label": "500+"},
                {"min_quantity": 1000, "price": 1.35, "margin_pct": 42, "label": "1,000+"},
                {"min_quantity": 5000, "price": 1.15, "margin_pct": 32, "label": "5,000+"},
                {"min_quantity": 25000, "price": 1.05, "margin_pct": 26, "label": "25,000+"}
            ],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Premium Bamboo Bath Towel 600 GSM",
            "handle": "premium-bamboo-600gsm-30x60",
            "sku": "BB-600-30x60",
            "description": "Luxury 600 GSM bamboo-cotton blend (70/30) bath towel. OEKO-TEX certified. Natural antimicrobial properties, 3x more absorbent than cotton. Ideal for hotels and wellness facilities.",
            "category": "bamboo",
            "industry_tags": ["hotel", "university", "property_management"],
            "specifications": {
                "gsm": 600,
                "size_inches": "30x60",
                "size_cm": "76x152",
                "material": "70% Bamboo Viscose / 30% Cotton",
                "weave_type": "Loop terry",
                "colors": ["White", "Ivory", "Sage", "Slate"],
                "wash_cycles": "200+",
                "certifications": ["OEKO-TEX Standard 100"]
            },
            "images": ["https://images.unsplash.com/photo-1724350967287-00640aa76852?w=600&q=80"],
            "base_landed_cost": 3.20,
            "moq": 50,
            "lead_time_days": 21,
            "tier_pricing": [
                {"min_quantity": 1, "price": 8.50, "margin_pct": 62, "label": "Sample"},
                {"min_quantity": 50, "price": 7.25, "margin_pct": 56, "label": "50+"},
                {"min_quantity": 200, "price": 6.50, "margin_pct": 51, "label": "200+"},
                {"min_quantity": 500, "price": 5.75, "margin_pct": 44, "label": "500+"},
                {"min_quantity": 2000, "price": 5.10, "margin_pct": 37, "label": "2,000+"},
                {"min_quantity": 10000, "price": 4.60, "margin_pct": 30, "label": "10,000+"}
            ],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Egyptian Cotton Bath Sheet 800 GSM",
            "handle": "egyptian-cotton-800gsm-34x72",
            "sku": "EC-800-34x72",
            "description": "Premium Egyptian long-staple cotton bath sheet. 800 GSM luxury weight. The gold standard for 5-star hotel experiences. Superior softness and durability.",
            "category": "cotton",
            "industry_tags": ["hotel"],
            "specifications": {
                "gsm": 800,
                "size_inches": "34x72",
                "size_cm": "86x183",
                "material": "100% Egyptian Long-Staple Cotton",
                "weave_type": "Double loop terry",
                "colors": ["White", "Cream", "Pearl Grey"],
                "wash_cycles": "300+"
            },
            "images": ["https://images.unsplash.com/photo-1724350967287-00640aa76852?w=600&q=80"],
            "base_landed_cost": 5.80,
            "moq": 50,
            "lead_time_days": 28,
            "tier_pricing": [
                {"min_quantity": 1, "price": 14.50, "margin_pct": 60, "label": "Sample"},
                {"min_quantity": 50, "price": 12.75, "margin_pct": 54, "label": "50+"},
                {"min_quantity": 200, "price": 11.25, "margin_pct": 48, "label": "200+"},
                {"min_quantity": 500, "price": 9.95, "margin_pct": 42, "label": "500+"},
                {"min_quantity": 2000, "price": 8.75, "margin_pct": 34, "label": "2,000+"},
                {"min_quantity": 5000, "price": 7.95, "margin_pct": 27, "label": "5,000+"}
            ],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Quick-Dry Microfiber Gym Towel",
            "handle": "quickdry-microfiber-gym-16x28",
            "sku": "MF-QD-16x28",
            "description": "Ultra-lightweight quick-dry microfiber towel. Dries in 30 minutes. Sand-resistant surface. Perfect for university fitness centers and commercial gyms.",
            "category": "microfiber",
            "industry_tags": ["university", "auto_detailing"],
            "specifications": {
                "gsm": 250,
                "size_inches": "16x28",
                "size_cm": "41x71",
                "material": "85/15 Polyester/Polyamide Microfiber",
                "weave_type": "Suede microfiber",
                "colors": ["Dark Grey", "Navy", "Black", "Forest Green"],
                "wash_cycles": "600+",
                "dry_time": "30 minutes"
            },
            "images": ["https://images.unsplash.com/photo-1724350967287-00640aa76852?w=600&q=80"],
            "base_landed_cost": 0.55,
            "moq": 200,
            "lead_time_days": 10,
            "tier_pricing": [
                {"min_quantity": 1, "price": 1.65, "margin_pct": 67, "label": "Sample"},
                {"min_quantity": 200, "price": 1.25, "margin_pct": 56, "label": "200+"},
                {"min_quantity": 500, "price": 1.05, "margin_pct": 48, "label": "500+"},
                {"min_quantity": 1000, "price": 0.92, "margin_pct": 40, "label": "1,000+"},
                {"min_quantity": 5000, "price": 0.80, "margin_pct": 31, "label": "5,000+"},
                {"min_quantity": 25000, "price": 0.72, "margin_pct": 24, "label": "25,000+"}
            ],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Auto Detailing Waffle Weave Towel",
            "handle": "auto-detailing-waffle-weave-24x36",
            "sku": "MF-WW-24x36",
            "description": "Professional waffle-weave drying towel for auto detailing. Maximum water absorption with zero-scratch guarantee. The preferred choice of professional detailing chains.",
            "category": "microfiber",
            "industry_tags": ["auto_detailing"],
            "specifications": {
                "gsm": 380,
                "size_inches": "24x36",
                "size_cm": "61x91",
                "material": "80/20 Polyester/Polyamide Microfiber",
                "weave_type": "Waffle weave",
                "colors": ["Gold", "Grey", "Blue"],
                "wash_cycles": "500+",
                "scratch_safe": True
            },
            "images": ["https://images.unsplash.com/photo-1724350967287-00640aa76852?w=600&q=80"],
            "base_landed_cost": 1.15,
            "moq": 100,
            "lead_time_days": 14,
            "tier_pricing": [
                {"min_quantity": 1, "price": 3.50, "margin_pct": 67, "label": "Sample"},
                {"min_quantity": 100, "price": 2.85, "margin_pct": 60, "label": "100+"},
                {"min_quantity": 500, "price": 2.45, "margin_pct": 53, "label": "500+"},
                {"min_quantity": 1000, "price": 2.15, "margin_pct": 46, "label": "1,000+"},
                {"min_quantity": 5000, "price": 1.85, "margin_pct": 38, "label": "5,000+"},
                {"min_quantity": 25000, "price": 1.65, "margin_pct": 30, "label": "25,000+"}
            ],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Turkish Cotton Hand Towel 500 GSM",
            "handle": "turkish-cotton-500gsm-16x28",
            "sku": "TC-500-16x28",
            "description": "Premium Turkish cotton hand towel. Exceptional balance of absorbency and quick-drying. Preferred by luxury hotels for bathroom amenities.",
            "category": "cotton",
            "industry_tags": ["hotel", "property_management"],
            "specifications": {
                "gsm": 500,
                "size_inches": "16x28",
                "size_cm": "41x71",
                "material": "100% Turkish Cotton Ring-Spun",
                "weave_type": "Terry loop",
                "colors": ["White", "Ivory", "Silver", "Smoke"],
                "wash_cycles": "250+"
            },
            "images": ["https://images.unsplash.com/photo-1724350967287-00640aa76852?w=600&q=80"],
            "base_landed_cost": 1.50,
            "moq": 100,
            "lead_time_days": 21,
            "tier_pricing": [
                {"min_quantity": 1, "price": 4.25, "margin_pct": 65, "label": "Sample"},
                {"min_quantity": 100, "price": 3.65, "margin_pct": 59, "label": "100+"},
                {"min_quantity": 500, "price": 3.15, "margin_pct": 52, "label": "500+"},
                {"min_quantity": 1000, "price": 2.75, "margin_pct": 45, "label": "1,000+"},
                {"min_quantity": 5000, "price": 2.45, "margin_pct": 39, "label": "5,000+"},
                {"min_quantity": 10000, "price": 2.20, "margin_pct": 32, "label": "10,000+"}
            ],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": str(uuid.uuid4()),
            "title": "Bamboo Face Cloth 350 GSM",
            "handle": "bamboo-face-cloth-350gsm-13x13",
            "sku": "BB-350-13x13",
            "description": "Ultra-soft bamboo viscose face cloth. Natural antimicrobial properties. OEKO-TEX Class 1 certified — safe for sensitive skin. Perfect for hospitality welcome kits.",
            "category": "bamboo",
            "industry_tags": ["hotel", "university", "property_management"],
            "specifications": {
                "gsm": 350,
                "size_inches": "13x13",
                "size_cm": "33x33",
                "material": "100% Bamboo Viscose",
                "weave_type": "Flat weave",
                "colors": ["White", "Natural", "Sage"],
                "wash_cycles": "150+",
                "certifications": ["OEKO-TEX Standard 100 Class 1"]
            },
            "images": ["https://images.unsplash.com/photo-1724350967287-00640aa76852?w=600&q=80"],
            "base_landed_cost": 0.65,
            "moq": 200,
            "lead_time_days": 21,
            "tier_pricing": [
                {"min_quantity": 1, "price": 1.95, "margin_pct": 67, "label": "Sample"},
                {"min_quantity": 200, "price": 1.55, "margin_pct": 58, "label": "200+"},
                {"min_quantity": 500, "price": 1.30, "margin_pct": 50, "label": "500+"},
                {"min_quantity": 1000, "price": 1.10, "margin_pct": 41, "label": "1,000+"},
                {"min_quantity": 5000, "price": 0.95, "margin_pct": 32, "label": "5,000+"},
                {"min_quantity": 25000, "price": 0.85, "margin_pct": 24, "label": "25,000+"}
            ],
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
    ]
    
    await db.products.insert_many(products)
    
    await db.products.create_index("sku", unique=True)
    await db.products.create_index("handle")
    await db.products.create_index("category")
    await db.products.create_index("industry_tags")
    await db.products.create_index("status")
    await db.customers.create_index("email", unique=True)
    await db.orders.create_index("customer_id")
    await db.subscriptions.create_index("customer_id")
    
    return {"message": f"Seeded {len(products)} products", "seeded": True}

# ─── AIRTABLE SYNC ROUTES ──────────────────────────────────────────────────────

@api_router.post("/admin/sync")
async def run_full_sync():
    """Full bidirectional Airtable sync — push products/customers/orders, pull supplier intelligence."""
    try:
        results = await full_sync(db)
        return {"success": True, "results": results}
    except Exception as e:
        logger.error(f"Sync error: {e}")
        raise HTTPException(500, f"Sync failed: {str(e)}")

@api_router.get("/admin/sync/status")
async def get_sync_status():
    """Get last sync log."""
    last_sync = await db.sync_logs.find_one({}, {"_id": 0}, sort=[("created_at", -1)])
    supplier_count = await db.suppliers.count_documents({})
    rule_count = await db.pricing_rules.count_documents({})
    return {
        "last_sync": last_sync,
        "suppliers_synced": supplier_count,
        "pricing_rules_synced": rule_count
    }

@api_router.get("/admin/suppliers")
async def list_suppliers():
    """List all suppliers from Airtable sync."""
    suppliers = await db.suppliers.find({}, {"_id": 0}).to_list(100)
    return {"suppliers": suppliers, "total": len(suppliers)}

# ─── REORDER INTELLIGENCE ROUTES ──────────────────────────────────────────────

@api_router.get("/intelligence/customer")
async def customer_intelligence(customer: dict = Depends(require_auth)):
    """Get personalized reorder intelligence for the authenticated customer."""
    intel = await get_customer_intelligence(db, customer["id"])
    return intel

@api_router.get("/intelligence/fleet")
async def fleet_intelligence():
    """Platform-wide intelligence (admin view)."""
    intel = await generate_fleet_intelligence(db)
    return intel

# ─── INVOICE ROUTES ────────────────────────────────────────────────────────────

@api_router.get("/invoices")
async def list_invoices(customer: dict = Depends(require_auth)):
    """List all invoices for the authenticated customer."""
    invoices = await db.invoices.find(
        {"customer_id": customer["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return {"invoices": invoices}

@api_router.get("/invoices/{invoice_id}")
async def get_invoice(invoice_id: str, customer: dict = Depends(require_auth)):
    invoice = await db.invoices.find_one(
        {"id": invoice_id, "customer_id": customer["id"]}, {"_id": 0}
    )
    if not invoice:
        raise HTTPException(404, "Invoice not found")
    return invoice

@api_router.get("/invoices/{invoice_id}/pdf")
async def download_invoice_pdf(invoice_id: str, customer: dict = Depends(require_auth)):
    """Generate and return invoice PDF."""
    invoice = await db.invoices.find_one(
        {"id": invoice_id, "customer_id": customer["id"]}, {"_id": 0}
    )
    if not invoice:
        raise HTTPException(404, "Invoice not found")

    pdf_bytes = generate_invoice_pdf(invoice, customer)
    filename = f"{invoice.get('invoice_number', 'invoice')}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )

# ─── BULK CSV ORDER UPLOAD ─────────────────────────────────────────────────────

@api_router.post("/orders/bulk-upload")
async def bulk_csv_upload(request: Request, customer: dict = Depends(require_auth)):
    """Upload CSV file with SKU + quantity columns to create a bulk order."""
    form = await request.form()
    file = form.get("file")
    if not file:
        raise HTTPException(400, "No file uploaded")

    content = await file.read()
    text = content.decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(text))

    items = []
    errors = []
    row_num = 0

    for row in reader:
        row_num += 1
        sku = (row.get("sku") or row.get("SKU") or "").strip()
        qty_str = (row.get("quantity") or row.get("Quantity") or row.get("qty") or row.get("QTY") or "0").strip()

        if not sku:
            errors.append(f"Row {row_num}: missing SKU")
            continue

        try:
            qty = int(qty_str)
        except ValueError:
            errors.append(f"Row {row_num}: invalid quantity '{qty_str}'")
            continue

        if qty <= 0:
            errors.append(f"Row {row_num}: quantity must be > 0")
            continue

        product = await db.products.find_one({"sku": sku, "status": "active"}, {"_id": 0})
        if not product:
            errors.append(f"Row {row_num}: SKU '{sku}' not found")
            continue

        pricing = calculate_tier_price(product.get("tier_pricing", []), qty)
        items.append({
            "product_id": product["id"],
            "sku": sku,
            "title": product["title"],
            "quantity": qty,
            "unit_price": pricing["unit_price"],
            "total": pricing["total"],
            "tier_name": pricing["tier_name"]
        })

    if not items:
        return {"success": False, "errors": errors, "message": "No valid items found in CSV"}

    subtotal = round(sum(i["total"] for i in items), 2)

    # Create the order
    order_id = str(uuid.uuid4())
    order = {
        "id": order_id,
        "customer_id": customer["id"],
        "items": items,
        "subtotal": subtotal,
        "total": subtotal,
        "status": "pending_payment",
        "payment_status": "unpaid",
        "source": "bulk_csv_upload",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.orders.insert_one(order)

    # Auto-generate invoice
    invoice = {
        "id": str(uuid.uuid4()),
        "invoice_number": f"INV-{order_id[:8].upper()}",
        "order_id": order_id,
        "customer_id": customer["id"],
        "items": items,
        "subtotal": subtotal,
        "tax": 0,
        "total": subtotal,
        "status": "unpaid",
        "payment_method": "pending",
        "due_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.invoices.insert_one(invoice)

    return {
        "success": True,
        "order_id": order_id,
        "invoice_number": invoice["invoice_number"],
        "items_count": len(items),
        "total": subtotal,
        "errors": errors,
        "message": f"Bulk order created: {len(items)} items, ${subtotal:.2f} total"
    }

# ─── NET-30 PAYMENT TERMS ─────────────────────────────────────────────────────

@api_router.post("/net30/request")
async def request_net30(data: Net30Request, customer: dict = Depends(require_auth)):
    """Request Net-30 payment terms for an order."""
    order = await db.orders.find_one(
        {"id": data.order_id, "customer_id": customer["id"]}, {"_id": 0}
    )
    if not order:
        raise HTTPException(404, "Order not found")

    if not customer.get("net_30_enabled"):
        # Check if enterprise account or has contract
        contract = await db.contracts.find_one(
            {"customer_id": customer["id"], "status": "active"}, {"_id": 0}
        )
        if not contract:
            raise HTTPException(403, "Net-30 requires an active enterprise contract. Contact sales@thefibertowel.com")

    # Update order to net-30
    await db.orders.update_one(
        {"id": data.order_id},
        {"$set": {
            "payment_terms": "net_30",
            "payment_status": "net_30_pending",
            "net_30_due_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
            "status": "confirmed"
        }}
    )

    # Update invoice
    await db.invoices.update_one(
        {"order_id": data.order_id},
        {"$set": {
            "payment_terms": "net_30",
            "status": "net_30_pending",
            "due_date": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
        }}
    )

    return {"success": True, "message": "Net-30 terms applied. Payment due in 30 days."}

@api_router.post("/net30/capture/{order_id}")
async def capture_net30(order_id: str):
    """Admin: Mark a Net-30 order as paid (manual capture)."""
    result = await db.orders.update_one(
        {"id": order_id, "payment_terms": "net_30"},
        {"$set": {"payment_status": "paid", "paid_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0:
        raise HTTPException(404, "Net-30 order not found")

    await db.invoices.update_one(
        {"order_id": order_id},
        {"$set": {"status": "paid"}}
    )
    return {"success": True, "message": "Payment captured"}

# ─── ENTERPRISE CONTRACT PORTAL ───────────────────────────────────────────────

@api_router.post("/contracts")
async def create_contract(data: ContractCreate, customer: dict = Depends(require_auth)):
    """Create or request an enterprise contract."""
    contract = {
        "id": str(uuid.uuid4()),
        "customer_id": data.customer_id or customer["id"],
        "company_name": data.company_name,
        "industry": data.industry,
        "annual_volume_target": data.annual_volume_target,
        "pricing_overrides": data.pricing_overrides or {},
        "payment_terms": data.payment_terms,
        "status": "pending_review",
        "current_volume": 0,
        "start_date": data.start_date or datetime.now(timezone.utc).isoformat()[:10],
        "end_date": data.end_date or (datetime.now(timezone.utc) + timedelta(days=365)).isoformat()[:10],
        "notes": data.notes or "",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.contracts.insert_one(contract)

    # Enable net-30 for customer with active contract
    await db.customers.update_one(
        {"id": customer["id"]},
        {"$set": {"net_30_enabled": True, "tier": "enterprise"}}
    )

    return {k: v for k, v in contract.items() if k != "_id"}

@api_router.get("/contracts")
async def list_contracts(customer: dict = Depends(require_auth)):
    """List contracts for authenticated customer."""
    contracts = await db.contracts.find(
        {"customer_id": customer["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return {"contracts": contracts}

@api_router.get("/contracts/{contract_id}")
async def get_contract(contract_id: str, customer: dict = Depends(require_auth)):
    contract = await db.contracts.find_one(
        {"id": contract_id, "customer_id": customer["id"]}, {"_id": 0}
    )
    if not contract:
        raise HTTPException(404, "Contract not found")

    # Calculate volume tracking
    orders = await db.orders.find(
        {"customer_id": customer["id"], "status": "confirmed"}, {"_id": 0, "total": 1, "items": 1}
    ).to_list(1000)
    total_units = sum(item.get("quantity", 0) for o in orders for item in o.get("items", []))
    contract["current_volume"] = total_units
    contract["volume_progress_pct"] = round(total_units / max(contract["annual_volume_target"], 1) * 100, 1)

    return contract

@api_router.patch("/contracts/{contract_id}")
async def update_contract(contract_id: str, request: Request, customer: dict = Depends(require_auth)):
    body = await request.json()
    allowed = {"pricing_overrides", "notes", "annual_volume_target"}
    updates = {k: v for k, v in body.items() if k in allowed}
    if not updates:
        raise HTTPException(400, "No valid fields to update")

    result = await db.contracts.update_one(
        {"id": contract_id, "customer_id": customer["id"]},
        {"$set": updates}
    )
    if result.matched_count == 0:
        raise HTTPException(404, "Contract not found")
    return {"updated": True}

# ─── SUPPLY RISK SCORE ─────────────────────────────────────────────────────────

@api_router.get("/intelligence/supply-risk")
async def get_supply_risk(customer: dict = Depends(require_auth)):
    """Get supply chain risk assessment for customer."""
    risk = await calculate_supply_risk(db, customer["id"])

# ─── ADMIN DASHBOARD ───────────────────────────────────────────────────────────

@api_router.get("/admin/analytics")
async def get_admin_analytics(admin: dict = Depends(require_admin)):
    """Aggregated platform metrics for monetization graphs."""
    
    # 1. Total Revenue (Paid Orders)
    pipeline_rev = [
        {"$match": {"payment_status": "paid"}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    rev_res = await db.orders.aggregate(pipeline_rev).to_list(1)
    total_revenue = rev_res[0]["total"] if rev_res else 0.0

    # 2. Monthly Recurring Revenue (Active Subscriptions)
    pipeline_mrr = [
        {"$match": {"status": "active"}},
        {"$group": {"_id": None, "total": {"$sum": "$total_per_cycle"}}}
    ]
    mrr_res = await db.subscriptions.aggregate(pipeline_mrr).to_list(1)
    mrr = mrr_res[0]["total"] if mrr_res else 0.0

    # 3. Active Customers
    total_customers = await db.customers.count_documents({})

    # 4. Revenue Trend (Last 30 Days)
    thirty_days_ago = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    pipeline_trend = [
        {"$match": {
            "payment_status": "paid",
            "created_at": {"$gte": thirty_days_ago}
        }},
        {"$project": {
            "date": {"$substr": ["$created_at", 0, 10]}, # YYYY-MM-DD
            "total": 1
        }},
        {"$group": {
            "_id": "$date",
            "daily_revenue": {"$sum": "$total"},
            "order_count": {"$sum": 1}
        }},
        {"$sort": {"_id": 1}}
    ]
    trend_data = await db.orders.aggregate(pipeline_trend).to_list(30)
    
    formatted_trend = [
        {"date": item["_id"], "revenue": item["daily_revenue"], "orders": item["order_count"]}
        for item in trend_data
    ]

    return {
        "total_revenue": round(total_revenue, 2),
        "mrr": round(mrr, 2),
        "total_customers": total_customers,
        "revenue_trend": formatted_trend
    }

@api_router.get("/admin/customers")
async def list_all_customers(admin: dict = Depends(require_admin)):
    """List all customers with details."""
    customers = await db.customers.find({}, {"password_hash": 0, "_id": 0}).sort("created_at", -1).to_list(100)
    return {"customers": customers}

@api_router.patch("/admin/customers/{customer_id}")
async def update_customer_role(customer_id: str, request: Request, admin: dict = Depends(require_admin)):
    """Update customer role or enterprise status."""
    body = await request.json()
    allowed = {"role", "tier", "net_30_enabled", "credit_limit"}
    updates = {k: v for k, v in body.items() if k in allowed}
    
    if not updates:
        raise HTTPException(400, "No valid fields")

    res = await db.customers.update_one({"id": customer_id}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(404, "Customer not found")
    
    return {"success": True, "updated": updates}

@api_router.get("/admin/contracts/pending")
async def list_pending_contracts(admin: dict = Depends(require_admin)):
    """List pending enterprise contracts."""
    contracts = await db.contracts.find({"status": "pending_review"}, {"_id": 0}).to_list(50)
    return {"contracts": contracts}

@api_router.post("/admin/contracts/{contract_id}/approve")
async def approve_contract(contract_id: str, admin: dict = Depends(require_admin)):
    """Approve a contract and upgrade customer."""
    contract = await db.contracts.find_one({"id": contract_id})
    if not contract:
        raise HTTPException(404, "Contract not found")
    
    # Update contract status
    await db.contracts.update_one(
        {"id": contract_id},
        {"$set": {"status": "active", "approved_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    # Update customer tier
    await db.customers.update_one(
        {"id": contract["customer_id"]},
        {"$set": {"tier": "enterprise", "net_30_enabled": True}}
    )
    
    return {"success": True, "message": "Contract approved and customer upgraded"}

    return risk

@api_router.get("/intelligence/supply-risk/global")
async def get_global_supply_risk():
    """Get platform-wide supply risk (admin)."""
    risk = await calculate_supply_risk(db)
    return risk

# ─── HEALTH CHECK ──────────────────────────────────────────────────────────────

@api_router.get("/")
async def root():
    return {"message": "TheFiberTowel B2B API", "version": "1.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# ─── APP SETUP ─────────────────────────────────────────────────────────────────

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    logger.info("TheFiberTowel B2B API starting...")
    count = await db.products.count_documents({})
    if count == 0:
        logger.info("No products found, running seed...")
        # Auto-seed on first startup
        from httpx import AsyncClient
        async with AsyncClient() as client_http:
            pass
        # Direct seed
        await seed_data()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
