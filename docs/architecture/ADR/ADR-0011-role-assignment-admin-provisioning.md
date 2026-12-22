# ADR-0011 — Role Assignment and Administrator Provisioning

| Field | Value |
|---|---|
| ADR ID | ADR-0011 |
| Title | Role Assignment and Administrator Provisioning |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../ARCHITECTURE.md` §7; `../AUTHORIZATION.md` §3–§4, §7; `../DATABASE_DESIGN.md` §3.1; ADR-0004 |
| Supersedes | ADR-0011 v1.0 (immutable roles + CLI-only Admin) |

## Context

The assignment requires registration to always produce the default non-privileged role (`DONOR`, working code; exact label `ASM-AMB-11` unresolved) with status `ACTIVE` (`FR-007`, `FR-008`). Admin can change a user from `DONOR` to `VOLUNTEER` and from `DONOR`/`VOLUNTEER` to `ADMIN` via the All Users page (`FR-076`, `FR-077`, `BR-039`). Initial Admin access is established by editing the user role in the database (`FR-078`, `BR-015`). Roles are **not** immutable.

## Decision

Use **server-owned role/status fields plus Admin role promotion and DB-edit bootstrap**:

- **Fields:** `user.role` (`ADMIN`/`DONOR`/`VOLUNTEER`) and `user.status` (`ACTIVE`/`BLOCKED`) are server-owned (`input: false`). Registration never accepts either.
- **Registration:** `POST /api/v1/auth/register` always creates `DONOR`/`ACTIVE`; any `ADMIN`/`VOLUNTEER`/other role attempt is ignored/rejected.
- **Role promotion (Admin-only):** `POST /api/v1/admin/users/:userId/make-volunteer` (`DONOR→VOLUNTEER`) and `POST /api/v1/admin/users/:userId/make-admin` (`DONOR`/`VOLUNTEER→ADMIN`) are server-authorized (`FR-081`, `BR-039`).
- **Initial Admin bootstrap:** an operator edits a user's `role` to `ADMIN` directly in MongoDB (or via a server-side script), per `FR-078`/`BR-015`. There is no public self-service Admin path.
- **Block/unblock:** separate Admin actions change `status` between `ACTIVE` and `BLOCKED` (`FR-074`, `FR-075`); role promotion is distinct from status.
- **Unresolved:** demotion, blocking an Admin, and self-block are not specified and remain `ASM-AMB-05` — not implemented as a chosen interpretation.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Client-supplied role | Allows privilege escalation; rejected. |
| Immutable roles + CLI-only Admin | Contradicts `FR-076`/`FR-077` (Make Volunteer/Make Admin UI); rejected. |
| Better Auth admin plugin | Adds unneeded capabilities; plain role promotion + DB bootstrap suffice. |
| Public bootstrap endpoint | Expands attack surface; DB-edit/script bootstrap avoids public capability. |

## Consequences

**Positive**
- Matches the assignment's role-management requirements.
- Role/status remain server-owned, preventing escalation.
- Initial Admin bootstrap is explicit and non-public.

**Negative / risks**
- Demotion/Admin-block/self-block are unresolved (`ASM-AMB-05`); the architecture must not guess.
- Role changes must be re-checked by JWT/session authorization on subsequent requests (`ASM-AMB-15` freshness).

## Validation / follow-up

- Verify registration yields `DONOR`/`ACTIVE`; make-volunteer/make-admin are Admin-only; DB-edit bootstrap yields a working Admin.
- Verify role/status changes take effect for subsequent authorization (freshness; `ASM-AMB-15`).

## Traceability

Supports `FR-007`, `FR-008`, `FR-076–FR-078`, `FR-081–FR-082`, `BR-002`, `BR-015`, `BR-039`, `BR-051`, `PERM-014`, `PERM-015`; unresolved `ASM-AMB-05`, `ASM-AMB-11`.
