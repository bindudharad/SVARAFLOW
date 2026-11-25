# Daily Development Workflow — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Development Life Cycle

```mermaid
flowchart LR
    A[Create Feature Branch] --> B[Implement Code Changes]
    B --> C[Run Pytest & Vitest Suites]
    C --> D[Run npx tsc --noEmit]
    D --> E[Update Documentation & ADR]
    E --> F[Commit via Conventional Commits]
    F --> G[Merge into main]
```

---

## 2. Testing & Verification Checklist

Before submitting any Pull Request or committing changes, execute the full automated test suite:

### 1. Backend Pytest Suite
```powershell
# From repository root
python -m pytest tests/backend -v
```
*Expected: 12 passed in < 10 seconds.*

### 2. Frontend Vitest Suite
```powershell
cd apps\web
npm run test
```
*Expected: 7 passed in < 3 seconds.*

### 3. Frontend TypeScript Typecheck
```powershell
cd apps\web
npx tsc --noEmit
```
*Expected: Exits with 0 errors.*

### 4. Next.js Production Build Test
```powershell
cd apps\web
npm run build
```
*Expected: 13/13 static and dynamic pages generated successfully.*

### 5. End-to-End Operational Lifecycle Verification
```powershell
# From repository root
python scripts/verify_lifecycle.py
```
*Expected: "ALL 6 LIFECYCLE PHASES VERIFIED END-TO-END SUCCESSFULLY!"*

---

## 3. Working with Audio & Signal Processing

When modifying feature extraction logic in `apps/api/app/audio/pipeline.py` or `apps/api/app/vibration/pipeline.py`:
1. Always preserve feature vector ordering.
2. If new features are added, increment the version tag:
   - `extractor_version = "librosa-v2"`
   - `extractor_version = "accelerometer-fft-v2"`
3. Update `apps/api/app/models/models.py` default strings and `docs/ai-ml/FEATURE_EXTRACTION.md`.
4. Re-run `python scripts/seed_demo_data.py` to regenerate baseline vectors with the new feature dimensionality.
