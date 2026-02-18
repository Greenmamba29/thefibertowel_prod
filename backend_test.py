import requests
import json
import sys
import time
from datetime import datetime

class FiberTileAPITester:
    def __init__(self, base_url="https://b2b-microfiber-hub.preview.emergentagent.com"):
        self.base_url = base_url.rstrip('/')
        self.token = None
        self.customer_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        # Use the specific test user credentials provided
        self.customer_email = "test-intel@hotelchain.com"
        self.customer_password = "test123"

    def log_test(self, test_name, success, details="", response_data=None):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ PASS: {test_name}")
            if details:
                print(f"   Details: {details}")
        else:
            self.failed_tests.append({
                'name': test_name,
                'details': details,
                'response_data': response_data
            })
            print(f"❌ FAIL: {test_name}")
            if details:
                print(f"   Error: {details}")
        print()
        return success

    def make_request(self, method, endpoint, data=None, expected_status=200, auth_required=False):
        """Make HTTP request with error handling"""
        url = f"{self.base_url}/api/{endpoint.lstrip('/')}"
        headers = {'Content-Type': 'application/json'}
        
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PATCH':
                response = requests.patch(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            
            success = response.status_code == expected_status
            response_data = None
            
            try:
                response_data = response.json()
            except:
                response_data = response.text

            return success, response_data, response.status_code
            
        except requests.exceptions.RequestException as e:
            return False, str(e), 0

    def test_health_endpoints(self):
        """Test basic health and connectivity"""
        print("🔍 Testing Health & Connectivity...")
        
        # Root endpoint
        success, data, status = self.make_request('GET', '/', expected_status=200)
        self.log_test("API Root Endpoint", success, 
                     f"Status: {status}" if success else f"Status: {status}, Data: {data}")
        
        # Health endpoint
        success, data, status = self.make_request('GET', '/health', expected_status=200)
        self.log_test("Health Check", success,
                     f"Status: {status}" if success else f"Status: {status}, Data: {data}")

    def test_product_endpoints(self):
        """Test product-related endpoints"""
        print("🔍 Testing Product Endpoints...")
        
        # List products
        success, data, status = self.make_request('GET', '/products', expected_status=200)
        products_available = success and isinstance(data, dict) and data.get('products')
        self.log_test("List Products", success and products_available,
                     f"Found {len(data.get('products', [])) if success else 0} products" if success else f"Status: {status}")
        
        if products_available and len(data['products']) > 0:
            # Get specific product by ID
            product_id = data['products'][0]['id']
            sku = data['products'][0]['sku']
            
            success, prod_data, status = self.make_request('GET', f'/products/{product_id}', expected_status=200)
            self.log_test("Get Product by ID", success,
                         f"Product: {prod_data.get('title', 'N/A')}" if success else f"Status: {status}")
            
            # Test B2B pricing endpoint
            success, pricing_data, status = self.make_request('GET', f'/b2b/pricing?sku={sku}&quantity=1000', expected_status=200)
            pricing_valid = success and pricing_data and 'pricing' in pricing_data
            self.log_test("B2B Pricing API", pricing_valid,
                         f"Unit price: ${pricing_data['pricing']['unit_price']}" if pricing_valid else f"Status: {status}")
        else:
            self.log_test("Get Product by ID", False, "No products available to test")
            self.log_test("B2B Pricing API", False, "No products available to test")
        
        # Categories endpoint
        success, data, status = self.make_request('GET', '/products/categories/list', expected_status=200)
        self.log_test("Product Categories", success,
                     f"Categories: {data.get('categories', [])}" if success else f"Status: {status}")

    def test_auth_endpoints(self):
        """Test authentication endpoints"""
        print("🔍 Testing Authentication...")
        
        # Register new user
        register_data = {
            "email": self.customer_email,
            "password": self.customer_password,
            "company_name": "Test Company Ltd",
            "industry": "hotel",
            "role": "buyer"
        }
        
        success, data, status = self.make_request('POST', '/auth/register', register_data, expected_status=200)
        if success and data and 'token' in data:
            self.token = data['token']
            self.customer_id = data['customer']['id']
            
        self.log_test("User Registration", success and self.token,
                     f"Token received: {bool(self.token)}" if success else f"Status: {status}, Data: {data}")
        
        if not self.token:
            # Try login with existing user
            login_data = {
                "email": self.customer_email,
                "password": self.customer_password
            }
            success, data, status = self.make_request('POST', '/auth/login', login_data, expected_status=200)
            if success and data and 'token' in data:
                self.token = data['token']
                self.customer_id = data['customer']['id']
            
            self.log_test("User Login", success and self.token,
                         f"Login successful: {bool(self.token)}" if success else f"Status: {status}")
        
        # Test /auth/me endpoint
        if self.token:
            success, data, status = self.make_request('GET', '/auth/me', auth_required=True, expected_status=200)
            self.log_test("Get Current User", success,
                         f"User: {data.get('email', 'N/A')}" if success else f"Status: {status}")

    def test_cart_endpoints(self):
        """Test cart functionality"""
        print("🔍 Testing Cart & Checkout...")
        
        if not self.token:
            self.log_test("Cart Tests", False, "No auth token - skipping cart tests")
            return
        
        # Get current cart
        success, cart_data, status = self.make_request('GET', '/cart', auth_required=True, expected_status=200)
        self.log_test("Get Cart", success,
                     f"Cart items: {len(cart_data.get('items', []))}" if success else f"Status: {status}")
        
        # Get a product to add to cart
        success, products_data, status = self.make_request('GET', '/products', expected_status=200)
        if success and products_data.get('products'):
            product = products_data['products'][0]
            
            # Update cart with product
            cart_update_data = {
                "items": [{
                    "product_id": product['id'],
                    "sku": product['sku'],
                    "quantity": 500
                }]
            }
            
            success, data, status = self.make_request('POST', '/cart', cart_update_data, auth_required=True, expected_status=200)
            cart_updated = success and data and len(data.get('items', [])) > 0
            self.log_test("Add to Cart", cart_updated,
                         f"Cart total: ${data.get('subtotal', 0)}" if cart_updated else f"Status: {status}")
            
            if cart_updated:
                # Test checkout session creation
                checkout_data = {
                    "origin_url": "https://test.fibertile.com"
                }
                success, data, status = self.make_request('POST', '/checkout/session', checkout_data, auth_required=True, expected_status=200)
                checkout_created = success and data and 'url' in data and 'session_id' in data
                self.log_test("Create Checkout Session", checkout_created,
                             f"Checkout URL created: {bool(data.get('url'))}" if success else f"Status: {status}")

    def test_dashboard_endpoints(self):
        """Test dashboard functionality"""
        print("🔍 Testing Dashboard...")
        
        if not self.token:
            self.log_test("Dashboard Tests", False, "No auth token - skipping dashboard tests")
            return
        
        # Dashboard stats
        success, data, status = self.make_request('GET', '/dashboard/stats', auth_required=True, expected_status=200)
        stats_valid = success and isinstance(data, dict) and 'total_orders' in data
        self.log_test("Dashboard Stats", stats_valid,
                     f"Orders: {data.get('total_orders', 0)}, Spent: ${data.get('total_spent', 0)}" if stats_valid else f"Status: {status}")
        
        # List orders
        success, data, status = self.make_request('GET', '/orders', auth_required=True, expected_status=200)
        orders_valid = success and isinstance(data, dict) and 'orders' in data
        self.log_test("List Orders", orders_valid,
                     f"Orders count: {len(data.get('orders', []))}" if orders_valid else f"Status: {status}")
        
        # List subscriptions
        success, data, status = self.make_request('GET', '/subscriptions', auth_required=True, expected_status=200)
        subs_valid = success and isinstance(data, dict) and 'subscriptions' in data
        self.log_test("List Subscriptions", subs_valid,
                     f"Subscriptions count: {len(data.get('subscriptions', []))}" if subs_valid else f"Status: {status}")

    def test_contact_endpoint(self):
        """Test contact form submission"""
        print("🔍 Testing Contact Form...")
        
        contact_data = {
            "name": "Test User",
            "email": "test@company.com",
            "company": "Test Company",
            "industry": "hotel",
            "message": "Test enterprise inquiry",
            "volume_estimate": "10k-25k"
        }
        
        success, data, status = self.make_request('POST', '/contact', contact_data, expected_status=200)
        contact_success = success and data and data.get('success')
        self.log_test("Contact Form Submission", contact_success,
                     "Contact form submitted successfully" if contact_success else f"Status: {status}")

    def test_admin_endpoints(self):
        """Test admin/seed functionality"""
        print("🔍 Testing Admin Endpoints...")
        
        # Test seed endpoint (should say already seeded)
        success, data, status = self.make_request('POST', '/admin/seed', expected_status=200)
        seed_response = success and data and 'message' in data
        self.log_test("Admin Seed Data", seed_response,
                     f"Response: {data.get('message', 'N/A')}" if seed_response else f"Status: {status}")

    def test_airtable_sync_endpoints(self):
        """Test new Airtable sync endpoints for iteration 2"""
        print("🔍 Testing Airtable Sync Endpoints...")
        
        # Test sync status endpoint
        success, data, status = self.make_request('GET', '/admin/sync/status', expected_status=200)
        sync_status_valid = success and isinstance(data, dict) and ('suppliers_synced' in data or 'last_sync' in data)
        self.log_test("GET /admin/sync/status", sync_status_valid,
                     f"Suppliers synced: {data.get('suppliers_synced', 0)}, Rules synced: {data.get('pricing_rules_synced', 0)}" if sync_status_valid else f"Status: {status}")
        
        # Test full sync trigger (POST)
        success, data, status = self.make_request('POST', '/admin/sync', expected_status=200)
        sync_trigger_valid = success and isinstance(data, dict) and data.get('success')
        self.log_test("POST /admin/sync", sync_trigger_valid,
                     f"Sync completed successfully" if sync_trigger_valid else f"Status: {status}")

    def test_intelligence_endpoints(self):
        """Test new Reorder Intelligence endpoints for iteration 2"""
        print("🔍 Testing Intelligence Endpoints...")
        
        if not self.token:
            self.log_test("Intelligence Tests", False, "No auth token - skipping intelligence tests")
            return
        
        # Test customer intelligence endpoint (requires auth)
        success, data, status = self.make_request('GET', '/intelligence/customer', auth_required=True, expected_status=200)
        customer_intel_valid = success and isinstance(data, dict) and ('summary' in data or 'recommendations' in data)
        self.log_test("GET /intelligence/customer", customer_intel_valid,
                     f"Intelligence data returned with summary" if customer_intel_valid else f"Status: {status}")
        
        # Test fleet intelligence endpoint
        success, data, status = self.make_request('GET', '/intelligence/fleet', expected_status=200)
        fleet_intel_valid = success and isinstance(data, dict) and 'platform_metrics' in data
        self.log_test("GET /intelligence/fleet", fleet_intel_valid,
                     f"Fleet metrics returned" if fleet_intel_valid else f"Status: {status}")

    def test_invoice_endpoints(self):
        """Test new Invoice endpoints for iteration 2"""
        print("🔍 Testing Invoice Endpoints...")
        
        if not self.token:
            self.log_test("Invoice Tests", False, "No auth token - skipping invoice tests")
            return
        
        # Test list invoices endpoint
        success, data, status = self.make_request('GET', '/invoices', auth_required=True, expected_status=200)
        invoices_valid = success and isinstance(data, dict) and 'invoices' in data
        self.log_test("GET /invoices", invoices_valid,
                     f"Invoices count: {len(data.get('invoices', []))}" if invoices_valid else f"Status: {status}")

    def run_all_tests(self):
        """Run comprehensive test suite"""
        print("=" * 60)
        print("🚀 STARTING FIBERTILE B2B API TESTS")
        print(f"📡 Testing URL: {self.base_url}")
        print("=" * 60)
        print()
        
        start_time = time.time()
        
        # Run all test categories
        self.test_health_endpoints()
        self.test_product_endpoints()
        self.test_auth_endpoints()
        self.test_cart_endpoints()
        self.test_dashboard_endpoints()
        self.test_contact_endpoint()
        self.test_admin_endpoints()
        # New tests for iteration 2
        self.test_airtable_sync_endpoints()
        self.test_intelligence_endpoints()
        self.test_invoice_endpoints()
        
        # Final results
        end_time = time.time()
        duration = round(end_time - start_time, 2)
        
        print("=" * 60)
        print("📊 FINAL TEST RESULTS")
        print("=" * 60)
        print(f"✅ Tests Passed: {self.tests_passed}")
        print(f"❌ Tests Failed: {len(self.failed_tests)}")
        print(f"📈 Total Tests: {self.tests_run}")
        print(f"⏱️  Duration: {duration}s")
        
        if self.failed_tests:
            print("\n❌ FAILED TESTS SUMMARY:")
            print("-" * 40)
            for test in self.failed_tests:
                print(f"• {test['name']}: {test['details']}")
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"\n🎯 Success Rate: {success_rate:.1f}%")
        
        return success_rate >= 70  # Consider 70%+ as passing

def main():
    """Main test execution"""
    tester = FiberTileAPITester()
    success = tester.run_all_tests()
    
    # Create test report
    report = {
        "timestamp": datetime.now().isoformat(),
        "backend_url": tester.base_url,
        "tests_run": tester.tests_run,
        "tests_passed": tester.tests_passed,
        "tests_failed": len(tester.failed_tests),
        "success_rate": f"{(tester.tests_passed / tester.tests_run * 100):.1f}%" if tester.tests_run > 0 else "0%",
        "failed_tests": tester.failed_tests
    }
    
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(report, f, indent=2)
    
    print(f"\n📄 Test report saved to: /app/backend_test_results.json")
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())