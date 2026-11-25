# Git Version Control Workflow — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## 1. Branching Strategy

The repository operates on a streamlined trunk-based development model:
- `main`: Production-ready, fully tested, competition-deliverable codebase.
- `feature/<feature-name>`: Scoped development branches for isolated feature additions.
- `fix/<bug-description>`: Targeted bug repair branches.

---

## 2. Conventional Commit Messages

All commits must follow the Conventional Commits specification:

```text
<type>(<scope>): <short imperative summary>

[optional detailed description]

[optional issue reference]
```

### Approved Commit Types:
- `feat`: A new user-facing feature or API endpoint.
- `fix`: A bug fix in signal processing, frontend rendering, or database queries.
- `docs`: Documentation creation, updates, or architecture diagrams.
- `test`: Adding or modifying automated pytest / vitest suites.
- `refactor`: Code change that neither fixes a bug nor adds a feature.
- `chore`: Dependency updates, build script adjustments, configuration tweaks.

### Examples:
- `feat(vibration): add gravity detrending and FFT harmonic spectrum extraction`
- `fix(audio): calculate SNR relative to ambient floor for steady-state pumps`
- `docs(api): document work order Before/After verification endpoint`
- `test(backend): add test cases for multi-modal sensor fusion`
