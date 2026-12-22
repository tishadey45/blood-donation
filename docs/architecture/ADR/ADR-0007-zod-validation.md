# ADR-0007 — Zod Strict Validation at API Boundaries

| Field | Value |
|---|---|
| ADR ID | ADR-0007 |
| Title | Zod Strict Validation at API Boundaries |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../API_DESIGN.md` §4.7, §6; `../ARCHITECTURE.md` §12; `../AUTHORIZATION.md` §4; ADR-0002, ADR-0012 |
| Supersedes | ADR-0007 v1.0 (request-era schemas) |

## Context

The API accepts untrusted input for registration, profile updates, donation request create/edit, donation confirm, status updates, admin block/unblock and role promotion, funding, and donor search. Server authority, no mass assignment, no client-supplied role/status, minimal data, and safe errors are required (`FR-100`, `BR-051`, `NFR-008`). Client and server are independent repositories.

## Decision

Use **Zod strict schemas at every API boundary** on the server and mirrored schemas for client UX:

- Validate environment variables at startup; fail fast on missing/invalid configuration.
- Validate path/query/body with strict object schemas; unknown fields rejected with `400 VALIDATION_ERROR`.
- Enforce enums (roles `ADMIN`/`DONOR`/`VOLUNTEER`; status `ACTIVE`/`BLOCKED`; request status `pending`/`inprogress`/`done`/`canceled`; 8 blood groups; district/upazila), lengths, password/confirm match, `donationDate`/`donationTime` format, and ObjectId format.
- Registration never accepts `role`/`status`; server assigns `DONOR`/`ACTIVE`. Profile update never accepts `email`/`role`/`status`.
- District/upazila must belong together per the `bangladesh-geocode` dataset (`BR-007`); client mirrors this for UX.
- Client mirrors validation for UX; server validation remains authoritative.
- Shared-contract strategy follows ADR-0012.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Joi/Yup/class-validator | Zod is TypeScript-first and fits strict server/client typing. |
| Manual validation | Error-prone and inconsistent. |
| Permissive schemas | Risk of mass assignment; strict schemas are safer. |
| Shared runtime package | Adds release coupling between independent repos; deferred (ADR-0012). |

## Consequences

**Positive**
- Clear, testable input contract; strict objects prevent mass assignment.
- Environment validation catches misconfiguration early.

**Negative / risks**
- Duplicated schemas can drift without contract tests.
- Error `details` must not echo sensitive values (passwords, emails).

## Validation / follow-up

- Negative tests cover unknown fields, role/status escalation, invalid enums/dates, district/upazila mismatch, malformed IDs.

## Traceability

Supports `FR-001–FR-008`, `FR-022–FR-024`, `FR-036`, `FR-045`, `FR-074–FR-078`, `FR-100`, `BR-005–BR-007`, `BR-021`, `BR-051`, `NFR-008`.
