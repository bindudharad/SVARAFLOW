# Development & Documentation Rules — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Mandatory Developer Protocol  
**Last Updated:** 2026-11-25  
**Source of Information:** Engineering Standards & AI Agent Guidelines  

---

## 1. Golden Rules of Documentation Maintenance

This documentation ecosystem is the **permanent technical memory** of SVARAFLOW. Any developer, AI coding agent, reviewer, or new team member modifying the project must follow these rules:

1. **Read Before Writing:** Always read the relevant subsystem documentation (`docs/architecture/`, `docs/ai-ml/`, `docs/api/`, `docs/database/`) before modifying existing code.
2. **Synchronize Code & Documentation in the Same PR:** Whenever an API endpoint, database column, ML pipeline feature, or UI component is changed, the corresponding documentation must be updated in the same Git commit.
3. **Strict Truthfulness in Implementation Status:** Use only approved status labels:
   - `PLANNED`
   - `NOT STARTED`
   - `IN PROGRESS`
   - `IMPLEMENTED — NOT VERIFIED`
   - `VERIFIED`
   - `VERIFIED WITH LIMITATIONS`
   - `BLOCKED`
   Never mark a feature as `VERIFIED` unless automated tests or live runtime verification have been executed and logged.
4. **Preserve Scientific Honesty:**
   - SVARAFLOW is an **anomaly screening tool**, NOT an automated mechanical diagnosis tool.
   - Never promise guaranteed failure predictions.
   - Never invent model accuracy numbers, fake dataset benchmarks, or artificial hardware deployments.
5. **Protect Secrets & Private Data:**
   - Never commit `.env` files, JWT secrets, database passwords, or personal telephone numbers.
   - Use safe placeholders (`DemoUser123!`, `.env.example`).
6. **Maintain Changelog & Decision Logs:**
   - Record architectural changes in `docs/project-management/DECISION_LOG.md`.
   - Update `CHANGELOG.md` for any breaking changes or version increments.
   - Update `docs/DOCUMENTATION_STATUS.md` whenever new files are added.

---

## 2. Standard Markdown Templates

### Template A: Feature Documentation
```markdown
# Feature: [Feature Name]

**Module:** [Frontend / Backend / ML / Database]  
**Status:** [IMPLEMENTED — NOT VERIFIED / VERIFIED]  
**Last Updated:** YYYY-MM-DD  
**Primary Author/Agent:** [Name / Agent Role]  

## 1. Description & User Value
[Explain what the feature does and why it matters]

## 2. Technical Implementation
- **Source Files:** `path/to/file.py`, `path/to/component.tsx`
- **Dependencies:** [Libraries / Models used]

## 3. API & Data Flow
[Mermaid diagram or request/response schema]

## 4. Verification Evidence
[Test command, output, and screenshot reference]
```

### Template B: Architecture Decision Record (ADR)
```markdown
# ADR-[Number]: [Title of Decision]

**Date:** YYYY-MM-DD  
**Status:** [Proposed / Accepted / Superseded / Deprecated]  
**Decision Makers:** [Names]  

## 1. Context & Problem Statement
[What problem necessitated this decision?]

## 2. Decision
[What approach was chosen?]

## 3. Alternatives Considered
1. **Option A:** [Pros & Cons]
2. **Option B:** [Pros & Cons]

## 4. Consequences
- **Positive:** [Benefits]
- **Negative / Trade-offs:** [Risks or technical debt accepted]
```
