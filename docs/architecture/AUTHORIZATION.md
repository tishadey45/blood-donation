# Authorization and Privacy — Blood Donation Management System

| Field | Value |
|---|---|
| Document ID | BDMS-AUTHZ |
| Version | 2.0 |
| Status | Approved baseline (Stage 2.1 re-baselining) |
| Date | 2026-12-22 |
| Scope | Authentication integration, JWT verification, role/status authorization, ownership, public/private rules, denial semantics, threat model, and verification matrix. No application code. |
| Sources | `docs/assignment/Assignment-10_CAT_0002.pdf`; Stage 1 v2.1 baselines: `docs/requirements/SRS.md` (`PERM-001`–`PERM-021`), `docs/requirements/ACCEPTANCE_CRITERIA.md`, `docs/domain/BUSINESS_RULES.md` (`BR-050`–`BR-052`); ADR-0004, ADR-0005, ADR-0011, ADR-0014 |
| Related documents | `API_DESIGN.md`, `DATABASE_DESIGN.md`, `ARCHITECTURE.md` |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-22 | Initial authorization baseline against the superseded v1.0 product model (REQUESTER, contact-disclosure policy, deactivation). |
| 2.0 | 2026-12-22 | Stage 2.1 re-baselining: `ADMIN`/`DONOR`/`VOLUNTEER`, `ACTIVE`/`BLOCKED`, JWT role-based auth, public/private field rules; contact-disclosure policy removed. |

---

## 1. Purpose and scope

This document defines how authentication, JWT verification, role/status authorization, ownership, and public/private data rules are enforced. The authoritative trust boundary is the Express server. The Next.js client is untrusted for authorization: route guards, hidden controls, and disabled buttons are UX only.

The design preserves every Stage 1 permission and business rule and every unresolved `ASM-AMB` item. It introduces no medical-eligibility, cooldown, expiry, or contact-disclosure logic.

---

## 2. Roles and access context

| Role | Code | Description |
|---|---|---|
| Guest | — (access state) | Unauthenticated visitor. Public pages, registration, login only. |
| Donor | `DONOR` (working code) | Default registered role; view donation requests, respond/donate, maintain profile, create/manage own donation requests. |
| Volunteer | `VOLUNTEER` | §4.3 page-specific: view all requests with filtering, update status only. §2.1 create/manage conflict `ASM-AMB-01` unresolved. |
| Administrator | `ADMIN` | User management, block/unblock, role promotion, all donation requests, dashboard statistics. |

**Rules:**
- Each account has exactly one role. Self-registration always produces `DONOR`; `ADMIN`/`VOLUNTEER` are assigned only by Admin role promotion or DB-edit bootstrap (ADR-0011).
- Account status is `ACTIVE` (default) or `BLOCKED`.
- Role and status are read from persisted server-side data for every authorization decision; client-supplied claims are never trusted.

---

## 3. Authentication architecture

### 3.1 Components and flows

```mermaid
sequenceDiagram
    participant B as Browser
    participant C as Next.js client
    participant E as Express
    participant BA as Better Auth handler
    participant D as MongoDB Atlas

    B->>C: Fill registration form
    C->>E: POST /api/v1/auth/register
    E->>E: Zod validate; reject role/status
    E->>BA: Server-side create user
    BA->>D: user/session writes
    E->>D: Persist role=DONOR status=ACTIVE
    E-->>B: Session/JWT + user summary
    B->>C: Sign in
    C->>E: POST /api/auth/sign-in/email
    E->>BA: Handle credentials
    BA-->>B: Session response
    B->>C: GET /api/v1/me (JWT)
    C->>E: Proxied /api/v1/me
    E->>D: Verify JWT -> persisted user (role/status)
    E-->>C: User profile
```

- **Better Auth** owns `/api/auth/*` and adapter-managed collections. It provides email/password authentication and sessions.
- **JWT** protects private `/api/v1/*` routes (ADR-0014). Missing/invalid token → `401`.
- **Controlled registration:** `POST /api/v1/auth/register` is the only public registration path; direct Better Auth sign-up is blocked. Registration always yields `DONOR`/`ACTIVE`.
- **Role/status authority:** middleware loads the persisted `user` document and enforces role/status; the JWT/session identifies the user, not the authorization.
- **Blocked status:** a `BLOCKED` user cannot create a donation request (`FR-038`, `BR-017`). Other blocked-user behavior is `ASM-AMB-18` unresolved.

