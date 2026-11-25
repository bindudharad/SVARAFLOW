# Contributing to SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  
**Source of Information:** Repository Architecture & Guidelines  

Thank you for contributing to SVARAFLOW! This document outlines our engineering standards, pull request workflow, code conventions, and documentation rules.

---

## 1. Code of Conduct & Mission Integrity

SVARAFLOW is a community-first smart water-pump acoustic and vibration monitoring platform. Our engineering mission requires absolute technical and scientific honesty:
- **Anomaly Screening Disclaimer:** SVARAFLOW is an anomaly screening and prioritization tool, NOT an automated mechanical-fault diagnosis system. Never make unverified predictive failure claims in code or documentation.
- **Safety First:** Field capture procedures must always emphasize operator physical safety and electrical safety around high-voltage pump motors.

---

## 2. Development Prerequisites

Ensure your workstation has the following tools installed:
- **Node.js:** v20.x or v22.x LTS (v24.x compatible)
- **Python:** 3.10.x or 3.11.x
- **PostgreSQL:** 15+ (local or Docker Compose)
- **PowerShell / Bash:** PowerShell 7+ on Windows

---

## 3. Getting Started

1. **Clone the Repository:**
   ```powershell
   git clone https://github.com/FOXGLITCH/SVARAFLOW.git
   cd SVARAFLOW
   ```

2. **Frontend Setup:**
   ```powershell
   cd apps/web
   npm install
   npm run dev
   ```

3. **Backend Setup:**
   ```powershell
   cd apps/api
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```

---

## 4. Coding Standards

### TypeScript / Next.js
- Use Next.js 15 App Router and React 19 functional components.
- Adhere strictly to the soft-neumorphic design language (`#e9eef5` background, dual soft shadows, `#1d2b40` navy text, mint `#429c8d`, coral `#d76c70`).
- Ensure `npx tsc --noEmit` runs with 0 errors before submitting PRs.

### Python / FastAPI
- Follow PEP 8 style guide.
- Enforce strict type hints with Pydantic v2 schemas and SQLAlchemy 2.0 type declarations.
- Verify that `python -m compileall -q apps/api` passes with 0 syntax errors.
- Write unit tests under `tests/backend/` using `pytest`.

---

## 5. Documentation Discipline

Whenever you modify any module, database model, API endpoint, or AI/ML algorithm:
1. Update the corresponding document in `docs/`.
2. Record the change in `CHANGELOG.md`.
3. If an architectural decision was made, append an entry to `docs/project-management/DECISION_LOG.md`.
4. Consult `docs/DEVELOPMENT_DOCUMENTATION_RULES.md` for document authoring templates.
