# Autonomous AI Agent Operational Protocol — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Mandatory Protocol for AI Coding Agents  
**Last Updated:** 2026-11-25  

---

## 1. Operating Directives for AI Agents

When an autonomous AI agent (such as Antigravity, Claude Code, or Codex) is tasked with maintaining or extending SVARAFLOW, the agent must adhere to the following strict guidelines:

### Rule 1: Zero Destructive Overwrites
Never restart the project from scratch or delete existing working modules. Modify code surgically and modularly.

### Rule 2: Verify Against Executable Reality
Do not assume code works simply because syntax compiles. Every AI agent must execute:
1. `python -m compileall` across modified Python modules.
2. `npx tsc --noEmit` in `apps/web`.
3. `pytest tests/backend`.
4. `npm run test` in `apps/web`.
5. `npm run build` in `apps/web`.

### Rule 3: Maintain Documentation Synchrony
Whenever an agent adds a database column, an API endpoint, or an ML feature:
1. Update `apps/api/app/models/models.py` and `apps/api/app/schemas/schemas.py`.
2. Update the corresponding Markdown document in `docs/` (`docs/api/`, `docs/database/`, `docs/ai-ml/`).
3. Update `docs/DOCUMENTATION_STATUS.md`.
4. Add an entry to `docs/project-management/DEVELOPMENT_JOURNAL.md`.

### Rule 4: Engineering Honesty
- Never fabricate test scores or claim a feature is "100% verified" without showing exact execution logs.
- Never remove the non-diagnostic disclaimer: SVARAFLOW is an anomaly screening tool, not an automatic mechanical diagnostician.
