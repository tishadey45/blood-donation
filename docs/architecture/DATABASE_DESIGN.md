# Database Design — Blood Donation Management System

| Field | Value |
|---|---|
| Document ID | BDMS-DB |
| Version | 2.0 |
| Status | Approved baseline (Stage 2.1 re-baselining) |
| Date | 2026-12-22 |
| Scope | MongoDB Atlas collection design, relationships, indexes, constraints, transactions, and data lifecycle. No implementation code. |
| Sources | `docs/assignment/Assignment-10_CAT_0002.pdf`; Stage 1 v2.1 baselines: `docs/requirements/SRS.md`, `docs/requirements/ACCEPTANCE_CRITERIA.md`, `docs/domain/BUSINESS_RULES.md`; ADR-0003, ADR-0004, ADR-0011, ADR-0013 |
| Related documents | `API_DESIGN.md`, `AUTHORIZATION.md`, `ARCHITECTURE.md` |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-22 | Initial database design against the superseded v1.0 product model (donorProfiles, bloodRequests, donorResponses, notifications, moderationActions, expiry). |
| 2.0 | 2026-12-22 | Stage 2.1 re-baselining: `donationRequests` + `funds` + Better Auth `user` fields; `pending`/`inprogress`/`done`/`canceled`; `ACTIVE`/`BLOCKED`; district/upazila; no expiry/notifications/contact fields. |

---

## 1. Purpose and scope

This document defines the persistent data model for the BDMS MVP using MongoDB Atlas. It covers Better Auth adapter-managed collections, application collections, field constraints, relationships, indexes, transaction boundaries, and data-minimization rules. It does not define application code, API envelopes, or authorization flows.

---

## 2. Database approach

- **Engine:** MongoDB Atlas, replica set recommended for production safety. One database per environment (local/dev, preview/staging, production).
- **Access:** Only the Express server and operational scripts connect to MongoDB. The Next.js client never connects.
- **Driver:** Official MongoDB Node.js driver with a single shared `MongoClient`; Better Auth shares the same database via its adapter.
- **Naming:** Better Auth adapter collections use default names (`user`, `session`, `account`, `verification`). Application collections use camelCase plural names: `donationRequests`, `funds`.
- **IDs:** Application resources use MongoDB `ObjectId` (`_id`) serialized as 24-hex strings in APIs. `userId`/`requesterId`/`donatedByUserId` reference the Better Auth user identifier using the adapter's type/representation.
- **Timestamps:** server timestamps (`createdAt`, `updatedAt`, `donatedAt`, `date`) are stored in UTC. `donationDate` is a date-only string `YYYY-MM-DD`; `donationTime` is a time string `HH:mm` (the assignment gives no timezone interpretation for these).

---

## 3. Collections and relationships

```mermaid
erDiagram
    USER ||--o{ DONATION_REQUESTS : "creates"
    USER ||--o{ DONATION_REQUESTS : "confirms donation"
    USER ||--o{ FUNDS : "gives"
```

Relationship rules:
- A `DONOR`/`ADMIN` (or any `ACTIVE` user permitted to create) can own many `donationRequests`; ownership is `requesterId`. Admin/Volunteer creation scope is `ASM-AMB-01`/`ASM-AMB-22` unresolved.
- A donation request records the confirming donor in `donatedByUserId`/`donatedByName`/`donatedByEmail` when `status` moves to `inprogress`. Whether multiple donors may confirm one request is `ASM-AMB-09` unresolved.
- A user can have many `funds` records.

### 3.1 Better Auth collections (adapter-managed)

| Collection | Owner | Purpose |
|---|---|---|
| `user` | Better Auth adapter | Identity record, extended with application fields below |
| `session` | Better Auth adapter | Server-side sessions |
| `account` | Better Auth adapter | Email/password credential records |
| `verification` | Better Auth adapter | Verification tokens (unused in MVP; no email verification) |

**Extended `user` fields (application-owned):**

| Field | Type | Allowed values / constraints | Client-writable? |
|---|---|---|---|
| `role` | string | `ADMIN`, `DONOR`, `VOLUNTEER`; default `DONOR` | No (`input: false`) |
| `status` | string | `ACTIVE`, `BLOCKED`; default `ACTIVE` | No (`input: false`) |
| `bloodGroup` | string | `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-` | Yes (registration/profile only) |
| `district` | string | From `bangladesh-geocode` districts | Yes (registration/profile only) |
| `upazila` | string | From `bangladesh-geocode` upazilas; must belong to `district` | Yes (registration/profile only) |

- `name`, `email`, and `image` are Better Auth built-in fields. `email` is immutable (`FR-022`, `BR-021`); `image` holds the ImageBB avatar URL (ADR-0016). The API exposes this persisted `image` field as the API-facing `avatar` field (API-facing `avatar` ↔ persisted `image`).
- No `phone`, no `lastDonationDate`, no `availability`, no disclaimer fields exist.

### 3.2 `donationRequests`

