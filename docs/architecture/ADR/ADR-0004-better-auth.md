# ADR-0004 — Better Auth with MongoDB Adapter

| Field | Value |
|---|---|
| ADR ID | ADR-0004 |
| Title | Better Auth with MongoDB Adapter |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../ARCHITECTURE.md` §7; `../AUTHORIZATION.md` §3; ADR-0003, ADR-0011, ADR-0014 |
| Supersedes | ADR-0004 v1.0 (REQUESTER role, DEACTIVATED status, phone, no JWT) |

## Context

The assignment (`DEL-016`, `SRS.md` §20.3) mandates Better Auth with MongoDB Adapter for authentication, alongside JWT with role-based authentication. Roles are only `ADMIN`, `DONOR`, `VOLUNTEER`; account status is `ACTIVE`/`BLOCKED`. Email verification and forgot/reset password are not enforced (`FR-009`, `FR-010`); social login is not required (`FR-011`). Registration defaults to `DONOR`/`ACTIVE` and never accepts a privileged role (`FR-007`, `FR-008`).

## Decision

Use **Better Auth with its MongoDB adapter** for email/password authentication and server-side sessions:

- **Backend:** a single Better Auth instance shares the `MongoClient`/`Db`; adapter-managed collections live in the same Atlas database. The handler is mounted at `/api/auth/*` before `express.json()`.
- **User extension (`additionalFields`, server-owned where noted):**
  - `role` (`ADMIN` | `DONOR` | `VOLUNTEER`), `input: false`, default `DONOR`.
  - `status` (`ACTIVE` | `BLOCKED`), `input: false`, default `ACTIVE`.
  - `bloodGroup`, `district`, `upazila` — registration/profile inputs, validated server-side.
  - Avatar uses the adapter's image field (`image`), populated via ImageBB (ADR-0016).
- **Registration:** `POST /api/v1/auth/register` is the only public registration path. Public Better Auth sign-up is disabled/blocked. The endpoint validates the assignment fields and always creates `DONOR`/`ACTIVE`; no `ADMIN`/`VOLUNTEER` selection is accepted.
- **Login/session:** Better Auth sign-in/sign-out/session retrieval under `/api/auth/*`. JWT verification for private `/api/v1` APIs is a separate layer (ADR-0014).
- **Explicitly out of MVP:** email verification, forgot/reset password, social login.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Custom JWT/password auth | Higher security implementation risk; assignment mandates Better Auth. |
| Auth.js (NextAuth) | Less direct Express integration than Better Auth for the separate API server. |
| Hosted identity provider | External cost/dependency not required by the assignment. |
| Better Auth admin plugin | Not needed; Admin role is managed by DB-edit bootstrap and Admin UI promotion (ADR-0011). |

## Consequences

**Positive**
- Matches the assignment stack.
- Server-side sessions with MongoDB adapter fit the existing database.
- Role/status remain server-owned (`input: false`), preventing privilege escalation.

**Negative / risks**
- Adapter collection/field/ID behavior must be verified against the installed version.
- The coexistence of Better Auth sessions and JWT is unresolved (`ASM-AMB-15`); validated in ADR-0014, not assumed.
- No email verification/reset means account recovery is unavailable (`FR-010`).

## Validation / follow-up

- Verify public sign-up is blocked; register always yields `DONOR`/`ACTIVE`.
- Verify adapter field names/types for `role`/`status`/`bloodGroup`/`district`/`upazila`.

## Traceability

Supports `FR-001–FR-016`, `FR-098`, `BR-001–BR-012`, `NFR-002`; role assignment details in ADR-0011.
