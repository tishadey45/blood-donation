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

## Production environment configuration

### Client (Next.js — example: Vercel)

| Variable | Scope | Example | Purpose |
|---|---|---|---|
| `API_UPSTREAM_URL` | Server runtime/build only | `https://api.example.com` | Rewrite destination for `/api/v1/:path*` and `/api/auth/:path*`; **never** prefix with `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_APP_URL` | Browser-visible | `https://app.example.com` | Public frontend origin for metadata/links. |
| `NEXT_PUBLIC_API_BASE_URL` | Browser-visible | `/api/v1` | Same-origin API base path; browser calls the client origin, not the backend. |

`client/next.config.ts` configures the rewrites:

- `/api/v1/:path*` → `${API_UPSTREAM_URL}/api/v1/:path*`
- `/api/auth/:path*` → `${API_UPSTREAM_URL}/api/auth/:path*`

This keeps browser requests on one origin so Better Auth cookies remain host-only and `/api/v1` Bearer JWT calls require no CORS preflight. Next.js forwards methods, query strings, request bodies, relevant headers, cookies, status codes, and response bodies; verify `Set-Cookie` and session headers in preview before production. Set `API_UPSTREAM_URL` in the deployment build environment as well as runtime, because Next.js resolves rewrites during build. Local development falls back to `http://localhost:5000`; production builds fail with an actionable configuration error when `API_UPSTREAM_URL` is missing, rather than silently targeting localhost.

### Backend (Express — example: managed Node host)

| Variable | Example | Purpose |
|---|---|---|
| `CLIENT_ORIGIN` | `https://app.example.com` | Public frontend origin trusted by Better Auth. |
| `BETTER_AUTH_URL` | `https://api.example.com` | Public Express/Better Auth origin used as the Better Auth `baseURL`, JWT issuer/audience, and JWKS base URL. The Express backend must be able to reach `${BETTER_AUTH_URL}/api/auth/jwks`; use the backend public origin rather than the frontend origin unless the self-fetch is explicitly proxied and verified. |
| `BETTER_AUTH_SECRET` | `<high-entropy random secret ≥32 chars>` | Better Auth signing secret; never expose to the client. |
| `DB_USER` / `DB_PASSWORD` / `MONGODB_DB_NAME` | `<environment-specific>` | MongoDB Atlas credentials and database; server-only. |

Local development uses `API_UPSTREAM_URL=http://localhost:5000`, `CLIENT_ORIGIN=http://localhost:3000`, and `BETTER_AUTH_URL=http://localhost:5000`.

### Direct cross-origin fallback

Only if same-origin rewrite validation fails in preview, use an explicit CORS allowlist for `CLIENT_ORIGIN` with `credentials: true`, no wildcard origins, `Authorization`/`Content-Type` allowed headers, OPTIONS preflight handling, and `SameSite=None; Secure` cookies. Keep `trustedOrigins` aligned with `CLIENT_ORIGIN`; never disable Better Auth origin checks.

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
