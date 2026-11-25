# API Error Handling & Status Codes — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified against Implementation  
**Last Updated:** 2026-11-25  
**Source of Information:** FastAPI Exception Handlers, Pydantic Validation  

---

## 1. Standard Error Response Format

All error responses from the SVARAFLOW API follow standard RFC 7807 JSON conventions:

```json
{
  "detail": "Descriptive human-readable error explanation."
}
```

For Pydantic schema validation failures (`HTTP 422 Unprocessable Entity`), the response includes an array of validation errors indicating the exact offending field:

```json
{
  "detail": [
    {
      "loc": ["body", "households_dependent"],
      "msg": "Input should be greater than or equal to 0",
      "type": "greater_than_equal"
    }
  ]
}
```

---

## 2. Standard HTTP Status Codes

| HTTP Code | Name | Common Occurrence Scenarios in SVARAFLOW |
|---|---|---|
| `200 OK` | Success | Successful GET, PUT, or verification response. |
| `201 Created` | Created | Successfully created asset, inspection, user, or work order. |
| `400 Bad Request` | Client Error | Unsupported audio extension (e.g., `.aac`), audio file exceeds 25 MB limit, audio is empty. |
| `401 Unauthorized` | Auth Required | Missing, malformed, or expired JWT bearer token. |
| `403 Forbidden` | Access Denied | Authenticated user lacks the required RBAC role (e.g., Technician attempting to delete an asset). |
| `404 Not Found` | Entity Missing | Target pump asset, inspection, or work order ID does not exist in the database. |
| `409 Conflict` | Conflict | Duplicate pump code (e.g., registering `P-014` twice) or duplicate user email address. |
| `422 Unprocessable Entity`| Schema Invalid | Pydantic validation error (e.g., negative duration, invalid email format). |
| `500 Server Error` | Unexpected | Unhandled backend exception or corrupt storage directory. |

---

## 3. Signal Quality vs. HTTP Errors

> [!IMPORTANT]
> **Architectural Distinction:**  
> A degraded audio recording (e.g., a field capture containing heavy background traffic noise or minor clipping) does **not** return an HTTP 400 error.
> - The upload succeeds with `HTTP 201 Created`.
> - The resulting `RecordingQualityReport` entity is marked `WARNING` or `REJECTED`.
> - The rejection is captured in the database audit log with actionable guidance (e.g., *"Audio is silent or microphone input level too low. Re-recording required."*).
> 
> Only unparseable file corruptions (e.g., uploading a 0-byte text file disguised as `.wav`) trigger an `HTTP 400 Bad Request`.
