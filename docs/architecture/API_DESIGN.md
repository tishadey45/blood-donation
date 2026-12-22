# API Design — Blood Donation Management System

| Field | Value |
|---|---|
| Document ID | BDMS-API |
| Version | 2.0 |
| Status | Approved baseline (Stage 2.1 re-baselining) |
| Date | 2026-12-22 |
| Scope | REST API conventions, endpoint catalog, validation rules, response/error envelopes, and traceability. No implementation code. |
| Sources | `docs/assignment/Assignment-10_CAT_0002.pdf`; Stage 1 v2.1 baselines: `docs/requirements/SRS.md`, `docs/requirements/ACCEPTANCE_CRITERIA.md`, `docs/domain/BUSINESS_RULES.md`; ADR-0006, ADR-0007, ADR-0012, ADR-0013, ADR-0014, ADR-0015 |
| Related documents | `AUTHORIZATION.md`, `DATABASE_DESIGN.md`, `ARCHITECTURE.md` |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-22 | Initial API design against the superseded v1.0 product model (requests/responses/notifications/expiry/contact fields). |
| 2.0 | 2026-12-22 | Stage 2.1 re-baselining: donation requests, public pending listing, public donor search, funding, chatbot, admin/volunteer management; JWT on private routes; expiry/notifications/contact-disclosure removed. |

---

## 1. Purpose and scope

This document defines the HTTP API for the BDMS MVP: conventions, authentication boundary, endpoint catalog, validation, error handling, and traceability. It does not define application code, storage schemas, or authorization implementation details (see `AUTHORIZATION.md` and `DATABASE_DESIGN.md`).

The API exposes only assignment-supported capabilities. No endpoint exists for notifications, request expiry, messaging, inventory, appointments, lab results, eligibility decisions, cooldowns, role demotion, or content management (undefined `ASM-AMB-06`).

---

## 2. Base paths and versioning

| Area | Path | Owner |
|---|---|---|
| Application REST API | `/api/v1/*` | Express application |
| Authentication API | `/api/auth/*` | Better Auth handler (library-owned; unversioned) |
| Operational health | `/healthz` | Express infrastructure |

**Versioning rules:** `/api/v1` is the only application API version in MVP. Backward-incompatible changes require `/api/v2` or a documented deprecation period. Better Auth paths are defined by the library version.

All content is JSON (`Content-Type: application/json; charset=utf-8`). HTTP body size limit is bounded (recommended 100 KB; final value set at implementation).

---

## 3. Authentication and session boundary

- Private `/api/v1/*` requests require a verified JWT (ADR-0014). Missing/invalid token → `401 UNAUTHENTICATED`.
- Public `/api/v1/*` routes (registration, public pending list, public donor search) require no JWT.
- Better Auth owns `/api/auth/sign-in/email`, `/api/auth/sign-out`, and session retrieval; exact paths follow the installed Better Auth version.
- `POST /api/v1/auth/register` is the only registration entry point. Direct public Better Auth sign-up is disabled/blocked.
- Wrong role → `403 FORBIDDEN`; cross-owner resource → `404 NOT_FOUND` with no data.
- Frontend route guards are UX-only; every endpoint is authorized server-side (`AUTHORIZATION.md`).

---

## 4. Request and response conventions

### 4.1 Success envelope

Single resource: `{ "data": { } }`
List resource: `{ "data": [ ], "meta": { "page": 1, "pageSize": 20, "total": 0 } }`

### 4.2 Error envelope

```json
{
  "error": { "code": "VALIDATION_ERROR", "message": "Safe message", "details": [ { "field": "bloodGroup", "issue": "..." } ] },
  "requestId": "..."
}
```

- `details` is optional and never echoes passwords or other users' data.
- Error messages are safe and never contain stack traces, database errors, or secrets.

### 4.3 HTTP status codes and error codes

| HTTP | Error code | Meaning |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Malformed JSON, missing/invalid field, unknown field, invalid enum/date, malformed ObjectId, district/upazila mismatch |
| 401 | `UNAUTHENTICATED` | Missing/invalid/expired JWT or session |
| 403 | `FORBIDDEN` | Authenticated actor lacks required role/capability |
| 404 | `NOT_FOUND` | Resource does not exist or is not visible (cross-owner hidden as 404) |
| 409 | `EMAIL_IN_USE` | Registration email already exists |
| 409 | `INVALID_STATE_TRANSITION` | Invalid request-status transition or account-status action |
| 413 | `PAYLOAD_TOO_LARGE` | Body exceeds configured limit |
| 429 | `RATE_LIMITED` | Reserved; thresholds not defined |
| 500 | `INTERNAL_ERROR` | Unexpected server failure |
| 503 | `SERVICE_UNAVAILABLE` | Dependency unavailable |

