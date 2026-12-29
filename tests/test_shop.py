"""Ordering and access rules. Run: pip install pytest mongomock-motor && pytest tests/test_shop.py"""
import os
import sys
import types
from types import SimpleNamespace

import pytest

os.environ.update(MONGO_URL="mongodb://localhost", DB_NAME="t", JWT_SECRET="x" * 40, STRIPE_API_KEY="none")
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

import motor.motor_asyncio  # noqa: E402
from mongomock_motor import AsyncMongoMockClient  # noqa: E402

motor.motor_asyncio.AsyncIOMotorClient = AsyncMongoMockClient


class FakeStripe:
    paid = False

    def __init__(self, **_):
        pass

    async def create_checkout_session(self, _):
        return SimpleNamespace(session_id="cs_1", url="https://pay")

    async def get_checkout_status(self, _):
        return SimpleNamespace(status="open", payment_status="paid" if self.paid else "unpaid", amount_total=1, currency="usd")

    async def handle_webhook(self, body, _):
        if body == b"bad":
            raise ValueError("bad signature")
        return SimpleNamespace(payment_status="paid", session_id="cs_1")


for name in ("emergentintegrations", "emergentintegrations.payments", "emergentintegrations.payments.stripe"):
    sys.modules[name] = types.ModuleType(name)
stub = types.ModuleType("emergentintegrations.payments.stripe.checkout")
stub.StripeCheckout = FakeStripe
stub.CheckoutSessionRequest = lambda **k: k
stub.CheckoutSessionResponse = stub.CheckoutStatusResponse = object
sys.modules[stub.__name__] = stub

from fastapi.testclient import TestClient  # noqa: E402
import server  # noqa: E402

GUEST = {"X-Session-Id": "guest-session-0000001"}


@pytest.fixture
def api():
    server.client = AsyncMongoMockClient()
    server.db = server.client["t"]
    FakeStripe.paid = False
    with TestClient(server.app) as c:
        yield c


def sign_up(api, email="a@example.com", **extra):
    r = api.post("/api/auth/register", json={"email": email, "password": "pw", "company_name": "Co", **extra})
    return {"Authorization": f"Bearer {r.json()['token']}"}, r.json()["customer"]


def fill_cart(api, headers, qty=100):
    p = api.get("/api/products").json()["products"][0]
    return api.post("/api/cart", headers=headers, json={"items": [{"product_id": p["id"], "sku": p["sku"], "quantity": qty}]})


def test_nobody_can_register_as_admin(api):
    headers, customer = sign_up(api, role="admin")
    assert customer["role"] == "buyer"
    assert api.get("/api/admin/customers", headers=headers).status_code == 403


@pytest.mark.parametrize("method,path", [
    ("post", "/api/admin/seed"), ("post", "/api/admin/sync"), ("get", "/api/admin/sync/status"),
    ("get", "/api/admin/suppliers"), ("get", "/api/intelligence/fleet"),
    ("get", "/api/intelligence/supply-risk/global"), ("post", "/api/net30/capture/x"),
])
def test_admin_routes_need_an_admin(api, method, path):
    headers, _ = sign_up(api)
    assert getattr(api, method)(path).status_code == 403
    assert getattr(api, method)(path, headers=headers).status_code == 403


def test_buyers_never_see_cost_or_margin(api):
    product = api.get("/api/products").json()["products"][0]
    pages = [api.get("/api/products"), api.get(f"/api/products/{product['id']}"), api.get("/api/b2b/pricing", params={"sku": product["sku"]})]
    for page in pages:
        assert page.status_code == 200
        assert "margin" not in page.text and "landed" not in page.text


def test_guest_carts_are_separate(api):
    assert fill_cart(api, {}).status_code == 400
    assert fill_cart(api, GUEST).json()["subtotal"] > 0
    assert api.get("/api/cart", headers={"X-Session-Id": "guest-session-0000002"}).json()["items"] == []


def test_negative_quantities_are_ignored(api):
    assert fill_cart(api, GUEST, -5).json()["items"] == []


def test_asking_for_a_contract_does_not_grant_credit(api):
    headers, customer = sign_up(api)
    r = api.post("/api/contracts", headers=headers, json={
        "company_name": "Co", "industry": "hotel", "annual_volume_target": 1, "customer_id": "someone-else", "pricing_overrides": {"x": 0.01}})
    assert r.json()["customer_id"] == customer["id"] and r.json()["pricing_overrides"] == {}
    assert api.get("/api/auth/me", headers=headers).json()["tier"] == "standard"


@pytest.mark.parametrize("webhook_first", [True, False])
def test_a_paid_checkout_makes_exactly_one_order(api, webhook_first):
    headers, _ = sign_up(api)
    fill_cart(api, headers)
    assert api.post("/api/checkout/session", headers=headers, json={"origin_url": "https://x"}).status_code == 200
    api.get("/api/checkout/status/cs_1")
    assert api.get("/api/orders", headers=headers).json()["orders"] == []
    FakeStripe.paid = True
    steps = [lambda: api.post("/api/webhook/stripe", content=b"ok"), lambda: api.get("/api/checkout/status/cs_1")]
    for step in steps if webhook_first else steps[::-1]:
        assert step().status_code == 200
    assert len(api.get("/api/orders", headers=headers).json()["orders"]) == 1
    assert len(api.get("/api/invoices", headers=headers).json()["invoices"]) == 1
    assert api.get("/api/cart", headers=headers).json()["items"] == []


def test_a_failed_webhook_is_retried(api):
    assert api.post("/api/webhook/stripe", content=b"bad").status_code == 400


def test_search_treats_symbols_as_text(api):
    assert api.get("/api/products", params={"search": "("}).status_code == 200


def test_supply_risk_returns_a_result(api):
    headers, _ = sign_up(api)
    assert api.get("/api/intelligence/supply-risk", headers=headers).json()
