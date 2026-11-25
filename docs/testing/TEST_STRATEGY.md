# Testing Strategy & Quality Assurance — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Test Pyramid & Methodology

SVARAFLOW enforces an automated, multi-tiered test strategy:

```mermaid
graph TD
    subgraph Pyramid [Quality Test Pyramid]
        E2E[End-to-End Operational Lifecycle<br/>scripts/verify_lifecycle.py - 6 Phases]
        Integration[API & Database Integration Tests<br/>FastAPI TestClient + SQLAlchemy]
        Unit[Signal & Algorithmic Unit Tests<br/>Pytest: 12 tests | Vitest: 7 tests]
        Static[Static Verification<br/>TypeScript npx tsc | Python compileall]
    end

    Static --> Unit --> Integration --> E2E
```

---

## 2. Testing Principles

1. **Real Signal Math over Mocking:** We do not mock out NumPy, Librosa, or SciPy signal routines. Audio tests feed synthesized 22.05 kHz PCM WAV buffers into `process_audio_file()`; vibration tests feed 3-axis accelerometer data into `process_vibration_samples()`.
2. **Deterministic Quality Gate Testing:** Explicit edge cases verify that short ($< 3$s), silent ($\text{RMS} < 0.002$), or heavily clipped ($> 5\%$) audio recordings are rejected instantly.
3. **Discriminative Anomaly Sensitivity:** Isolation Forest tests verify that normal inlier audio scores low ($< 0.30$) while harmonic-shifted anomaly audio scores high ($> 0.80$).
4. **Idempotent Test Executions:** Test cases utilize isolated SQLite databases and temporary directories (`tmp_path`) to prevent side effects.
