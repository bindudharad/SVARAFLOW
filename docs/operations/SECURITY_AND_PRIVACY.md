# Security, Data Privacy & Environmental Audio Governance — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Security Architecture & Threat Model

```mermaid
flowchart TD
    Client[Browser Client] -->|HTTPS TLS 1.3| Gateway[Reverse Proxy]
    Gateway -->|CORS Filter| FastAPISvc[FastAPI Backend]
    FastAPISvc -->|Stateless JWT Validation| RBAC[RBAC Role Guard]
    RBAC -->|Bcrypt Password Hashing| UsersTable[(users Table)]
    RBAC -->|Audit Logging| AuditTable[(audit_logs Table)]
```

### 1.1 Authentication & Authorization
- **Stateless JWT:** Bearer tokens signed with HMAC-SHA256 (`HS256`).
- **Role Scoping:** 4 discrete role levels (`FIELD_TECHNICIAN`, `SYSTEM_OPERATOR`, `MAINTENANCE_LEAD`, `ADMINISTRATOR`) enforced via FastAPI dependency injection guards (`require_roles`).
- **Password Protection:** Minimum 6-character length; hashed using standard BCrypt with auto-generated salts.

---

## 2. Environmental Acoustic Privacy & Data Minimization

> [!IMPORTANT]
> **Acoustic Privacy & Human Voice Filtering:**  
> When capturing audio at public community water points, members of the public (including women and children gathering water) may be speaking nearby.
> SVARAFLOW implements strict **privacy-preserving acoustic feature extraction**:
> 1. **Short Capture Window:** The capture duration is limited strictly to 10.0 seconds.
> 2. **Signal Quality Voice Rejection:** If high-amplitude human conversation close to the microphone is detected, the silence/noise threshold flags a `WARNING` or prompts re-capture.
> 3. **Non-Reconstructable Features:** The ML screening engine operates entirely on statistical summary vectors (MFCC means, spectral centroids, bandwidths) from which human speech cannot be reconstructed.
> 4. **Restricted Audio Access:** Raw audio playback is restricted exclusively to authenticated municipal engineering personnel; public dashboards only display downsampled waveform outlines and Log-Mel heatmaps.