Success: `200` reads/updates, `201` creation, `204` optional no-body.

### 4.4 Dates, times, IDs, and enums

- Server timestamps (`createdAt`, `updatedAt`, `donatedAt`, `date`) are ISO 8601 UTC.
- `donationDate` is `YYYY-MM-DD`; `donationTime` is `HH:mm`.
- Application resource IDs are 24-hex ObjectId strings.
- `userId` values are Better Auth user identifiers as exposed by the adapter.
- Enums are uppercase exact values as in `DATABASE_DESIGN.md` §4.

### 4.5 Pagination, filtering, and sorting

- Query: `page` (≥1, default 1), `pageSize` (1–100, default 20).
- `meta.page`, `meta.pageSize`, `meta.total`.
- Sorting fixed per endpoint (typically `createdAt desc`); clients cannot supply arbitrary sort fields.
- Filters are exact enum matches only. No free-text/regex search.
- Donor search filters follow `ASM-AMB-14` (required/optional unresolved).

### 4.6 Strict validation and unknown fields

All bodies, query, and path params validated with Zod strict schemas. Unknown fields → `400`. Server-owned fields (`role`, `status`, `requesterId`, `donatedBy*`, `email`) are never writable from client input.

---

## 5. Endpoint catalog

Permission IDs refer to `SRS.md` §3.3; FRs refer to `SRS.md` §4.

### 5.1 Authentication, session, and current user

| Method & path | Permission | FRs | Request | Response / notes |
|---|---|---|---|---|
| `POST /api/v1/auth/register` | Public (PERM-002) | FR-001–FR-008 | `{ email, name, avatar, bloodGroup, district, upazila, password, confirmPassword }` | `201` `{ data: { user: { id, name, email, avatar, bloodGroup, district, upazila, role, status } } }`. Role always `DONOR`, status `ACTIVE`; any `ADMIN`/`VOLUNTEER`/other role ignored/rejected. Duplicate email → `409 EMAIL_IN_USE`. No email verification. |
| `/api/auth/sign-in/email` | Public (PERM-003) | FR-012–FR-014 | Better Auth contract | Session cookie/JWT; invalid credentials → `401`. |
| `/api/auth/sign-out` | Authenticated (PERM-003) | FR-015 | Better Auth contract | Ends session. |
| `/api/auth/get-session` | Public/session | FR-012 | Better Auth contract | Current session or null. |
| `GET /api/v1/me` | Authenticated | FR-017–FR-018, FR-100 | — | `{ data: { user: { id, name, email, avatar, district, upazila, bloodGroup, role, status } } }`. Own data only. |

### 5.2 Profile

| Method & path | Permission | FRs | Request | Response / notes |
|---|---|---|---|---|
| `PUT /api/v1/me/profile` | Authenticated (PERM-006) | FR-017–FR-024 | `{ name, avatar, bloodGroup, district, upazila }` | Updates own profile. `email`/`role`/`status` not accepted; email immutable (`FR-022`). Same validation as registration for name/avatar/blood group/district/upazila (`FR-023`). |

### 5.3 Donation requests

| Method & path | Permission | FRs | Request | Response / notes |
|---|---|---|---|---|
| `GET /api/v1/donation-requests/public` | Public (PERM-004) | FR-053–FR-057 | `page?`, `pageSize?` | Only `pending` requests; each item: `recipientName`, `location` (district/upazila), `bloodGroup`, `donationDate`, `donationTime`, `id`. No donor name/email/contact (`BR-045`). Route is proposed; public UI route `ASM-AMB-08`. |
| `GET /api/v1/donation-requests` | Authenticated (PERM-008/PERM-013) | FR-025–FR-034, FR-043–FR-044, FR-087 | `status?`, `page?`, `pageSize?` | Donor: own requests only. Admin/Volunteer: all requests with filtering. Table fields per `FR-027`. |
| `POST /api/v1/donation-requests` | Donor/`ACTIVE` (PERM-007) | FR-035–FR-038 | `{ recipientName, recipientDistrict, recipientUpazila, hospitalName, fullAddress, bloodGroup, donationDate, donationTime, requestMessage }` | `201` created with `status: "pending"`. Requester name/email derived from logged-in user; client-supplied identity ignored. `BLOCKED` → denied. Admin/Volunteer create scope `ASM-AMB-22`/`ASM-AMB-01` unresolved. |
| `GET /api/v1/donation-requests/:id` | Authenticated (PERM-010) | FR-058–FR-059 | — | Private details: all creation fields. Guest → redirect/deny. |
| `PATCH /api/v1/donation-requests/:id` | Owner Donor / Admin (PERM-009) | FR-040 | Any editable field(s) | Update request. Ownership enforced; Admin all-requests scope (`FR-043`). No status/identity fields. |
| `DELETE /api/v1/donation-requests/:id` | Owner Donor / Admin (PERM-009) | FR-041 | — | Deletes own (Donor) or all (Admin) request after confirmation; hard/soft semantics `ASM-AMB-23`. |
| `POST /api/v1/donation-requests/:id/donate` | Authenticated (PERM-011) | FR-060–FR-063 | — (empty body) | `pending → inprogress`; donor identity (`donatedBy*`) is derived from the authenticated user, never client-supplied. Allowed roles/multiple donors/non-pending confirm `ASM-AMB-09`. Non-`pending` → `409 INVALID_STATE_TRANSITION`. |
| `POST /api/v1/donation-requests/:id/status` | Donor own / Admin / Volunteer (PERM-012) | FR-047–FR-048 | `{ status: "done" \| "canceled" }` | `inprogress → done`/`canceled`. Full role-transition matrix `ASM-AMB-10`; Volunteer §4.3 status-only. Non-`inprogress` → `409 INVALID_STATE_TRANSITION`. |

