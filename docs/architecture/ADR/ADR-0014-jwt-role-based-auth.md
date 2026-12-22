# ADR-0014 — JWT with Role-Based Authentication for Private APIs

| Field | Value |
|---|---|
| ADR ID | ADR-0014 |
| Title | JWT with Role-Based Authentication for Private APIs |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../ARCHITECTURE.md` §7; `../AUTHORIZATION.md` §3–§4; `../API_DESIGN.md` §3; ADR-0004, ADR-0006 |
| Supersedes | None |

## Context

The assignment requires JWT token verification to protect private APIs and **JWT with Role Based Authentication** (`FR-097–FR-102`, `BR-050–BR-052`, `DEL-016`). Authentication uses Better Auth with MongoDB Adapter (ADR-0004). The exact JWT issuance, transport/storage, expiry/refresh, claims, logout/revocation, and role/status freshness are unresolved (`ASM-AMB-15`).

## Decision

Use **JWT verification + server-side role/status authorization** for private `/api/v1` routes, with mechanics deferred:

- **Verification:** private `/api/v1` endpoints require a valid, verified JWT; missing/invalid tokens return `401` and expose no private data (`FR-097`, `FR-099`, `NFR-003`).
- **Authorization:** role and status are enforced server-side from persisted account data, never from client-supplied claims (`FR-100`, `BR-051`). Roles are `ADMIN`/`DONOR`/`VOLUNTEER`; status is `ACTIVE`/`BLOCKED`.
- **Public/private split:** home, public pending listing, public search, registration, and login require no JWT; private dashboards/profile/requests/details/funding/admin/volunteer require JWT (`FR-101`, `BR-052`).
- **Deferred mechanics (`ASM-AMB-15`):** how Better Auth issues/relates the JWT, token transport/storage, expiry/refresh, claims shape, logout/revocation, and how role/blocked changes affect active tokens are **not invented here**. These are validated before implementation.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Session-cookie only | Under-satisfies the explicit JWT requirement (`FR-097`, `DEL-016`). |
| JWT-only (drop Better Auth) | Contradicts the assignment's Better Auth requirement. |
| Trust client-supplied role claims | Privilege-escalation risk; rejected. |
| Invent token storage/refresh now | Violates `ASM-AMB-15`; mechanics must not be guessed. |

## Consequences

**Positive**
- Satisfies the assignment's JWT + role-based-auth requirement.
- Keeps role/status authority on the server regardless of token shape.
- Mechanics are explicit open items rather than assumptions.

**Negative / risks**
- Better Auth + JWT coexistence is the highest-risk integration point (`ASM-AMB-15`).
- Token freshness after block/unblock/role change must be validated.

## Validation / follow-up

- Spike/tests for JWT issuance with Better Auth, verification in Express, role/status freshness, and private-route reload persistence (`DEL-008`, `DEL-009`).

## Traceability

Supports `FR-097–FR-102`, `BR-050–BR-052`, `NFR-003`, `NFR-004`, `NFR-009`; unresolved `ASM-AMB-15`.
