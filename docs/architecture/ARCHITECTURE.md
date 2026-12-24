# Architecture — Blood Donation Management System

| Field | Value |
|---|---|
| Document ID | BDMS-ARCH |
| Version | 2.0 |
| Status | Approved baseline (Stage 2.1 re-baselining) |
| Date | 2026-12-22 |
| Scope | System architecture, component responsibilities, integration, deployment, security boundaries, risks, and traceability. No application code. |
| Sources | `docs/assignment/Assignment-10_CAT_0002.pdf`; Stage 1 v2.1 baselines: `docs/requirements/PRD.md`, `docs/requirements/SRS.md`, `docs/requirements/USE_CASES.md`, `docs/requirements/ACCEPTANCE_CRITERIA.md`, `docs/domain/BUSINESS_RULES.md` |
| Related documents | `DATABASE_DESIGN.md`, `API_DESIGN.md`, `AUTHORIZATION.md`, `ADR/README.md` |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-22 | Initial architecture baseline against the superseded v1.0 product model (REQUESTER role, expiry, notifications, contact policy). |
| 2.0 | 2026-12-22 | Stage 2.1 assignment-aligned re-baselining: roles `ADMIN`/`DONOR`/`VOLUNTEER`, status `ACTIVE`/`BLOCKED`, request lifecycle `pending`/`inprogress`/`done`/`canceled`, funding, JWT, chatbot, public donor search, ImageBB, district/upazila; expiry/notifications/contact policy removed. |

---

## 1. Purpose and scope

This document defines the technical architecture for the Blood Donation Management System (BDMS) MVP described by the official assignment and the Stage 1 v2.1 requirements baseline. It describes the system shape, frontend and backend responsibilities, backend modular structure, authentication and authorization approach, data and API overviews, the added funding/chatbot/search/avatar subsystems, frontend-backend communication, environment and secret management, deployment options for the independent client and server repositories, risks, unresolved ambiguities, and traceability.

Detailed designs are split as follows:

| Document | Content |
|---|---|
| `DATABASE_DESIGN.md` | MongoDB Atlas collections, fields, relationships, indexes, transactions, retention. |
| `API_DESIGN.md` | REST `/api/v1` conventions, endpoint catalog, request/response rules, error codes, validation. |
| `AUTHORIZATION.md` | Authentication, JWT verification, permission matrix, ownership, public/private rules, threat model. |
| `ADR/README.md` and `ADR-0001`–`ADR-0016` | Accepted architecture decisions with alternatives and consequences. |

**Out of scope:** application code, dependency installation, package manifests, Git operations, and any feature not required by the assignment.

---

## 2. Approved Stage 2.1 decisions and conditions

| ID | Approved decision |
|---|---|
| S2-D1 | `docs/` remains at the workspace root for now. No separate documentation repository and no duplication into `client/` or `server/`. |
| S2-D2 | Authenticated frontend API flows use a typed `apiClient`. Server Components are preferred for suitable public pages. No additional data-fetching or form libraries are introduced initially unless a clear need is demonstrated. |
| S2-D3 | Structured JSON logging uses Pino with sensitive-data redaction. |
| S2-D4 | Testing uses Vitest, Supertest, an isolated MongoDB replica-set test environment, and separate CI pipelines for client and server. |
| S2-D5 | Server timestamps are stored in UTC and displayed appropriately; `donationDate`/`donationTime` are stored as entered date/time values (no timezone interpretation is mandated by the assignment). |
| S2-D6 | Styling uses Tailwind CSS utilities plus one assignment-allowed component library (Daisy UI selected as a project-level decision) — ADR-0008. |

**Mandatory conditions:** authentication must use Better Auth with MongoDB Adapter plus JWT with role-based authentication, and the integration must be documented and validated (section 7; ADR-0004/ADR-0014). Frontend route protection never replaces backend authorization. No request expiry, no notifications, no contact-disclosure policy, and no medical-eligibility/cooldown logic may be introduced. Unresolved Stage 1 `ASM-AMB` items remain unresolved. No features outside the assignment may be added.

