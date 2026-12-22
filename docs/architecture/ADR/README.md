# Architecture Decision Records — Blood Donation Management System

| Field | Value |
|---|---|
| Document ID | BDMS-ADR-INDEX |
| Version | 2.0 |
| Status | Approved baseline (Stage 2.1 re-baselining) |
| Date | 2026-12-22 |
| Scope | Register of accepted architecture decisions for the BDMS assignment-aligned MVP. |
| Sources | Assignment `Assignment-10_CAT_0002.pdf`; Stage 1 v2.1 baselines (`PRD.md`, `SRS.md`, `USE_CASES.md`, `ACCEPTANCE_CRITERIA.md`, `BUSINESS_RULES.md`) |
| Related documents | `../ARCHITECTURE.md`, `../DATABASE_DESIGN.md`, `../API_DESIGN.md`, `../AUTHORIZATION.md` |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-22 | Initial ADR register (ADR-0001–0012) against the superseded v1.0 product model. |
| 2.0 | 2026-12-22 | Stage 2.1 re-baselining: revised/replaced/retired ADRs and added ADR-0013–0016 to align with the assignment (`ADMIN`/`DONOR`/`VOLUNTEER`, `ACTIVE`/`BLOCKED`, `pending`/`inprogress`/`done`/`canceled`, funding, JWT, chatbot, ImageBB, district/upazila). |

---

## 1. Status definitions

| Status | Meaning |
|---|---|
| Accepted | Approved architecture decision in force for the MVP baseline. |
| Superseded | Replaced by a later decision/re-baselining; retained for history only, not an active decision. |
| Deprecated | No longer recommended but retained for history (none currently). |

---

## 2. Decision register

| ADR | Title | Status | Decision summary | Key alternatives | Primary requirements |
|---|---|---|---|---|---|
| [ADR-0001](ADR-0001-nextjs-frontend.md) | Next.js + TypeScript Frontend | Accepted | Next.js App Router + TypeScript in independent `client/` repo; sidebar responsive dashboards; typed `apiClient`; JWT-aware private APIs; Tailwind + allowed component library. | Vite SPA, Remix, Express templates | DEL-016; FR-114–137; NFR-010/018/019 |
| [ADR-0002](ADR-0002-express-modular-backend.md) | Express + TypeScript Modular Backend | Accepted | Express + TypeScript in independent `server/` repo with route→service→domain→repository layering and modules `identity`, `profile`, `requests`, `donors`, `funding`, `chatbot`, `admin`, `platform`. | Next.js API routes, Fastify, NestJS | DEL-016; FR-097–102; NFR-003/004/018 |
| [ADR-0003](ADR-0003-mongodb-atlas-replica-set.md) | MongoDB Atlas Replica Set | Accepted | MongoDB Atlas; collections `donationRequests`, `funds` + Better Auth adapter collections; profile fields on `user`; no expiry/response/notification collections. | PostgreSQL, Firebase, standalone MongoDB | DEL-016; FR-005/045; NFR-012/015 |
| [ADR-0004](ADR-0004-better-auth.md) | Better Auth with MongoDB Adapter | Accepted | Better Auth email/password + MongoDB adapter; server-owned `role`/`status`; `bloodGroup`/`district`/`upazila` fields; no `phone`; no email verification/reset. | Custom JWT auth, Auth.js, hosted IdP | FR-001–016, FR-098; BR-001–012; NFR-002 |
| [ADR-0005](ADR-0005-authorization-contact-policy.md) | Server-Side Role-Based Authorization | Accepted | Deny-by-default role/status authorization; JWT-protected private APIs; public/private field rules; no contact-disclosure policy. | Client-side hiding, DB masking, policy engine | PERM-001–021; FR-097–102; BR-050–052 |
| [ADR-0006](ADR-0006-rest-api-v1.md) | REST API Versioning and Envelope Conventions | Accepted | REST `/api/v1`, JSON envelopes, standard error codes, pagination; JWT on private routes; no expiry/notification/contact codes. | GraphQL, tRPC, RPC | FR-097–102; BR-050–052; NFR-003/008 |
| [ADR-0007](ADR-0007-zod-validation.md) | Zod Strict Validation at API Boundaries | Accepted | Zod strict validation for env/body/query/path; unknown fields rejected; server-owned fields not writable. | Joi/Yup, manual validation | FR-001–008/022–024/036/045/074–078/100; NFR-008 |
| [ADR-0008](ADR-0008-tailwind-css.md) | Tailwind CSS + Assignment-Allowed Component Library | Accepted | Tailwind CSS utilities + Daisy UI component library (project-level selection among Hero UI/Daisy UI/ShadCN UI). | Tailwind-only, MUI/Chakra, Hero UI, ShadCN UI | DEL-016; FR-126–137; NFR-010/011/019 |
| [ADR-0009](ADR-0009-independent-repos-deployment.md) | Independent Repositories and Same-Origin Rewrite Deployment | Accepted | Independent client/server repos; Next.js on Vercel; Express on managed Node; same-origin `/api/*` rewrite; no scheduler. | Monorepo, direct cross-origin, Vercel serverless | DEL-006–009/012–013; FR-097–102; NFR-009 |
| [ADR-0010](ADR-0010-request-expiry.md) | Scheduled Expiry Job | **Superseded** | (Retired) Request expiry removed — the assignment defines no expiry (`FR-052`). | — | — |
| [ADR-0011](ADR-0011-role-assignment-admin-provisioning.md) | Role Assignment and Administrator Provisioning | Accepted | Server-owned role/status; registration defaults `DONOR`/`ACTIVE`; Admin Make Volunteer/Make Admin; DB-edit initial Admin bootstrap. | Client-supplied role, immutable roles, admin plugin | FR-007/008/076–078/081–082; BR-002/015/039/051 |
| [ADR-0012](ADR-0012-shared-contracts.md) | Shared Contract via API Design Document and Duplicated Schemas | Accepted | `API_DESIGN.md` normative; duplicated client/server Zod + constants; district/upazila from `bangladesh-geocode`. | Shared package, monorepo, OpenAPI client | FR-005/045; DEL-016; DEP-001 |
| [ADR-0013](ADR-0013-funding-payment.md) | Funding and Payment Integration | Accepted | Provider-agnostic `funds` collection + Give Fund; SSLCommerz/Stripe deferred (`ASM-AMB-16`). | Assume Stripe, assume SSLCommerz, no funding | FR-091–096; BR-048–049; NFR-007/015/017 |
| [ADR-0014](ADR-0014-jwt-role-based-auth.md) | JWT with Role-Based Authentication | Accepted | JWT verification + server-side role/status auth for private APIs; mechanics deferred (`ASM-AMB-15`). | Session-only, JWT-only, client claims | FR-097–102; BR-050–052; NFR-003/004/009 |
| [ADR-0015](ADR-0015-ai-chatbot.md) | AI Blood Donation Chatbot Integration | Accepted | Server-side chatbot endpoint with healthcare-professional disclaimer; provider deferred (`ASM-AMB-17`). | Assume provider, client-side AI, no chatbot | FR-103–108; BR-053–054; NFR-016 |
| [ADR-0016](ADR-0016-imagebb-avatar.md) | ImageBB Avatar Upload | Accepted | ImageBB avatar upload with deferred key/upload-side mechanics (`ASM-AMB-13`). | Local storage, assume upload side, skip avatar | FR-002/006/018/024; BR-008/022; NFR-007 |

