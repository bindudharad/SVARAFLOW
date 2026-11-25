# Local Development Setup Guide — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified on Windows 11 PowerShell  
**Last Updated:** 2026-11-25  

---

## 1. System Prerequisites

Before setting up SVARAFLOW, ensure your workstation has:
1. **Python:** Version `3.10.x` or `3.11.x` (`python --version`).
2. **Node.js:** Version `18.x`, `20.x`, or `22.x+` (`node -v`).
3. **Package Managers:** `npm` (v9+) or `pnpm`.
4. **Git:** (`git --version`).
5. **Operating System:** Windows 10/11, macOS, or Ubuntu Linux 22.04+.

---

## 2. Step-by-Step Installation (Windows PowerShell)

### Step 1: Clone Repository
```powershell
cd C:\Projects
git clone <repository-url> SVARAFLOW
cd SVARAFLOW
```

### Step 2: Configure Environment Variables
Copy `.env.example` to `.env` in the repository root:
```powershell
Copy-Item .env.example .env
Copy-Item .env.example apps\api\.env
Copy-Item .env.example apps\web\.env.local
```

### Step 3: Backend Python Environment Setup
```powershell
# Navigate to backend directory
cd apps\api

# Create virtual environment
python -m venv .venv

# Activate virtual environment
.\.venv\Scripts\Activate.ps1

# Upgrade pip and install dependencies
pip install --upgrade pip
pip install -r requirements.txt
```

### Step 4: Seed Database with Initial Data
Run the automated seed script to provision tables, create 4 demo RBAC users, and initialize the 3 demonstration pump assets:
```powershell
cd C:\Projects\SVARAFLOW
python scripts/seed_demo_data.py
```
*Output: `Successfully seeded SVARAFLOW demo users, illustrative pumps (P-014, P-022, P-031), and synthetic audio.`*

### Step 5: Frontend Node.js Dependencies Setup
Open a second terminal window:
```powershell
cd C:\Projects\SVARAFLOW\apps\web
npm install
```

---

## 3. Running Development Servers

### Terminal 1: Start Backend API (FastAPI)
```powershell
cd C:\Projects\SVARAFLOW\apps\api
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```
- **Backend API URL:** `http://localhost:8000`
- **Interactive OpenAPI Docs:** `http://localhost:8000/api/docs`
- **Alternative ReDoc UI:** `http://localhost:8000/api/redoc`

### Terminal 2: Start Frontend Web App (Next.js 15)
```powershell
cd C:\Projects\SVARAFLOW\apps\web
npm run dev
```
- **Web Application URL:** `http://localhost:3000`

---

## 4. Default Demo Accounts

| Role | Email Address | Password |
|---|---|---|
| **Maintenance Lead** | `lead@svaraflow.demo` | `DemoUser123!` |
| **Field Technician** | `tech@svaraflow.demo` | `DemoUser123!` |
| **System Operator** | `operator@svaraflow.demo` | `DemoUser123!` |
| **Administrator** | `admin@svaraflow.demo` | `DemoUser123!` |
