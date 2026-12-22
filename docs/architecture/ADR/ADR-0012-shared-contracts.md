# ADR-0012 — Shared Contract via API Design Document and Duplicated Schemas

| Field | Value |
|---|---|
| ADR ID | ADR-0012 |
| Title | Shared Contract via API Design Document and Duplicated Schemas |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../API_DESIGN.md`; `../ARCHITECTURE.md` §12, §16; `../../requirements/ACCEPTANCE_CRITERIA.md`; ADR-0006, ADR-0007, ADR-0009 |
| Supersedes | ADR-0012 v1.0 (DISC-001…004 + division/district constants) |

## Context

The client and server are independent repositories (ADR-0009). They must agree on endpoint paths, request/response shapes, enums, blood groups, district/upazila values, roles, and statuses. A shared runtime package would simplify sharing but violates the independent-repository requirement or adds release coupling.

## Decision

Use **`docs/architecture/API_DESIGN.md` as the normative contract** with **duplicated client/server Zod schemas and constants verified by contract tests**:

- `API_DESIGN.md` defines endpoints, permissions, validation rules, envelopes, status codes, enums, and traceability.
- Server owns runtime Zod schemas; client maintains its own TypeScript types/Zod schemas for UX.
- Shared normative constants: 8 blood groups, roles (`ADMIN`/`DONOR`/`VOLUNTEER`), statuses (`ACTIVE`/`BLOCKED`), request statuses (`pending`/`inprogress`/`done`/`canceled`), and the district/upazila dataset from `bangladesh-geocode` (`DEP-001`) are duplicated with **contract tests** asserting exact equality against the normative documents.
- No shared private npm package, monorepo, or generated OpenAPI client initially.
- The previous DISC-001…004 disclaimer constants and division/district location model are removed.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Shared private npm package | Adds publishing/versioning/cross-repo coordination for a small MVP. |
| Monorepo shared package | Violates independent-repository requirement. |
| OpenAPI + generated client | Useful future step, not required initially. |
| No contract tests | High drift risk; rejected. |

## Consequences

**Positive**
- Preserves independent repositories and deployments.
- Contract tests catch enum/field/location drift.
- District/upazila data stays consistent with `DEP-001`.

**Negative / risks**
- Duplication must be maintained on every change; contract tests are mandatory.
- No compile-time cross-repo guarantee.

## Validation / follow-up

- Contract tests verify blood groups, roles, statuses, request statuses, and district/upazila lists in client and server.
- Review `API_DESIGN.md` changes together with both repos.

## Traceability

Supports `FR-005`, `FR-045`, `DEL-016`, `DEP-001`, `NFR-008`, `NFR-018`.