---

## 3. Decision relationships

- ADR-0001, ADR-0002, ADR-0003 define the three-tier baseline (Next.js client, Express server, MongoDB Atlas).
- ADR-0004 and ADR-0011 define authentication and role assignment; ADR-0005 and ADR-0014 define JWT role-based authorization on top of them.
- ADR-0006, ADR-0007, ADR-0012 define the API contract and validation boundary.
- ADR-0008 defines frontend styling/components under ADR-0001.
- ADR-0009 defines repository/deployment topology and routing.
- ADR-0013 (funding), ADR-0015 (chatbot), ADR-0016 (ImageBB) define the added assignment subsystems.
- ADR-0010 is **Superseded** (request expiry) and is not an active decision.

---

## 4. Unresolved assignment ambiguities (preserved, not ADR status changes)

The architecture does **not** resolve any of `ASM-AMB-01` through `ASM-AMB-23`. Each remains unresolved and is preserved in `ARCHITECTURE.md` §18. The most architecture-relevant are:

| ID | Preserved as unresolved |
|---|---|
| ASM-AMB-01 | Volunteer create/manage (§2.1) vs §4.3 view/filter + status-only. |
| ASM-AMB-02/03 | Dashboard total-funds / "total user(Donors)" metric. |
| ASM-AMB-05 | Demotion, blocking Admin/self-block. |
| ASM-AMB-08 | Unspecified public/private routes. |
| ASM-AMB-09/10 | Donation-confirm roles and full status-transition matrix. |
| ASM-AMB-11 | Default-role wording / canonical role enum. |
| ASM-AMB-13 | ImageBB upload/key mechanics (ADR-0016). |
| ASM-AMB-14 | Donor search filters/result fields (ADR-0006). |
| ASM-AMB-15 | JWT mechanics (ADR-0014). |
| ASM-AMB-16 | Payment provider/currency/visibility (ADR-0013). |
| ASM-AMB-17 | Chatbot provider/access/route (ADR-0015). |
| ASM-AMB-18 | Blocked-user behavior beyond "cannot create request." |
| ASM-AMB-23 | Hard vs soft delete and related-data retention. |

No ADR overrides a Stage 1 requirement or an unresolved `ASM-AMB-###` item.
