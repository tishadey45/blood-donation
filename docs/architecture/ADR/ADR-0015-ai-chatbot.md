# ADR-0015 — AI Blood Donation Chatbot Integration

| Field | Value |
|---|---|
| ADR ID | ADR-0015 |
| Title | AI Blood Donation Chatbot Integration |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../ARCHITECTURE.md` §10, §12; `../API_DESIGN.md` §5.8; ADR-0006, ADR-0007 |
| Supersedes | None |

## Context

The assignment requires an AI-powered blood donation chatbot covering basic donor eligibility, preparation, donation process, and aftercare, with a healthcare-professional disclaimer (`FR-103–FR-108`, `BR-053–BR-054`). Provider/model/key, access scope, route/placement, streaming, persistence, privacy, and rate limits are unresolved (`ASM-AMB-17`).

## Decision

Use a **server-side chatbot integration with a deferred AI provider**:

- **Endpoint:** a private server endpoint (e.g., `POST /api/v1/chatbot`) proxies user questions to a provider adapter; access scope (public vs authenticated) remains `ASM-AMB-17`.
- **Scope guard:** responses are limited to general blood-donation knowledge (eligibility, preparation, process, aftercare); no diagnosis or treatment (`FR-107`, `BR-054`).
- **Disclaimer:** every response must clarify that users should consult a healthcare professional for personal medical advice (`FR-106`, `BR-053`).
- **Provider:** AI provider/model/API key are **not chosen here**; selected at implementation after clarification (`ASM-AMB-17`). Provider secrets are environment-variable only.
- **Safety:** the provider adapter enforces the general-information boundary and disclaimer; no personal medical advice or clinical diagnosis.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Assume a specific provider now | Violates `ASM-AMB-17`; provider is unresolved. |
| Client-side direct AI call | Exposes provider keys and bypasses disclaimer/scope controls; rejected. |
| No chatbot | Chatbot is an assignment Challenge requirement (`FR-103`). |
| Full persistence/streaming now | Unresolved (`ASM-AMB-17`); over-engineering before clarification. |

## Consequences

**Positive**
- Captures the mandatory chatbot surface with safe server-side control.
- Keeps provider keys server-side and enforces the medical disclaimer centrally.
- Provider-agnostic adapter allows later selection.

**Negative / risks**
- Provider, access scope, and persistence remain open (`ASM-AMB-17`); release-gated.
- Medical-safety prompt control must be validated.

## Validation / follow-up

- After provider selection: verify general-information scope, disclaimer inclusion, and secret handling; test unavailable-provider fallback.

## Traceability

Supports `FR-103–FR-108`, `BR-053–BR-054`, `NFR-016`; unresolved `ASM-AMB-17`.
