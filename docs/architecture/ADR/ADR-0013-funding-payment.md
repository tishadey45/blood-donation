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
