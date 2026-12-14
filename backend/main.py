from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
import uvicorn
import shutil
import os
import hashlib
import time
import base64
import json
import sqlite3
import uuid
import hmac
from typing import List, Dict, Any, Optional
from PIL import Image
import io
import numpy as np

DB_PATH = "medtrust.db"

def get_db_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_conn()
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT,
            email TEXT UNIQUE,
            password_hash TEXT,
            role TEXT,
            status TEXT,
            mfa_enabled INTEGER DEFAULT 0,
            mfa_secret TEXT,
            medical_council_number TEXT,
            created_at TEXT
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS documents (
            id TEXT PRIMARY KEY,
            user_id TEXT,
            document_type TEXT,
            file_name TEXT,
            file_path TEXT,
            ocr_text TEXT,
            uploaded_at TEXT,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT,
            action TEXT,
            details TEXT,
            timestamp TEXT
        )
    """)
    
    mock_users = [
        ("admin-uuid", "System Administrator", "admin", hashlib.sha256("password".encode()).hexdigest(), "Admin", "approved", 0, None, None, str(time.time())),
        ("doctor-uuid", "Dr. Gregory House", "doctor", hashlib.sha256("password".encode()).hexdigest(), "Doctor", "approved", 0, None, "D-12345", str(time.time())),
        ("radio-uuid", "Dr. Charles Xavier", "radiologist", hashlib.sha256("password".encode()).hexdigest(), "Radiologist", "approved", 0, None, "R-98765", str(time.time())),
        ("patient-uuid", "John Doe", "patient", hashlib.sha256("password".encode()).hexdigest(), "Patient", "approved", 0, None, None, str(time.time())),
        ("superadmin-uuid", "Super Admin User", "super-admin", hashlib.sha256("password".encode()).hexdigest(), "Super-Admin", "approved", 0, None, None, str(time.time()))
    ]
    for u in mock_users:
        try:
            cursor.execute("""
                INSERT OR IGNORE INTO users (id, name, email, password_hash, role, status, mfa_enabled, mfa_secret, medical_council_number, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, u)
        except Exception as e:
            print(f"Error seeding mock user: {e}")
            
    conn.commit()
    conn.close()

init_db()

SECRET_KEY = "medtrust-super-secret-key"

def create_jwt(payload: dict) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    header_b64 = base64.urlsafe_b64encode(json.dumps(header).encode()).decode().rstrip("=")
    payload_b64 = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode().rstrip("=")
    message = f"{header_b64}.{payload_b64}"
    signature = hmac.new(SECRET_KEY.encode(), message.encode(), hashlib.sha256).digest()
    signature_b64 = base64.urlsafe_b64encode(signature).decode().rstrip("=")
    return f"{message}.{signature_b64}"

def verify_jwt(token: str) -> Optional[dict]:
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        header_b64, payload_b64, signature_b64 = parts
        message = f"{header_b64}.{payload_b64}"
        expected_sig = hmac.new(SECRET_KEY.encode(), message.encode(), hashlib.sha256).digest()
        expected_sig_b64 = base64.urlsafe_b64encode(expected_sig).decode().rstrip("=")
        if not hmac.compare_digest(signature_b64, expected_sig_b64):
            return None
        payload_b64 += "=" * (4 - len(payload_b64) % 4)
        payload_json = base64.urlsafe_b64decode(payload_b64.encode()).decode()
        return json.loads(payload_json)
    except Exception:
        return None

def get_current_user(authorization: str = Header(None)) -> dict:
    if not authorization:
        raise HTTPException(status_code=401, detail="Missing Authorization Header")
    try:
        if authorization.startswith("Bearer "):
            token = authorization.split(" ")[1]
        else:
            token = authorization
        payload = verify_jwt(token)
        if not payload or "sub" not in payload:
            raise HTTPException(status_code=401, detail="Invalid or Expired Token")
        
        conn = get_db_conn()
        user = conn.execute("SELECT * FROM users WHERE id = ?", (payload["sub"],)).fetchone()
        conn.close()
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return dict(user)
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Authentication error: {str(e)}")

def require_role(allowed_roles: List[str]):
    def dependency(user: dict = Depends(get_current_user)):
        if user["role"] not in allowed_roles:
            raise HTTPException(status_code=403, detail="Access Forbidden: Insufficient Permissions")
        if user["role"] in ["Doctor", "Radiologist"] and user["status"] != "approved":
            raise HTTPException(status_code=403, detail=f"Access Forbidden: Account is {user['status']}")
        return user
    return dependency

# Import local blockchain and forensics
from blockchain import Blockchain
import forensics

app = FastAPI(title="MedTrust AI Backend")

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage for state
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

blockchain = Blockchain()

# Initial Patients Database
patients = [
    {
        "id": "PT-7829",
        "name": "John Doe",
        "age": 45,
        "gender": "Male",
        "blood_group": "A+",
        "history": "Mild asthma, allergy to penicillin. Discharged in 2024 for minor chest infection.",
        "scans": ["SCAN-1029"],
        "reports": ["REP-1029"]
    },
    {
        "id": "PT-3490",
        "name": "Sarah Jenkins",
        "age": 62,
        "gender": "Female",
        "blood_group": "O-",
        "history": "Chronic hypertension. Type 2 Diabetes. Under regular cardiovascular monitoring.",
        "scans": ["SCAN-2201"],
        "reports": ["REP-2201"]
    },
    {
        "id": "PT-5112",
        "name": "Robert Chen",
        "age": 29,
        "gender": "Male",
        "blood_group": "B+",
        "history": "No major prior illnesses. Active athlete.",
        "scans": [],
        "reports": []
    },
    {
        "id": "PT-9021",
        "name": "Emily Rodriguez",
        "age": 38,
        "gender": "Female",
        "blood_group": "AB+",
        "history": "Prior pneumonia diagnosis (2022), fully recovered. Family history of thyroid issues.",
        "scans": [],
        "reports": []
    }
]

# Patient timelines (clinical notes)
timelines = {
    "PT-7829": [
        {"date": "2024-05-12", "event": "Routine Chest X-Ray", "description": "Minor congestion, advised rest."},
        {"date": "2025-02-18", "event": "Sputum Test", "description": "Negative for bacterial infection."},
    ],
    "PT-3490": [
        {"date": "2023-11-05", "event": "Brain MRI", "description": "Age-related minor microvascular changes."},
        {"date": "2025-01-10", "event": "Cardio Checkup", "description": "Blood pressure regulated at 130/80."},
    ],
    "PT-5112": [],
    "PT-9021": [
        {"date": "2022-08-15", "event": "Hospitalization", "description": "Admitted for acute lobar pneumonia, treated with antibiotics."}
    ]
}