### 3.2 Cookie/token handling

| Concern | Behavior |
|---|---|
| Better Auth cookie | `HttpOnly`; `Secure` in production; `SameSite=Lax`; host-only |
| JWT | Verified on private `/api/v1` routes; transport/storage/expiry/refresh `ASM-AMB-15` |
| Trusted origins | Explicit allowlist = configured `CLIENT_ORIGIN` only |
| CORS | Not needed under same-origin rewrites; direct-subdomain fallback uses allowlist + credentials |

### 3.3 CSRF and origin checks

- Better Auth origin protections for auth routes.
- Mutating `/api/v1` requests verify `Origin` against `CLIENT_ORIGIN`; no state changes via `GET`; no wildcard CORS.

---

## 4. Authorization architecture

### 4.1 Enforcement chain

Every protected `/api/v1` request passes through:

1. **Request context:** `requestId`, Pino child logger.
2. **Authentication:** verify JWT; load persisted user; attach `req.auth = { userId, role, status }`.
3. **Status/role check:** require `ACTIVE` where confirmed; enforce role per `PERM` matrix.
4. **Input validation:** Zod strict schemas; reject unknown/immutable fields (`400`).
5. **Ownership/business checks:** derive owner from `req.auth.userId`; apply status-transition and ownership rules.
6. **Domain rules and repository queries:** only approved fields; conditional updates.
7. **Presenter:** output serializer whitelists fields for the viewer role/relationship (public vs private).
8. **Response/error envelope:** safe errors, requestId.

**Deny-by-default:** a route must explicitly declare its JWT requirement and allowed roles. Unknown roles have no permissions. `ADMIN` does not inherit Donor/Volunteer ownership for request creation/donation beyond the confirmed all-request management scope (`FR-043`, `FR-044`; broader scope `ASM-AMB-22`).

### 4.2 Permission matrix (`PERM-001`–`PERM-021`)

Cells: **Yes**, **No**, or **UNRESOLVED — ASM-AMB-##**. Unresolved cells are not implemented as a chosen interpretation.

| ID | Capability | Guest | Donor | Volunteer | Admin | Enforcement points |
|---|---|---:|---:|---:|---:|---|
| PERM-001 | View public home and public content | Yes | Yes | Yes | Yes | Client public pages; no private API data |
| PERM-002 | Self-register as default Donor account | Yes | No | No | No | `POST /api/v1/auth/register`; role always `DONOR` |
| PERM-003 | Log in / log out | Yes (login) | Yes | Yes | Yes | Better Auth `/api/auth/*` |
| PERM-004 | View public pending donation requests | Yes | Yes | Yes | Yes | `GET /api/v1/donation-requests/public`; public fields only |
| PERM-005 | View public search page | Yes | Yes | Yes | Yes | `GET /api/v1/donors/search`; public |
| PERM-006 | View/edit own profile (email immutable) | No | Yes | Yes | Yes | `GET /api/v1/me`, `PUT /api/v1/me/profile`; `userId = req.auth.userId` |
| PERM-007 | Create donation request | No | Yes | **UNRESOLVED — ASM-AMB-01** | **UNRESOLVED — ASM-AMB-22** | `POST /api/v1/donation-requests`; Donor/`ACTIVE` confirmed |
| PERM-008 | View/manage own donation requests | No | Yes (own) | **UNRESOLVED — ASM-AMB-01** | Yes (all) | `GET /api/v1/donation-requests`; scope by role |
| PERM-009 | Edit/delete own or all requests | No | Yes (own) | No per §4.3; **UNRESOLVED vs §2.1 — ASM-AMB-01** | Yes (all) | `PATCH/DELETE /api/v1/donation-requests/:id` |
| PERM-010 | View private request details | No | Yes | Yes | Yes | `GET /api/v1/donation-requests/:id`; JWT required |
| PERM-011 | Respond/donate and confirm donation | No | Yes | **UNRESOLVED — ASM-AMB-01/10** | **UNRESOLVED — ASM-AMB-04/22** | `POST /api/v1/donation-requests/:id/donate` |
| PERM-012 | Update donation status | No | Yes (own; `inprogress→done/canceled`) | Yes (status only, p7; transitions ASM-AMB-10) | Yes (all; transitions ASM-AMB-10) | `POST /api/v1/donation-requests/:id/status` |
| PERM-013 | View all donation requests with filtering | No | No (own only) | Yes | Yes | `GET /api/v1/donation-requests` (role-scoped: own for Donor, all for Admin/Volunteer) |
| PERM-014 | Manage all users / block / unblock | No | No | No | Yes | `/api/v1/admin/users*` |
| PERM-015 | Make Volunteer / Make Admin | No | No | No | Yes | `/api/v1/admin/users/:id/make-*` |
| PERM-016 | View dashboard home statistics | No | No | Yes | Yes | `GET /api/v1/dashboard/stats` (Admin + Volunteer) |
| PERM-017 | View Funding page / Give Fund | No | Yes | Yes | Yes | `/api/v1/funds*` |
| PERM-018 | Use AI chatbot | **UNRESOLVED — ASM-AMB-17** | **UNRESOLVED — ASM-AMB-17** | **UNRESOLVED — ASM-AMB-17** | **UNRESOLVED — ASM-AMB-17** | `/api/v1/chatbot` |
| PERM-019 | Content management | No | No | No | **UNRESOLVED — ASM-AMB-06** | no endpoint |
| PERM-020 | Block/unblock Admin or self; demote | No | No | No | **UNRESOLVED — ASM-AMB-05** | no endpoint |
| PERM-021 | Admin create/donate beyond My Donation Requests | No | N/A | N/A | **UNRESOLVED — ASM-AMB-04/22** | no endpoint |

