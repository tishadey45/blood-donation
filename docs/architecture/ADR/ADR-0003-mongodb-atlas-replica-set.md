# ADR-0003 — MongoDB Atlas Replica Set

| Field | Value |
|---|---|
| ADR ID | ADR-0003 |
| Title | MongoDB Atlas Replica Set |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../DATABASE_DESIGN.md`; `../ARCHITECTURE.md` §9, §14; ADR-0004, ADR-0011, ADR-0012 |
| Supersedes | ADR-0003 v1.0 (request-era collections/indexes) |

## Context

The assignment (`DEL-016`) mandates MongoDB. The data shape is document-oriented: users (with role/status/profile fields), donation requests, and funding records. There is no expiry, no notification fan-out, no response collection, and no moderation cascade, so the strong multi-document transaction requirements of the superseded model no longer apply. A replica set remains recommended so transactions are available if a future requirement needs them, and for production safety.

## Decision

Use **MongoDB Atlas (replica set)** as the single database per environment:

- Application collections: `donationRequests`, `funds`. Better Auth adapter collections (`user`, `session`, `account`, `verification`) share the same database; application profile fields live on the `user` document via Better Auth `additionalFields`.
- **Indexes** support login (unique email), admin user listing, public donor search, and request listing/filtering. No partial-unique response index, no expiry index, no TTL indexes.
- **Atomic updates** cover single-document operations (block/unblock, role promotion, request status transitions, donate confirm). Multi-document transactions are available but not required by current confirmed behavior.
- Explicit index rollout via `scripts/provision-indexes.ts`; no automatic production index builds.
- Atlas tier/region/backup remain a project-level deployment decision (`ASM-AMB` not implicated; no NFR-017 backup SLA is assignment-mandated).

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| PostgreSQL | Not the assignment stack (MongoDB is mandated). |
| Firebase/Firestore | Not the assignment stack; Better Auth MongoDB adapter aligns directly with MongoDB. |
| Standalone MongoDB | Sufficient for current single-document operations but less safe for production; replica set retained as a project-level robustness choice. |
| TTL/expiry index | No expiry concept exists in the assignment (`FR-052`); rejected. |

## Consequences

**Positive**
- Matches the assignment stack.
- Simple document model fits users, requests, and funds without relational joins.
- Better Auth and application data share one database.
- No background expiry job or index.

**Negative / risks**
- Referential integrity is application-enforced (no DB foreign keys).
- Atlas tier/region/cost is a project-level decision to confirm before deployment.

## Validation / follow-up

- Confirm Better Auth adapter collection/field/ID mapping (`ASM-AMB-15` affects JWT, not adapter storage).
- Verify indexes in an isolated replica-set test environment.

## Traceability

Supports `DEL-016`, `FR-005` (district/upazila data), `FR-045` (request statuses), `FR-074–FR-078` (block/unblock + role changes), `NFR-012` (data integrity), `NFR-015` (data minimization).
