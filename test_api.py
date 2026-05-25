import urllib.request
import urllib.error
import json
import sys

BASE_URL = "http://127.0.0.1:8000"

# Terminal formatting utilities
class Colors:
    HEADER = '\033[95m'
    BLUE = '\033[94m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    FAIL = '\033[91m'
    END = '\033[0m'
    BOLD = '\033[1m'
    UNDERLINE = '\033[4m'

def print_section(title):
    print(f"\n{Colors.HEADER}{Colors.BOLD}=== {title} ==={Colors.END}")

def print_success(msg):
    print(f"  {Colors.GREEN}[PASS]{Colors.END} {msg}")

def print_failure(msg, details=None):
    print(f"  {Colors.FAIL}[FAIL]{Colors.END} {msg}")
    if details:
        print(f"     Details: {details}")

def make_request(path, method="GET", data=None):
    url = f"{BASE_URL}{path}"
    req = urllib.request.Request(url, method=method)
    req.add_header("Content-Type", "application/json")
    req.add_header("Accept", "application/json")
    
    body = None
    if data is not None:
        body = json.dumps(data).encode("utf-8")
        
    try:
        with urllib.request.urlopen(req, data=body) as response:
            status = response.status
            resp_body = response.read().decode("utf-8")
            resp_json = json.loads(resp_body) if resp_body else None
            return status, resp_json
    except urllib.error.HTTPError as e:
        status = e.code
        try:
            resp_body = e.read().decode("utf-8")
            resp_json = json.loads(resp_body) if resp_body else None
        except Exception:
            resp_json = {"detail": str(e)}
        return status, resp_json
    except Exception as e:
        return 500, {"detail": str(e)}

def run_tests():
    print_section("TaskSphere FastAPI Backend CRUD Verification Suite")
    print(f"Targeting active server: {Colors.BOLD}{BASE_URL}{Colors.END}\n")
    
    # 1. Verify connection
    try:
        urllib.request.urlopen(BASE_URL, timeout=3)
    except Exception as e:
        print_failure("Could not connect to the FastAPI server.", f"Ensure 'python -m uvicorn main:app' is running on port 8000.\nError: {e}")
        sys.exit(1)
        
    print_success(f"Connected to backend server at {BASE_URL}")
    
    # 2. GET /api/items (Initial load)
    print_section("1. Testing GET /api/items")
    status, items = make_request("/api/items")
    if status == 200 and isinstance(items, list):
        print_success(f"Retrieved {len(items)} tasks successfully")
        for item in items:
            print(f"     - ID: {item.get('id')} | Name: '{item.get('name')}' | Completed: {item.get('completed')}")
    else:
        print_failure("GET /api/items returned invalid response", f"Status: {status}, Response: {items}")
        sys.exit(1)

    # 3. POST /api/items (Create)
    print_section("2. Testing POST /api/items (Creation)")
    new_task = {
        "name": "E2E Automated Verification",
        "description": "Verify integration correctness across database endpoints.",
        "completed": False
    }
    status, created_item = make_request("/api/items", method="POST", data=new_task)
    if status == 201 and created_item and "id" in created_item:
        new_id = created_item["id"]
        print_success(f"Created task successfully with ID: {new_id}")
        print(f"     - Name: '{created_item.get('name')}'")
        print(f"     - Description: '{created_item.get('description')}'")
        print(f"     - Completed: {created_item.get('completed')}")
    else:
        print_failure("POST /api/items failed", f"Status: {status}, Response: {created_item}")
        sys.exit(1)

    # 4. GET /api/items/{id} (Retrieve single)
    print_section(f"3. Testing GET /api/items/{new_id} (Retrieve)")
    status, fetched_item = make_request(f"/api/items/{new_id}")
    if status == 200 and fetched_item and fetched_item.get("id") == new_id:
        print_success(f"Successfully retrieved task {new_id}")
        assert fetched_item.get("name") == new_task["name"]
    else:
        print_failure(f"GET /api/items/{new_id} failed", f"Status: {status}, Response: {fetched_item}")
        sys.exit(1)

    # 5. PUT /api/items/{id} (Full Update)
    print_section(f"4. Testing PUT /api/items/{new_id} (Full Update)")
    update_payload = {
        "name": "E2E Verified & Updated (PUT)",
        "description": "Fully updated using the PUT method.",
        "completed": True
    }
    status, updated_item = make_request(f"/api/items/{new_id}", method="PUT", data=update_payload)
    if status == 200 and updated_item:
        if updated_item.get("name") == update_payload["name"] and updated_item.get("completed") is True:
            print_success(f"Task {new_id} fully updated (PUT)")
            print(f"     - New Name: '{updated_item.get('name')}'")
            print(f"     - New Completed: {updated_item.get('completed')}")
        else:
            print_failure("PUT data did not match payload", f"Response: {updated_item}")
            sys.exit(1)
    else:
        print_failure(f"PUT /api/items/{new_id} failed", f"Status: {status}, Response: {updated_item}")
        sys.exit(1)

    # 6. PATCH /api/items/{id} (Partial Update)
    print_section(f"5. Testing PATCH /api/items/{new_id} (Partial Update)")
    patch_payload = {
        "description": "Partially updated description via PATCH!"
    }
    status, patched_item = make_request(f"/api/items/{new_id}", method="PATCH", data=patch_payload)
    if status == 200 and patched_item:
        if patched_item.get("description") == patch_payload["description"] and patched_item.get("name") == update_payload["name"]:
            print_success(f"Task {new_id} partially updated (PATCH)")
            print(f"     - Updated Description: '{patched_item.get('description')}'")
            print(f"     - Maintained Name: '{patched_item.get('name')}'")
        else:
            print_failure("PATCH did not apply correctly or mutated other fields", f"Response: {patched_item}")
            sys.exit(1)
    else:
        print_failure(f"PATCH /api/items/{new_id} failed", f"Status: {status}, Response: {patched_item}")
        sys.exit(1)

    # 7. DELETE /api/items/{id} (Deletion)
    print_section(f"6. Testing DELETE /api/items/{new_id} (Deletion)")
    status, delete_resp = make_request(f"/api/items/{new_id}", method="DELETE")
    if status == 200 and delete_resp and "deleted_item" in delete_resp:
        print_success(f"Deleted task {new_id} successfully")
    else:
        print_failure(f"DELETE /api/items/{new_id} failed", f"Status: {status}, Response: {delete_resp}")
        sys.exit(1)

    # 8. GET /api/items/{id} after DELETE (Verify 404)
    print_section("7. Testing 404 behavior for deleted item")
    status, err_resp = make_request(f"/api/items/{new_id}")
    if status == 404:
        print_success("Verified that deleted item correctly returns 404 Not Found")
    else:
        print_failure("Retrieve after delete did not return 404", f"Status: {status}, Response: {err_resp}")
        sys.exit(1)

    print(f"\n{Colors.GREEN}{Colors.BOLD}*** ALL TESTS COMPLETED SUCCESSFULLY! CRUD INTEGRATION IS 100% CORRECT. ***{Colors.END}\n")

if __name__ == "__main__":
    run_tests()
