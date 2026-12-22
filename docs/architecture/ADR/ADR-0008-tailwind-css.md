# ADR-0008 — Tailwind CSS Utilities with an Assignment-Allowed Component Library

| Field | Value |
|---|---|
| ADR ID | ADR-0008 |
| Title | Tailwind CSS Utilities with an Assignment-Allowed Component Library |
| Status | Accepted |
| Date | 2026-12-22 |
| Related documents | `../ARCHITECTURE.md` §5, §16; ADR-0001 |
| Supersedes | ADR-0008 v1.0 (Tailwind-only local components) |

## Context

The assignment (`DEL-016`, `SRS.md` §20.3) lists the frontend component stack as **Hero UI / Daisy UI / ShadCN UI**. Separately, the UI must be responsive, consistent, use a sidebar dashboard, and show equal-height cards (`FR-126–FR-137`). Tailwind CSS is a styling utility, not a component library: Daisy UI and ShadCN UI are built on Tailwind, and Hero UI is Tailwind-compatible. The previous ADR chose "Tailwind with local components only," which under-satisfies the assignment's explicit component-library requirement.

## Decision

Use **Tailwind CSS as the styling-utility layer** together with **Daisy UI as the component library** (project-level selection among the assignment-allowed options):

- Tailwind CSS provides utilities for layout, spacing, responsive breakpoints, and theming.
- Daisy UI provides accessible, themed components (buttons, cards, tables, modals, dropdowns, badges, forms) on top of Tailwind, reducing hand-built component code.
- Local components wrap Daisy UI primitives where product-specific behavior is needed (confirmation modals, status filters, sidebar shell, donate modal).
- The selection of Daisy UI is a **project-level decision** (all three assignment-listed libraries are permitted); Hero UI and ShadCN UI remain valid alternatives.

## Alternatives considered

| Alternative | Why not chosen |
|---|---|
| Hero UI | Assignment-allowed and Tailwind-compatible, but Daisy UI is simpler to adopt for the required table/card/modal-heavy dashboards with less setup. |
| ShadCN UI | Assignment-allowed and popular, but adds component-generation/Radix dependencies; Daisy UI is lower-friction for this MVP. |
| Tailwind-only local components | Under-satisfies the assignment's explicit component-library requirement. |
| MUI/Chakra | Not in the assignment's allowed list. |

## Consequences

**Positive**
- Satisfies `DEL-016` while keeping Tailwind's styling ergonomics.
- Faster, consistent accessible components for tables, cards, modals, and the sidebar dashboard.
- Lower custom-component burden and supply-chain surface than generating many primitives.

**Negative / risks**
- Daisy UI theme customization must still meet the "unique/consistent design" requirements (`FR-127`, `FR-137`).
- Accessibility must be verified; library defaults are a starting point, not a guarantee (`NFR-011`).

## Validation / follow-up

- Verify sidebar dashboard, equal-height cards, responsive behavior, and X logo branding.
- Run accessibility/viewport checks on core flows.

## Traceability

Supports `DEL-016`, `FR-126–FR-137`, `NFR-010`, `NFR-011`, `NFR-019`.