| Field | Type | Required | Constraints / notes |
|---|---|---|---|
| `_id` | ObjectId | Yes | Primary key |
| `requesterId` | adapter user ID type | Yes | Creator (logged-in user) |
| `requesterName` | string | Yes | Snapshot of creator `name` at creation (`FR-036`) |
| `requesterEmail` | string | Yes | Snapshot of creator `email` at creation (`FR-036`) |
| `recipientName` | string | Yes | Recipient name |
| `recipientDistrict` | string | Yes | District (select) |
| `recipientUpazila` | string | Yes | Upazila (select), belongs to `recipientDistrict` |
| `hospitalName` | string | Yes | Hospital name |
| `fullAddress` | string | Yes | Full address line |
| `bloodGroup` | string | Yes | One of the 8 blood groups |
| `donationDate` | string | Yes | `YYYY-MM-DD` |
| `donationTime` | string | Yes | `HH:mm` |
| `requestMessage` | string | Yes | Request message |
| `status` | string | Yes | `pending`, `inprogress`, `done`, `canceled`; default `pending` |
| `donatedByUserId` | adapter user ID type \| null | No | Confirming donor; set on `pending→inprogress` |
| `donatedByName` | string \| null | No | Snapshot of donor name at confirm |
| `donatedByEmail` | string \| null | No | Snapshot of donor email at confirm |
| `donatedAt` | Date \| null | No | Timestamp of confirm |
| `createdAt` | Date | Yes | UTC |
| `updatedAt` | Date | Yes | UTC |

**Status invariants:**
- `pending`, `inprogress`, `done`, `canceled` only (`FR-045`, `BR-025`).
- `pending→inprogress` via donate confirm; `inprogress→done`/`inprogress→canceled` via status update; terminal `done`/`canceled` hide further actions (`BR-028`, `BR-035`, `BR-036`).
- No expiry, no `neededBy`, no `EXPIRED` status, no automatic time-based transition (`FR-052`).
- `requesterName`/`requesterEmail` are server-derived from the logged-in user; client-supplied identity does not override (`BR-023`, `BR-051`).

### 3.3 `funds`

| Field | Type | Required | Constraints / notes |
|---|---|---|---|
| `_id` | ObjectId | Yes | Primary key |
| `userId` | adapter user ID type | Yes | User who gave the fund |
| `userName` | string | Yes | Snapshot of user name (`FR-092`) |
| `amount` | number | Yes | Fund amount |
| `currency` | string \| null | No | Currency code; deferred `ASM-AMB-16` (no specific currency selected) |
| `date` | Date | Yes | Funding date (`FR-092`) |
| `provider` | string \| null | No | `SSLCOMMERZ`/`STRIPE`; deferred `ASM-AMB-16` |
| `providerStatus` | string \| null | No | Payment status; deferred `ASM-AMB-16` |
| `transactionId` | string \| null | No | Provider transaction id; deferred `ASM-AMB-16` |
| `createdAt` | Date | Yes | UTC |

**Funding rules:**
- Table exposes only user name, amount, and date (`FR-092`). Provider/currency/visibility are `ASM-AMB-16` unresolved; no success/return/webhook contract is invented.

---

## 4. Enumerations (normative)

| Enumeration | Values |
|---|---|
| Role | `ADMIN`, `DONOR`, `VOLUNTEER` |
| Account status | `ACTIVE`, `BLOCKED` |
| Blood group | `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-` |
| Donation status | `pending`, `inprogress`, `done`, `canceled` |
| Payment provider | `SSLCOMMERZ`, `STRIPE` (deferred `ASM-AMB-16`) |

District/upazila values come from the `bangladesh-geocode` dataset (`DEP-001`) and are shared constants (ADR-0012).

---

## 5. Indexes

| Collection | Index | Type | Purpose |
|---|---|---|---|
| `user` | `{ email: 1 }` | Unique (adapter-managed) | Login lookup |
| `user` | `{ role: 1, status: 1 }` | Compound | Admin user listing filter |
| `user` | `{ role: 1, bloodGroup: 1, district: 1, upazila: 1 }` | Compound | Public donor search |
| `donationRequests` | `{ status: 1, createdAt: -1 }` | Compound | Public pending list / admin all-requests |
| `donationRequests` | `{ requesterId: 1, createdAt: -1 }` | Compound | Own request list |
| `donationRequests` | `{ status: 1, bloodGroup: 1, district: 1, upazila: 1, createdAt: -1 }` | Compound | Filtered listing |
| `funds` | `{ date: -1 }` | Standard | Funding table newest-first |

**Rules:**
- No TTL indexes, no expiry index, no partial-unique response index.
- No full-text search; search uses exact enum/location filters only.
- Index creation via `scripts/provision-indexes.ts`, not automatic startup.

---

## 6. Data access patterns

