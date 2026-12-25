# ADR-0013 — Funding and Payment Integration

| Field | Value |
|---|---|
| ADR ID | ADR-0013 |
| Title | Funding and Payment Integration |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../ARCHITECTURE.md` §10, §12; `../DATABASE_DESIGN.md` §3.3; `../API_DESIGN.md` §5.7; ADR-0006, ADR-0007 |
| Supersedes | None |

## Context

The assignment requires a private Funding page showing all funds (user name, amount, date) and a "Give Fund" action using **SSLCommerz or Stripe** (`FR-091–FR-096`, `BR-048`). The provider, currency, role visibility, confirmation/return, and webhook behavior are unresolved (`ASM-AMB-16`). Dashboard total-funds display is a Challenge with classification overlap (`ASM-AMB-02`).

## Decision

Use a **provider-agnostic funding record with a deferred payment-provider selection**:

- **Data:** `funds` collection stores `userId`/`userName` (snapshot), `amount`, `date`, and provider-specific fields (`provider`, `providerStatus`, `transactionId`) as placeholders whose exact semantics remain `ASM-AMB-16`.
- **API:** `GET /api/v1/funds` (private, list name/amount/date) and `POST /api/v1/funds/give` (initiate payment). The Give Fund flow is wired to the selected provider but no success/return/webhook contract is invented until `ASM-AMB-16` resolves.
- **Secrets:** payment keys are environment-variable only (`NFR-007`, `NFR-017`); no keys in client bundles or logs.
- **Provider selection:** **SSLCommerz or Stripe**, chosen at implementation after clarification (`ASM-AMB-16`); this ADR does **not** assume either.
- **Dashboard totals:** total-funds card presence is confirmed; metric/classification remain `ASM-AMB-02` and are not asserted.

## Security hardening (SSLCommerz)

- Payment credentials are optional at application startup; auth/profile/donation/admin APIs remain available without them. Funding initialization/verification returns `503 SERVICE_UNAVAILABLE` when SSLCommerz credentials are missing.
- In sandbox mode only (`SSLCOMMERZ_STORE_IS_LIVE=false`), placeholder customer phone `01700000000` and postcode `1000` may be used when the client does not supply contact details. Live mode requires validated real `phone` and `postcode` fields in the Give Fund request and never uses fabricated contact data. Contact details are passed to the gateway only and are not logged or persisted.
- `SSLCOMMERZ_IPN_URL` is configurable. In production/live mode it must be a public HTTPS URL (not localhost); configuration validation at startup and funding initialization return an actionable error otherwise. URL validation does not prove external reachability; verify IPN delivery in deployment/sandbox.
- SSLCommerz payment initialization uses the existing `sslcommerz-lts` SDK; order validation and transaction query use the official V4 REST GET APIs (`validationserverAPI.php`, `merchantTransIDvalidationAPI.php`) with typed responses and default TLS certificate verification. `APIConnect` must equal `DONE`; transaction queries require a consistent `no_of_trans_found`/`element` count. Empty or multiple query results remain `PENDING` rather than being trusted as success.
- Provider statuses: success `VALID`, `VALIDATED`; failure `FAILED`, `INVALID_TRANSACTION`, `EXPIRED`; cancellation `CANCELLED`; pending `PENDING`, `UNATTEMPTED`. Unknown statuses never become `SUCCESS` and remain pending.
- Success requires `risk_level=0`; `risk_level=1` remains pending for review and is excluded from public totals; unknown/missing risk values fail closed and never mark success.
- Risk-level review and other unresolved `PENDING` transactions are reconciled only by querying SSLCommerz by `tran_id` through the official API and applying verified results; no automatic success, expiry, or terminal overwrite is performed.
- Unresolved `PENDING` transactions are not automatically marked successful or expired. Operators/future reconciliation jobs should query SSLCommerz by `tran_id` and apply only verified provider results; terminal `FAILED`/`CANCELED` records cannot become `SUCCESS` without an explicit reconciliation process.
- IPN and authenticated verification endpoints are rate limited in-memory per IP/user (IPN 300/min, verify 60/min). This is instance-local protection; production multi-instance deployments should use a shared limiter if stronger guarantees are required.
- Before creating unique partial provider-ID indexes on an existing `funds` collection, audit for duplicate/empty-string `transactionId`, `providerTransactionId`, and `providerValidationId` values. Do not drop indexes or delete records automatically; resolve conflicts with the provider and backfill nulls for missing identifiers before index provisioning.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Assume Stripe now | Violates the instruction to defer provider until `ASM-AMB-16` resolves. |
| Assume SSLCommerz now | Same; provider is unresolved. |
| No funding module | Funding is a mandatory assignment feature (`FR-091–FR-094`). |
| Full payment state machine now | Provider mechanics are unresolved; over-engineering before clarification. |

## Consequences

**Positive**
- Captures the mandatory funding surface without guessing provider specifics.
- Keeps payment secrets out of client code and logs.
- Ready to plug in either provider once clarified.

**Negative / risks**
- Provider, currency, and confirmation/webhook behavior are open (`ASM-AMB-16`); release-gated.
- A provider switch later may change the `funds` provider fields.

## Validation / follow-up

- After provider selection: sandbox integration, secret scan, webhook/return handling, and dashboard-total behavior (subject to `ASM-AMB-02`).

## Traceability

Supports `FR-091–FR-096`, `BR-048–BR-049`, `NFR-007`, `NFR-015`, `NFR-017`; unresolved `ASM-AMB-02`, `ASM-AMB-16`.
