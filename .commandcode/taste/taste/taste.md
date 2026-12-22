# Taste
- Prefers read-only inspection and waits for explicit approval before making changes during planning/revision stages (no file edits, code, packages, or Git changes until approved). Confidence: 0.85
- Prefers to preserve unresolved/ambiguous requirements explicitly rather than inventing decisions (e.g., does not assume a payment provider until the ambiguity is resolved). Confidence: 0.85
- Distinguishes component-library choice from styling utilities: does not remove Tailwind CSS merely because a spec lists Hero UI/Daisy UI/ShadCN UI, since those are component libraries rather than styling utilities. Confidence: 0.85
- Records only decisions that are supported by the authoritative spec/assignment or explicitly marked as project-level decisions. Confidence: 0.85
- Prefers deriving identity/ownership from the authenticated session rather than trusting client-supplied fields (e.g., never accept client-supplied donor identity; derive it server-side). Confidence: 0.8
- Prefers a clean, role-scoped API contract and avoids duplicate/redundant routes unless there is a documented reason for them. Confidence: 0.8
- Prefers executing the full approved scope without repetitive approval pauses: once a plan is explicitly approved, proceeds through the whole scope rather than re-asking for approval at each step. Confidence: 0.65
- Prefers strict scope containment: only modifies the files/sections explicitly approved in the plan and does not expand scope beyond them. Confidence: 0.7
- Prefers a single Git repository at the project root (monorepo) with client/ and server/ as subdirectories inside it, developing future features in separate branches. Confidence: 0.8