---

## 3. Architecture principles

1. **Two independent deployables and repositories:** `client/` (Next.js + TypeScript) and `server/` (Express + TypeScript) are built, tested, and deployed separately.
2. **Server is the only authority:** authentication, JWT verification, role/status authorization, ownership, state transitions, and public/private data rules are enforced in Express. Next.js guards are UX-only.
3. **Deny by default:** every non-public capability requires a valid session/JWT, an allowed role, and any ownership check.
4. **Public/private by construction:** public endpoints return only assignment-listed public fields; private endpoints require JWT. No contact-disclosure presenters.
5. **Minimal data:** no clinical/eligibility fields, no compatibility data, no phone, no notifications, no expiry fields.
6. **Modular server boundaries:** handler → application service → domain module → repository/adapter. MongoDB access is isolated in repositories.
7. **Explicit, validated external integration:** Better Auth + JWT, payment provider, AI provider, and ImageBB are treated as risks to validate, not assumptions.
8. **Boring, bounded infrastructure:** one Express service, one Next.js app, one MongoDB Atlas database per environment. No queues, workers, or background jobs.

---

## 4. System context

```mermaid
flowchart LR
    user[Guest / Donor / Volunteer / Admin]
    adminops[Operations operator]

    subgraph Client[client repo: Next.js + TypeScript]
        pages[Public and authenticated pages]
        authui[Better Auth React client]
        apiclient[Typed apiClient with JWT]
        rewrites[Next.js rewrites /api/*]
    end

    subgraph Server[server repo: Express + TypeScript]
        authhandler[Better Auth handler /api/auth/*]
        middleware[Request ID, auth, JWT, role, error middleware]
        modules[/api/v1 modules/]
        domain[Domain rules and presenters]
        repos[Repositories]
    end

    subgraph Atlas[MongoDB Atlas]
        authcol[(user, session, account, verification)]
        appcol[(donationRequests, funds)]
    end

    user --> pages
    pages --> authui
    pages --> apiclient
    authui --> rewrites
    apiclient --> rewrites
    rewrites --> authhandler
    rewrites --> middleware
    middleware --> modules
    modules --> domain
    domain --> repos
    authhandler --> authcol
    repos --> authcol
    repos --> appcol
    adminops -. DB-edit Admin bootstrap .-> authcol
```

**Trust boundaries:**
1. Browser/client code is untrusted.
2. Next.js server (rewrites and optional Server Components) is a transport/render layer, not an authorization boundary.
3. Express is the trust boundary for all `/api/v1` behavior, JWT verification, and session validation.
4. MongoDB Atlas is reachable only by the server and operational scripts.

---

## 5. Frontend architecture (`client/`)

### 5.1 Technology and structure

- Next.js (App Router) + TypeScript.
- Tailwind CSS utilities + Daisy UI component library (ADR-0008).
- Better Auth React client for sign-in, sign-out, and session display (UX only).
- Typed `apiClient` for authenticated API flows with JWT (ADR-0014); no TanStack Query/React Hook Form/Redux initially (S2-D2).
- Server Components for suitable public/static pages; Client Components for authenticated flows, forms, and mutations.

Proposed route grouping:

| Route group | Audience | Screens |
|---|---|---|
| `(public)` | Guest | Home, public pending requests, public donor search, login, register |
| `(donor)` | Donor | Dashboard home, create/edit/delete own requests, My Donation Requests, private details, profile |
| `(volunteer)` | Volunteer | Dashboard home, All Blood Donation Request (status-only), profile |
| `(admin)` | Admin | Dashboard home + stats, All Users, All Blood Donation Request, profile |

### 5.2 Responsibilities

