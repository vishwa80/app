import requests
import sys
import json
from datetime import datetime

class MangalamHardwareAPITester:
    def __init__(self, base_url="https://hardware-invoice-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.created_bills = []

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if method == 'POST' and 'bill_no' in response_data:
                        print(f"   Created Bill: {response_data['bill_no']}")
                    elif method == 'GET' and isinstance(response_data, list):
                        print(f"   Retrieved {len(response_data)} bills")
                    elif method == 'GET' and isinstance(response_data, dict) and 'bill_no' in response_data:
                        print(f"   Retrieved Bill: {response_data['bill_no']}")
                except:
                    pass
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")

            return success, response.json() if response.content else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_create_bill(self, customer_name, mobile, subtotal, gst, total):
        """Test creating a new bill"""
        data = {
            "customer_name": customer_name,
            "mobile": mobile,
            "subtotal": subtotal,
            "gst": gst,
            "total": total
        }
        
        success, response = self.run_test(
            f"Create Bill for {customer_name}",
            "POST",
            "bills",
            200,
            data=data
        )
        
        if success and 'bill_no' in response:
            self.created_bills.append(response['bill_no'])
            # Verify bill number format
            bill_no = response['bill_no']
            if bill_no.startswith('MH') and len(bill_no) == 6:
                print(f"   ✅ Bill number format correct: {bill_no}")
            else:
                print(f"   ❌ Bill number format incorrect: {bill_no}")
            return response['bill_no']
        return None

    def test_get_all_bills(self):
        """Test getting all bills"""
        success, response = self.run_test(
            "Get All Bills",
            "GET",
            "bills",
            200
        )
        return success, response

    def test_search_bills(self, search_term, search_type):
        """Test search functionality"""
        success, response = self.run_test(
            f"Search Bills by {search_type}: '{search_term}'",
            "GET",
            "bills",
            200,
            params={"search": search_term}
        )
        return success, response

    def test_get_single_bill(self, bill_no):
        """Test getting a single bill by bill_no"""
        success, response = self.run_test(
            f"Get Single Bill: {bill_no}",
            "GET",
            f"bills/{bill_no}",
            200
        )
        return success, response

    def test_update_bill(self, bill_no, update_data):
        """Test updating a bill"""
        success, response = self.run_test(
            f"Update Bill: {bill_no}",
            "PUT",
            f"bills/{bill_no}",
            200,
            data=update_data
        )
        return success, response

    def test_delete_bill(self, bill_no):
        """Test deleting a bill"""
        success, response = self.run_test(
            f"Delete Bill: {bill_no}",
            "DELETE",
            f"bills/{bill_no}",
            200
        )
        return success, response

    def test_nonexistent_bill(self):
        """Test operations on non-existent bill"""
        fake_bill_no = "MH9999"
        
        # Test GET non-existent bill
        self.run_test(
            "Get Non-existent Bill",
            "GET",
            f"bills/{fake_bill_no}",
            404
        )
        
        # Test UPDATE non-existent bill
        self.run_test(
            "Update Non-existent Bill",
            "PUT",
            f"bills/{fake_bill_no}",
            404,
            data={"customer_name": "Test"}
        )
        
        # Test DELETE non-existent bill
        self.run_test(
            "Delete Non-existent Bill",
            "DELETE",
            f"bills/{fake_bill_no}",
            404
        )

def main():
    print("🚀 Starting Mangalam Hardware API Tests...")
    print("=" * 60)
    
    tester = MangalamHardwareAPITester()
    
    # Test data from the requirements
    test_bills = [
        {"customer_name": "Rajesh Kumar", "mobile": "9876543210", "subtotal": 5000.0, "gst": 900.0, "total": 5900.0},
        {"customer_name": "Priya Sharma", "mobile": "9123456789", "subtotal": 3500.0, "gst": 630.0, "total": 4130.0},
        {"customer_name": "Amit Patel", "mobile": "8765432109", "subtotal": 7200.0, "gst": 1296.0, "total": 8496.0}
    ]
    
    created_bill_nos = []
    
    print("\n📝 TESTING BILL CREATION")
    print("-" * 30)
    
    # Test creating bills
    for bill_data in test_bills:
        bill_no = tester.test_create_bill(**bill_data)
        if bill_no:
            created_bill_nos.append(bill_no)
    
    print(f"\n✅ Created {len(created_bill_nos)} bills: {created_bill_nos}")
    
    print("\n📋 TESTING BILL RETRIEVAL")
    print("-" * 30)
    
    # Test getting all bills
    success, all_bills = tester.test_get_all_bills()
    if success:
        print(f"   Total bills in system: {len(all_bills)}")
    
    # Test getting individual bills
    for bill_no in created_bill_nos[:2]:  # Test first 2 bills
        tester.test_get_single_bill(bill_no)
    
    print("\n🔍 TESTING SEARCH FUNCTIONALITY")
    print("-" * 30)
    
    if created_bill_nos:
        # Test search by bill number
        tester.test_search_bills(created_bill_nos[0], "Bill Number")
        
        # Test search by customer name
        tester.test_search_bills("Rajesh", "Customer Name")
        
        # Test search by mobile
        tester.test_search_bills("9876543210", "Mobile Number")
        
        # Test search with no results
        tester.test_search_bills("NonExistent", "Non-existent Term")
    
    print("\n✏️ TESTING BILL UPDATE")
    print("-" * 30)
    
    if created_bill_nos:
        # Test updating the first bill
        update_data = {
            "customer_name": "Rajesh Kumar Updated",
            "subtotal": 5500.0,
            "gst": 990.0,
            "total": 6490.0
        }
        tester.test_update_bill(created_bill_nos[0], update_data)
        
        # Verify the update
        success, updated_bill = tester.test_get_single_bill(created_bill_nos[0])
        if success and updated_bill.get('customer_name') == "Rajesh Kumar Updated":
            print("   ✅ Update verification successful")
        else:
            print("   ❌ Update verification failed")
    
    print("\n❌ TESTING ERROR HANDLING")
    print("-" * 30)
    
    # Test operations on non-existent bills
    tester.test_nonexistent_bill()
    
    print("\n🗑️ TESTING BILL DELETION")
    print("-" * 30)
    
    # Test deleting bills (delete last one to keep some data)
    if len(created_bill_nos) > 1:
        tester.test_delete_bill(created_bill_nos[-1])
        
        # Verify deletion
        tester.run_test(
            f"Verify Deletion of {created_bill_nos[-1]}",
            "GET",
            f"bills/{created_bill_nos[-1]}",
            404
        )
    
    print("\n" + "=" * 60)
    print(f"📊 FINAL RESULTS: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All backend API tests PASSED!")
        return 0
    else:
        print(f"⚠️ {tester.tests_run - tester.tests_passed} tests FAILED!")
        return 1

if __name__ == "__main__":
    sys.exit(main())