| Use case | Query pattern | Projection / presenter |
|---|---|---|
| Registration/profile | Read/write `user` by session/JWT user ID | Profile fields: name, email, avatar, district, upazila, blood group (no role/status mutation by client) |
| Public pending list | `donationRequests` `{ status: "pending" }` | recipient name, location (district/upazila), blood group, date, time only (`FR-054`) |
| Private details | `donationRequests` by `_id` | All creation fields; authenticated/JWT |
| Donate confirm | Conditional update `{ _id, status: "pending" }` → set `inprogress` + donor snapshot | Only `pending→inprogress` |
| Status update | Conditional update `{ _id, status: "inprogress" }` → `done`/`canceled` | Confirmed transitions only (`ASM-AMB-10` for roles) |
| Own requests | `requesterId = session.userId`, sort `createdAt desc` | All request fields for own/Admin views |
| Admin all requests | `donationRequests` sorted/filtered by status | Donor-equivalent fields for all requests |
| Public donor search | `user` `{ role: "DONOR", ...filters }` | Fields per `ASM-AMB-14` (no email/contact) |
| Funding list | `funds` sorted by `date desc` | user name, amount, date only |
| Admin users | `user` sorted by `createdAt desc`, filter role/status | avatar, email, name, role, status (`FR-072`) |

---

## 7. Transactions and concurrency

The assignment's operations are mostly single-document; no multi-document cascade (no notifications, no moderation, no expiry) is required.

- **Create request:** insert one `donationRequests` document with `status: pending`.
- **Edit request:** conditional update on own/all request with whitelisted fields.
- **Delete request:** owner/all delete; hard vs soft semantics `ASM-AMB-23` unresolved.
- **Donate confirm:** conditional update `{ _id, status: "pending" }` setting `status: inprogress` and donor snapshot; rejects if already non-`pending`.
- **Status update:** conditional update `{ _id, status: "inprogress" }` to `done`/`canceled`; rejects otherwise.
- **Block/unblock:** single-document update on `user.status` (`ACTIVE↔BLOCKED`), guarded to matching status.
- **Role promotion:** single-document update on `user.role` (`DONOR→VOLUNTEER`, `DONOR`/`VOLUNTEER→ADMIN`).

Atlas transactions remain available if a future requirement introduces a multi-document invariant; they are not required by current confirmed behavior.

---

## 8. Data minimization, privacy, and retention

- **No clinical data:** no eligibility, compatibility, cooldown, diagnosis, or test-result fields.
- **Contact data:** email exists only on `user` (private, immutable). Public surfaces never return email/contact (`BR-045`, `BR-056`).
- **Retention/delete:** hard vs soft delete and related-data retention are `ASM-AMB-23` unresolved; no TTL/purge policy is invented.
- **Logging boundary:** repositories never log document contents; Pino redaction prevents email/secrets in logs.

---

## 9. Validation and write rules summary

- Server-side Zod validation is mandatory before service calls.
- Repositories build update documents only from explicit approved field lists; `role`, `status`, `email`, `requesterId`, `donatedBy*` are server-controlled.
- Unknown fields rejected at the API boundary; no user-supplied query operators or regex filters.
- Required-field, enum, length, date-format, district-in-upazila, and ObjectId checks follow `API_DESIGN.md` §6.

---

## 10. Rollout and operational procedure

1. Provision Atlas replica set and least-privilege DB user per environment.
2. Run `scripts/provision-indexes.ts` to create/verify all indexes.
3. Bootstrap the initial Admin by DB-edit of `user.role = "ADMIN"` (`FR-078`, `BR-015`).
4. No seeding, no expiry job.

---

## 11. Unresolved decisions and risks

| ID | Item | Effect |
|---|---|---|
| ASM-AMB-09 | Single vs multiple donors, non-pending confirm | `donatedBy*` modeled minimally; multiplicity not asserted |
| ASM-AMB-12 | Promoted/DB-created account profile field source | Profile fields on `user`; provisioning of missing fields not asserted |
| ASM-AMB-15 | JWT mechanics | Token storage/claims/revocation not modeled |
| ASM-AMB-16 | Payment provider/currency | `funds.provider*` placeholders only |
| ASM-AMB-18 | Blocked-user behavior | Only create restriction enforced |
| ASM-AMB-23 | Hard vs soft delete, retention | No TTL/purge |

---

## 12. Traceability

| Business rule / FR | Database enforcement |
|---|---|
| BR-001–BR-003 (roles/status) | `user.role`/`user.status` server-controlled |
| BR-004–BR-008 (registration fields) | `user` built-in + `bloodGroup`/`district`/`upazila` fields |
| BR-021 (email immutable) | `user.email` not client-writable |
| BR-023–BR-025 (request fields/status) | `donationRequests` fields + `status` enum |
| BR-028, BR-035, BR-036 (transitions) | Conditional updates; no reopening |
| BR-033 (ownership) | `requesterId` filter |
| BR-044–BR-045 (public pending) | `status: pending` + public projection |
| BR-047 (public search) | `user` `role: DONOR` + filters |
| BR-048 (funding) | `funds` collection + public projection |
| BR-050–BR-052 (JWT) | Enforced in `AUTHORIZATION.md`; no DB change |
| NFR-012 (integrity) | Conditional updates |
| NFR-015 (minimization) | No clinical/contact/expiry fields |