- Render required fields, states, errors, empty states, and the chatbot healthcare-professional disclaimer.
- Perform client-side validation for UX that mirrors server rules; server validation remains authoritative.
- Send the JWT on private API calls and `credentials: "include"` for Better Auth session calls on same-origin routes.
- Display role-appropriate navigation based on session/`/api/v1/me`, but never treat hidden links/redirects as security.
- Never import server code, database drivers, or secrets; never embed payment/AI/ImageBB keys.
- Format timestamps for display; store UTC, display as needed.
- Use the new X logo and a sidebar (not top-navbar) responsive dashboard layout (`FR-123`, `FR-126`).

### 5.3 Frontend route protection

Next.js middleware or layout checks may redirect unauthenticated users or hide navigation for usability. They are **not** authorization: every protected capability is re-checked in Express using the persisted role/status and JWT (`AUTHORIZATION.md`).

---

## 6. Backend architecture (`server/`)

### 6.1 Technology and composition

- Express + TypeScript on Node.js.
- Better Auth mounted at `/api/auth/*`; application REST API at `/api/v1/*`; JWT verification middleware for private routes.
- MongoDB Node.js driver; one `MongoClient` per process; Atlas replica set.
- Zod for environment and request validation; Pino for structured JSON logging (S2-D3).

Proposed directory layout:

```
server/src/
  app.ts                  # Express composition: request context, Better Auth handler, JSON parser, JWT auth, routes, error handler
  server.ts               # env validation, DB connect, HTTP listen, graceful shutdown
  config/
    env.ts                # Zod-validated environment
    db.ts                 # MongoClient and Db lifecycle
  auth/
    auth.ts               # Better Auth instance with MongoDB adapter
    jwt.ts                # JWT verification helper (ADR-0014)
    session.ts            # session/token resolution helper
  middleware/
    request-context.ts    # requestId, logger child
    authenticate.ts       # JWT/session -> persisted user -> req.auth
    authorize.ts          # role guard per capability
    validate.ts           # Zod request validation
    error-handler.ts      # standard error envelope mapping
  lib/
    http-error.ts
    response.ts
    pagination.ts
    logger.ts
  modules/
    identity/             # registration orchestration, user status, profile fields
    profile/              # profile view/edit (email immutable)
    requests/             # donation request create/edit/delete/status/donate
    donors/               # public donor search
    funding/              # funds list + Give Fund initiation
    chatbot/              # AI chatbot proxy + disclaimer
    admin/                # user list, block/unblock, make volunteer/admin, all requests, stats
    platform/             # cross-cutting interfaces
  routes/
    index.ts              # route composition under /api/v1
  scripts/
    provision-indexes.ts  # index rollout/verification
  tests/
```

### 6.2 Layering rules

| Layer | Responsibility | Must not |
|---|---|---|
| Routes/controllers | HTTP mapping, Zod parsing, calling one application service, mapping result to envelope | Access MongoDB directly, contain business rules |
| Application services | Use-case orchestration, ownership checks, transaction boundaries | Contain raw HTTP concerns |
| Domain modules | Pure rules: state transitions, validation, presenter field selection | Import Express, MongoDB driver, or UI |
| Repositories | MongoDB queries, index-aware reads, conditional updates | Make authorization decisions or return raw documents |
| Platform | Config, logging, error types, request context | Depend on feature modules |

### 6.3 Modules

| Module | Owns | Key FRs |
|---|---|---|
| `identity` | Registration orchestration, role/status/name/avatar/bloodGroup/district/upazila on `user`, session/user resolution | FR-001–FR-016 |
| `profile` | Profile view/edit with immutable email | FR-017–FR-024 |
| `requests` | Donation request create/edit/delete/view, status transitions, donate confirm, public pending list | FR-025–FR-065 |
| `donors` | Public donor search by blood group/district/upazila | FR-109–FR-113 |
| `funding` | Funds list and Give Fund payment initiation | FR-091–FR-096 |
| `chatbot` | AI chatbot proxy + healthcare-professional disclaimer | FR-103–FR-108 |
| `admin` | User list, block/unblock, make volunteer/admin, all requests, dashboard stats | FR-043–FR-044, FR-066–FR-084 |
| `platform` | Config, logging, error handling, request IDs | NFR-008, NFR-018 |