---

## 5. Ownership rules

| Resource | Owner field | Owner-scoped operations | Non-owner behavior |
|---|---|---|---|
| Profile | `user.id` | Read/update own profile | `404`/`403` for other users' profile |
| Donation request | `donationRequests.requesterId` | Donor: own create/edit/delete/status. Admin: all requests (donor-equivalent). Volunteer: status-only on all. | Cross-owner → `404 NOT_FOUND` |
| Fund record | `funds.userId` | Give Fund (create); list is all funds | N/A |

**Rules:**
- Ownership IDs always derive from `req.auth.userId`, never from body/query/header.
- Repository queries include the owner filter (or service verifies ownership before acting).
- Cross-owner access uses `404 NOT_FOUND` to avoid disclosing existence.

---

## 6. Public/private field rules

Replaces the superseded contact-disclosure policy. There is **no** requester↔donor contact sharing.

| Rule | Fields |
|---|---|
| Public pending list | Only recipient name, location (district/upazila), blood group, date, time, id. No donor name/email (`BR-045`). |
| Public donor search | Result fields per `ASM-AMB-14`; email/contact never public. |
| Private details | All creation fields (authenticated). |
| Donate modal | Donor name/email are the logged-in user's own read-only values (`FR-061`). |
| Profile/me/admin list | Email appears only in authenticated contexts. |

**Fail-closed rule:** if a presenter cannot determine the viewer's role/relationship, it omits private fields. No controller returns raw documents. No frontend filtering substitutes for server policy.

---

## 7. Administrator and Volunteer boundaries

| Role | Allowed (confirmed) | Not allowed / unresolved |
|---|---|---|
| Admin | User list; block/unblock; make volunteer/admin; all donation requests (donor-equivalent edit/delete/status); dashboard stats | Demotion/Admin-block/self-block (`ASM-AMB-05`); donate/respond/create beyond My Donation Requests (`ASM-AMB-04`/`ASM-AMB-22`) |
| Volunteer | View all requests with filtering; update donation status only (§4.3) | Create/edit/delete or other management (`ASM-AMB-01` vs §2.1) |

---

## 8. Denial semantics

| Situation | HTTP / code | Data exposure |
|---|---|---|
| No/invalid/expired JWT or session | `401 UNAUTHENTICATED` | None |
| Authenticated actor lacks role | `403 FORBIDDEN` | No restricted data |
| Cross-owner resource | `404 NOT_FOUND` | None |
| Guest accesses private capability | `401 UNAUTHENTICATED` | None |
| Unknown/invisible resource ID | `404 NOT_FOUND` | None |
| Invalid body/query/path ID | `400 VALIDATION_ERROR` | Safe field-level message |
| Invalid status transition | `409 INVALID_STATE_TRANSITION` | Current safe state |
| Untrusted origin on mutation | `403 FORBIDDEN` | None |

