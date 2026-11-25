# Architecture Documentation Index — SVARAFLOW

**Project:** SVARAFLOW  
**Team:** FOXGLITCH  
**Competition:** Prasunex Innovathon 2026  
**Document Status:** Verified  
**Last Updated:** 2026-11-25  

---

## Architecture Subsystem Documentation

This directory contains the detailed engineering architecture specifications for the complete SVARAFLOW software system.

| Document | Focus Area | Key Contents |
|---|---|---|
| [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) | High-Level System Architecture | Complete end-to-end component topology, layered architecture diagram, module interactions. |
| [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) | Next.js 15 App Router | Neumorphic UI tokens, component hierarchy, client state management, IndexedDB offline store. |
| [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) | FastAPI Services | REST router topology, dependency injection, service layers, authentication middleware. |
| [DATABASE_ARCHITECTURE.md](DATABASE_ARCHITECTURE.md) | Relational Database & Storage | SQLAlchemy 2.0 ORM design, engine configurations (PostgreSQL & SQLite), storage abstraction. |
| [DATA_FLOW.md](DATA_FLOW.md) | Data Lifecycles & Pipelines | Sequence diagrams for 10-second capture, quality gates, feature extraction, ML inference, and triage. |
| [INTEGRATION_ARCHITECTURE.md](INTEGRATION_ARCHITECTURE.md) | Inter-Module Contracts | API contracts, Pydantic data interchange formats, offline synchronization protocol. |
| [DEPLOYMENT_ARCHITECTURE.md](DEPLOYMENT_ARCHITECTURE.md) | Hosting & DevOps | Docker Compose topology, environment configuration, container health checks, production scaling. |
