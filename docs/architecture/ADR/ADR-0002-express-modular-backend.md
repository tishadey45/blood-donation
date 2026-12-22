# ADR-0002 — Express + TypeScript Modular Backend

| Field | Value |
|---|---|
| ADR ID | ADR-0002 |
| Title | Express + TypeScript Modular Backend |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../ARCHITECTURE.md` §6–§7; `../AUTHORIZATION.md`; `../API_DESIGN.md`; ADR-0004, ADR-0006, ADR-0007, ADR-0014 |
| Supersedes | ADR-0002 v1.0 (request-era modules) |

## Context

The assignment (`DEL-016`, `SRS.md` §20.3) mandates an Express + MongoDB + TypeScript/JavaScript backend using a **modular pattern**. The server is the authoritative trust boundary for authentication, JWT verification, role/status authorization, and business rules. The product has no expiry job, no notifications, and no response/moderation sub-system; it needs identity, profile, donation requests, donor search, funding/payment, chatbot integration, and admin/volunteer capabilities.

## Decision

Use **Express with TypeScript** in the independent `server/` repository with a modular, layered architecture:

- Layers: route → controller (HTTP/Zod parsing) → application service (use case, ownership, transaction boundary) → domain (pure rules/presenters) → repository (MongoDB access).
- Modules: `identity`, `profile`, `requests`, `donors` (public search), `funding`, `chatbot`, `admin`, `platform`.
- Cross-module orchestration lives in application services; controllers/repositories are not imported across modules.
- Better Auth handler is mounted before JSON body parsing (`/api/auth/*`); application API is `/api/v1/*`; JWT verification middleware protects private `/api/v1` routes (ADR-0014).
- Operational scripts (`provision-indexes.ts`) live in the server repo; there is **no** expiry job.
- Supporting tooling: Zod for validation, Pino for structured logging with redaction, request-ID middleware, central error handler.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Next.js Route Handlers for API | Couples backend to client repo and blurs the independent server boundary. |
| Fastify | Viable but not the assignment stack; Express is mandated. |
| NestJS | More structure than needed; assignment requires Express + modular pattern. |
| Untyped handlers | Weaker validation/error consistency; TypeScript is mandated/expected. |

## Consequences

**Positive**
- Matches `DEL-016` and the modular-pattern requirement (`NFR-018`).
- Repository/domain isolation makes role/status rules and presenters testable without HTTP.
- Straightforward Vitest/Supertest integration against an isolated MongoDB replica set.
- No background worker/job infrastructure is needed (assignment defines no expiry).

**Negative / risks**
- Manual layering discipline must be enforced by review/tests.
- JWT + Better Auth coexistence must be validated (ADR-0014; `ASM-AMB-15`).
- Payment and chatbot integrations add provider-facing modules whose providers are unresolved (`ASM-AMB-16`, `ASM-AMB-17`).

## Validation / follow-up

- Validate Better Auth handler mount and JWT middleware ordering on Express.
- Verify Pino redaction covers authorization headers, cookies, passwords, emails, and payment/AI secrets.

## Traceability

Supports `DEL-016`, `FR-097–FR-102`, `NFR-003`, `NFR-004`, `NFR-018`; enforcement details in `AUTHORIZATION.md`.