### 5.4 Public donor search (Challenge)

| Method & path | Permission | FRs | Request | Response / notes |
|---|---|---|---|---|
| `GET /api/v1/donors/search` | Public (PERM-005) | FR-109–FR-113 | `bloodGroup`, `district`, `upazila` | No data by default; results after search. Whether each filter is required or optional remains unresolved (`ASM-AMB-14`); result fields also `ASM-AMB-14`. No email/contact. Route proposed; UI route `ASM-AMB-08`. |

### 5.5 Funding

| Method & path | Permission | FRs | Request | Response / notes |
|---|---|---|---|---|
| `GET /api/v1/funds` | Authenticated (PERM-017) | FR-091–FR-092 | `page?`, `pageSize?` | All funds table: `userName`, `amount`, `date`. |
| `POST /api/v1/funds/give` | Authenticated (PERM-017) | FR-093–FR-094 | `{ amount }` | Initiates Give Fund via SSLCommerz/Stripe. Provider/currency/return/webhook `ASM-AMB-16`. |

### 5.6 Admin management

| Method & path | Permission | FRs | Request | Response / notes |
|---|---|---|---|---|
| `GET /api/v1/admin/users` | Admin (PERM-014) | FR-071–FR-073 | `status?`, `page?`, `pageSize?` | All users: `avatar`, `email`, `name`, `role`, `status`; filter `ACTIVE`/`BLOCKED`. |
| `POST /api/v1/admin/users/:id/block` | Admin (PERM-014) | FR-074 | `{ }` | `ACTIVE → BLOCKED`; already blocked → `409 INVALID_STATE_TRANSITION`. Blocked cannot create requests. |
| `POST /api/v1/admin/users/:id/unblock` | Admin (PERM-014) | FR-075 | `{ }` | `BLOCKED → ACTIVE`; already active → `409`. |
| `POST /api/v1/admin/users/:id/make-volunteer` | Admin (PERM-015) | FR-076 | `{ }` | `DONOR → VOLUNTEER`. |
| `POST /api/v1/admin/users/:id/make-admin` | Admin (PERM-015) | FR-077 | `{ }` | `DONOR`/`VOLUNTEER → ADMIN`. Demotion/Admin-block/self-block `ASM-AMB-05`. |

### 5.7 Dashboard statistics (Admin + Volunteer)

| Method & path | Permission | FRs | Request | Response / notes |
|---|---|---|---|---|
| `GET /api/v1/dashboard/stats` | Admin, Volunteer (PERM-016) | FR-066–FR-070, FR-085 | — | Dashboard-home statistics: welcome + 3 cards (total user(Donors), total funding, total blood donation request). Accessible to Admin and Volunteer only; Donor is denied (Donor home shows recent own requests, not these cards). Card presence is confirmed; metric calculations/classification remain `ASM-AMB-02`/`ASM-AMB-03`. |

### 5.8 Chatbot (Challenge)

| Method & path | Permission | FRs | Request | Response / notes |
|---|---|---|---|---|
| `POST /api/v1/chatbot` | Access scope `ASM-AMB-17` | FR-103–FR-108 | `{ message }` | General blood-donation answer + healthcare-professional disclaimer. Provider/route/persistence `ASM-AMB-17`. |

### 5.9 Operational endpoint

| Method & path | Permission | Notes |
|---|---|---|
| `GET /healthz` | Public | Liveness/readiness; no business data, secrets, or DB contents. |

---

## 6. Validation rules

### 6.1 Accounts and profile

| Field | Rule |
|---|---|
| `email` | Valid email, normalized lowercase, max 254; unique; immutable after registration |
| `password` / `confirmPassword` | Minimum 8 chars; must match; never logged/returned |
| `name` | String, trimmed, length 1–100 |
| `avatar` | ImageBB URL — API-facing field; persisted as Better Auth `image` (ADR-0016; mechanics `ASM-AMB-13`) |
| `bloodGroup` | One of the 8 values |
| `district` / `upazila` | From `bangladesh-geocode`; upazila belongs to district |
| `role` / `status` | Never accepted from client; server-owned |