Cross-module operations (for example Admin block/unblock affecting request creation) are orchestrated in application services; modules do not import each other's controllers or repositories directly.

---

## 7. Authentication and authorization overview (Better Auth + JWT)

Better Auth provides email/password authentication and server-side sessions. JWT provides token verification and role-based authorization for private `/api/v1` APIs. The two are layered, and their exact coexistence mechanics are an open item (`ASM-AMB-15`), validated in ADR-0014.

### 7.1 Authentication (Better Auth)

- Better Auth shares the MongoDB database via its adapter; adapter-managed collections (`user`, `session`, `account`, `verification`) live alongside application collections.
- `user` is extended with server-owned `role` (`ADMIN`/`DONOR`/`VOLUNTEER`, `input: false`) and `status` (`ACTIVE`/`BLOCKED`, `input: false`), plus `bloodGroup`, `district`, `upazila`; avatar uses the `image` field via ImageBB (ADR-0016).
- Public Better Auth sign-up is disabled/blocked; the only registration path is `POST /api/v1/auth/register`, which always creates `DONOR`/`ACTIVE`.
- No email verification, forgot/reset password, or social login (`FR-009`–`FR-011`).

### 7.2 Authorization (JWT + role/status)

- Private `/api/v1` routes require a verified JWT (`FR-097`, `FR-099`). Missing/invalid tokens return `401` with no data.
- Role and status are read from persisted server-side data; client-supplied claims are never trusted (`FR-100`, `BR-051`).
- Public surfaces (home, public pending listing, public search, registration, login) require no JWT (`FR-101`, `BR-052`).
- Full matrix is in `AUTHORIZATION.md` §4.

---

## 8. Data overview

Full detail is in `DATABASE_DESIGN.md`. Summary:

- Better Auth collections: `user`, `session`, `account`, `verification` (adapter-managed).
- Application collections: `donationRequests`, `funds`.
- `donationRequests` status is exactly `pending`, `inprogress`, `done`, `canceled` (default `pending`). No expiry, no `neededBy`.
- `funds` stores name/amount/date plus deferred provider fields.
- No `notifications`, `moderationActions`, `donorProfiles`, or `donorResponses` collections exist.
- No clinical, eligibility, or compatibility fields exist.

---

## 9. API overview

Full detail is in `API_DESIGN.md`. Summary:

- Better Auth owns `/api/auth/*`; application API is REST under `/api/v1`; health is `GET /healthz`.
- JSON envelope: `{ data }` for single resources, `{ data, meta }` for lists, `{ error: { code, message, details? }, requestId }` for errors.
- Strict Zod validation; unknown fields rejected; enums uppercase; timestamps ISO 8601 UTC; `donationDate` `YYYY-MM-DD`; `donationTime` `HH:mm`; application IDs as 24-hex ObjectId strings.
- Public endpoints (no JWT): registration, public pending request list, public donor search. Private endpoints (JWT): profile, request management/private details/donate/status, funding, chatbot, admin, volunteer.

---

## 10. Added subsystems

### 10.1 Funding and payment (ADR-0013)

Private Funding page lists all funds (user name, amount, date) and provides a Give Fund action via **SSLCommerz or Stripe**. Provider, currency, visibility, and confirmation/webhook behavior are `ASM-AMB-16` unresolved; the architecture is provider-agnostic and does not assume either provider.

### 10.2 AI chatbot (ADR-0015)

A server-side chatbot endpoint provides general blood-donation knowledge (eligibility, preparation, process, aftercare) and enforces a healthcare-professional disclaimer. Provider/model/key/access/route/persistence are `ASM-AMB-17` unresolved.

### 10.3 Public donor search (Challenge)

Public search by blood group/district/upazila, with no default data and results shown after Search. Filter required/optional and result fields are `ASM-AMB-14` unresolved; route is `ASM-AMB-08`.

