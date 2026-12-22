# ADR-0006 — REST API Versioning and Envelope Conventions

| Field | Value |
|---|---|
| ADR ID | ADR-0006 |
| Title | REST API Versioning and Envelope Conventions |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../API_DESIGN.md`; `../AUTHORIZATION.md`; ADR-0001, ADR-0002, ADR-0004, ADR-0007, ADR-0012, ADR-0014 |
| Supersedes | ADR-0006 v1.0 (contact/expiry/notification error codes) |

## Context

The independent Next.js client and Express server need a stable contract for identity, profiles, donation requests, public pending listing, public donor search, admin/volunteer management, funding, and the chatbot. Private APIs require JWT verification. The client uses a typed `apiClient`.

## Decision

Use **REST over HTTPS with `/api/v1`** and the following conventions:

- **Paths:** application API under `/api/v1/*`; Better Auth owns `/api/auth/*`; operational health at `/healthz`. Backward-incompatible changes require `/api/v2` or documented deprecation.
- **Success envelope:** `{ "data": ... }` for single resources; `{ "data": [...], "meta": { "page", "pageSize", "total" } }` for lists.
- **Error envelope:** `{ "error": { "code", "message", "details?" }, "requestId" }` with codes `VALIDATION_ERROR`, `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`, `EMAIL_IN_USE`, `INVALID_STATE_TRANSITION`, `PAYLOAD_TOO_LARGE`, `RATE_LIMITED`, `INTERNAL_ERROR`, `SERVICE_UNAVAILABLE`. No contact/expiry/notification-specific codes exist.
- **Status codes:** 200/201 for success; 400/401/403/404/409/413/429/500/503 for errors.
- **Pagination:** `page` (≥1, default 1), `pageSize` (1–100, default 20); deterministic sorting per endpoint; exact enum filters only; no free-text/regex search.
- **Validation/format:** strict JSON bodies, unknown fields rejected, uppercase enums, application IDs as 24-hex ObjectId strings, timestamps UTC ISO 8601; `donationDate` as `YYYY-MM-DD`, `donationTime` as `HH:mm`.
- **JWT:** private `/api/v1` routes require a verified JWT (ADR-0014); public routes do not.
- **Absence:** no endpoints for notifications, expiry, messaging, inventory, appointments, or eligibility; `429 RATE_LIMITED` reserved.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| GraphQL | Unnecessary for a small, fixed capability set. |
| tRPC | Couples client/server closely across independent repositories. |
| RPC-style endpoints | Less uniform; REST resource/action endpoints are easier to document/test. |
| No versioning | Breaking changes would risk deployed-client compatibility. |

## Consequences

**Positive**
- Consistent envelopes/error codes reduce client error-handling ambiguity.
- Fixed sorting/pagination/exact filters limit query complexity and injection surface.
- Public/private split is explicit and testable.

**Negative / risks**
- Duplicated schemas across repos must be kept in sync via contract tests (ADR-0012).
- Manual endpoint documentation can drift; contract tests and traceability checklists mitigate.

## Validation / follow-up

- Contract tests assert envelopes/error codes/statuses per endpoint.
- Verify public endpoints are JWT-free and private endpoints reject missing/invalid JWT.

## Traceability

Supports `FR-097–FR-102`, `BR-050–BR-052`, `NFR-003`, `NFR-008`; endpoint catalog in `API_DESIGN.md`.