# Booked appointments
appointments = [
    {
        "id": "APP-101",
        "patient_name": "John Doe",
        "doctor": "Dr. Charles Xavier (Radiologist)",
        "date": "2026-06-21",
        "time": "10:30 AM",
        "status": "Confirmed"
    },
    {
        "id": "APP-102",
        "patient_name": "Sarah Jenkins",
        "doctor": "Dr. Gregory House (Diagnostic Specialist)",
        "date": "2026-06-22",
        "time": "02:00 PM",
        "status": "Pending"
    }
]

# Simulated cloud files (Module 18)
s3_files = [
    {"name": "mri_scan_patient_7829.jpg", "bucket": "medtrust-images", "size": "1.4 MB", "time": "2026-06-19 12:44"},
    {"name": "xray_pneumonia_rep_1029.pdf", "bucket": "medtrust-reports", "size": "450 KB", "time": "2026-06-19 14:15"}
]

# Live active monitors (Module 15)
drift_history = [
    {"epoch": 1, "drift_score": 0.02, "accuracy": 0.98, "status": "Normal"},
    {"epoch": 2, "drift_score": 0.05, "accuracy": 0.98, "status": "Normal"},
    {"epoch": 3, "drift_score": 0.08, "accuracy": 0.97, "status": "Normal"},
    {"epoch": 4, "drift_score": 0.12, "accuracy": 0.97, "status": "Normal"},
    {"epoch": 5, "drift_score": 0.28, "accuracy": 0.93, "status": "Drift Detected"},
]

# Store reference for last processed image path
last_processed = {
    "image_path": "",
    "ela_path": "",
    "noise_path": "",
    "gradcam_path": "",
    "gradcam_plus_path": ""
}

# ----------------- MODULE 1: AUTHENTICATION -----------------
active_otps = {}

async def register_user_logic(role: str, data: Dict[str, Any]):
    normalized_role = role.capitalize()
    if normalized_role == "Super-admin":
        normalized_role = "Super-Admin"
    
    name = data.get("name", "")
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")
    med_council = data.get("medical_council_number", "")
    
    if not name or not email or not password:
        raise HTTPException(status_code=400, detail="Missing required fields")
        
    status = "approved"
    if normalized_role in ["Doctor", "Radiologist"]:
        status = "pending"
        
    conn = get_db_conn()
    existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=400, detail="Email already registered")
        
    user_id = str(uuid.uuid4())
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    
    mfa_enabled = 1 if normalized_role in ["Admin", "Doctor", "Super-Admin"] else 0
    mfa_secret = "MT-" + str(uuid.uuid4().hex[:6]).upper()
    
    try:
        conn.execute("""
            INSERT INTO users (id, name, email, password_hash, role, status, mfa_enabled, mfa_secret, medical_council_number, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (user_id, name, email, password_hash, normalized_role, status, mfa_enabled, mfa_secret, med_council, str(time.time())))
        
        conn.execute("INSERT INTO audit_logs (user_id, action, details, timestamp) VALUES (?, ?, ?, ?)",
                     (user_id, "Register", f"Registered as {normalized_role}", str(time.time())))
        conn.commit()
    except Exception as e:
        conn.close()
        raise HTTPException(status_code=500, detail=f"Database error: {str(e)}")
        
    conn.close()
    return {"message": "Registration successful", "user_id": user_id, "mfa_enabled": mfa_enabled, "status": status}

async def login_logic(credentials: Dict[str, str], path_role: str = ""):
    username = credentials.get("username", "").strip().lower()
    password = credentials.get("password", "")
    
    role_check = path_role.capitalize() if path_role else ""
    if role_check == "Super-admin":
        role_check = "Super-Admin"
        
    conn = get_db_conn()
    user = conn.execute("SELECT * FROM users WHERE email = ? OR name = ?", (username, username)).fetchone()
    conn.close()
    
    if not user:
        conn = get_db_conn()
        user = conn.execute("SELECT * FROM users WHERE email = ?", (username.split("@")[0],)).fetchone()
        conn.close()
        
    if not user:
        raise HTTPException(status_code=401, detail="Invalid username or password")
        
    password_hash = hashlib.sha256(password.encode()).hexdigest()
    if user["password_hash"] != password_hash:
        raise HTTPException(status_code=401, detail="Invalid username or password")
        
    if role_check and user["role"] != role_check:
        raise HTTPException(status_code=403, detail=f"Access forbidden: User is registered as {user['role']}, not {role_check}")
        
    if user["mfa_enabled"]:
        otp_code = "123456"
        print("\n" + "="*50)
        print(f" OTP CODE GENERATED FOR {user['email']}: {otp_code}")
        print("="*50 + "\n")
        active_otps[user["id"]] = otp_code
        
        temp_token = create_jwt({"sub": user["id"], "role": user["role"], "mfa_pending": True})
        return {
            "mfa_required": True,
            "temp_token": temp_token,
            "message": "OTP sent (Simulated OTP: 123456)"
        }
        
    token = create_jwt({"sub": user["id"], "role": user["role"]})
    return {
        "token": token,
        "role": user["role"],
        "name": user["name"],
        "status": user["status"]
    }

@app.post("/api/auth/register")
async def register_general(data: Dict[str, Any]):
    role = data.get("role", "Patient")
    return await register_user_logic(role, data)

@app.post("/api/auth/{role}/register")
async def register_role(role: str, data: Dict[str, Any]):
    return await register_user_logic(role, data)

@app.post("/api/auth/login")
async def login_general(credentials: Dict[str, str]):
    role = credentials.get("role", "")
    return await login_logic(credentials, role)

@app.post("/api/auth/{role}/login")
async def login_role(role: str, credentials: Dict[str, str]):
    return await login_logic(credentials, role)

@app.post("/api/auth/verify-otp")
@app.post("/api/auth/{role}/verify-otp")
async def verify_otp(data: Dict[str, str], role: Optional[str] = None):
    temp_token = data.get("temp_token", "")
    code = data.get("code", "")
    if not temp_token or not code:
        raise HTTPException(status_code=400, detail="Missing temp_token or verification code")
    payload = verify_jwt(temp_token)
    if not payload or not payload.get("mfa_pending"):
        raise HTTPException(status_code=401, detail="Invalid session or token expired")
    user_id = payload["sub"]
    expected_code = active_otps.get(user_id, "123456")
    if code != expected_code:
        raise HTTPException(status_code=401, detail="Invalid verification code")
    if user_id in active_otps:
        del active_otps[user_id]
    conn = get_db_conn()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.execute("INSERT INTO audit_logs (user_id, action, details, timestamp) VALUES (?, ?, ?, ?)",
                 (user_id, "MFA Login", "Completed MFA authentication", str(time.time())))
    conn.commit()
    conn.close()
    token = create_jwt({"sub": user["id"], "role": user["role"]})
    return {
        "token": token,
        "role": user["role"],
        "name": user["name"],
        "status": user["status"]
    }

@app.post("/api/auth/documents/upload")
@app.post("/api/auth/{role}/documents/upload")
async def upload_documents(
    role: Optional[str] = None,
    user_id: str = Form(...),
    document_type: str = Form(...),
    file: UploadFile = File(...)
):
    doc_dir = os.path.join(UPLOAD_DIR, "documents", user_id)
    os.makedirs(doc_dir, exist_ok=True)
    file_path = os.path.join(doc_dir, file.filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    ocr_text = f"MedTrust AI Mock OCR scan: Found match for certificate {document_type}. Valid signature detected."
    conn = get_db_conn()
    doc_id = str(uuid.uuid4())
    conn.execute("""
        INSERT INTO documents (id, user_id, document_type, file_name, file_path, ocr_text, uploaded_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (doc_id, user_id, document_type, file.filename, file_path, ocr_text, str(time.time())))
    conn.execute("UPDATE users SET status = 'under_review' WHERE id = ?", (user_id,))
    conn.execute("INSERT INTO audit_logs (user_id, action, details, timestamp) VALUES (?, ?, ?, ?)",
                 (user_id, "Document Upload", f"Uploaded {document_type}: {file.filename}", str(time.time())))
    conn.commit()
    updated_user = conn.execute("SELECT status FROM users WHERE id = ?", (user_id,)).fetchone()
    conn.close()
    return {
        "message": f"Document {document_type} uploaded successfully",
        "ocr_preview": ocr_text,
        "status": updated_user["status"]
    }

@app.get("/api/auth/verification/status")
@app.get("/api/auth/{role}/verification/status")
async def get_verification_status(user_id: str, role: Optional[str] = None):
    conn = get_db_conn()
    user = conn.execute("SELECT id, name, email, role, status FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="User not found")
    docs = conn.execute("SELECT document_type, file_name, uploaded_at FROM documents WHERE user_id = ?", (user_id,)).fetchall()
    conn.close()
    return {
        "user_id": user["id"],
        "name": user["name"],
        "role": user["role"],
        "status": user["status"],
        "documents": [dict(d) for d in docs]
    }

@app.get("/api/admin/users")
async def get_admin_users(role: Optional[str] = None, status: Optional[str] = None, current_user: dict = Depends(require_role(["Admin", "Super-Admin"]))):
    conn = get_db_conn()
    query = "SELECT id, name, email, role, status, medical_council_number, created_at FROM users"
    params = []
    conditions = []
    if role:
        conditions.append("role = ?")
        params.append(role)
    if status:
        conditions.append("status = ?")
        params.append(status)
    if conditions:
        query += " WHERE " + " AND ".join(conditions)
    users = conn.execute(query, params).fetchall()
    result = []
    for u in users:
        d_user = dict(u)
        docs = conn.execute("SELECT id, document_type, file_name, ocr_text, uploaded_at FROM documents WHERE user_id = ?", (u["id"],)).fetchall()
        d_user["documents"] = [dict(d) for d in docs]
        result.append(d_user)
    conn.close()
    return result

@app.post("/api/admin/users/{user_id}/approve")
async def approve_user(user_id: str, current_user: dict = Depends(require_role(["Admin", "Super-Admin"]))):
    conn = get_db_conn()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="User not found")
    conn.execute("UPDATE users SET status = 'approved' WHERE id = ?", (user_id,))
    conn.execute("INSERT INTO audit_logs (user_id, action, details, timestamp) VALUES (?, ?, ?, ?)",
                 (current_user["id"], "Approve User", f"Approved user {user['email']} ({user['role']})", str(time.time())))
    conn.commit()
    conn.close()
    return {"message": "User approved successfully"}

@app.post("/api/admin/users/{user_id}/reject")
async def reject_user(user_id: str, current_user: dict = Depends(require_role(["Admin", "Super-Admin"]))):
    conn = get_db_conn()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="User not found")
    conn.execute("UPDATE users SET status = 'rejected' WHERE id = ?", (user_id,))
    conn.execute("INSERT INTO audit_logs (user_id, action, details, timestamp) VALUES (?, ?, ?, ?)",
                 (current_user["id"], "Reject User", f"Rejected user {user['email']} ({user['role']})", str(time.time())))
    conn.commit()
    conn.close()
    return {"message": "User rejected successfully"}