### 6.2 Donation requests

| Field | Rule |
|---|---|
| `recipientName` | Trimmed, length 1–100 |
| `recipientDistrict` / `recipientUpazila` | Dataset values; upazila belongs to district |
| `hospitalName` | Trimmed, length 1–150 |
| `fullAddress` | Trimmed, length 1–250 |
| `bloodGroup` | One of the 8 values |
| `donationDate` | `YYYY-MM-DD` valid calendar date |
| `donationTime` | `HH:mm` |
| `requestMessage` | Trimmed, length 1–1000 |
| `status` | `pending`/`inprogress`/`done`/`canceled`; never accepted on create |
| Path IDs | 24-hex ObjectId |

### 6.3 Funding / admin / chatbot

| Field | Rule |
|---|---|
| `amount` | Positive number (currency/limits `ASM-AMB-16`) |
| `status` (admin user filter) | `ACTIVE`/`BLOCKED` |
| `message` (chatbot) | Trimmed, bounded length |
| `status` (status update) | `done`/`canceled` only |

---

## 7. Public vs private field summary

| Surface | Public fields | Private fields |
|---|---|---|
| Public pending list | recipient name, location (district/upazila), blood group, date, time, id | (none) |
| Public donor search | search result fields per `ASM-AMB-14` | email/contact never |
| Private details | all creation fields (authenticated) | (n/a) |
| Profile / me | (n/a) | name, email, avatar, district, upazila, blood group, role, status |
| Funding table | (n/a) | user name, amount, date |
| Admin user list | (n/a) | avatar, email, name, role, status |

Email appears only in authenticated contexts (own profile/me, private details requester snapshot, admin user list). No public endpoint returns email or other contact.

---

## 8. Rate limiting and abuse protections

- Numeric thresholds are **not defined**; no rate-limit policy is invented.
- Secure-by-default controls: strict Zod validation, body size limit, JWT verification, origin checks, Pino redaction, and HTTPS in production.

---

## 9. Traceability and coverage

### 9.1 Functional requirement coverage

| FR range | Endpoints / enforcement |
|---|---|
| FR-001–FR-016 | `/api/v1/auth/register`, Better Auth sign-in/out/session, `/api/v1/me`; no email verification/reset/social login |
| FR-017–FR-024 | `/api/v1/me`, `PUT /api/v1/me/profile` (email immutable) |
| FR-025–FR-052 | `/api/v1/donation-requests*` create/list/detail/edit/delete/status |
| FR-053–FR-065 | `/api/v1/donation-requests/public`, private details, donate confirm |
| FR-066–FR-084 | `/api/v1/admin/users*` (block/unblock, make volunteer/admin), `/api/v1/dashboard/stats`, `/api/v1/donation-requests*` (all-request management) |
| FR-085–FR-090 | `/api/v1/dashboard/stats` (Volunteer home), `/api/v1/donation-requests*` (view all + status-only) |
| FR-091–FR-096 | `/api/v1/funds*` |
| FR-097–FR-102 | JWT middleware on private routes; public routes JWT-free |
| FR-103–FR-108 | `/api/v1/chatbot` |
| FR-109–FR-113 | `/api/v1/donors/search` |
| FR-114–FR-137 | Client pages; no API change (UI requirements) |

### 9.2 Explicit absence checklist

The API has no endpoint, field, or status for: notifications, request expiry, messaging, inventory, appointments, lab results, eligibility/cooldown decisions, compatibility matching, role demotion, content management (undefined), password reset, or account deletion.

---

## 10. Unresolved decisions

| ID | Item | API impact |
|---|---|---|
| ASM-AMB-01 | Volunteer create/manage vs status-only | volunteer endpoints scope |
| ASM-AMB-05 | Demotion/Admin-block/self-block | admin role/status endpoints |
| ASM-AMB-08 | Unspecified UI routes | public/private page routes proposed only |
| ASM-AMB-09 | Donate roles/multiple donors/non-pending | donate endpoint |
| ASM-AMB-10 | Full transition matrix | status endpoint |
| ASM-AMB-14 | Search filters/result fields | donor search endpoint |
| ASM-AMB-15 | JWT mechanics | auth middleware |
| ASM-AMB-16 | Payment provider/currency | funding endpoints |
| ASM-AMB-17 | Chatbot provider/access/route | chatbot endpoint |
| ASM-AMB-18 | Blocked-user behavior | block/unblock + create restriction only |
| ASM-AMB-23 | Hard/soft delete | delete endpoint |
