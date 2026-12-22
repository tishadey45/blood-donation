# ADR-0009 — Independent Repositories and Same-Origin Rewrite Deployment

| Field | Value |
|---|---|
| ADR ID | ADR-0009 |
| Title | Independent Repositories and Same-Origin Rewrite Deployment |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../ARCHITECTURE.md` §7, §11, §14; `../AUTHORIZATION.md` §3; ADR-0001, ADR-0002, ADR-0004, ADR-0014 |
| Supersedes | ADR-0009 v1.0 (expiry-scheduler reference) |

## Context

The assignment requires separate client and server GitHub repositories and a working live deployment with no CORS/404/504 errors and preserved logged-in state on private-route reload (`DEL-006–DEL-009`, `DEL-012`, `DEL-013`). Authentication uses Better Auth session cookies and JWT for private APIs (ADR-0004, ADR-0014). Keeping the browser on a single origin simplifies cookies and CORS. The product has no background expiry job.

## Decision

Use **independent repositories with separate deployments and same-origin API routing**:

- **Repositories:** `client/` (Next.js) and `server/` (Express) are separate Git repositories. `docs/` remains at the workspace root (project-level layout decision).
- **Client hosting:** Vercel for Next.js (project-level recommendation; alternatives are acceptable).
- **Server hosting:** managed Node host with a persistent Express process (project-level recommendation; provider/region to be confirmed before deployment).
- **Database:** MongoDB Atlas, one database per environment.
- **Primary API routing:** Next.js rewrites (`/api/:path*` → `API_UPSTREAM_URL/api/:path*`) so `/api/v1/*` and `/api/auth/*` are same-origin for the browser. `API_UPSTREAM_URL` is server-side-only.
- **Fallback topology:** direct API subdomain with CORS allowlist, `credentials: true`, no wildcard, `SameSite=None; Secure` cookies — only if rewrite validation fails.
- **CI/CD:** separate client and server pipelines (lint, typecheck, tests, build).
- **No scheduler:** there is no expiry/background job to schedule.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Monorepo | Violates the independent-repository requirement. |
| Direct cross-origin API subdomain only | Adds CORS/cross-site cookie risk; same-origin rewrite is simpler. |
| Vercel serverless for Express | Less straightforward for a persistent Express process. |
| Self-hosted VPS/Docker for both | Higher operational burden; retained as alternative. |

## Consequences

**Positive**
- Matches independent-repository requirement and separate CI ownership.
- Same-origin rewrites remove CORS complexity and keep cookies host-only.
- No scheduler/worker dependency.

**Negative / risks**
- Next.js rewrite adds a proxy hop; cookie/Host/Origin handling must be validated in preview.
- Two deployments/platforms increase operational overhead.
- Payment webhook and chatbot provider reachability add reverse-proxy/egress considerations (ADR-0013, ADR-0015).

## Validation / follow-up

- Validate rewrite cookie/Host/Origin behavior in preview; fallback to direct subdomain if it fails.
- Confirm backend provider/region and Atlas tier before deployment.

## Traceability

Supports `DEL-006–DEL-009`, `DEL-012–DEL-013`, `FR-097–FR-102`, `NFR-009`.
