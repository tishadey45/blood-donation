# ADR-0005 — Server-Side Role-Based Authorization

| Field | Value |
|---|---|
| ADR ID | ADR-0005 |
| Title | Server-Side Role-Based Authorization |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../AUTHORIZATION.md`; `../API_DESIGN.md`; ADR-0002, ADR-0004, ADR-0011, ADR-0014 |
| Supersedes | ADR-0005 v1.0 (contact-disclosure policy) |

## Context

The assignment defines three roles (`ADMIN`, `DONOR`, `VOLUNTEER`) and two account statuses (`ACTIVE`, `BLOCKED`). Role and status are server-owned; frontend route protection is not authorization (`FR-100`, `BR-051`). Private APIs require JWT verification and role-based authorization (`FR-097–FR-101`). There is **no** requester↔donor contact-disclosure policy in the assignment; public data exposure is governed by simple public/private field rules (`FR-053–FR-065`, `BR-044–BR-046`).

## Decision

Enforce authorization **entirely on the server** with a deny-by-default pipeline:

1. **Request chain:** request context → `authenticate` (valid JWT/session → persisted user) → `authorize(roles)` → Zod validation → service ownership/state checks → domain rules → repository → presenter → envelope.
2. **Roles/status:** read from persisted server-side data; client-supplied role/status claims are never trusted. `ADMIN`, `DONOR`, `VOLUNTEER`; `ACTIVE`/`BLOCKED`.
3. **Denial semantics:** unauthenticated → `401`; wrong role → `403`; cross-owner resource → `404` (no existence disclosure); invalid state → `409`.
4. **Confirmed permission boundaries** follow `SRS.md` §3.3 (`PERM-001–PERM-021`). Unresolved cells (`ASM-AMB-01`, `ASM-AMB-04`, `ASM-AMB-05`, `ASM-AMB-09`, `ASM-AMB-10`, `ASM-AMB-18`, `ASM-AMB-22`) are documented as unresolved and are not implemented as a chosen interpretation.
5. **Public/private split:** public home, public pending listing, public search, registration, and login require no JWT; private dashboards/profile/request management/private details/funding/admin/volunteer require JWT (`FR-101`, `BR-052`).
6. **No contact-disclosure policy:** the previous FR-035–039 contact-sharing model is removed. Public pending listing shows only recipient name/location/blood group/date/time (`BR-044`, `BR-045`); private details show all creation info; the donate modal shows the logged-in donor's own name/email.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Client-side hiding | Client is untrusted; rejected. |
| Database field masking | Unnecessary for the simple public/private split; presenters suffice. |
| Policy engine (OPA/Casbin) | Overkill for 21 fixed permissions; manual guards + tests are simpler. |
| Broad Admin ownership bypass | Admin has confirmed all-request and user-management scope (`FR-043`, `FR-044`, `FR-071–FR-078`); no broader behavior is invented (`ASM-AMB-22`). |

## Consequences

**Positive**
- Single enforceable trust boundary; no privileged data is leaked publicly.
- Unresolved permission cells are explicit rather than guessed.
- Deny-by-default and cross-owner 404 reduce enumeration risk.

**Negative / risks**
- New endpoints must each declare roles; code review + permission tests are mandatory.
- The full cross-role transition matrix (`ASM-AMB-10`) and blocked-user scope (`ASM-AMB-18`) remain open; the matrix must not be over-asserted.

## Validation / follow-up

- Test every `PERM-001–PERM-021` cell through HTTP tests, including unresolved cells marked as not-implemented.
- Test public pending listing and search for absence of email/contact fields.

## Traceability

Implements `PERM-001–PERM-021`, `FR-097–FR-102`, `BR-050–BR-052`; detail in `AUTHORIZATION.md`.
