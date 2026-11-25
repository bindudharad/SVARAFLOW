# Empirical Test Results & Execution Evidence — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Live Terminal Logs  
**Last Updated:** 2026-11-25  

---

## 1. Backend Pytest Execution Evidence

```text
Command: python -m pytest tests/backend
============================= test session starts =============================
platform win32 -- Python 3.10.11, pytest-8.4.2, pluggy-1.6.0
rootdir: C:\Projects\SVARAFLOW
plugins: anyio-4.12.1, hypothesis-6.92.1, langsmith-0.8.8, asyncio-0.23.3, cov-4.1.0
asyncio: mode=strict
collected 12 items

tests\backend\test_audio_and_ml.py .....                                 [ 41%]
tests\backend\test_priority_and_api.py ..                                [ 58%]
tests\backend\test_vibration_and_hybrid.py .....                         [100%]

============================= 12 passed in 6.94s ==============================
```

---

## 2. Frontend Vitest Execution Evidence

```text
Command: npm run test (in apps/web)
> svaraflow-web@1.0.0 test
> vitest run

 RUN  v2.1.9 C:/Projects/SVARAFLOW/apps/web

 ✓ __tests__/vibration.test.ts (3 tests) 5ms
 ✓ __tests__/StatusBadge.test.tsx (4 tests) 44ms

 Test Files  2 passed (2)
      Tests  7 passed (7)
   Start at  22:19:44
   Duration  2.61s (transform 98ms, setup 0ms, collect 415ms, tests 48ms, environment 2.18s, prepare 485ms)
```

---

## 3. Next.js Production Build Evidence

```text
Command: npm run build (in apps/web)
> svaraflow-web@1.0.0 build
> next build

   ▲ Next.js 15.1.3

   Creating an optimized production build ...
 ✓ Compiled successfully
   Linting and checking validity of types ...
   Collecting page data ...
 ✓ Generating static pages (13/13)
   Finalizing page optimization ...
   Collecting build traces ...

Route (app)                              Size     First Load JS
┌ ○ /                                    11.5 kB         226 kB
├ ○ /_not-found                          986 B           107 kB
├ ○ /analytics                           2.16 kB         213 kB
├ ○ /anomalies                           3.37 kB         218 kB
├ ○ /assets                              5.07 kB         114 kB
├ ƒ /assets/[id]                         6.35 kB         221 kB
├ ○ /inspections                         3.38 kB         113 kB
├ ƒ /inspections/[id]                    3.48 kB         129 kB
├ ○ /login                               3.09 kB         109 kB
├ ○ /priority                            4.34 kB         114 kB
├ ○ /record                              8.65 kB         118 kB
├ ○ /settings                            2.92 kB         109 kB
├ ○ /work-orders                         4.26 kB         114 kB
└ ƒ /work-orders/[id]                    3.92 kB         130 kB
+ First Load JS shared by all            106 kB

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
