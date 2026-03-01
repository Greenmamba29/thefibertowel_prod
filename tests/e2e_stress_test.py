"""
TheFiberTowel — End-to-End Production Stress Test
===================================================
Complete system validation: Auth, Products, Cart, Stripe Checkout,
Orders, Invoices, Subscriptions, Intelligence, Airtable Sync,
Enterprise Contracts, Net-30, Bulk Upload, Admin Dashboard, Supply Risk.

Run: python tests/e2e_stress_test.py [BASE_URL]
Default BASE_URL: http://localhost:8000
"""

import requests
import json
import sys
import time
import uuid
import csv
import io
import concurrent.futures
from datetime import datetime


class StressTestRunner:
    def __init__(self, base_url="http://localhost:8000"):
        self.base_url = base_url.rstrip("/")
        self.api = f"{self.base_url}/api"
        self.results = []
        self.passed = 0
        self.failed = 0
        self.skipped = 0

        # Test state
        self.token = None
        self.customer_id = None
        self.admin_token = None
        self.admin_id = None
        self.product_ids = []
        self.product_skus = []
        self.order_ids = []
        self.invoice_ids = []
        self.subscription_ids = []
        self.contract_ids = []

    # ── Helpers ────────────────────────────────────────────────────────

    def _h(self, token=None):
        h = {"Content-Type": "application/json"}
        if token:
            h["Authorization"] = f"Bearer {token}"
        return h

    def _auth_h(self):
        return self._h(self.token)

    def _admin_h(self):
        return self._h(self.admin_token)

    def _log(self, name, ok, detail="", section=""):
        status = "PASS" if ok else "FAIL"
        icon = "+" if ok else "!"
        if ok:
            self.passed += 1
        else:
            self.failed += 1
        self.results.append({"test": name, "status": status, "detail": detail, "section": section})
        print(f"  [{icon}] {name}" + (f" — {detail}" if detail else ""))
        return ok

    def _get(self, path, token=None, expected=200):
        try:
            r = requests.get(f"{self.api}{path}", headers=self._h(token), timeout=30)
            return r.status_code == expected, r
        except Exception as e:
            return False, None

    def _post(self, path, data=None, token=None, expected=200, headers_override=None):
        try:
            h = headers_override or self._h(token)
            r = requests.post(f"{self.api}{path}", json=data, headers=h, timeout=30)
            return r.status_code == expected, r
        except Exception as e:
            return False, None

    def _patch(self, path, data=None, token=None, expected=200):
        try:
            r = requests.patch(f"{self.api}{path}", json=data, headers=self._h(token), timeout=30)
            return r.status_code == expected, r
        except Exception as e:
            return False, None

    # ── 1. Health & Connectivity ──────────────────────────────────────

    def test_health(self):
        print("\n[1] HEALTH & CONNECTIVITY")
        print("=" * 50)

        ok, r = self._get("/")
        self._log("API root returns 200", ok and r is not None, section="health")

        ok, r = self._get("/health")
        if ok and r:
            data = r.json()
            self._log("Health check", ok and "status" in data, f"status={data.get('status')}", "health")
        else:
            self._log("Health check", False, "endpoint unreachable", "health")

    # ── 2. Database Seeding ───────────────────────────────────────────

    def test_seed(self):
        print("\n[2] DATABASE SEEDING")
        print("=" * 50)

        ok, r = self._post("/admin/seed")
        if ok and r:
            data = r.json()
            self._log("Seed products", True, data.get("message", ""), "seed")
        else:
            self._log("Seed products", ok, "seed may have already run", "seed")

    # ── 3. Product Catalog ────────────────────────────────────────────

    def test_products(self):
        print("\n[3] PRODUCT CATALOG")
        print("=" * 50)

        # List all products
        ok, r = self._get("/products")
        if ok and r:
            data = r.json()
            products = data.get("products", [])
            total = data.get("total", 0)
            self._log("List products", len(products) > 0, f"{total} products, page {data.get('page')}", "products")

            for p in products:
                self.product_ids.append(p["id"])
                self.product_skus.append(p["sku"])

            # Get single product by ID
            if products:
                ok2, r2 = self._get(f"/products/{products[0]['id']}")
                self._log("Get product by ID", ok2 and r2 and r2.json().get("id") == products[0]["id"], section="products")

                # Get by handle
                handle = products[0].get("handle", "")
                if handle:
                    ok3, r3 = self._get(f"/products/{handle}")
                    self._log("Get product by handle", ok3 and r3 and r3.json().get("handle") == handle, section="products")

            # 404 for missing product
            ok4, r4 = self._get(f"/products/nonexistent-{uuid.uuid4()}", expected=404)
            self._log("404 for missing product", ok4, section="products")

        else:
            self._log("List products", False, "failed to fetch products", "products")

        # Categories
        ok, r = self._get("/products/categories/list")
        if ok and r:
            data = r.json()
            self._log("Categories endpoint", "categories" in data and len(data["categories"]) > 0,
                       f"{len(data.get('categories', []))} categories", "products")
        else:
            self._log("Categories endpoint", False, section="products")

        # Filtering
        ok, r = self._get("/products?category=microfiber")
        if ok and r:
            data = r.json()
            all_micro = all(p.get("category") == "microfiber" for p in data.get("products", []))
            self._log("Filter by category (microfiber)", all_micro and len(data.get("products", [])) > 0, section="products")
        else:
            self._log("Filter by category", False, section="products")

        # Search
        ok, r = self._get("/products?search=bamboo")
        if ok and r:
            data = r.json()
            self._log("Search products ('bamboo')", len(data.get("products", [])) > 0,
                       f"found {len(data.get('products', []))}", "products")
        else:
            self._log("Search products", False, section="products")

        # Pagination
        ok, r = self._get("/products?page=1&limit=2")
        if ok and r:
            data = r.json()
            self._log("Pagination (page=1, limit=2)", len(data.get("products", [])) <= 2, section="products")
        else:
            self._log("Pagination", False, section="products")

    # ── 4. B2B Tier Pricing ───────────────────────────────────────────

    def test_pricing(self):
        print("\n[4] B2B TIER PRICING ENGINE")
        print("=" * 50)

        if not self.product_skus:
            self._log("Pricing tests", False, "no SKUs available", "pricing")
            return

        sku = self.product_skus[0]

        # Test multiple quantity breakpoints
        quantities = [1, 100, 500, 1000, 5000, 25000]
        prev_price = None
        for qty in quantities:
            ok, r = self._get(f"/b2b/pricing?sku={sku}&quantity={qty}")
            if ok and r:
                data = r.json()
                price = data.get("pricing", {}).get("unit_price", 0)
                total = data.get("pricing", {}).get("total", 0)
                tier = data.get("pricing", {}).get("tier_name", "")

                ok_price = price > 0 and total > 0
                ok_descending = prev_price is None or price <= prev_price
                self._log(f"Pricing @ {qty} units", ok_price and ok_descending,
                           f"${price:.2f}/ea, total=${total:.2f}, tier={tier}", "pricing")
                prev_price = price
            else:
                self._log(f"Pricing @ {qty} units", False, section="pricing")

        # Unknown SKU
        ok, r = self._get(f"/b2b/pricing?sku=FAKE-SKU-999&quantity=100", expected=404)
        self._log("404 for unknown SKU pricing", ok, section="pricing")

        # Server-side calculation consistency
        ok, r = self._get(f"/b2b/pricing?sku={sku}&quantity=1000")
        if ok and r:
            data = r.json()
            unit = data["pricing"]["unit_price"]
            total = data["pricing"]["total"]
            expected_total = round(unit * 1000, 2)
            self._log("Server-side price * qty = total", abs(total - expected_total) < 0.02,
                       f"${unit} * 1000 = ${total} (expected ${expected_total})", "pricing")

    # ── 5. Authentication ─────────────────────────────────────────────

    def test_auth(self):
        print("\n[5] AUTHENTICATION FLOW")
        print("=" * 50)

        uid = uuid.uuid4().hex[:8]
        email = f"stress-test-{uid}@fibertowel.com"
        password = "StressTest2026!"

        # Register
        ok, r = self._post("/auth/register", {
            "email": email,
            "password": password,
            "company_name": f"StressTest Corp {uid}",
            "industry": "hotel"
        })
        if ok and r:
            data = r.json()
            self.token = data.get("token")
            self.customer_id = data.get("customer", {}).get("id")
            self._log("Register new customer", bool(self.token) and bool(self.customer_id),
                       f"id={self.customer_id[:8]}...", "auth")
        else:
            self._log("Register new customer", False, f"status={r.status_code if r else 'N/A'}", "auth")
            return

        # Duplicate registration
        ok_dup, r_dup = self._post("/auth/register", {
            "email": email, "password": password,
            "company_name": "Dup Corp", "industry": "hotel"
        }, expected=400)
        self._log("Reject duplicate email", ok_dup, section="auth")

        # Login
        ok, r = self._post("/auth/login", {"email": email, "password": password})
        if ok and r:
            data = r.json()
            login_token = data.get("token")
            self._log("Login with credentials", bool(login_token), section="auth")
        else:
            self._log("Login", False, section="auth")

        # Wrong password
        ok, r = self._post("/auth/login", {"email": email, "password": "wrongpassword"}, expected=401)
        self._log("Reject wrong password", ok, section="auth")

        # /auth/me
        ok, r = self._get("/auth/me", token=self.token)
        if ok and r:
            data = r.json()
            self._log("Get current user (/auth/me)", data.get("email") == email, section="auth")
        else:
            self._log("Get current user", False, section="auth")

        # Unauthorized access
        ok, r = self._get("/auth/me", expected=401)
        self._log("401 without token", ok, section="auth")

        # Bad token
        ok, r = self._get("/auth/me", token="invalid.jwt.token", expected=401)
        self._log("401 with bad token", ok, section="auth")

    # ── 6. Cart System ────────────────────────────────────────────────

    def test_cart(self):
        print("\n[6] CART SYSTEM")
        print("=" * 50)

        if not self.product_ids or not self.token:
            self._log("Cart tests", False, "no products or token", "cart")
            return

        # Add first product
        items = [{"product_id": self.product_ids[0], "sku": self.product_skus[0], "quantity": 500}]
        ok, r = self._post("/cart", {"items": items}, token=self.token)
        if ok and r:
            data = r.json()
            self._log("Add to cart", len(data.get("items", [])) > 0 and data.get("subtotal", 0) > 0,
                       f"subtotal=${data.get('subtotal', 0):.2f}", "cart")
        else:
            self._log("Add to cart", False, section="cart")

        # Add second product
        if len(self.product_ids) > 1:
            items.append({"product_id": self.product_ids[1], "sku": self.product_skus[1], "quantity": 200})
            ok, r = self._post("/cart", {"items": items}, token=self.token)
            if ok and r:
                data = r.json()
                self._log("Multi-item cart", len(data.get("items", [])) == 2,
                           f"{len(data.get('items', []))} items, subtotal=${data.get('subtotal', 0):.2f}", "cart")

        # Get cart
        ok, r = self._get("/cart", token=self.token)
        if ok and r:
            data = r.json()
            self._log("Get cart", len(data.get("items", [])) > 0, section="cart")
        else:
            self._log("Get cart", False, section="cart")

        # Update quantity
        items_update = [{"product_id": self.product_ids[0], "sku": self.product_skus[0], "quantity": 1000}]
        ok, r = self._post("/cart", {"items": items_update}, token=self.token)
        if ok and r:
            data = r.json()
            self._log("Update cart quantity", data.get("items", [{}])[0].get("quantity") == 1000, section="cart")

        # Cart with server-side price calculation
        ok, r = self._get("/cart", token=self.token)
        if ok and r:
            data = r.json()
            for item in data.get("items", []):
                has_price = item.get("unit_price", 0) > 0 and item.get("total", 0) > 0
                self._log(f"Cart item {item.get('sku')} has server-side pricing",
                           has_price, f"${item.get('unit_price', 0):.2f}/ea", "cart")

    # ── 7. Stripe Checkout ────────────────────────────────────────────

    def test_checkout(self):
        print("\n[7] STRIPE CHECKOUT FLOW")
        print("=" * 50)

        if not self.token:
            self._log("Checkout tests", False, "no token", "checkout")
            return

        # Ensure cart has items
        items = [{"product_id": self.product_ids[0], "sku": self.product_skus[0], "quantity": 500}]
        self._post("/cart", {"items": items}, token=self.token)

        # Create checkout session
        ok, r = self._post("/checkout/session", {"origin_url": "https://thefibertowel.com"}, token=self.token)
        if ok and r:
            data = r.json()
            session_id = data.get("session_id", "")
            url = data.get("url", "")
            self._log("Create Stripe checkout session", bool(session_id) and bool(url),
                       f"session={session_id[:20]}...", "checkout")

            # Check status
            if session_id:
                ok2, r2 = self._get(f"/checkout/status/{session_id}", token=self.token)
                if ok2 and r2:
                    status_data = r2.json()
                    self._log("Check payment status", "payment_status" in status_data,
                               f"status={status_data.get('payment_status')}", "checkout")
                else:
                    self._log("Check payment status", False, section="checkout")
        else:
            status_code = r.status_code if r else "N/A"
            self._log("Create checkout session", False, f"status={status_code}", "checkout")

        # Empty cart checkout should fail
        empty_items = []
        self._post("/cart", {"items": empty_items}, token=self.token)
        ok, r = self._post("/checkout/session", {"origin_url": "https://test.com"}, token=self.token, expected=400)
        self._log("Reject checkout with empty cart", ok, section="checkout")

        # Restore cart for later tests
        items = [{"product_id": self.product_ids[0], "sku": self.product_skus[0], "quantity": 500}]
        self._post("/cart", {"items": items}, token=self.token)

    # ── 8. Orders ─────────────────────────────────────────────────────

    def test_orders(self):
        print("\n[8] ORDER SYSTEM")
        print("=" * 50)

        if not self.token:
            self._log("Order tests", False, "no token", "orders")
            return

        ok, r = self._get("/orders", token=self.token)
        if ok and r:
            data = r.json()
            orders = data.get("orders", [])
            self._log("List orders", isinstance(orders, list), f"{len(orders)} orders found", "orders")
            for o in orders:
                self.order_ids.append(o["id"])
        else:
            self._log("List orders", False, section="orders")

        # Get specific order (if any)
        if self.order_ids:
            ok, r = self._get(f"/orders/{self.order_ids[0]}", token=self.token)
            self._log("Get single order", ok and r is not None, section="orders")

        # 404 for non-existent order
        ok, r = self._get(f"/orders/{uuid.uuid4()}", token=self.token, expected=404)
        self._log("404 for non-existent order", ok, section="orders")

    # ── 9. Subscriptions ──────────────────────────────────────────────

    def test_subscriptions(self):
        print("\n[9] SUBSCRIPTION SYSTEM")
        print("=" * 50)

        if not self.token or not self.product_ids:
            self._log("Subscription tests", False, "no token or products", "subscriptions")
            return

        # Create subscription
        ok, r = self._post("/subscriptions", {
            "items": [{"product_id": self.product_ids[0], "sku": self.product_skus[0], "quantity": 500}],
            "frequency_days": 30
        }, token=self.token)
        if ok and r:
            data = r.json()
            sub_id = data.get("id")
            self.subscription_ids.append(sub_id)
            self._log("Create subscription", bool(sub_id) and data.get("status") == "active",
                       f"id={sub_id[:8]}..., ${data.get('total_per_cycle', 0):.2f}/cycle", "subscriptions")
        else:
            self._log("Create subscription", False, section="subscriptions")

        # List subscriptions
        ok, r = self._get("/subscriptions", token=self.token)
        if ok and r:
            data = r.json()
            self._log("List subscriptions", len(data.get("subscriptions", [])) > 0, section="subscriptions")

        # Pause subscription
        if self.subscription_ids:
            ok, r = self._patch(f"/subscriptions/{self.subscription_ids[0]}",
                                {"status": "paused"}, token=self.token)
            self._log("Pause subscription", ok, section="subscriptions")

            # Resume
            ok, r = self._patch(f"/subscriptions/{self.subscription_ids[0]}",
                                {"status": "active"}, token=self.token)
            self._log("Resume subscription", ok, section="subscriptions")

            # Update frequency
            ok, r = self._patch(f"/subscriptions/{self.subscription_ids[0]}",
                                {"frequency_days": 60}, token=self.token)
            self._log("Update frequency to 60 days", ok, section="subscriptions")

    # ── 10. Invoices ──────────────────────────────────────────────────

    def test_invoices(self):
        print("\n[10] INVOICE SYSTEM")
        print("=" * 50)

        if not self.token:
            self._log("Invoice tests", False, "no token", "invoices")
            return

        ok, r = self._get("/invoices", token=self.token)
        if ok and r:
            data = r.json()
            invoices = data.get("invoices", [])
            self._log("List invoices", isinstance(invoices, list), f"{len(invoices)} invoices", "invoices")
            for inv in invoices:
                self.invoice_ids.append(inv["id"])
        else:
            self._log("List invoices", False, section="invoices")

        if self.invoice_ids:
            # Get single invoice
            ok, r = self._get(f"/invoices/{self.invoice_ids[0]}", token=self.token)
            if ok and r:
                data = r.json()
                self._log("Get invoice detail", "invoice_number" in data,
                           f"{data.get('invoice_number')}", "invoices")

            # Download PDF
            try:
                h = {"Authorization": f"Bearer {self.token}"}
                resp = requests.get(f"{self.api}/invoices/{self.invoice_ids[0]}/pdf", headers=h, timeout=30)
                self._log("Download invoice PDF", resp.status_code == 200 and "pdf" in resp.headers.get("content-type", ""),
                           f"size={len(resp.content)} bytes", "invoices")
            except Exception as e:
                self._log("Download invoice PDF", False, str(e), "invoices")

    # ── 11. Dashboard Stats ───────────────────────────────────────────

    def test_dashboard(self):
        print("\n[11] DASHBOARD STATS")
        print("=" * 50)

        if not self.token:
            self._log("Dashboard tests", False, "no token", "dashboard")
            return

        ok, r = self._get("/dashboard/stats", token=self.token)
        if ok and r:
            data = r.json()
            has_fields = all(k in data for k in ["total_orders", "active_subscriptions", "total_spent", "tier"])
            self._log("Dashboard stats", has_fields, f"orders={data.get('total_orders')}, tier={data.get('tier')}", "dashboard")
        else:
            self._log("Dashboard stats", False, section="dashboard")

    # ── 12. Intelligence ──────────────────────────────────────────────

    def test_intelligence(self):
        print("\n[12] INTELLIGENCE ENGINE")
        print("=" * 50)

        if not self.token:
            self._log("Intelligence tests", False, "no token", "intelligence")
            return

        # Customer intelligence
        ok, r = self._get("/intelligence/customer", token=self.token)
        if ok and r:
            data = r.json()
            has_keys = "summary" in data and "timing" in data and "recommendations" in data
            self._log("Customer intelligence", has_keys,
                       f"orders_analyzed={data.get('summary', {}).get('total_orders', 0)}", "intelligence")
        else:
            self._log("Customer intelligence", False, section="intelligence")

        # Fleet intelligence
        ok, r = self._get("/intelligence/fleet", token=self.token)
        self._log("Fleet intelligence", ok, section="intelligence")

        # Supply risk (customer)
        ok, r = self._get("/intelligence/supply-risk", token=self.token)
        if ok and r:
            data = r.json()
            has_health = "supply_chain_health" in data
            self._log("Supply risk (customer)", has_health,
                       f"health_score={data.get('supply_chain_health', {}).get('score', 'N/A')}", "intelligence")
        else:
            self._log("Supply risk (customer)", False, f"status={r.status_code if r else 'N/A'}", "intelligence")

        # Supply risk (global — no auth)
        ok, r = self._get("/intelligence/supply-risk/global")
        if ok and r:
            data = r.json()
            self._log("Supply risk (global)", "supply_chain_health" in data, section="intelligence")
        else:
            self._log("Supply risk (global)", False, section="intelligence")

    # ── 13. Contact / Enterprise Inquiry ──────────────────────────────

    def test_contact(self):
        print("\n[13] CONTACT & ENTERPRISE INQUIRY")
        print("=" * 50)

        ok, r = self._post("/contact", {
            "name": "Stress Test User",
            "email": f"stress-{uuid.uuid4().hex[:6]}@test.com",
            "company": "StressTest Hotels Inc",
            "industry": "hotel",
            "message": "Interested in 25K+ unit contract for Q2",
            "volume_estimate": "25k-100k"
        })
        if ok and r:
            data = r.json()
            self._log("Submit contact form", data.get("success") is True, section="contact")
        else:
            self._log("Submit contact form", False, section="contact")

    # ── 14. Enterprise Contracts ──────────────────────────────────────

    def test_contracts(self):
        print("\n[14] ENTERPRISE CONTRACTS")
        print("=" * 50)

        if not self.token:
            self._log("Contract tests", False, "no token", "contracts")
            return

        # Create contract
        ok, r = self._post("/contracts", {
            "company_name": "StressTest Hotels LLC",
            "industry": "hotel",
            "annual_volume_target": 50000,
            "payment_terms": "net_30",
            "notes": "E2E stress test contract"
        }, token=self.token)
        if ok and r:
            data = r.json()
            contract_id = data.get("id")
            self.contract_ids.append(contract_id)
            self._log("Create enterprise contract", bool(contract_id) and data.get("status") == "pending_review",
                       f"id={contract_id[:8]}...", "contracts")
        else:
            self._log("Create enterprise contract", False, section="contracts")

        # List contracts
        ok, r = self._get("/contracts", token=self.token)
        if ok and r:
            data = r.json()
            self._log("List contracts", len(data.get("contracts", [])) > 0, section="contracts")

        # Get contract detail
        if self.contract_ids:
            ok, r = self._get(f"/contracts/{self.contract_ids[0]}", token=self.token)
            if ok and r:
                data = r.json()
                self._log("Get contract detail", "annual_volume_target" in data,
                           f"target={data.get('annual_volume_target')}", "contracts")

    # ── 15. Admin Flow ────────────────────────────────────────────────

    def test_admin(self):
        print("\n[15] ADMIN DASHBOARD & OPERATIONS")
        print("=" * 50)

        # Create admin user
        uid = uuid.uuid4().hex[:8]
        admin_email = f"admin-stress-{uid}@fibertowel.com"
        admin_pass = "AdminStress2026!"

        ok, r = self._post("/auth/register", {
            "email": admin_email,
            "password": admin_pass,
            "company_name": "FiberTowel Admin",
            "industry": "general",
            "role": "admin"
        })
        if ok and r:
            data = r.json()
            self.admin_token = data.get("token")
            self.admin_id = data.get("customer", {}).get("id")
            self._log("Create admin user", bool(self.admin_token), section="admin")
        else:
            self._log("Create admin user", False, section="admin")
            return

        # Admin analytics
        ok, r = self._get("/admin/analytics", token=self.admin_token)
        if ok and r:
            data = r.json()
            has_fields = all(k in data for k in ["total_revenue", "mrr", "total_customers", "revenue_trend"])
            self._log("Admin analytics", has_fields,
                       f"revenue=${data.get('total_revenue')}, customers={data.get('total_customers')}", "admin")
        else:
            self._log("Admin analytics", False, f"status={r.status_code if r else 'N/A'}", "admin")

        # Admin customer list
        ok, r = self._get("/admin/customers", token=self.admin_token)
        if ok and r:
            data = r.json()
            customers = data.get("customers", [])
            # Verify no password hashes leaked
            no_leak = all("password_hash" not in c for c in customers)
            self._log("Admin customer list (no password leak)", no_leak and len(customers) > 0,
                       f"{len(customers)} customers", "admin")
        else:
            self._log("Admin customer list", False, section="admin")

        # Pending contracts
        ok, r = self._get("/admin/contracts/pending", token=self.admin_token)
        if ok and r:
            data = r.json()
            self._log("Admin pending contracts", isinstance(data.get("contracts"), list), section="admin")

            # Approve a contract
            pending = data.get("contracts", [])
            if pending:
                cid = pending[0]["id"]
                ok2, r2 = self._post(f"/admin/contracts/{cid}/approve", token=self.admin_token)
                self._log("Approve contract", ok2, section="admin")

        # Non-admin access should fail
        ok, r = self._get("/admin/analytics", token=self.token, expected=403)
        self._log("Non-admin rejected from admin routes", ok, section="admin")

        # Admin suppliers
        ok, r = self._get("/admin/suppliers", token=self.admin_token)
        self._log("Admin suppliers list", ok, section="admin")

        # Sync status
        ok, r = self._get("/admin/sync/status", token=self.admin_token)
        if ok and r:
            data = r.json()
            self._log("Sync status", "suppliers_synced" in data,
                       f"suppliers={data.get('suppliers_synced')}, rules={data.get('pricing_rules_synced')}", "admin")

    # ── 16. Bulk CSV Upload ───────────────────────────────────────────

    def test_bulk_upload(self):
        print("\n[16] BULK CSV ORDER UPLOAD")
        print("=" * 50)

        if not self.token or not self.product_skus:
            self._log("Bulk upload tests", False, "no token or SKUs", "bulk")
            return

        # Create valid CSV
        csv_content = "sku,quantity\n"
        csv_content += f"{self.product_skus[0]},500\n"
        if len(self.product_skus) > 1:
            csv_content += f"{self.product_skus[1]},200\n"

        files = {"file": ("bulk_order.csv", csv_content.encode(), "text/csv")}
        try:
            h = {"Authorization": f"Bearer {self.token}"}
            resp = requests.post(f"{self.api}/orders/bulk-upload", files=files, headers=h, timeout=30)
            if resp.status_code == 200:
                data = resp.json()
                self._log("Bulk CSV upload", data.get("success") is True,
                           f"items={data.get('items_count')}, total=${data.get('total', 0):.2f}", "bulk")
                if data.get("order_id"):
                    self.order_ids.append(data["order_id"])
            else:
                self._log("Bulk CSV upload", False, f"status={resp.status_code}", "bulk")
        except Exception as e:
            self._log("Bulk CSV upload", False, str(e), "bulk")

        # Invalid CSV (bad SKU)
        bad_csv = "sku,quantity\nFAKE-SKU,100\n"
        files = {"file": ("bad_order.csv", bad_csv.encode(), "text/csv")}
        try:
            h = {"Authorization": f"Bearer {self.token}"}
            resp = requests.post(f"{self.api}/orders/bulk-upload", files=files, headers=h, timeout=30)
            data = resp.json()
            has_errors = len(data.get("errors", [])) > 0
            self._log("Bulk upload with bad SKU reports errors", has_errors,
                       f"errors={data.get('errors', [])}", "bulk")
        except Exception as e:
            self._log("Bulk upload error handling", False, str(e), "bulk")

    # ── 17. Net-30 Payment Terms ──────────────────────────────────────

    def test_net30(self):
        print("\n[17] NET-30 PAYMENT TERMS")
        print("=" * 50)

        if not self.token or not self.order_ids:
            self._log("Net-30 tests", False, "no token or orders", "net30")
            return

        # Request Net-30 (may fail if no active contract — that's ok)
        ok, r = self._post("/net30/request", {"order_id": self.order_ids[-1]}, token=self.token)
        if ok and r:
            data = r.json()
            self._log("Net-30 request", data.get("success") is True, section="net30")
        else:
            status = r.status_code if r else "N/A"
            detail = r.json().get("detail", "") if r else ""
            # 403 is expected if no contract
            self._log("Net-30 request (contract required)", status in [200, 403],
                       f"status={status}, detail={detail}", "net30")

    # ── 18. Airtable Sync ────────────────────────────────────────────

    def test_airtable_sync(self):
        print("\n[18] AIRTABLE SYNC")
        print("=" * 50)

        if not self.admin_token:
            self._log("Sync tests", False, "no admin token", "sync")
            return

        # Trigger full sync
        ok, r = self._post("/admin/sync", token=self.admin_token)
        if ok and r:
            data = r.json()
            self._log("Trigger full Airtable sync", data.get("success") is True,
                       f"push={json.dumps(data.get('results', {}).get('push', {}), default=str)[:100]}", "sync")
        else:
            status = r.status_code if r else "N/A"
            self._log("Trigger sync", False, f"status={status} (Airtable keys may not be configured)", "sync")

    # ── 19. Concurrent Stress ─────────────────────────────────────────

    def test_concurrent_load(self):
        print("\n[19] CONCURRENT LOAD STRESS TEST")
        print("=" * 50)

        def make_request(path):
            try:
                start = time.time()
                r = requests.get(f"{self.api}{path}", timeout=15)
                elapsed = time.time() - start
                return r.status_code == 200, elapsed
            except:
                return False, 0

        # 20 concurrent product listing requests
        paths = ["/products"] * 20
        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
            futures = [executor.submit(make_request, p) for p in paths]
            results = [f.result() for f in futures]

        successes = sum(1 for ok, _ in results if ok)
        avg_time = sum(t for _, t in results if t > 0) / max(len(results), 1)
        max_time = max(t for _, t in results) if results else 0

        self._log(f"20 concurrent /products requests", successes >= 18,
                   f"{successes}/20 ok, avg={avg_time:.2f}s, max={max_time:.2f}s", "stress")

        # 10 concurrent pricing requests
        if self.product_skus:
            pricing_paths = [f"/b2b/pricing?sku={self.product_skus[0]}&quantity={q}" for q in [100, 500, 1000, 5000, 25000] * 2]
            with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
                futures = [executor.submit(make_request, p) for p in pricing_paths]
                results = [f.result() for f in futures]

            successes = sum(1 for ok, _ in results if ok)
            self._log(f"10 concurrent pricing requests", successes >= 9,
                       f"{successes}/10 ok", "stress")

        # 10 concurrent auth'd requests
        if self.token:
            def make_auth_request(path):
                try:
                    start = time.time()
                    r = requests.get(f"{self.api}{path}", headers={"Authorization": f"Bearer {self.token}"}, timeout=15)
                    elapsed = time.time() - start
                    return r.status_code == 200, elapsed
                except:
                    return False, 0

            auth_paths = ["/auth/me", "/cart", "/orders", "/subscriptions", "/dashboard/stats",
                          "/auth/me", "/cart", "/orders", "/invoices", "/intelligence/customer"]
            with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
                futures = [executor.submit(make_auth_request, p) for p in auth_paths]
                results = [f.result() for f in futures]

            successes = sum(1 for ok, _ in results if ok)
            self._log(f"10 concurrent authenticated requests", successes >= 8,
                       f"{successes}/10 ok", "stress")

    # ── 20. Data Integrity Checks ─────────────────────────────────────

    def test_data_integrity(self):
        print("\n[20] DATA INTEGRITY CHECKS")
        print("=" * 50)

        # Verify all products have required fields
        ok, r = self._get("/products?limit=50")
        if ok and r:
            products = r.json().get("products", [])
            required = ["id", "title", "sku", "category", "tier_pricing", "status"]
            all_valid = True
            for p in products:
                for field in required:
                    if field not in p:
                        all_valid = False
                        break
            self._log("All products have required fields", all_valid, f"checked {len(products)} products", "integrity")

            # Verify tier pricing is sorted
            for p in products:
                tiers = p.get("tier_pricing", [])
                if len(tiers) > 1:
                    prices_descending = all(tiers[i]["price"] >= tiers[i+1]["price"] for i in range(len(tiers)-1))
                    qtys_ascending = all(tiers[i]["min_quantity"] <= tiers[i+1]["min_quantity"] for i in range(len(tiers)-1))
                    if not (prices_descending and qtys_ascending):
                        self._log(f"Tier pricing sorted for {p['sku']}", False,
                                   "prices should decrease as quantity increases", "integrity")
                        break
            else:
                self._log("Tier pricing correctly sorted (all SKUs)", True, section="integrity")

            # Verify unique SKUs
            skus = [p["sku"] for p in products]
            self._log("All SKUs unique", len(skus) == len(set(skus)), f"{len(skus)} SKUs", "integrity")

    # ── Runner ────────────────────────────────────────────────────────

    def run_all(self):
        start = time.time()
        print("=" * 60)
        print("  THEFIBERTOWEL — E2E PRODUCTION STRESS TEST")
        print(f"  Target: {self.base_url}")
        print(f"  Started: {datetime.now().isoformat()}")
        print("=" * 60)

        self.test_health()
        self.test_seed()
        self.test_products()
        self.test_pricing()
        self.test_auth()
        self.test_cart()
        self.test_checkout()
        self.test_orders()
        self.test_subscriptions()
        self.test_invoices()
        self.test_dashboard()
        self.test_intelligence()
        self.test_contact()
        self.test_contracts()
        self.test_admin()
        self.test_bulk_upload()
        self.test_net30()
        self.test_airtable_sync()
        self.test_concurrent_load()
        self.test_data_integrity()

        elapsed = time.time() - start
        total = self.passed + self.failed
        pct = (self.passed / total * 100) if total > 0 else 0

        print("\n" + "=" * 60)
        print("  RESULTS SUMMARY")
        print("=" * 60)
        print(f"  Total Tests:  {total}")
        print(f"  Passed:       {self.passed}")
        print(f"  Failed:       {self.failed}")
        print(f"  Pass Rate:    {pct:.1f}%")
        print(f"  Duration:     {elapsed:.1f}s")
        print("=" * 60)

        if self.failed > 0:
            print("\n  FAILED TESTS:")
            for r in self.results:
                if r["status"] == "FAIL":
                    print(f"    [!] [{r['section']}] {r['test']}")
                    if r["detail"]:
                        print(f"        {r['detail']}")

        # Write JSON report
        report = {
            "timestamp": datetime.now().isoformat(),
            "base_url": self.base_url,
            "total": total,
            "passed": self.passed,
            "failed": self.failed,
            "pass_rate": round(pct, 1),
            "duration_seconds": round(elapsed, 1),
            "results": self.results
        }
        report_path = "test_reports/e2e_stress_test_results.json"
        try:
            with open(report_path, "w") as f:
                json.dump(report, f, indent=2)
            print(f"\n  Report saved to: {report_path}")
        except Exception:
            pass

        print()
        return self.failed == 0


if __name__ == "__main__":
    url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8000"
    runner = StressTestRunner(url)
    success = runner.run_all()
    sys.exit(0 if success else 1)