### 10.4 ImageBB avatar (ADR-0016)

Avatar upload uses ImageBB during registration and profile edit. Key placement and upload side are `ASM-AMB-13` unresolved.

### 10.5 District/upazila data

District and upazila selectors use the `bangladesh-geocode` dataset (`DEP-001`); upazila must belong to the selected district (`FR-005`, `BR-007`).

---

## 11. Frontend-backend communication

```mermaid
sequenceDiagram
    participant B as Browser (client origin)
    participant N as Next.js (rewrites)
    participant E as Express API
    participant D as MongoDB Atlas

    B->>N: POST /api/auth/sign-in/email
    N->>E: Proxy /api/auth/sign-in/email
    E->>D: Validate credentials / create session
    E-->>N: Session response (cookies)
    N-->>B: Session response
    B->>N: GET /api/v1/me (JWT)
    N->>E: Proxy /api/v1/me
    E->>E: verify JWT -> role/status -> presenter
    E->>D: Query user
    E-->>B: { data } (public fields only)
```

- Primary topology is same-origin rewrites (ADR-0009): `/api/:path*` on the Next.js origin forwards to `API_UPSTREAM_URL`.
- Private `/api/v1` calls carry the JWT; public calls do not.
- Error handling uses the standard envelope; the client maps codes to safe UI states.
- Direct cross-origin communication is a fallback only (allowlisted CORS, credentials, `SameSite=None; Secure`).

---

## 12. Validation and security boundaries

| Boundary | Controls |
|---|---|
| Browser → Next.js/Express | HTTPS in production; JSON body size limit; JWT verification on private routes; no secrets in `NEXT_PUBLIC_*`; React output escaping. |
| Request body/query | Zod strict schemas, enum/length/date validation, unknown-field rejection, ObjectId format; no regex filters on user input. |
| Persistence | Explicit field whitelists; immutable fields (`email`, `role`, `status`, ownership) only set by server logic; conditional updates. |
| Public data | Public pending list and donor search omit email/contact (`BR-045`, `BR-056`); private data only via JWT. |
| Logging | Pino structured JSON with redaction of authorization headers, cookies, passwords, tokens, email, and payment/AI secrets. |
| Auth/session | Better Auth session validation + JWT verification; `ACTIVE`/`BLOCKED` re-checked server-side. |
| Secrets | Environment-variable only; Zod-validated at startup; never in Git, client bundle, logs, or docs. |

---

## 13. Environment configuration and secret management

| Variable | Scope | Secret? | Purpose |
|---|---|---|---|
| `NODE_ENV` | server | No | Runtime mode |
| `PORT` | server | No | Local HTTP port |
| `MONGODB_URI` | server/scripts | Yes | Atlas connection string |
| `MONGODB_DB_NAME` | server/scripts | No | Per-environment database name |
| `BETTER_AUTH_SECRET` | server | Yes | Session/token signing secret |
| `BETTER_AUTH_URL` | server | No | Public Express/Better Auth origin; JWT issuer/audience and JWKS base URL; must be reachable by the backend |
| `CLIENT_ORIGIN` | server | No | Trusted origin allowlist |
| `JWT_SECRET` (or Better Auth-provided) | server | Yes | JWT signing/verification (`ASM-AMB-15`) |
| `PAYMENT_PROVIDER_KEY(S)` | server | Yes | SSLCommerz/Stripe keys (`ASM-AMB-16`) |
| `AI_PROVIDER_KEY` | server | Yes | Chatbot provider key (`ASM-AMB-17`) |
| `IMAGEBB_API_KEY` | server/client per `ASM-AMB-13` | Yes | Avatar upload key |
| `LOG_LEVEL` | server | No | Pino log level |
| `NEXT_PUBLIC_APP_URL` | client | No | Public app origin |
| `NEXT_PUBLIC_API_BASE_URL` | client | No | `/api/v1` base path |
| `API_UPSTREAM_URL` | client server runtime | No (internal) | Rewrite target; never exposed to browser |