Error responses never include emails, passwords, tokens, stack traces, or other users' data.

---

## 9. Frontend route protection is not authorization

- Next.js middleware/layout checks may redirect Guests to login or route roles to dashboards for UX.
- A user who bypasses a client guard still faces the server enforcement chain.
- The client never receives DB access, secrets, or hidden private fields it merely hides.

---

## 10. Threat model and mitigations

| Threat | Mitigation |
|---|---|
| Role escalation (register `ADMIN`/`VOLUNTEER`) | Registration always `DONOR`; role `input: false`; role changes Admin-only |
| Mass assignment (`role`/`status`/`requesterId`/`donatedBy*`/`email`) | Strict Zod rejection; repository whitelists |
| IDOR/BOLA (access another user's request) | Owner filters from `req.auth.userId`; cross-owner `404` |
| Public field leak (email/contact) | Public presenters omit email/contact; privacy tests |
| JWT forgery/expiry | JWT verification on private routes; mechanics `ASM-AMB-15` |
| CSRF | SameSite + Origin check on mutations |
| CORS misconfiguration | Allowlist only; no wildcard |
| NoSQL injection | Typed Zod schemas; no operator passthrough; no regex filters |
| XSS | JSON API + React escaping; validate lengths |
| User enumeration | Generic login failure; cross-owner `404` |
| Race conditions | Conditional updates on status transitions |
| Log/PII leakage | Pino redaction; no email/secrets in logs |

---

## 11. Failure scenarios

| Scenario | Behavior |
|---|---|
| Better Auth or Atlas down | `503 SERVICE_UNAVAILABLE` or safe `500`; no data leak |
| JWT missing/invalid on private route | `401`; no state change |
| Blocked user creates request | Denied (`FR-038`) |
| Donate confirm on non-`pending` request | `409 INVALID_STATE_TRANSITION` |
| Status update on non-`inprogress` request | `409 INVALID_STATE_TRANSITION` |
| Concurrent status updates | Conditional update; no invalid status |

---

## 12. Verification matrix

| Area | Tests / verification |
|---|---|
| Permission matrix | Every `PERM-001–PERM-021` cell (Yes/No/UNRESOLVED) exercised through HTTP tests; unresolved cells verified as not-implemented |
| Ownership | Each resource owner/non-owner combination; cross-owner `404` |
| Public/private | Public pending/search omit email/contact; private routes require JWT |
| Auth flows | Register `DONOR`/`ACTIVE`, reject role, login/logout, JWT rejection, private-route reload (`DEL-008`/`DEL-009`) |
| Capability absence | No notifications/expiry/messaging/eligibility endpoints |
| Concurrency | Conditional status transitions produce no invalid state |

---

## 13. Traceability

| Stage 1 reference | Enforcement |
|---|---|
| PERM-001–PERM-021 | Section 4.2 + `API_DESIGN.md` endpoint permissions |
| BR-001–BR-003 | Roles/status server-owned; section 2/3 |
| BR-017 | Blocked cannot create; section 3/4 |
| BR-039 | Make Volunteer/Make Admin Admin-only; section 4.2/7 |
| BR-044–BR-045 | Public pending fields; section 6 |
| BR-050–BR-052 | JWT + server-side auth; section 3/4 |
| FR-097–FR-102 | JWT verification and role-based auth; section 3/4 |
| ASM-AMB-01…23 | Preserved unresolved; section 14 |

---

## 14. Unresolved decisions and dependencies

| ID | Item | Authorization impact |
|---|---|---|
| ASM-AMB-01 | Volunteer create/manage vs §4.3 | Volunteer permission cells unresolved |
| ASM-AMB-04/22 | Admin donate/respond/create scope | Admin permission cells unresolved |
| ASM-AMB-05 | Demotion/Admin-block/self-block | Admin role/status actions unresolved |
| ASM-AMB-09/10 | Donate roles + transition matrix | donate/status endpoints unresolved |
| ASM-AMB-15 | JWT mechanics | auth middleware mechanics deferred |
| ASM-AMB-17 | Chatbot access scope | chatbot permission unresolved |
| ASM-AMB-18 | Blocked-user behavior | only create restriction enforced |
