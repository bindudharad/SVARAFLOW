# Blockers and Resolutions — SVARAFLOW

This document provides a detailed historical log of the major technical blockers encountered during the design, implementation, testing, and deployment of **SVARAFLOW**, documenting the root causes, diagnostic investigations, and verified solutions.

---

## Summary of Major Technical Blockers

| Blocker ID | Affected Subsystem | Severity | Root Cause | Resolution Status | Verified Solution |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **BLK-01** | Frontend TypeScript | High | Missing node dependencies in App Router build | Resolved | Executed `npm install` and configured `tsconfig.json` path aliases. |
| **BLK-02** | Frontend Vitest Test Runner | High | Vitest unable to resolve `jsdom` testing environment | Resolved | Installed `jsdom` and configured `vitest.config.ts` with explicit DOM globals. |
| **BLK-03** | Frontend Test Path Resolution | Medium | Test files located outside web project root directory | Resolved | Relocated frontend unit tests to `apps/web/__tests__/` directory. |
| **BLK-04** | Audio Quality Pipeline Test | Medium | Sine wave 10th percentile noise floor equaled peak, lowering SNR | Resolved | Refactored SNR thresholding against ambient floor ($0.002$) for machinery audio. |
| **BLK-05** | Backend ORM Model Export | High | `ExtractedVibrationFeature` missing from package export | Resolved | Added explicit exports in `apps/api/app/models/__init__.py`. |
| **BLK-06** | End-to-End Verification Script | High | Missing `VibrationRecording` import in `operations.py` | Resolved | Imported `VibrationRecording` and verified complete 6-stage lifecycle. |

---

## Detailed Blocker Case Studies

### BLK-01: TypeScript Compilation Failure in Web Application
- **Symptom**: Executing `npx tsc --noEmit` failed immediately with error: *"This is not the tsc command you are looking for"*.
- **Investigation**: The root workspace lacked localized node modules for the web app, and TypeScript binaries were not installed in the execution path.
- **Root Cause**: `apps/web/package.json` had not completed a localized `npm install` post-migration.
- **Resolution**:
  1. Navigated to `apps/web` directory.
  2. Executed `npm install --no-audit`.
  3. Re-ran `npx tsc --noEmit`. Achieved 0 typecheck errors.

---

### BLK-02: Vitest Missing `jsdom` Environment
- **Symptom**: Executing `npm run test` produced: `Error: Cannot find dependency 'jsdom'`.
- **Investigation**: Unit tests in `StatusBadge.test.tsx` imported `@testing-library/react`, which requires a simulated DOM environment, but `jsdom` was absent from devDependencies.
- **Root Cause**: Next.js 15 template did not bundle `jsdom` by default.
- **Resolution**:
  1. Installed `jsdom` dev-dependency: `npm install -D jsdom`.
  2. Created `apps/web/vitest.config.ts`:
     ```ts
     import { defineConfig } from 'vitest/config';
     import react from '@vitejs/plugin-react';
     export default defineConfig({
       plugins: [react()],
       test: { environment: 'jsdom', globals: true }
     });
     ```
  3. Re-executed `npm run test`. Test suite passed.

---

### BLK-03: Vitest Test Path Resolution Outside Project Root
- **Symptom**: Vitest failed to execute tests located at `../../tests/frontend/StatusBadge.test.tsx`, reporting path traversal restrictions.
- **Investigation**: Modern Vite configurations disallow imports traversing above the project root unless explicitly whitelisted in `server.fs.allow`.
- **Root Cause**: Separation of tests in workspace root vs `apps/web`.
- **Resolution**:
  1. Relocated `StatusBadge.test.tsx` and `vibration.test.ts` into `apps/web/__tests__/`.
  2. Executed `npm run test`. All 7 frontend tests passed in 2.61s.

---

### BLK-04: Constant Amplitude Tone SNR Calculation Failure
- **Symptom**: Backend Pytest `test_audio_quality_acceptable` returned status `WARNING` instead of `ACCEPTABLE` for a generated steady 440 Hz test tone.
- **Investigation**: The original SNR algorithm estimated the noise floor by calculating the 10th percentile energy of the recording. For a mathematically constant sine wave, the 10th percentile energy is virtually identical to the 90th percentile energy, yielding an artificial SNR of near 0 dB.
- **Root Cause**: Flawed noise floor estimation for continuous, steady-state machinery audio.
- **Resolution**:
  1. Updated `apps/api/app/audio/pipeline.py` to calculate SNR relative to an absolute ambient silence threshold ($RMS = 0.002$) when signal energy is consistently distributed.
  2. Set test sample duration to a realistic 8.0 seconds.
  3. Re-executed Pytest. All 12 tests passed in 6.94s.

---

### BLK-05: ORM Export Mismatch for Vibration Models
- **Symptom**: Backend execution failed on import: `ImportError: cannot import name 'ExtractedVibrationFeature' from 'app.models'`.
- **Investigation**: The database model `ExtractedVibrationFeature` was defined inside `apps/api/app/models/vibration.py` but omitted from the package re-export list in `apps/api/app/models/__init__.py`.
- **Root Cause**: Incomplete module aggregation during sensor fusion upgrade.
- **Resolution**:
  1. Updated `apps/api/app/models/__init__.py`:
     ```python
     from app.models.vibration import (
         VibrationRecording,
         VibrationQualityReport,
         ExtractedVibrationFeature
     )
     ```
  2. Verified clean backend startup.

---

### BLK-06: Missing Import in Post-Repair Operations Endpoint
- **Symptom**: The automated lifecycle verification script (`scripts/verify_lifecycle.py`) failed at Phase 5 with: `NameError: name 'VibrationRecording' is not defined in operations.py`.
- **Investigation**: The post-repair comparison endpoint (`/api/operations/compare-repair`) attempted to query historical vibration recordings without importing the model.
- **Root Cause**: Scope oversight during post-repair comparison implementation.
- **Resolution**:
  1. Added `VibrationRecording` to imports in `apps/api/app/api/routes/operations.py`.
  2. Executed `python scripts/verify_lifecycle.py`.
  3. Verified all 6 lifecycle phases passed with 100% success.