**Rules:** separate Atlas database/credentials per environment; least-privilege DB user; `.env` ignored and `.env.example` committed; startup fails fast on missing/invalid env; no secrets in logs or error responses.

---

## 14. Deployment architecture and options

### 14.1 Recommended topology

| Component | Recommendation | Alternatives |
|---|---|---|
| Client | Vercel (Next.js) with per-PR previews | Self-hosted Next.js container |
| Server | Managed Node host (Railway/Render) | Fly.io, VPS/Docker |
| Database | MongoDB Atlas replica set; one database per environment | Standalone MongoDB (not recommended) |
| API routing | Same-origin Next.js rewrite `/api/*` → Express | Direct API subdomain with CORS |
| CI/CD | Separate client and server pipelines | Monorepo pipeline |

Provider/region/tier are project-level decisions to confirm before deployment; they are not assignment ambiguities.

### 14.2 Environments

| Environment | Client | Server | Database |
|---|---|---|---|
| Local | Next.js `http://localhost:3000` | Express `http://localhost:5000` | Atlas dev cluster or local replica set |
| Preview/staging | Per-PR preview | Preview service | Staging database |
| Production | Client deployment | Server deployment | Production Atlas database |

### 14.3 Database and index rollout

- Index creation via `scripts/provision-indexes.ts` run during rollout; no automatic production index builds.
- No automatic data seeding; initial Admin is a DB-edit bootstrap (`FR-078`).

---

## 15. Observability and logging

- **Pino** structured JSON logging with request-ID propagation, timestamp, level, event name, and minimal metadata.
- **Redaction:** `authorization`, `cookie`, `set-cookie`, passwords, tokens, session identifiers, email, and payment/AI/ImageBB keys are never logged.
- **Required events:** registration outcome (no credentials), login success/failure (no password), authorization denial, request created, status transition, donate confirm, admin block/unblock and role change, funding initiation (no card data), chatbot request (no prompt content), unexpected errors (sanitized).
- No medical/clinical logging.

---

## 16. Testing strategy (S2-D4)

- **Server tests:** Vitest for domain rules/services; Supertest for HTTP integration; isolated MongoDB replica set for indexes and conditional updates.
- **Client tests:** Vitest for component/unit logic.
- **Contract tests:** duplicated Zod schemas and district/upazila/blood-group/status constants verified against `API_DESIGN.md` and Stage 1 normative texts (ADR-0012).
- **Authorization/privacy matrix:** every `PERM-001–PERM-021` cell, ownership combination, public/private field rule, and unresolved-cell non-implementation tested.
- **Concurrency:** concurrent status transitions and donate confirm produce no invalid status.
- **CI:** separate pipelines for `client/` and `server/`.

---

## 17. Failure scenarios and risks

| ID | Scenario | Impact | Mitigation |
|---|---|---|---|
| RISK-01 | Better Auth + JWT coexistence fails | Auth unavailable | Validate in spike (ADR-0014); `ASM-AMB-15` release gate |
| RISK-02 | Role/status escalation | Privilege breach | Server-owned fields; role/status `input: false`; permission tests |
| RISK-03 | Public field leak (email/contact) | Privacy violation | Public presenters omit email/contact; privacy tests |
| RISK-04 | Rewrite breaks cookie/JWT/Host | Auth/CORS failure | Preview validation; fallback subdomain (ADR-0009) |
| RISK-05 | Payment provider unselected | Funding blocked | Provider-agnostic design; `ASM-AMB-16` release gate |
| RISK-06 | Chatbot unsafe/off-topic | Medical-safety issue | General-info scope + disclaimer; `ASM-AMB-17` |
| RISK-07 | ImageBB key exposed | Secret leak | Env-var only; `ASM-AMB-13` |
| RISK-08 | Blocked user scope unclear | Over/under-restriction | Only "cannot create request" enforced; `ASM-AMB-18` |
| RISK-09 | Cross-role transition matrix unclear | Wrong authorization | Confirmed transitions only; `ASM-AMB-10` |
| RISK-10 | Hard/soft delete unclear | Data loss/retention | `ASM-AMB-23` unresolved |