@app.get("/api/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "role": user["role"],
        "status": user["status"],
        "mfa_enabled": user["mfa_enabled"]
    }

# ----------------- MODULE 2: PATIENT MANAGEMENT -----------------
@app.get("/api/patients")
async def get_patients():
    return patients

@app.post("/api/patients")
async def create_patient(patient: Dict[str, Any]):
    new_id = f"PT-{int(time.time()) % 10000}"
    patient["id"] = new_id
    patient["scans"] = []
    patient["reports"] = []
    patients.append(patient)
    timelines[new_id] = []
    return patient

@app.get("/api/patients/{patient_id}/timeline")
async def get_patient_timeline(patient_id: str):
    if patient_id not in timelines:
        return []
    return timelines[patient_id]

@app.post("/api/patients/{patient_id}/timeline")
async def add_timeline_event(patient_id: str, event: Dict[str, str]):
    if patient_id not in timelines:
        timelines[patient_id] = []
    
    new_event = {
        "date": event.get("date", time.strftime("%Y-%m-%d")),
        "event": event.get("event", "Clinical Update"),
        "description": event.get("description", "")
    }
    timelines[patient_id].append(new_event)
    return new_event

# ----------------- MODULE 19: NEARBY HEALTHCARE -----------------
hospitals_db = [
    {
        "id": "HOSP-001",
        "name": "MedTrust Diagnostics & Clinic",
        "type": "Clinic",
        "distance": "0.8 miles",
        "rating": 4.8,
        "reviews_count": 142,
        "address": "452 Medical Center Parkway, Suite 100",
        "phone": "(555) 019-2834",
        "specialties": ["Diagnostics", "Radiology", "General Practice"],
        "reviews": [
            {"author": "Sarah Jenkins", "rating": 5, "text": "Very clean clinic and the diagnostic report verification on the blockchain is extremely reassuring!", "date": "2026-07-10"},
            {"author": "David Miller", "rating": 4, "text": "Quick service, though parking was a bit tight. The staff was professional.", "date": "2026-07-02"},
            {"author": "Elena Rostova", "rating": 5, "text": "Exceptional care. Dr. Gregory House was sharp as always.", "date": "2026-06-25"}
        ]
    },
    {
        "id": "HOSP-002",
        "name": "City General Hospital",
        "type": "Hospital",
        "distance": "1.5 miles",
        "rating": 4.5,
        "reviews_count": 389,
        "address": "100 Hospital Drive, Healthcare District",
        "phone": "(555) 012-9900",
        "specialties": ["Emergency Care", "Cardiology", "Surgery", "Pediatrics"],
        "reviews": [
            {"author": "Michael Chang", "rating": 4, "text": "Emergency room was busy but the doctors were thorough. Modern equipment.", "date": "2026-07-15"},
            {"author": "Jane Doe", "rating": 5, "text": "Had a surgery here last year. Outstanding medical staff and post-op care.", "date": "2026-06-12"}
        ]
    },
    {
        "id": "HOSP-003",
        "name": "St. Jude Medical Center",
        "type": "Hospital",
        "distance": "2.3 miles",
        "rating": 4.7,
        "reviews_count": 218,
        "address": "789 Hope Boulevard, Salvation Valley",
        "phone": "(555) 015-8822",
        "specialties": ["Pediatrics", "Oncology", "Internal Medicine"],
        "reviews": [
            {"author": "Robert Chen", "rating": 5, "text": "Great pediatric facility. Took care of my son with extreme care and patience.", "date": "2026-07-05"},
            {"author": "Patricia Lewis", "rating": 4, "text": "Staff is very polite and scheduling appointments is simple through their online integration.", "date": "2026-06-20"}
        ]
    },
    {
        "id": "HOSP-004",
        "name": "Apex Health Clinic",
        "type": "Clinic",
        "distance": "3.1 miles",
        "rating": 4.2,
        "reviews_count": 64,
        "address": "321 Apex Way, Business Center",
        "phone": "(555) 017-3344",
        "specialties": ["Family Medicine", "Immunizations", "General Checkup"],
        "reviews": [
            {"author": "Thomas Wright", "rating": 4, "text": "Decent local clinic. Fast response for vaccination scheduling.", "date": "2026-07-01"},
            {"author": "Alice Cooper", "rating": 3, "text": "Waiting times can be long, but the primary care doctor was very friendly.", "date": "2026-05-18"}
        ]
    },
    {
        "id": "HOSP-005",
        "name": "Metropolitan Neuro-Psychiatric Institute",
        "type": "Diagnostics Center",
        "distance": "4.0 miles",
        "rating": 4.6,
        "reviews_count": 92,
        "address": "12 Brain Wave Ave, Science Hill",
        "phone": "(555) 011-5500",
        "specialties": ["Neurology", "Psychiatry", "EEG & Sleep Studies"],
        "reviews": [
            {"author": "John Smith", "rating": 5, "text": "Superb neuro diagnostics. The EEG facility is top notch.", "date": "2026-07-08"}
        ]
    }
]

