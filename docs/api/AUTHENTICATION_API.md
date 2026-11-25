# Authentication & User Management API — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** `apps/api/app/api/routes/auth.py`, `apps/api/app/core/security.py`  

---

## 1. Authentication Mechanisms

- **Protocol:** Stateless JSON Web Token (JWT) over HTTP Bearer Authorization.
- **Algorithm:** HMAC-SHA256 (`HS256`).
- **Token Validity:** 480 minutes (8 hours, configurable via `ACCESS_TOKEN_EXPIRE_MINUTES`).
- **Password Security:** BCrypt salt & hash via Passlib.

---

## 2. Endpoints

### 2.1 Authenticate User (Login)
`POST /api/auth/login`

**Request Body (`application/json`):**
```json
{
  "email": "lead@svaraflow.demo",
  "password": "DemoUser123!"
}
```

**Response (`200 OK`):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "user": {
    "id": 3,
    "email": "lead@svaraflow.demo",
    "full_name": "Vikram Rao (Demo Lead)",
    "role": "MAINTENANCE_LEAD",
    "phone": null,
    "is_active": true,
    "created_at": "2026-11-25T16:55:00Z"
  }
}
```

**Errors:**
- `401 Unauthorized`: Invalid email or password.
- `400 Bad Request`: User account is deactivated (`is_active: false`).

---

### 2.2 Register User
`POST /api/auth/register`

**Request Body (`application/json`):**
```json
{
  "email": "newtech@svaraflow.org",
  "full_name": "Kiran Kumar",
  "password": "SecurePassword123!",
  "role": "FIELD_TECHNICIAN",
  "phone": "+91-9876543210"
}
```

**Response (`201 Created`):**
Returns `UserOut` schema.

---

### 2.3 Get Current User Profile
`GET /api/auth/me`

**Headers:**
```http
Authorization: Bearer <jwt_token>
```

**Response (`200 OK`):**
Returns current authenticated user details and active role.