---

## 18. Unresolved assignment ambiguities (preserved)

All `ASM-AMB-01` through `ASM-AMB-23` remain **unresolved** and are defined in `PRD.md` §17, `SRS.md` §24.3, and `BUSINESS_RULES.md` §12. The architecture does not resolve them. Key architecture impacts:

| ID | Architecture impact |
|---|---|
| ASM-AMB-01 | Volunteer create/manage vs §4.3 status-only |
| ASM-AMB-02/03 | Dashboard total-funds / "total user(Donors)" metric |
| ASM-AMB-04/22 | Admin donate/respond/create beyond My Donation Requests |
| ASM-AMB-05 | Demotion, blocking Admin/self-block |
| ASM-AMB-06 | Content management undefined — no entities/endpoints |
| ASM-AMB-07 | Contact form behavior undefined — no backend workflow |
| ASM-AMB-08 | Unspecified public/private routes |
| ASM-AMB-09/10 | Donation-confirm roles; full status-transition matrix |
| ASM-AMB-11 | Default-role wording / canonical role enum |
| ASM-AMB-12 | Promoted/DB-created account profile field source |
| ASM-AMB-13 | ImageBB key/upload mechanics |
| ASM-AMB-14 | Donor search filters/result fields |
| ASM-AMB-15 | JWT mechanics |
| ASM-AMB-16 | Payment provider/currency/visibility |
| ASM-AMB-17 | Chatbot provider/access/route |
| ASM-AMB-18 | Blocked-user behavior beyond create restriction |
| ASM-AMB-19 | Challenge-vs-bonus scoring |
| ASM-AMB-20 | Required chart forms/scope |
| ASM-AMB-21 | p2 donor-summary omission (no architecture effect) |
| ASM-AMB-23 | Hard/soft delete and retention |

---

## 19. Stage 1 traceability

### 19.1 Components to requirements

| Component / artifact | Primary FRs | Primary NFRs | Key BRs |
|---|---|---|---|
| Next.js client | FR-114–FR-137 | NFR-010, NFR-011, NFR-019 | BR-055 |
| Express API + middleware | FR-097–FR-102 | NFR-003, NFR-004, NFR-008 | BR-050–BR-052 |
| `identity` + Better Auth | FR-001–FR-016 | NFR-002 | BR-001–BR-012 |
| `profile` | FR-017–FR-024 | NFR-008 | BR-018–BR-022 |
| `requests` | FR-025–FR-065 | NFR-012 | BR-023–BR-036 |
| `donors` (search) | FR-109–FR-113 | NFR-015 | BR-047 |
| `funding` | FR-091–FR-096 | NFR-007, NFR-017 | BR-048–BR-049 |
| `chatbot` | FR-103–FR-108 | NFR-016 | BR-053–BR-054 |
| `admin` | FR-043–FR-044, FR-066–FR-084 | NFR-001, NFR-004 | BR-013, BR-016–BR-017, BR-033, BR-037–BR-040 |
| MongoDB Atlas | persistence for all FRs | NFR-012, NFR-015 | BR-003, BR-025 |

### 19.2 Document map

| Document | Role |
|---|---|
| `ARCHITECTURE.md` | Overall system, communication, deployment, risks, traceability |
| `DATABASE_DESIGN.md` | Collections, fields, relationships, indexes, transactions |
| `API_DESIGN.md` | Endpoint catalog, validation, envelopes, errors |
| `AUTHORIZATION.md` | Auth/JWT/role/status/ownership and threat model |
| `ADR/README.md` | Decision register and status |
| `ADR-0001`–`ADR-0016` | Accepted/superseded decision records |