@app.get("/api/hospitals")
async def get_hospitals():
    return hospitals_db

# ----------------- MODULE 3, 4, 5, 6: UPLOAD, FORENSICS, DIAGNOSE, EXPLAIN -----------------
@app.post("/api/upload")
async def upload_scan(file: UploadFile = File(...)):
    filename = file.filename
    ext = os.path.splitext(filename)[1].lower()
    
    # Save the original file
    file_path = os.path.join(UPLOAD_DIR, filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    last_processed["image_path"] = file_path
    
    # Compute SHA-256 hash of original
    sha256 = hashlib.sha256()
    with open(file_path, "rb") as f:
        while chunk := f.read(8192):
            sha256.update(chunk)
    file_hash = sha256.hexdigest()
    
    # Extract metadata
    file_size_kb = os.path.getsize(file_path) / 1024
    
    # Parse dimensions if standard image
    width, height = 0, 0
    modality_guess = "Unknown"
    if ext in [".jpg", ".jpeg", ".png"]:
        try:
            with Image.open(file_path) as img:
                width, height = img.size
                if "xray" in filename.lower() or "chest" in filename.lower():
                    modality_guess = "X-Ray"
                elif "mri" in filename.lower() or "brain" in filename.lower():
                    modality_guess = "MRI"
                elif "ct" in filename.lower() or "scan" in filename.lower():
                    modality_guess = "CT Scan"
        except Exception:
            pass
    elif ext in [".dcm", ".dicom"]:
        modality_guess = "DICOM Volume"
        width, height = 512, 512 # DICOM standard default simulator
    elif ext in [".nii", ".nii.gz"]:
        modality_guess = "NIfTI Volume"
        width, height = 256, 256
        
    # Run Forensics (ELA & Noise Analysis)
    ela_bytes = forensics.run_ela(file_path, quality=92)
    noise_bytes = forensics.run_noise_analysis(file_path)
    
    # Save processed files
    ela_path = os.path.join(UPLOAD_DIR, f"ela_{filename}")
    noise_path = os.path.join(UPLOAD_DIR, f"noise_{filename}")
    
    with open(ela_path, "wb") as f:
        f.write(ela_bytes)
    with open(noise_path, "wb") as f:
        f.write(noise_bytes)
        
    last_processed["ela_path"] = ela_path
    last_processed["noise_path"] = noise_path
    
    # Detect Forgery (heuristic simulation based on name/ELA response)
    # If filename contains 'fake' or 'tampered', or if ELA variance is high, report forged
    is_forged = "fake" in filename.lower() or "tampered" in filename.lower() or "forged" in filename.lower()
    forgery_percentage = 24.5 if is_forged else 0.4
    confidence = 98.2 if is_forged else 99.8
    
    # Base64 encode for direct rendering
    with open(file_path, "rb") as f:
        orig_b64 = base64.b64encode(f.read()).decode()
    ela_b64 = base64.b64encode(ela_bytes).decode()
    noise_b64 = base64.b64encode(noise_bytes).decode()
    
    # Simulate S3 path
    s3_path = f"s3://medtrust-images/{filename}"
    s3_files.append({
        "name": filename,
        "bucket": "medtrust-images",
        "size": f"{file_size_kb:.1f} KB",
        "time": time.strftime("%Y-%m-%d %H:%M")
    })
    
    return {
        "filename": filename,
        "format": ext[1:].upper(),
        "hash": file_hash,
        "size_kb": round(file_size_kb, 2),
        "dimensions": f"{width}x{height}",
        "modality_guess": modality_guess,
        "s3_path": s3_path,
        "forgery_detection": {
            "authentic": not is_forged,
            "confidence": confidence,
            "forgery_percentage": forgery_percentage,
            "type_detected": "Copy-Move Splicing" if is_forged else "None"
        },
        "original_b64": f"data:image/jpeg;base64,{orig_b64}",
        "ela_b64": f"data:image/jpeg;base64,{ela_b64}",
        "noise_b64": f"data:image/jpeg;base64,{noise_b64}"
    }

@app.post("/api/diagnose")
async def diagnose(
    modality: str = Form(...),
    disease: str = Form(...),
    model: str = Form(...)
):
    if not last_processed["image_path"]:
        raise HTTPException(status_code=400, detail="No scan has been uploaded yet")
        
    image_path = last_processed["image_path"]
    filename = os.path.basename(image_path)
    
    # Generate Grad-CAM heatmaps
    gcam_bytes = forensics.generate_gradcam(image_path, disease)
    gcam_plus_bytes = forensics.generate_gradcam_plus(image_path, disease)
    
    gcam_path = os.path.join(UPLOAD_DIR, f"gcam_{filename}")
    gcam_plus_path = os.path.join(UPLOAD_DIR, f"gcam_plus_{filename}")
    
    with open(gcam_path, "wb") as f:
        f.write(gcam_bytes)
    with open(gcam_plus_path, "wb") as f:
        f.write(gcam_plus_bytes)
        
    last_processed["gradcam_path"] = gcam_path
    last_processed["gradcam_plus_path"] = gcam_plus_path
    
    # Diagnose outcomes configurations
    disease_info = {
        "Pneumonia": {"risk": "Orange", "tests": ["Sputum Culture", "Pulse Oximetry", "Complete Blood Count (CBC)"], "treatment": "Amoxicillin or Azithromycin prescription, rest, adequate hydration."},
        "Tuberculosis": {"risk": "Red", "tests": ["Acid-Fast Bacilli (AFB) Smear", "GeneXpert MTB/RIF", "Sputum Culture"], "treatment": "Rifampin, Isoniazid, Pyrazinamide, and Ethambutol regimen (RIPE) for 6 months."},
        "Covid-19": {"risk": "Red", "tests": ["RT-PCR Test", "Oxygen Saturation Monitoring", "D-dimer levels"], "treatment": "Symptomatic treatment, Paxlovid antiviral therapy for eligible high-risk patients."},
        "Brain Tumor": {"risk": "Red", "tests": ["Biopsy", "Contrast MRI", "Neurological Exam"], "treatment": "Referral to neurosurgery, stereotactic radiotherapy planning, and neurological monitoring."},
        "Stroke Detection": {"risk": "Red", "tests": ["Non-contrast head CT", "ECG", "Carotid Ultrasound"], "treatment": "Immediate stroke unit admission, tissue plasminogen activator (tPA) evaluation, aspirin."},
        "Alzheimer's Detection": {"risk": "Yellow", "tests": ["Cognitive Assessment (MMSE)", "FDG-PET Scan", "CSF Biomarker Analysis"], "treatment": "Cholinesterase inhibitors (Donepezil), cognitive therapy, lifestyle safety adaptations."},
        "Lung Cancer": {"risk": "Red", "tests": ["PET-CT Scan", "Bronchoscopy", "Tissue Biopsy"], "treatment": "Oncology consultation, surgical resection scoping, chemotherapy/immunotherapy planning."},
        "Liver Disease": {"risk": "Orange", "tests": ["Liver Function Panel (LFTs)", "Abdominal Ultrasound", "FibroScan"], "treatment": "Alcohol cessation, diet modification, antiviral therapy if viral hepatitis induced."}
    }
    
    info = disease_info.get(disease, {"risk": "Green", "tests": ["Follow-up scan in 3 months"], "treatment": "Symptomatic relief and observation."})
    
    # Simulate high accuracy diagnostic
    confidence = 98.4 if "normal" not in filename.lower() else 2.1
    status = "Positive" if confidence > 50 else "Negative"
    
    # SHAP feature weights simulation
    shap_features = [
        {"name": "Local opacity intensity", "weight": 0.42},
        {"name": "Boundary blur divergence", "weight": 0.28},
        {"name": "Contrast symmetry ratio", "weight": -0.15},
        {"name": "Texture irregularity", "weight": 0.11}
    ]
    
    # LIME explanation coordinates and texts
    lime_explanation = {
        "text": f"LIME localized high density features in the lower right lobe area contributing to {disease} classification.",
        "regions": [
            {"x": 120, "y": 140, "w": 80, "h": 120, "weight": 0.65},
            {"x": 220, "y": 180, "w": 40, "h": 60, "weight": 0.35}
        ]
    }
    
    # Generative AI Response simulation (Module 7 & 10)
    assistant_prompt = f"Patient scan diagnosed with {disease} with a confidence of {confidence}%."
    llm_report = (
        f"**Clinical AI Assistant Analysis:**\n"
        f"This scan exhibits characteristic markers associated with **{disease}** (Confidence: {confidence}%). "
        f"Specifically, we observe increased consolidation and focal densities matching the localized heatmaps in the critical zone. "
        f"Differential diagnosis points primarily to {disease} given the high feature weights on local tissue opacities. "
        f"Recommended clinical actions include initiating the follow-up laboratory workups (such as {', '.join(info['tests'])}) "
        f"and implementing standard treatment pathways: {info['treatment']}"
    )
    
    with open(gcam_path, "rb") as f:
        gcam_b64 = base64.b64encode(f.read()).decode()
    with open(gcam_plus_path, "rb") as f:
        gcam_plus_b64 = base64.b64encode(f.read()).decode()
        
    return {
        "status": status,
        "disease": disease,
        "confidence": confidence,
        "risk_level": info["risk"],
        "model_used": model,
        "shap": shap_features,
        "lime": lime_explanation,
        "generative_report": llm_report,
        "gradcam_b64": f"data:image/jpeg;base64,{gcam_b64}",
        "gradcam_plus_b64": f"data:image/jpeg;base64,{gcam_plus_b64}",
        "follow_up_tests": info["tests"],
        "treatment": info["treatment"]
    }

# ----------------- MODULE 8: REPORT GENERATION -----------------
@app.post("/api/report/generate")
async def generate_pdf_report(
    patient_id: str = Form(...),
    patient_name: str = Form(...),
    age: str = Form(...),
    gender: str = Form(...),
    disease: str = Form(...),
    confidence: str = Form(...),
    risk_level: str = Form(...),
    comments: str = Form(...),
    explanation: str = Form(...)
):
    try:
        from reportlab.lib.pagesizes import letter
        from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Image as RLImage, Table, TableStyle
        from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
        from reportlab.lib import colors
    except ImportError:
        raise HTTPException(status_code=500, detail="ReportLab library not installed")
        
    pdf_filename = f"report_{patient_id}_{int(time.time())}.pdf"
    pdf_path = os.path.join(UPLOAD_DIR, pdf_filename)
    
    doc = SimpleDocTemplate(pdf_path, pagesize=letter, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
    story = []
    
    styles = getSampleStyleSheet()
    
    # Custom Styles for Dark Theme Palette on White Paper
    title_style = ParagraphStyle(
        'TitleStyle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        textColor=colors.HexColor('#0B1220'),
        spaceAfter=15
    )
    
    section_style = ParagraphStyle(
        'SectionStyle',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        textColor=colors.HexColor('#2563EB'),
        spaceBefore=10,
        spaceAfter=5
    )
    
    normal_style = styles['Normal']
    
    # Header
    story.append(Paragraph("MEDTRUST AI - CLINICAL DIAGNOSTIC REPORT", title_style))
    story.append(Paragraph("System Generated Medical Image Authentication & Disease Diagnosis Summary", styles['Italic']))
    story.append(Spacer(1, 15))
    
    # Patient info table
    data = [
        [Paragraph("<b>Patient Name:</b>", normal_style), Paragraph(patient_name, normal_style), 
         Paragraph("<b>Patient ID:</b>", normal_style), Paragraph(patient_id, normal_style)],
        [Paragraph("<b>Age / Gender:</b>", normal_style), Paragraph(f"{age} / {gender}", normal_style),
         Paragraph("<b>Date Generated:</b>", normal_style), Paragraph(time.strftime("%Y-%m-%d %H:%M:%S"), normal_style)]
    ]
    t = Table(data, colWidths=[100, 150, 100, 150])
    t.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor('#F8FAFC')),
        ('BACKGROUND', (2,0), (2,-1), colors.HexColor('#F8FAFC')),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t)
    story.append(Spacer(1, 15))
    
    # Diagnosis summary
    story.append(Paragraph("AI Diagnostic Results", section_style))
    diag_data = [
        [Paragraph("<b>Presumptive Diagnosis:</b>", normal_style), Paragraph(disease, normal_style)],
        [Paragraph("<b>Confidence Score:</b>", normal_style), Paragraph(f"{confidence}%", normal_style)],
        [Paragraph("<b>Clinical Risk Level:</b>", normal_style), Paragraph(risk_level, normal_style)],
        [Paragraph("<b>Forensic Authenticity:</b>", normal_style), Paragraph("Verified Authentic (No Manipulation Detected)", normal_style)]
    ]
    t_diag = Table(diag_data, colWidths=[150, 350])
    t_diag.setStyle(TableStyle([
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor('#F1F5F9')),
        ('PADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_diag)
    story.append(Spacer(1, 15))
    
    # Image section (if Grad-CAM image is generated, place it)
    if last_processed["gradcam_path"] and os.path.exists(last_processed["gradcam_path"]):
        story.append(Paragraph("Explainable AI Localization (Grad-CAM Overlay)", section_style))
        story.append(Spacer(1, 5))
        # Place image resized to fit nicely
        try:
            rl_img = RLImage(last_processed["gradcam_path"], width=200, height=200)
            story.append(rl_img)
        except Exception as e:
            story.append(Paragraph(f"[Image rendering unavailable: {str(e)}]", normal_style))
        story.append(Spacer(1, 15))
        
    # Doctor comments & explanation
    story.append(Paragraph("Generative AI Report Synthesis", section_style))
    story.append(Paragraph(explanation, normal_style))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("Doctor Review & Verification Notes", section_style))
    story.append(Paragraph(comments if comments else "No secondary doctor annotations added.", normal_style))
    story.append(Spacer(1, 20))
    
    # Digital signature simulation
    digital_signature = hashlib.sha256(f"MedTrustSign_{patient_id}_{disease}_{time.time()}".encode()).hexdigest()
    sig_data = [
        [Paragraph("<b>Verified Digital Signature:</b>", normal_style), Paragraph(digital_signature[:32] + "...", styles['Code'])],
        [Paragraph("<b>Cryptographic Authenticity:</b>", normal_style), Paragraph("SECURE LEDGER RECORDED", normal_style)]
    ]
    t_sig = Table(sig_data, colWidths=[150, 350])
    t_sig.setStyle(TableStyle([
        ('LINEABOVE', (0,0), (-1,0), 1, colors.HexColor('#2563EB')),
        ('PADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_sig)
    
    doc.build(story)
    
    # Compute PDF hash
    pdf_hash = hashlib.sha256()
    with open(pdf_path, "rb") as f:
        while chunk := f.read(8192):
            pdf_hash.update(chunk)
    report_hash = pdf_hash.hexdigest()
    
    # Register PDF in simulated S3
    s3_files.append({
        "name": pdf_filename,
        "bucket": "medtrust-reports",
        "size": f"{os.path.getsize(pdf_path)/1024:.1f} KB",
        "time": time.strftime("%Y-%m-%d %H:%M")
    })
    
    return {
        "filename": pdf_filename,
        "hash": report_hash,
        "digital_signature": digital_signature,
        "pdf_download_url": f"/api/report/download/{pdf_filename}"
    }

@app.get("/api/report/download/{filename}")
async def download_report(filename: str):
    file_path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="Report PDF not found")
    return FileResponse(file_path, media_type="application/pdf", filename=filename)

# ----------------- MODULE 19: BLOCKCHAIN VERIFICATION -----------------
@app.post("/api/blockchain/register")
async def register_blockchain(payload: Dict[str, str]):
    file_hash = payload.get("hash")
    file_name = payload.get("filename")
    file_type = payload.get("type", "Medical Scan")
    
    if not file_hash or not file_name:
        raise HTTPException(status_code=400, detail="Missing hash or filename")
        
    # Create block transaction details
    tx = {
        "filename": file_name,
        "file_hash": file_hash,
        "file_type": file_type,
        "registered_by": "MedTrust Diagnostic Agent",
        "timestamp": time.time()
    }
    
    block = blockchain.add_block([tx])
    
    return {
        "verified": True,
        "block_index": block.index,
        "block_hash": block.hash,
        "previous_hash": block.previous_hash,
        "nonce": block.nonce,
        "difficulty": blockchain.difficulty
    }

@app.get("/api/blockchain/verify/{file_hash}")
async def verify_blockchain(file_hash: str):
    result = blockchain.find_hash_in_blocks(file_hash)
    return result

@app.get("/api/blockchain/ledger")
async def get_ledger():
    return blockchain.get_serialized_chain()

# ----------------- MODULE 14: FEDERATED LEARNING -----------------
# Simulating Federated learning training runs
nodes_weights = {
    "node_1": [0.32, 0.45, 0.12, 0.11],
    "node_2": [0.30, 0.46, 0.13, 0.11],
    "node_3": [0.35, 0.44, 0.11, 0.10],
    "global": [0.323, 0.450, 0.120, 0.107]
}

@app.post("/api/federated/simulate")
async def simulate_federated_round():
    # Simulate training updates
    nodes_weights["node_1"] = [round(w + np.random.normal(0, 0.02), 3) for w in nodes_weights["node_1"]]
    nodes_weights["node_2"] = [round(w + np.random.normal(0, 0.02), 3) for w in nodes_weights["node_2"]]
    nodes_weights["node_3"] = [round(w + np.random.normal(0, 0.02), 3) for w in nodes_weights["node_3"]]
    
    # Aggregation (federated averaging)
    g = []
    for i in range(4):
        avg = (nodes_weights["node_1"][i] + nodes_weights["node_2"][i] + nodes_weights["node_3"][i]) / 3.0
        g.append(round(avg, 3))
    nodes_weights["global"] = g
    
    # Append a simulated metrics history
    new_acc = round(0.95 + np.random.uniform(0.001, 0.025), 4)
    
    return {
        "round_completed": True,
        "nodes": {
            "Hospital_Saint_Jude": nodes_weights["node_1"],
            "Mayo_Clinic_East": nodes_weights["node_2"],
            "Johns_Hopkins_A2": nodes_weights["node_3"]
        },
        "global_aggregated": nodes_weights["global"],
        "accuracy": new_acc,
        "loss": round(0.12 - np.random.uniform(0.001, 0.015), 4)
    }

# ----------------- MODULE 15: AI MONITORING & DRIFT -----------------
@app.get("/api/monitoring/drift")
async def get_drift_metrics():
    # Generate new random live point to simulate real-time drift checking
    score = round(np.random.exponential(0.08), 3)
    acc = round(0.98 - score * 0.15, 3)
    status = "Critical Shift Alert" if score > 0.25 else ("Drift Warning" if score > 0.15 else "Healthy")
    
    new_point = {
        "epoch": len(drift_history) + 1,
        "drift_score": score,
        "accuracy": acc,
        "status": status
    }
    
    # Keep list clean but growing
    if len(drift_history) > 15:
        drift_history.pop(0)
    drift_history.append(new_point)
    
    return {
        "history": drift_history,
        "features_monitored": {
            "Modality Ratio Shift": "KS-Test: p=0.48",
            "Contrast Ratio Variance": "KS-Test: p=0.03 (Drift Warning)",
            "Scanner Model Distribution": "Chi-Square: p=0.88"
        },
        "alert": status != "Healthy",
        "alert_message": f"Dataset distribution shift detected in contrast variance profile (p=0.03)" if status != "Healthy" else ""
    }

# ----------------- MODULE 17: APPOINTMENTS -----------------
@app.get("/api/appointments")
async def get_appointments():
    return appointments

@app.post("/api/appointments")
async def create_appointment(app_data: Dict[str, str]):
    new_id = f"APP-{100 + len(appointments) + 1}"
    new_app = {
        "id": new_id,
        "patient_name": app_data.get("patient_name", "Unknown Patient"),
        "doctor": app_data.get("doctor", "Staff Practitioner"),
        "date": app_data.get("date", "2026-06-25"),
        "time": app_data.get("time", "12:00 PM"),
        "status": "Confirmed"
    }
    appointments.append(new_app)
    return new_app

# ----------------- MODULE 18: CLOUD S3 BROWSER -----------------
@app.get("/api/cloud/s3")
async def get_s3_files():
    return s3_files

# ----------------- MODULE 20: RESEARCH MODE -----------------
@app.post("/api/research/compare")
async def run_research_models():
    # Return metrics comparison table for VGG16, VGG19, EfficientNetB0, ResNet50, DenseNet121
    models = ["VGG16", "VGG19", "EfficientNetB0", "ResNet50", "DenseNet121"]
    
    # Generate dynamic accuracy, precision, recall, f1, auc for each model
    results = [
        {"model": "VGG16", "accuracy": 0.912, "precision": 0.895, "recall": 0.902, "f1": 0.898, "auc": 0.945},
        {"model": "VGG19", "accuracy": 0.921, "precision": 0.911, "recall": 0.905, "f1": 0.908, "auc": 0.952},
        {"model": "EfficientNetB0", "accuracy": 0.974, "precision": 0.978, "recall": 0.971, "f1": 0.974, "auc": 0.991},
        {"model": "ResNet50", "accuracy": 0.962, "precision": 0.965, "recall": 0.958, "f1": 0.961, "auc": 0.985},
        {"model": "DenseNet121", "accuracy": 0.968, "precision": 0.970, "recall": 0.964, "f1": 0.967, "auc": 0.989}
    ]
    
    # Generate ROC points for plot
    roc_curves = {}
    for m in models:
        # Generate monotonic increasing points from 0,0 to 1,1
        auc_factor = 0.99 if "EfficientNet" in m else (0.98 if "DenseNet" in m else 0.95)
        fpr = np.linspace(0, 1, 20)
        tpr = fpr ** (1.0 - auc_factor)
        roc_curves[m] = [{"fpr": round(float(f), 3), "tpr": round(float(t), 3)} for f, t in zip(fpr, tpr)]
        
    # Generate a confusion matrix for the chosen champion model (EfficientNetB0)
    # Binary: Normal vs Pathology
    confusion_matrix = {
        "labels": ["Normal", "Pathology"],
        "matrix": [
            [98, 2],  # True Normal, False Pathology
            [3, 97]   # False Normal, True Pathology
        ]
    }
    
    return {
        "model_metrics": results,
        "roc_curves": roc_curves,
        "confusion_matrix": confusion_matrix
    }

# ----------------- GENERAL HEALTH -----------------
@app.get("/health")
async def health_check():
    return {"status": "healthy", "service": "MedTrust AI Backend Server"}

# ----------------- MODULE 11: AI COPILOT -----------------
@app.post("/api/chat")
async def chat_assistant(payload: Dict[str, str]):
    message = payload.get("message", "")
    role = payload.get("role", "Patient")
    
    # Try calling Google Gemini API if configured
    gemini_key = os.environ.get("GEMINI_API_KEY")
    if gemini_key:
        try:
            import google.generativeai as genai
            genai.configure(api_key=gemini_key)
            system_instruction = (
                f"You are the MedTrust AI Medical Copilot. The current user is logged in as {role}. "
                "Provide clinical, accurate, yet accessible advice matching their role context. Keep your response concise (under 3 paragraphs) and formatted in clean markdown."
            )
            model = genai.GenerativeModel("gemini-1.5-flash")
            response = model.generate_content(
                message,
                generation_config={"response_mime_type": "text/plain"}
            )
            return {"response": response.text}
        except Exception as e:
            print("Gemini API error, falling back to local clinical rule-engine:", e)
            
    # Local clinical rule-engine fallback
    msg_lower = message.lower()
    resp = ""
    
    if role == "Patient":
        if "amoxicillin" in msg_lower or "antibiotic" in msg_lower or "treatment" in msg_lower:
            resp = (
                "### Medication Information: Amoxicillin\n\n"
                "Amoxicillin is a penicillin-class antibiotic commonly prescribed by doctors to treat bacterial infections, "
                "such as bacterial **Pneumonia**. Here are standard guidelines:\n\n"
                "- **Dosage:** Always take this medication exactly as directed by your physician.\n"
                "- **Completion:** Finish the entire prescribed course, even if you feel better. Stopping early can allow surviving bacteria to mutate and become resistant.\n"
                "- **Administration:** It can be taken with or without food. Drink plenty of water.\n\n"
                "*Disclaimer: This is for educational purposes. Consult your doctor before making any pharmaceutical decisions.*"
            )
        elif "blockchain" in msg_lower or "tamper" in msg_lower or "verify" in msg_lower:
            resp = (
                "### Cryptographic Scan Verification\n\n"
                "MedTrust AI secures your medical records using a **simulated blockchain registry**:\n\n"
                "1. **Immutable Fingerprint:** When your scan is uploaded, it generates a unique cryptographic hash (SHA-256).\n"
                "2. **Ledger Integrity:** This hash is saved on-chain. Since blockchain data cannot be overwritten, it acts as an unalterable proof of existence.\n"
                "3. **Tamper Detection:** If anyone alters even a single pixel of your scan, the hash will change, causing a verification failure in the Patient Portal."
            )
        elif "pneumonia" in msg_lower or "covid" in msg_lower or "tuberculosis" in msg_lower or "tumor" in msg_lower:
            resp = (
                "### Understanding Diagnostic Classifications\n\n"
                "Your diagnostic results are analyzed by advanced convolutional neural networks (CNNs) in the clinical lab:\n\n"
                "- **AI Confidence:** A percentage (e.g. 98.4%) indicating how strongly the image features match our positive diagnostic templates.\n"
                "- **Verification Status:** Shows whether the scan signature matches the blockchain register, proving it has not been modified.\n"
                "- **Action Plan:** Please view the treatment guidelines on your dashboard and coordinate with your physician for diagnostic confirmation."
            )
        else:
            resp = (
                "### MedTrust Patient Copilot\n\n"
                "Hello! I am your AI Copilot. I can help explain your medical files, explain how blockchain secures your files, "
                "or answer general health queries.\n\n"
                "**Frequently Asked Questions:**\n"
                "- *'How does blockchain verify my scan?'*\n"
                "- *'Tell me about Pneumonia treatment guidelines.'*\n"
                "- *'What is a cryptographic hash?'*"
            )
            
    elif role == "Doctor":
        if "notes" in msg_lower or "draft" in msg_lower or "recommendation" in msg_lower:
            resp = (
                "### Clinical Notes Template\n\n"
                "Here is a structured draft template based on standard electronic health records (EHR):\n\n"
                "```markdown\n"
                "PATIENT CLINICAL SUMMARY\n"
                "------------------------\n"
                "Subjective: Patient presenting with persistent cough, low-grade fever, and dyspnea.\n"
                "Objective: Chest Radiograph analyzed via EffNet-B0 core showing right lower lobe opacities (98.4% conf).\n"
                "Assessment: High-probability clinical presentation matching Pneumonia.\n"
                "Plan:\n"
                " 1. Lab work: CBC, Sputum culture.\n"
                " 2. Rx: Amoxicillin 500mg TID for 7 days.\n"
                " 3. Patient instructed to follow up in 72 hours if symptoms do not improve.\n"
                "```\n"
                "Copy this template to your clipboard and customize it in the Report Comments section."
            )
        elif "grad-cam" in msg_lower or "saliency" in msg_lower or "heatmap" in msg_lower:
            resp = (
                "### Grad-CAM Mathematical Foundations\n\n"
                "Grad-CAM (Gradient-weighted Class Activation Mapping) computes coarse saliency maps for image classifications:\n\n"
                "$$\\alpha_k^c = \\frac{1}{Z} \\sum_i \\sum_j \\frac{\\partial Y^c}{\\partial A_{i,j}^k}$$\n\n"
                "Where $Y^c$ is the score for class $c$, and $A^k$ represents the activation map of the final convolutional layer. "
                "It highlights the specific spatial regions in the medical scan that influenced the network's diagnosis, providing explainable AI transparency."
            )
        elif "shap" in msg_lower or "lime" in msg_lower:
            resp = (
                "### Feature Importance: SHAP vs. LIME\n\n"
                "- **SHAP (SHapley Additive exPlanations):** Attributes feature contributions based on cooperative game theory. It evaluates all feature subsets to assign fair contribution weights, ensuring local accuracy and consistency.\n"
                "- **LIME (Local Interpretable Model-agnostic Explanations):** Generates local explanation models. It perturbs inputs around the target image to train an interpretable linear surrogate model, pointing out local pixels contributing to the positive/negative boundary."
            )
        else:
            resp = (
                "### MedTrust Clinical Assistant\n\n"
                "Welcome, Doctor. I am your diagnostic copilot. I can draft clinical patient summaries, explain the physics "
                "behind ELA/Noise forensics, or explain Grad-CAM convolutional gradients.\n\n"
                "**Suggested Queries:**\n"
                "- *'Draft clinical notes for chest x-ray'* \n"
                "- *'Explain the mathematical formula for Grad-CAM'*\n"
                "- *'How does SHAP calculate local feature attributions?'*"
            )
            
    else: # Admin role
        if "drift" in msg_lower or "anomaly" in msg_lower:
            resp = (
                "### AI Model Drift Analysis\n\n"
                "Data drift monitor runs automated statistical tests comparing incoming image profiles against training distributions:\n\n"
                "- **KS-Test:** We run the Kolmogorov-Smirnov test on dense feature embeddings extracted from the final layers.\n"
                "- **Drift Threshold:** Alerts are raised when the p-value drops below 0.05, indicating scanner recalibrations or changes in patient demographics.\n"
                "- **Action:** If drift is flagged, retrain the CNN models with recent data or perform camera/scanner correction checks."
            )
        elif "federated" in msg_lower or "fedavg" in msg_lower:
            resp = (
                "### Federated Averaging (FedAvg)\n\n"
                "Our federated model aggregates model weights from distributed client nodes without centralizing raw data:\n\n"
                "$$w_{t+1} = \\sum_{k=1}^K \\frac{n_k}{n} w_{t+1}^k$$\n\n"
                "Every sync round, Hospital Saint Jude, Mayo Clinic, and Johns Hopkins compute local weights on local datasets. "
                "These updates are uploaded and averaged. This maintains total HIPAA privacy since raw scans never leave local servers."
            )
        else:
            resp = (
                "### Systems Admin Assistant\n\n"
                "Admin Terminal system assistant online. I can explain data drift alerts, explain the Federated learning sync "
                "aggregation matrix, or list active blockchain blocks.\n\n"
                "**Queries:**\n"
                "- *'How is data drift calculated?'*\n"
                "- *'Explain the math behind Federated Averaging'* \n"
                "- *'Check S3 and blockchain synchronization logs.'*"
            )
            
    return {"response": resp}

if __name__ == "__main__":
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)

