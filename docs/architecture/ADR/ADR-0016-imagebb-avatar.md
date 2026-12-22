# ADR-0016 — ImageBB Avatar Upload

| Field | Value |
|---|---|
| ADR ID | ADR-0016 |
| Title | ImageBB Avatar Upload |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../ARCHITECTURE.md` §5, §12; `../API_DESIGN.md` §6.1; ADR-0007 |
| Supersedes | None |

## Context

The assignment requires avatar upload using **ImageBB** during registration and profile editing (`FR-002`, `FR-006`, `FR-024`, `BR-008`). Key placement, client-vs-server upload, size/type/error/retry behavior are unresolved (`ASM-AMB-13`). Avatar is displayed on the profile page and the All Users table (`FR-018`, `FR-072`).

## Decision

Use **ImageBB for avatar upload with deferred mechanics**:

- **Storage:** the uploaded image URL is stored on the `user` document (Better Auth `image` field, or a server-owned `avatar` field).
- **Upload flow:** the client uploads the selected image to ImageBB; the resulting URL is submitted as part of registration/profile update. Whether upload is client-direct or server-proxied is deferred to `ASM-AMB-13`.
- **Secrets:** any ImageBB API key follows environment-variable secret handling (`NFR-007`); it is never embedded in the client bundle.
- **Deferred (`ASM-AMB-13`):** key placement, upload side, and size/type/error/retry rules are not invented here.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Local file storage | The assignment explicitly mandates ImageBB. |
| Assume client-direct upload now | `ASM-AMB-13` leaves upload side unresolved; not assumed. |
| Assume server-proxied upload now | Same; not assumed. |
| Skip avatar | Avatar is a required registration/profile field (`FR-002`, `FR-018`). |

## Consequences

**Positive**
- Captures the mandatory avatar requirement without guessing upload mechanics.
- Keeps any key server-side per env-var secret policy.

**Negative / risks**
- Upload side/key handling remain open (`ASM-AMB-13`); release-gated.

## Validation / follow-up

- Verify avatar URL persists on profile and displays in profile/All Users views; confirm key never reaches the client bundle.

## Traceability

Supports `FR-002`, `FR-006`, `FR-018`, `FR-024`, `BR-008`, `BR-022`, `NFR-007`; unresolved `ASM-AMB-13`.
