# CodeMint — Virtual Internship Platform

> **Build Real Skills. Mint Your Proof.**  
> **CodeMint Technologies** — MSME Registered (Udyam) • `support@codemint.in` • `codemint.in`

CodeMint is a full-stack virtual internship platform built with **React + Vite + Tailwind CSS** and **FastAPI + SQLAlchemy + ReportLab**. Students enroll free across **12 domains × 5 milestone tasks (60 tasks total)**, receive a corporate **Offer Letter PDF** with **Pushkar Kumar's** digital signature, complete the **LinkedIn Share Gate** to unlock tasks, submit GitHub & live demo proof, and earn a **publicly verifiable Certificate PDF** (`CM-2026-XXXX`) + **Top Performers Goodies Kit** eligibility.

---

## Signature & Assets

- **`backend/assets/founder_signature.png`** — Auto-generated high-DPI transparent cursive signature for **Pushkar Kumar** (reproducible via `python scripts/generate_signature.py`). Automatically embedded on both Offer Letter and Certificate PDFs.
- **`backend/assets/ceo_signature.png`** — Optional. Drop a transparent PNG here anytime to automatically populate **Authorized Signatory (CEO)** on both PDFs with no code changes.
- **`backend/uploads/linkedin_proofs/`** — Stores uploaded student LinkedIn post screenshots, served at `/uploads/linkedin_proofs/<filename>`.

---

## Default Seeded Accounts & Sample Certificate

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Admin (Founder & CEO)** | `admin@codemint.in` | `admin123` | Full access to `/admin` panel & LinkedIn screenshot review |
| **Sample Student (Certified)** | `aarav.mehta@example.edu` | `student123` | Approved — Certificate ID: `CM-2026-0001` |
| **Sample Student (Pending)** | `priya.nair@example.edu` | `student123` | Submitted — ready to review in `/admin` |

---

## Local Quick Start (Windows PowerShell)

**Terminal 1 — Backend (Port 8000):**
```powershell
cd C:\Users\Pushkar\.gemini\antigravity\scratch\trackup\backend
.\venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 — Frontend (Port 5173):**
```powershell
cd C:\Users\Pushkar\.gemini\antigravity\scratch\trackup\frontend
npm run dev
```

**Run Backend Tests (60 tasks + LinkedIn gate + PDFs):**
```powershell
cd C:\Users\Pushkar\.gemini\antigravity\scratch\trackup\backend
.\venv\Scripts\Activate.ps1
python tests\smoke_test.py
```

---

## Live Deployment (Render + Vercel)

### Backend on Render
- Blueprint included at `backend/render.yaml`.
- Root directory: `backend`
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Environment variables: `DATABASE_URL` (PostgreSQL), `SECRET_KEY`, `CORS_ORIGINS` (your Vercel domain), `FRONTEND_URL`, `SEED_DEMO_DATA=false`.

### Frontend on Vercel
- SPA rewrite config included at `frontend/vercel.json`.
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL` (your Render backend URL, e.g. `https://codemint-api.onrender.com`).

> Note: Render free instances use ephemeral disk storage for `/uploads`. For permanent production image storage across restarts, attach a Render Persistent Disk mounted at `/opt/render/project/src/backend/uploads` or switch upload storage to S3/Cloudinary.

---

## Support

**support@codemint.in** • `codemint.in`
