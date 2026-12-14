import urllib.request
import json
import sys

BASE_URL = "http://127.0.0.1:8000"

def test_endpoint(method, path, data=None, headers=None):
    if headers is None:
        headers = {}
    if data is not None:
        if isinstance(data, dict):
            req_data = json.dumps(data).encode("utf-8")
            headers["Content-Type"] = "application/json"
        else:
            req_data = data
    else:
        req_data = None
    
    url = f"{BASE_URL}{path}"
    req = urllib.request.Request(url, data=req_data, headers=headers, method=method)
    
    try:
        with urllib.request.urlopen(req, timeout=5) as response:
            status = response.status
            body = response.read().decode("utf-8")
            try:
                parsed = json.loads(body)
            except Exception:
                parsed = body
            return status, parsed
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            parsed = json.loads(body)
        except Exception:
            parsed = body
        return e.code, parsed
    except Exception as e:
        return 500, str(e)

def run_tests():
    print("=" * 60)
    print("             MedTrust AI Backend API Validator")
    print("=" * 60)
    
    tests = [
        ("GET", "/api/patients", None, "Patients DB Retrieval"),
        ("GET", "/api/appointments", None, "Appointments Retrieval"),
        ("GET", "/api/monitoring/drift", None, "Drift Monitoring Data"),
        ("GET", "/api/cloud/s3", None, "S3 Cloud Browser Storage"),
        ("GET", "/api/blockchain/ledger", None, "Blockchain Ledger Retrieval"),
        ("POST", "/api/auth/login", {"username": "doctor", "password": "password"}, "Auth Doctor Login"),
        ("POST", "/api/patients", {"name": "Test Patient", "age": 50, "gender": "Female", "blood_group": "B-", "history": "None"}, "Patient Creation"),
    ]
    
    all_passed = True
    for method, path, data, name in tests:
        print(f"[*] Testing {name} ({method} {path})...", end="")
        status, response = test_endpoint(method, path, data)
        if 200 <= status < 300:
            print(" \033[92m[PASSED]\033[0m")
        else:
            print(f" \033[91m[FAILED]\033[0m (Status: {status})")
            print(f"    Details: {response}")
            all_passed = False
            
    print("=" * 60)
    if all_passed:
        print("[SUCCESS] All core backend endpoints verified successfully!")
        sys.exit(0)
    else:
        print("[FAIL] Some backend endpoints did not respond as expected.")
        sys.exit(1)

if __name__ == "__main__":
    run_tests()
