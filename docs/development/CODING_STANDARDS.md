# Coding Standards & Guidelines — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Mandatory Engineering Protocol  
**Last Updated:** 2026-11-25  

---

## 1. Python Standards (Backend API & ML)

- **Style Guide:** Strict compliance with PEP 8.
- **Type Annotations:** All route controllers, service methods, and signal processing functions must include full Python type hints (`typing.Optional`, `list[float]`, etc.).
- **Async vs. Sync:** Use standard synchronous `def` functions for database-bound SQLAlchemy routes and compute-bound Librosa/SciPy processing to utilize FastAPI's internal threadpool without blocking the main event loop.
- **Docstrings:** Use Google-style or standard descriptive docstrings for all mathematical signal functions.
- **Error Handling:** Never catch generic `Exception` silently. Always raise explicit `HTTPException` with meaningful detail strings or log the full stack trace.

---

## 2. TypeScript & React Standards (Frontend)

- **Strict Type Checking:** `tsconfig.json` enforces `"strict": true`. Never use `any` unless wrapping native un-typed browser sensor APIs (e.g., iOS Safari `requestPermission`).
- **Component Modularity:** Reusable presentation widgets (status badges, charts, waveform players) must live in `components/`, while route pages live strictly in `app/`.
- **CSS Architecture:** Use Tailwind utility classes. For neumorphic styling, strictly use the standardized global design tokens (`.neu-card`, `.neu-inset`, `.neu-btn-primary`). Do not write inline CSS hex styles.
- **Client Boundaries:** Place `"use client";` at the top of components utilizing React hooks (`useState`, `useEffect`, `useRef`), browser APIs, or interactive event listeners.

---

## 3. Database & SQL Standards

- **Column Naming:** Snake_case for all column names (`households_dependent`, `operating_state`).
- **Foreign Keys:** Explicit foreign key definitions with indexation on high-volume query columns (`pump_id`, `technician_id`).
- **Timestamps:** All timestamps must use UTC timezone (`DateTime(timezone=True)`) with default `utcnow`.
