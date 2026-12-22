# ADR-0001 — Next.js + TypeScript Frontend

| Field | Value |
|---|---|
| ADR ID | ADR-0001 |
| Title | Next.js + TypeScript Frontend |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../ARCHITECTURE.md` §5, §11; `../API_DESIGN.md`; ADR-0008, ADR-0009, ADR-0012 |
| Supersedes | ADR-0001 v1.0 (request-era frontend) |

## Context

The assignment (`DEL-016`, `SRS.md` §20.3) mandates a Next.js App Router frontend in TypeScript/JavaScript. The product serves Guests and three application roles — `ADMIN`, `DONOR`, `VOLUNTEER` — with a public home page, public pending-request listing, public donor search (Challenge), registration/login, role-specific private dashboards, a profile page with immutable email, donation request management, a private Funding page, and an AI chatbot. The client and server are independent repositories. Server-side authorization is authoritative; frontend route protection is UX-only.

## Decision

Use **Next.js (App Router) with TypeScript** in the independent `client/` repository:

- Route groups separate public, donor, volunteer, and admin areas; all dashboards use a **sidebar** layout (not a top navbar) and are fully responsive (`FR-126`, `FR-135`).
- Server Components render suitable public/static pages; Client Components handle authenticated flows, forms, and mutations.
- Authenticated API access goes through a typed `apiClient` calling same-origin `/api/v1/*`; private APIs require JWT verification. The client stores/sends the token per the mechanism selected in ADR-0014 (mechanics deferred to `ASM-AMB-15`).
- The client never accesses MongoDB, never holds server/payment/AI secrets, and never performs authorization. Role/status decisions always come from the server.
- Better Auth React client handles email/password sign-in/sign-out/session display for UX only.
- Styling uses Tailwind CSS utilities plus one assignment-allowed component library (ADR-0008).

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Vite + React SPA | Not the assignment stack; Next.js App Router is mandated. |
| Remix | Not listed in the assignment stack. |
| Express-rendered templates | Couples frontend to the server repo and violates independent client/server repositories. |
| Adding a data-fetching or form library initially | Not required by the assignment; deferred until a demonstrated need (project-level decision). |

## Consequences

**Positive**
- Matches the assignment stack (`DEL-016`) and independent-repository requirement.
- Server Components improve public page delivery; Client Components cover authenticated dashboards.
- Sidebar dashboards, responsive behavior, and ImageBB avatar upload are straightforward in App Router.
- Fewer dependencies reduce supply-chain surface.

**Negative / risks**
- Next.js route guards can be mistaken for security; documentation and tests must reinforce that Express/JWT verification is authoritative (`FR-100`, `BR-051`).
- JWT transport/storage/refresh mechanics are unresolved (`ASM-AMB-15`); the client must not hardcode an assumption.
- Private-route reload must preserve logged-in state (`DEL-008`, `DEL-009`); this is a deployment validation item.

## Validation / follow-up

- Validate JWT delivery/verification and private-route reload persistence (ADR-0014; `ASM-AMB-15`).
- Confirm ImageBB avatar upload path (ADR-0016; `ASM-AMB-13`).
- Confirm district/upazila constants match the `bangladesh-geocode` dataset (ADR-0012).

## Traceability

Supports `DEL-016`, `FR-114–FR-137`, `NFR-010`, `NFR-018`, `NFR-019`; frontend-is-UX-only rule in `AUTHORIZATION.md` §9 and `BR-051`.
