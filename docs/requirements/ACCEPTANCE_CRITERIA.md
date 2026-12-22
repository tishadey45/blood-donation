# Acceptance Criteria — Blood Donation Management System

| Field | Value |
|---|---|
| Document ID | BDMS-AC |
| Version | 2.1 |
| Status | Assignment-aligned baseline — pending final audit acceptance |
| Date | 2026-12-22 |
| Scope | Testable, implementation-independent acceptance criteria with Given/When/Then, pass/fail conditions, and traceability. |
| Source of truth | `docs/assignment/Assignment-10_CAT_0002.pdf` (official Assignment-10_CAT_0002, 12 PDF pages, verified) |
| Requirement baselines | `docs/requirements/PRD.md` v2.1; `docs/requirements/SRS.md` v2.1; `docs/domain/BUSINESS_RULES.md` v2.1; `docs/requirements/USE_CASES.md` v2.1 |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-22 | Initial Stage 1 acceptance criteria baseline (earlier product model). Superseded where it conflicts with the official assignment. |
| 2.0 | 2026-12-22 | Assignment-aligned acceptance criteria rebuilt from official PDF (pages 1–12), PRD/SRS/BR/UC v2.0; all 23 ASM-AMB ambiguities preserved unresolved. Prepared in the earlier acceptance-criteria revision stage. |
| 2.1 | 2026-12-22 | Stage 1.4 requirements consistency remediation (coordinated five-document v2.1 baseline): corrected invalid PRD section references; removed broad misleading Related ranges; added direct/deferred trace links for previously uncovered FR/BRs; moved AC-101 to deferred/undefined register (no longer a Mandatory pass/fail criterion); clarified confirmed-vs-unresolved ASM-AMB boundaries; aligned baseline refs to v2.1. Pending final audit acceptance. |

---

## 1. Format, interpretation, and conventions

- **ID:** each criterion has a unique `AC-###` ID.
- **Given:** precondition/state.
- **When:** action/event.
- **Then:** observable pass condition.
- **Class:** `Mandatory`, `Challenge`, `Optional`, or `Submission/Delivery`, following the PDF headings/wording.
- **Related:** FR/BR/UC/DEL IDs from aligned SRS v2.1, Business Rules v2.1, and Use Cases v2.1; direct or deferred trace is recorded for every FR/BR.
- **Reference:** PRD section and official PDF section/page (verified PDF pages 1–12).
- **Roles:** only `ADMIN`, `DONOR`, `VOLUNTEER`; Guest is an unauthenticated access state.
- **Account statuses:** `ACTIVE`, `BLOCKED`.
- **Donation statuses:** `pending`, `inprogress`, `done`, `canceled`.
- Criteria assert only confirmed surrounding assignment behavior and pass/fail outcomes supported by the PDF. They do not assert or decide the unresolved aspect of an `ASM-AMB-##` item; ambiguity notes in §4 and per-UC notes distinguish confirmed surrounding coverage from unresolved aspects. Items whose behavior is undefined or ambiguous without testable surrounding behavior are held in the deferred/undefined verification register and are not pass/fail criteria.

---

## 2. Acceptance criteria by use case

### UC-001 — Register Account

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-001 | Guest on public registration page. | Guest submits valid email, name, avatar via ImageBB, blood group, district, upazila, password, and matching confirm_password. | Account is created with the default non-privileged donor role (working code `DONOR`; exact wording/canonical enum remains ASM-AMB-11 unresolved) and status `ACTIVE`; no email verification is required; no error shown. | Mandatory | FR-001–FR-008; BR-001–BR-008, BR-067; UC-001 | PRD §7.1, §9.1; §3.1 p2–3 |
| AC-002 | Guest opens registration page. | Form is displayed. | Form contains email, name, avatar (ImageBB), blood group selector with all 8 values, district select, upazila select, password, confirm_password; no privileged role selector is offered. | Mandatory | FR-002, FR-004–FR-007; BR-004, BR-006–BR-008; UC-001 | PRD §7.1; §3.1 p2–3 |
| AC-003 | Guest submits registration missing a required field, using an invalid blood group, or with password ≠ confirm_password. | Registration is submitted. | Registration is rejected with a safe validation error and no account is created. | Mandatory | FR-003, FR-004; BR-005, BR-006; UC-001 | PRD §7.1; §3.1 p2–3 |
| AC-004 | Guest tampers with registration request to assign `ADMIN`, `VOLUNTEER`, or another role. | Registration is processed. | Account is never created with a privileged role; if created, role is the default non-privileged donor role (working code `DONOR`; exact enum wording ASM-AMB-11 unresolved); no client-supplied role changes authorization. | Mandatory | FR-007, FR-008; BR-002, BR-051; UC-001 | PRD §7.1; §2.1 p2, §3.1 p2 |
| AC-005 | Guest registers successfully without performing any email verification. | Registration completes. | Account is usable without verification; forgot/reset password flow is not enforced; social login is not required. | Mandatory | FR-009–FR-011; BR-009–BR-011; UC-001 | PRD §7.1; §3.1 p2–3 |
| AC-006 | Guest submits a valid registration avatar. | Avatar upload is processed. | Avatar upload uses ImageBB integration; unspecified upload details are not asserted (ASM-AMB-13). | Mandatory | FR-006, FR-024; BR-008, BR-069; UC-001, UC-004 | PRD §7.1; §3.1 p2 |

**Ambiguity notes:** Confirmed registration/profile surrounding behavior is asserted (default non-privileged registration, profile fields displayed, ImageBB avatar integration). ASM-AMB-11 (exact default-role wording/canonical enum), ASM-AMB-12 (profile field source for promoted/DB-created accounts), and ASM-AMB-13 (ImageBB upload/key/size/error details) remain unresolved; criteria do not assert or decide those unresolved aspects.

### UC-002 — Log In

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-007 | An `ACTIVE` registered account exists with role `DONOR` (working code; exact enum wording ASM-AMB-11 unresolved), `VOLUNTEER`, or `ADMIN`. | User submits valid email and password on login page. | User is authenticated; role used for dashboard/authorization equals the persisted account role. | Mandatory | FR-012–FR-016; BR-012, BR-051; UC-002 | PRD §7.1, §13; §3.2 p3; Tech Stack p12 |
| AC-008 | Invalid email/password is submitted. | Login is attempted. | No authenticated session/token is created; access is denied with a safe error. | Mandatory | FR-013; BR-012; UC-002 | PRD §7.1; §3.2 p3 |
| AC-009 | Guest is on login page or registration page. | User follows the navigation link. | User can navigate from login to registration and from registration to login. | Mandatory | FR-014; BR-012; UC-002 | PRD §7.1; §3.2 p3 |
| AC-010 | Login page is displayed. | User interacts with the form. | Login uses email and password fields; role cannot be selected or self-assigned on login; password is not exposed in UI. | Mandatory | FR-012, FR-016; BR-012, BR-051; UC-002 | PRD §7.1; §3.2 p3 |

**Ambiguity notes:** Confirmed email/password login and persisted server-owned role behavior are asserted. ASM-AMB-15 (JWT/session mechanics) and ASM-AMB-18 (blocked-user login behavior) remain unresolved; criteria do not assert or decide those aspects.

### UC-003 — Log Out and Protected-Route Reload Behavior

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-011 | Authenticated user has an active session/token. | User logs out. | Session/token is ended; subsequent attempts to access private routes/APIs are denied until login again. | Mandatory | FR-015; BR-050–BR-052; UC-003 | PRD §13; §3.2 p3 |
| AC-012 | Logged-in user is on any private route. | Browser reloads the route. | No error is thrown and user is not redirected to login; logged-in state is preserved. | Submission/Delivery | FR-015, FR-097–FR-101; DEL-008, DEL-009; BR-050–BR-052, BR-056; UC-003 | PRD §14.3; Deployment p2 |
| AC-013 | User is logged in and views a public route. | Browser reloads the public route. | No error is thrown; public page loads correctly. | Submission/Delivery | FR-114; DEL-008; BR-056; UC-003 | PRD §14.3; Deployment p2 |
| AC-014 | Unauthenticated Guest requests a private page/API. | Request is made. | Private page redirects to login or private API denies access; no private data is exposed. | Mandatory | FR-058, FR-097–FR-101; BR-034, BR-046, BR-050–BR-052; UC-003 | PRD §13; §6 p8, §7 p8, §10 p10 |

### UC-004 — View and Edit Profile

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-015 | Authenticated user with role `ADMIN`, `DONOR`, or `VOLUNTEER`. | User opens `/dashboard/profile`. | Profile displays name, email, avatar, district, upazila, and blood group. | Mandatory | FR-017, FR-018; BR-018; UC-004 | PRD §10.5; §4 Profile p3 |
| AC-016 | Profile page is displayed. | User clicks Edit, changes valid fields, clicks Save. | Form is initially non-editable with Edit; after Edit fields become editable and Save appears; after Save changes persist and form returns to non-editable with Edit shown again. | Mandatory | FR-019–FR-021; BR-019, BR-020; UC-004 | PRD §10.5; §4 Profile p3 |
| AC-017 | Profile page is in edit mode. | User attempts to edit email field or submits changed email. | Email remains non-editable in the form; server rejects/ignores email change; stored email is unchanged. | Mandatory | FR-022; BR-021; UC-004 | PRD §7.1; §4 Profile p3 |
| AC-018 | Profile page is in edit mode. | User saves invalid blood group or district/upazila combination. | Save is rejected with safe validation error; profile remains unchanged; email remains unchanged. | Mandatory | FR-023; BR-006, BR-007, BR-022; UC-004 | PRD §7.1; §4 Profile p3 |
| AC-019 | Authenticated user A. | User A attempts to view/edit user B's profile or unauthenticated user opens profile. | Access is denied/redirected; user B's profile data is not shown or changed. | Mandatory | FR-017; BR-051, BR-052; UC-004 | PRD §13; §4 Profile p3 |
| AC-020 | Profile page is in edit mode with avatar change. | User saves updated avatar. | Avatar update uses ImageBB; unspecified upload details are not asserted (ASM-AMB-13). | Mandatory | FR-024, FR-006; BR-008, BR-023, BR-069; UC-004 | PRD §7.1; §4 Profile p3 |

### UC-005 — Navigate Public Home Page

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-021 | Unauthenticated Guest. | Guest opens `/`. | Home page loads publicly without errors or login requirement. | Mandatory | FR-114; BR-043; UC-005 | PRD §10.2; §5 p7 |
| AC-022 | Guest visits `/`; then authenticated user visits `/`. | Navbar is inspected before and after login. | Before login: logo, donation requests link, login link. After login: logo, donation requests link, funding links, avatar dropdown with dashboard and logout. | Mandatory | FR-115, FR-116; BR-043; UC-005 | PRD §10.2; §5 p8 |
| AC-023 | Guest is on home page. | Guest clicks “Join as a donor” or “Search Donors”. | Join redirects to registration page; Search Donors redirects to search page. | Mandatory | FR-117, FR-118; BR-043; UC-005 | PRD §10.2; §5 p8 |
| AC-024 | Home page is displayed. | Page sections are inspected. | Featured section exists and is relevant; Contact Us section includes contact form and contact number; footer exists with useful links. | Mandatory | FR-119, FR-120, FR-122; BR-043; UC-005 | PRD §10.2; §5 p8 |
| AC-025 | Home page/UI is inspected. | Logo/branding is checked. | New X logo is used instead of old Twitter bird. | Mandatory | FR-123; BR-055; UC-005 | PRD §10.7; UI p9 |
| AC-026 | Contact Us section is displayed. | Contact form is inspected without submitting an invented workflow. | Contact form and contact number are present; submission behavior is not asserted because it is undefined (ASM-AMB-07). | Mandatory | FR-120, FR-121; BR-043, BR-063; UC-005, UC-026 | PRD §10.2; §5 p8 |

### UC-006 — Browse Public Pending Donation Requests

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-027 | Donation requests exist with statuses `pending`, `inprogress`, `done`, `canceled`. | Guest opens public Blood Donation requests page. | Only requests with status `pending` are displayed; requests in other statuses do not appear. | Mandatory | FR-053; BR-044; UC-006 | PRD §10.3; §6 p8 |
| AC-028 | Pending request exists in public listing. | Listing item is inspected. | Item shows recipient name, location, blood group, date, time, and View button. | Mandatory | FR-054; BR-044; UC-006 | PRD §10.3; §6 p8 |
| AC-029 | Pending request item is displayed publicly. | Public item/API response is inspected. | Donor name, donor email, and donor contact details are not displayed in the public listing. | Mandatory | FR-056; BR-045; UC-006 | PRD §7.3; §6 p8 |
| AC-030 | Guest clicks View on a pending request; authenticated user clicks View. | Navigation occurs. | Guest is redirected to login before seeing private details; authenticated user reaches private details page. | Mandatory | FR-055, FR-058; BR-034, BR-046; UC-006, UC-007 | PRD §7.3, §10.3; §6 p8 |

**Ambiguity note:** Confirmed public pending listing behavior and explicit PDF routes are asserted. ASM-AMB-08 (route for the public pending-requests page) remains unresolved; no criterion asserts or invents a specific route.

### UC-007 — View Private Donation Request Details

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-031 | Guest requests private details page/API. | Request is made without login/JWT. | Access is denied; Guest is redirected to login (page) or denied (API); private request data is not returned. | Mandatory | FR-058, FR-097–FR-101; BR-034, BR-046, BR-050; UC-007 | PRD §10.4, §13; §6 p8, §7 p8 |
| AC-032 | Authenticated user opens an existing request's private details. | Details page is displayed. | All information provided at request creation is displayed. | Mandatory | FR-059; BR-034; UC-007 | PRD §10.4; §7 p8 |
| AC-033 | Authenticated user views private details. | Details page is inspected. | A Donate button is present. | Mandatory | FR-060; BR-035; UC-007 | PRD §10.4; §7 p8 |

### UC-008 — Confirm Donation via Modal

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-034 | Authenticated user opens donation modal from details. | Modal is displayed. | Donor name is read-only logged-in user's name; donor email is read-only logged-in user's email; fields cannot be edited; Confirm button present. | Mandatory | FR-060, FR-061; BR-035; UC-008 | PRD §10.4; §7 p8 |
| AC-035 | Request status is `pending`; modal is open; user clicks Confirm. | Confirmation is submitted. | Request status changes from `pending` to `inprogress`; donor information (name, email) corresponds to the logged-in user. | Mandatory | FR-046, FR-062; BR-035; UC-008 | PRD §7.2, §10.4; §7 p8, §4.1 p4 |
| AC-036 | Donation modal is open. | User closes/cancels modal without confirming. | Request status remains unchanged. | Mandatory | FR-060; BR-035; UC-008 | PRD §7.2; §7 p8 |
| AC-037 | Unauthenticated or invalid-JWT user attempts to confirm donation via private API. | Request is made. | Request is denied; no status change; no private data exposed. | Challenge | FR-062, FR-097–FR-099; BR-035, BR-050; UC-008, UC-023 | PRD §13; §7 p8, §10 p10 |

**Ambiguity notes:** Confirmed modal fields, read-only identity fields, and `pending`→`inprogress` confirmation are asserted. ASM-AMB-09 (allowed roles, multiple donors, non-`pending` confirm behavior) and ASM-AMB-10 (full cross-role transition matrix) remain unresolved; criteria do not assert or decide those unresolved aspects.

### UC-009 — View Donor Dashboard and Recent Requests

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-038 | Authenticated Donor. | Donor opens `/dashboard`. | Welcome message displays with logged-in user's name. | Mandatory | FR-025; BR-014, BR-026; UC-009 | PRD §10.6; §4.1 p3–4 |
| AC-039 | Donor has 0 requests / has >3 requests. | Donor opens `/dashboard`. | With 0 requests recent section is hidden; with >3 requests only maximum 3 recent own requests are shown in table. | Mandatory | FR-026; BR-026; UC-009 | PRD §10.6; §4.1 p4 |
| AC-040 | Donor has recent own requests, including one with status `inprogress`. | Dashboard table is inspected. | Rows show recipient name, recipient location (district and upazila only), donation date, donation time, blood group, donation status; `inprogress` row shows donor information (name, email). | Mandatory | FR-027, FR-028; BR-027; UC-009 | PRD §10.6; §4.1 p4 |
| AC-041 | Donor dashboard with own requests. | Table is inspected. | Edit, Delete, View actions exist per row; “view my all request” button exists below recent requests and routes to `/dashboard/my-donation-requests`. | Mandatory | FR-029, FR-033; BR-027; UC-009 | PRD §10.6; §4.1 p4 |
| AC-042 | Donor A and Donor B both have requests. | Donor A opens Donor dashboard. | Only Donor A's own requests are displayed; Donor B's requests are not shown. | Mandatory | FR-039, FR-042; BR-033; UC-009 | PRD §7.2; §4.1 p4, §4.2 p7 |

### UC-010 — Create Donation Request

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-043 | Authenticated `ACTIVE` Donor opens `/dashboard/create-donation-request`. | Form is displayed. | Form contains requester name/email (read-only logged-in user), recipient name, recipient district/upazila select, hospital name, full address line, blood group selector, donation date, donation time, request message; no status input exists. | Mandatory | FR-035–FR-037; BR-023, BR-024; UC-010 | PRD §7.2; §4.1 p5 |
| AC-044 | Donor fills valid create form and clicks request button. | Request is submitted. | Donation request is created with default status `pending` and appears in Donor's own request management views. | Mandatory | FR-037, FR-045, FR-052; BR-024, BR-025; UC-010 | PRD §7.2; §4.1 p5 |
| AC-045 | User status is `BLOCKED` vs `ACTIVE`. | User attempts to create donation request. | `BLOCKED` user is denied creation; `ACTIVE` user's valid request is accepted. | Mandatory | FR-038, FR-052; BR-017, BR-016; UC-010 | PRD §7.1/§7.2; §4.1 p5 |
| AC-046 | Donor submits create form with missing/invalid field, invalid blood group, or invalid district/upazila combination. | Request is submitted. | Submission rejected with safe validation error; no donation request is created. | Mandatory | FR-036; BR-004, BR-006, BR-007, BR-023; UC-010 | PRD §7.2; §4.1 p5, §3.1 p2–3 |
| AC-047 | Donor submits create request with tampered requester name/email differing from logged-in user. | Request is processed. | Requester name/email remain those of the logged-in user; client-supplied identity does not override. | Mandatory | FR-036; BR-023, BR-051; UC-010 | PRD §7.2; §4.1 p5 |

**Ambiguity note:** Detailed §4.1 p4–5 Donor create/manage-own-request behavior is confirmed and asserted. The p2 Donor role-summary omission remains an unresolved source inconsistency (ASM-AMB-21); it is retained, not explained away.

### UC-011 — Edit Own Donation Request

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-048 | Donor owns a request; dashboard row Edit clicked. | Donor edits valid request fields and clicks “Update Donation Request”. | Edit page opens from Edit; updated values persist. | Mandatory | FR-030, FR-040, FR-052; BR-029; UC-011 | PRD §7.2; §4.1 p4 |
| AC-049 | Donor A attempts to edit Donor B's request. | Edit request is attempted. | Access is denied; Donor B's request remains unchanged. | Mandatory | FR-039; BR-033, BR-051; UC-011 | PRD §7.2; §4.1 p4, §4.2 p7 |
| AC-050 | Donor edits own request with invalid field values. | Update Donation Request is submitted. | Update is rejected with safe error; previous request values remain unchanged. | Mandatory | FR-040; BR-029, BR-006, BR-007; UC-011 | PRD §7.2; §4.1 p4 |

### UC-012 — View Own Donation Request Details

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-051 | Donor owns a request and clicks View. | Details page is displayed. | All info provided at creation is shown; access requires authentication/JWT. | Mandatory | FR-042, FR-058, FR-059; BR-034; UC-012 | PRD §10.4; §4.1 p4, §7 p8 |

### UC-013 — Delete Own Donation Request

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-052 | Donor owns a request; clicks Delete. | Confirmation modal appears. | Modal is displayed before deletion. | Mandatory | FR-031, FR-041, FR-052; BR-030; UC-013 | PRD §7.2; §4.1 p4 |
| AC-053 | Delete confirmation modal is open. | Donor cancels modal. | Donation request remains present and unchanged. | Mandatory | FR-031, FR-041; BR-030; UC-013 | PRD §7.2; §4.1 p4 |
| AC-054 | Delete confirmation modal is open for own request; separate attempt on another user's request. | Donor confirms delete (own) / attempts other user's delete. | Own request is deleted; other user's request delete is denied. Exact hard/soft deletion semantics remain ASM-AMB-23 unresolved. | Mandatory | FR-031, FR-039, FR-041; BR-030, BR-033, BR-079; UC-013 | PRD §7.2; §4.1 p4 |

### UC-014 — Manage My Donation Requests

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-055 | Authenticated Donor with multiple own requests. | Donor opens `/dashboard/my-donation-requests`. | All own donation requests are listed in same table format/content as recent requests. | Mandatory | FR-034; BR-031; UC-014 | PRD §10.6; §4.1 p5 |
| AC-056 | Donor has requests in multiple statuses. | Donor selects filter `pending`, `inprogress`, `done`, or `canceled`. | Only requests matching selected status are displayed. | Mandatory | FR-051; BR-031; UC-014 | PRD §7.2; §4.1 p5 |
| AC-057 | Donor has more requests than fit on one page. | Request list is inspected. | Either pagination controls are present and functional or (fallback) all requests are shown in a single table. | Challenge | FR-050; BR-032; UC-014 | PRD §15.2; §4.1 p5 |
| AC-058 | Donor A and Donor B have requests. | Donor A opens My Donation Requests. | Only Donor A's requests appear; Donor B's requests are absent. | Mandatory | FR-034, FR-039; BR-033; UC-014 | PRD §7.2; §4.1 p5 |

### UC-015 — Update Donation Status

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-059 | Donor's own request has status `inprogress` vs `pending`/`done`/`canceled`. | Donor's request row is inspected. | Done and Cancel buttons are present only when status is `inprogress`; absent otherwise. | Mandatory | FR-032; BR-028; UC-015 | PRD §7.2; §4.1 p4 |
| AC-060 | Donor's own request is `inprogress`. | Donor clicks Done. | Status becomes `done`; Done and Cancel buttons are hidden. | Mandatory | FR-032, FR-047, FR-049; BR-028, BR-036; UC-015 | PRD §7.2; §4.1 p4 |
| AC-061 | Donor's own request is `inprogress`. | Donor clicks Cancel. | Status becomes `canceled`; Done and Cancel buttons are hidden. | Mandatory | FR-032, FR-047, FR-049; BR-028, BR-036; UC-015 | PRD §7.2; §4.1 p4 |
| AC-062 | Any donation request status input/API receives a value outside `pending`, `inprogress`, `done`, `canceled`. | Value is validated. | Invalid status value is rejected; only the assignment statuses are accepted. | Mandatory | FR-045; BR-025; UC-015 | PRD §7.2; §4.1 p4–5 |
| AC-063 | Donor's request is `done` or `canceled`. | Request row/actions are inspected. | Done and Cancel actions are no longer offered; no reopening transition is asserted because assignment specifies none. | Mandatory | FR-049; BR-036; UC-015 | PRD §7.2; §4.1 p4 |

**Ambiguity note:** Confirmed Donor `inprogress`→`done`/`canceled` controls, hidden actions after terminal status, and accepted status values are asserted. ASM-AMB-10 (role permissions/transition matrix across Donor/Admin/Volunteer) and ASM-AMB-09 (confirmation roles) remain unresolved; criteria do not assert or decide those role/transition combinations.

### UC-016 — View Admin Dashboard and Statistics

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-064 | Authenticated Admin opens `/dashboard`. | Dashboard is displayed. | Same welcome section as Donor home is shown; the confirmed p6 set of 3 featured statistics cards is shown, each with a relevant icon, count number, and title corresponding to total user(Donors), total funding, and total blood donation request. Card-set presence is asserted; metric calculations/classification are not. | Mandatory | FR-066, FR-067, FR-070; BR-040; UC-016 | PRD §10.6; §4.2 p6 |
| AC-065 | Non-Admin user or Guest requests Admin dashboard/statistics. | Access is attempted. | Access is denied/redirected; no Admin statistics or private data are exposed. | Mandatory | FR-066, FR-097–FR-101; BR-051, BR-052; UC-016 | PRD §13; §4.2 p6 |

**Ambiguity notes:** Confirmed p6 card-set presence and role protection are asserted. ASM-AMB-02 (total-funding card placement/classification/calculation and challenge overlap), ASM-AMB-03 (“total user(Donors)” calculation), and ASM-AMB-20 (required chart forms/scope beyond the p10 general charts/graphs statement) remain unresolved; criteria do not assert or decide those unresolved aspects.

### UC-017 — List and Filter Users

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-066 | Authenticated Admin opens `/dashboard/all-users`. | Table is displayed. | All users are shown in tabular format; each row shows avatar, email, name, role, and status. | Mandatory | FR-071, FR-072; BR-013, BR-037; UC-017 | PRD §10.6; §4.2 p6 |
| AC-067 | Users with both `ACTIVE` and `BLOCKED` statuses exist. | Admin filters by `ACTIVE` or `BLOCKED`. | Only users matching selected status are shown. | Mandatory | FR-073; BR-037; UC-017 | PRD §7.6; §4.2 p6 |
| AC-068 | Non-Admin requests `/dashboard/all-users` or user list API. | Access is attempted. | Access is denied; no user list data is exposed. | Mandatory | FR-081; BR-051, BR-052; UC-017 | PRD §13; §4.2 p6 |

### UC-018 — Block/Unblock User

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-069 | Target user is `ACTIVE`. | Admin clicks Block. | Target status becomes `BLOCKED`; Block button no longer applies; target cannot create donation requests. | Mandatory | FR-074, FR-038; BR-016, BR-017, BR-038; UC-018, UC-010 | PRD §7.6; §3.1 p3, §4.1 p5, §4.2 p6 |
| AC-070 | Target user is `BLOCKED`. | Admin clicks Unblock. | Target status becomes `ACTIVE`. | Mandatory | FR-075; BR-016, BR-038; UC-018 | PRD §7.6; §4.2 p6 |
| AC-071 | Target user is already `BLOCKED`; Admin tries Block; or target is `ACTIVE` and Admin tries Unblock. | Invalid action request is made. | Invalid state action is not offered/rejected with no status change. | Mandatory | FR-074, FR-075; BR-038; UC-018 | PRD §7.6; §4.2 p6 |
| AC-072 | Non-Admin attempts block/unblock action. | Request is made. | Access is denied; target status unchanged. | Mandatory | FR-081; BR-051, BR-039; UC-018 | PRD §13; §2.1 p2, §4.2 p6 |

**Ambiguity notes:** Confirmed block/unblock status effects, invalid-action rejection, Admin authorization, and blocked-user creation restriction are asserted. ASM-AMB-05 (blocking Admin/self/demotion) and ASM-AMB-18 (blocked-user login/view/respond/donate/funding/session behavior) remain unresolved; criteria do not assert or decide those outcomes.

### UC-019 — Manage Role Changes and Initial Admin Setup

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-073 | Target user is `DONOR`; Admin on All Users page. | Admin clicks Make Volunteer. | Target user role becomes `VOLUNTEER`. | Mandatory | FR-076; BR-039; UC-019 | PRD §7.6; §4.2 p6 |
| AC-074 | Target user is `DONOR`; Admin on All Users page. | Admin clicks Make Admin. | Target user role becomes `ADMIN`. | Mandatory | FR-077; BR-039; UC-019 | PRD §7.6; §4.2 p6 |
| AC-075 | Target user is `VOLUNTEER`; Admin on All Users page. | Admin clicks Make Admin. | Target user role becomes `ADMIN`. | Mandatory | FR-077; BR-039; UC-019 | PRD §7.6; §4.2 p6 |
| AC-076 | Database user record role is edited to `ADMIN` for initial bootstrap. | User logs in with valid credentials. | Admin can authenticate and access Admin dashboard/features. | Mandatory | FR-078, FR-016; BR-015, BR-012; UC-019, UC-002 | PRD §4.2; §2.1 p2 |
| AC-077 | Non-Admin or client-supplied role claim attempts role change; Guest registers. | Action/registration is processed. | Non-Admin role change is denied; registration still results only in the default non-privileged donor role (working code `DONOR`; exact enum wording ASM-AMB-11 unresolved); client role claims do not elevate privileges. | Mandatory | FR-081, FR-082, FR-008; BR-002, BR-039, BR-051; UC-019, UC-001 | PRD §7.1, §13; §2.1 p2, §3.1 p2, §4.2 p6 |

**Ambiguity notes:** Confirmed promotion buttons, DB bootstrap Admin access, Admin authorization, and non-privileged registration default are asserted. ASM-AMB-05 (demotion/blocking Admin/self-block), ASM-AMB-06 (content management undefined; AC-101 retained in §4.1), and ASM-AMB-12 (promoted/DB-created profile field source) remain unresolved.

### UC-020 — Manage All Donation Requests

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-078 | Requests exist from multiple users. | Admin opens `/dashboard/all-blood-donation-request`. | All users' donation requests are listed with the same features/content as Donor My Donation Requests Page. | Mandatory | FR-043, FR-044; BR-033; UC-020 | PRD §7.6; §4.2 p7 |
| AC-079 | Multiple users' requests exist. | Admin uses management actions from My Donation Requests scope (view/filter/status/edit/delete as Donor page supports). | Admin can perform donor-equivalent actions on all users' requests; actions are server-authorized. | Mandatory | FR-043, FR-044, FR-047–FR-049; BR-013, BR-033; UC-020 | PRD §7.2, §7.6; §4.2 p7 |
| AC-080 | Non-Admin attempts to access `/dashboard/all-blood-donation-request` or admin all-request action. | Access is attempted. | Access is denied; no restricted request data or mutation occurs. | Mandatory | FR-043, FR-081; BR-051, BR-052; UC-020 | PRD §13; §4.2 p7 |

**Ambiguity notes:** Confirmed Admin page-specific donor-equivalent actions for all requests and Admin-only authorization are asserted. ASM-AMB-04/22 (Admin donate/respond/create beyond the My Donation Requests page and broader “all features” scope) and ASM-AMB-10 (full transition matrix) remain unresolved; criteria do not assert or decide those broader behaviors.

### UC-021 — Volunteer Dashboard and Restricted Request Management

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-081 | Authenticated Volunteer. | Volunteer opens `/dashboard`. | Page is the same as Admin Dashboard Home Page, including the confirmed p6 welcome and 3-card set presence; total-funding relationship/classification/calculation is not asserted. | Mandatory | FR-085, FR-066–FR-069; BR-041, BR-058; UC-021 | PRD §7.6; §4.3 p7 |
| AC-082 | Multiple users' requests exist. | Volunteer opens `/dashboard/all-blood-donation-request`. | Volunteer sees all blood donation requests with filtering functionality same as Admin. | Mandatory | FR-086, FR-087; BR-042; UC-021 | PRD §7.6; §4.3 p7 |
| AC-083 | Volunteer views all-requests page. | Management controls are inspected/attempted. | Per confirmed §4.3 p7, Volunteer can update donation status only on that page; other management actions on that page beyond status update are restricted. The conflicting §2.1 p2 “create and manage” permission remains unresolved (ASM-AMB-01) and is neither granted nor asserted as denied globally. | Mandatory | FR-088, FR-089, FR-090; BR-042, BR-057; UC-021 | PRD §4.4, §7.6; §4.3 p7, §2.1 p2 |

**Ambiguity notes:** Confirmed §4.3 p7 page-specific volunteer view/filter/status-only restriction is asserted. ASM-AMB-01 (Volunteer §2.1 create/manage vs §4.3 page restriction) remains explicitly unresolved; ASM-AMB-10 (full status-transition matrix) remains unresolved.

### UC-022 — View Funding and Initiate Give Fund

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-084 | Unauthenticated Guest requests Funding page. | Access is attempted. | Access is denied/redirected to login; no funding data is shown. | Mandatory | FR-091; BR-048, BR-050; UC-022 | PRD §11; §8 p9 |
| AC-085 | Authenticated user opens Funding page with existing funds. | Funding table is displayed. | All funds are shown in tabular form; each entry shows name of user who gave fund, fund amount, funding date. | Mandatory | FR-092; BR-048; UC-022 | PRD §11; §8 p9 |
| AC-086 | Authenticated user opens Funding page. | Page header/toolbar is inspected. | Give Fund button is present at the top of the page. | Mandatory | FR-093; BR-048; UC-022 | PRD §11; §8 p9 |
| AC-087 | Authenticated user clicks Give Fund. | Give Fund action is invoked. | Payment initiation flow is wired to the selected SSLCommerz or Stripe integration; no provider-specific success/failure/return/webhook expectation is asserted until ASM-AMB-16 is resolved. | Mandatory | FR-094; BR-048, BR-072; UC-022 | PRD §11; §8 p9, Tech Stack p12 |

**Ambiguity notes:** Confirmed private Funding-page access, table fields, Give Fund button, and SSLCommerz/Stripe wiring are asserted. ASM-AMB-02 (total-funds card/challenge relationship and calculation), ASM-AMB-08 (funding route), and ASM-AMB-16 (provider choice/currency/visibility/confirmation/return/webhook mechanics) remain unresolved; no provider-specific acceptance criteria are invented.

### UC-023 — Access JWT-Protected Private APIs

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-088 | Private API exists; request has no JWT. | Request is sent. | Request is rejected; no private data is returned. | Challenge | FR-097, FR-099; BR-050; UC-023 | PRD §15.2; §10 p10 |
| AC-089 | Private API request has invalid/tampered JWT. | Request is sent. | Request is rejected; no private data is returned. | Challenge | FR-097, FR-099; BR-050; UC-023 | PRD §15.2; §10 p10 |
| AC-090 | Private API request has valid JWT for an allowed `ACTIVE` role. | Request is sent. | Server-side role/status authorization allows only permitted capability; unauthorized role is denied. | Challenge | FR-098, FR-100; BR-050, BR-051; UC-023 | PRD §15.2; §10 p10, Tech Stack p12 |
| AC-091 | Request targets public home, public pending listing, public search, registration, or login. | Request is sent without JWT. | Public surface is accessible without JWT; private data is not exposed. | Challenge | FR-101; BR-052; UC-023 | PRD §13; §5–§10 p7–10, §10 p10 |

**Ambiguity note:** Confirmed missing/invalid-JWT rejection, server-side role/status authorization, and public-surface access without JWT are asserted. ASM-AMB-15 (JWT issuance/storage/expiry/refresh/claims/revocation/freshness) remains unresolved; no criterion asserts or decides token mechanics.

### UC-024 — Search Donors Publicly (Challenge)

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-092 | Guest/User opens public search page. | Search form is displayed. | Form contains blood group selector (8 values), district select, upazila select, and Search button. | Challenge | FR-109, FR-110; BR-047; UC-024 | PRD §15.2; §9 p10 |
| AC-093 | Search page first loads before any Search click. | Page is displayed. | No donor data/list is shown by default. | Challenge | FR-111; BR-047; UC-024 | PRD §15.2; §9 p10 |
| AC-094 | User fills search form and clicks Search. | Search is executed. | Donor list is shown below based on search; exact filter requirements and result fields are not asserted due ASM-AMB-14. | Challenge | FR-112; BR-047, BR-070; UC-024 | PRD §15.2; §9 p10 |
| AC-095 | Guest accesses public search page. | Page is requested without login/JWT. | Search page is publicly accessible without authentication/JWT. | Challenge | FR-109, FR-101; BR-052; UC-024 | PRD §13/§15.2; §9 p10 |

**Ambiguity notes:** Confirmed search-form controls, absence of default donor data, post-Search list display, and public access are asserted. ASM-AMB-14 (required/optional filters, result fields, donor-role scope), ASM-AMB-19 (challenge scoring), and ASM-AMB-08 (search route) remain unresolved; criteria do not assert or decide those aspects.

### UC-025 — Use AI Blood Donation Chatbot (Challenge)

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-096 | User accesses AI chatbot (access scope unresolved ASM-AMB-17). | User asks a basic blood donation question. | Chatbot returns a relevant response. | Challenge | FR-103, FR-104; BR-053; UC-025 | PRD §15.2; §11 p10–11 |
| AC-097 | User asks about donor eligibility, preparation, donation process, or aftercare. | Chatbot responds. | Response provides basic, easy-to-understand blood donation information for those topics. | Challenge | FR-104, FR-105; BR-053; UC-025 | PRD §12; §11 p10–11 |
| AC-098 | Any chatbot response is shown. | Response content is inspected. | Response clarifies that users should consult a healthcare professional for personal medical advice. | Challenge | FR-106; BR-053; UC-025 | PRD §12; §11 p11 |
| AC-099 | Chatbot responds to a personal medical question. | Response is inspected. | Response provides general information only, does not claim to replace professional medical advice/diagnosis/treatment, and keeps the disclaimer; provider-specific behavior not asserted (ASM-AMB-17). | Challenge | FR-107, FR-108; BR-054, BR-073; UC-025 | PRD §12; §11 p11 |

**Ambiguity note:** Confirmed chatbot knowledge scope, relevance/ease-of-understanding, and healthcare-professional disclaimer are asserted. ASM-AMB-17 (provider/model/key, access scope, route/embedding, persistence, limits) and ASM-AMB-19 (challenge scoring) remain unresolved; criteria do not assert or decide those aspects.

### UC-026 — Contact Form and Content Management Scope

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-100 | Home page is displayed. | Contact Us section is inspected. | Contact Us section contains a contact form and contact number. Confirmed presence is asserted; form submission behavior is undefined and not asserted (ASM-AMB-07). | Mandatory | FR-120, FR-121; BR-043, BR-063; UC-026 | PRD §10.2; §5 p8 |

**AC-101 disposition:** The unique ID `AC-101` is retained, but it is **not** an ordinary Mandatory pass/fail criterion. Because it asserted only that content-management behavior is undefined, it has been moved out of the §2 Mandatory table into the deferred/undefined verification register in §4.1. Its original Mandatory classification no longer applies; no pass/fail outcome is assigned.

### UC-027 — Deploy, Deliver, and Submit Project

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-102 | Client repository is prepared for submission. | Commit history is inspected. | Client side contains at least 20 meaningful commits with descriptive messages. | Submission/Delivery | DEL-001; BR-056; UC-027 | PRD §14.1; §1 p1 |
| AC-103 | Server repository is prepared for submission. | Commit history is inspected. | Server side contains at least 12 meaningful commits with descriptive messages. | Submission/Delivery | DEL-002; BR-056; UC-027 | PRD §14.1; §1 p1 |
| AC-104 | README is inspected before submission. | Document content is reviewed. | README contains project name, purpose, live URL, key features, and npm packages used. | Submission/Delivery | DEL-003; BR-056; UC-027 | PRD §14.1; §1 p1 |
| AC-105 | Frontend configuration is inspected. | Config/env usage is reviewed. | Frontend configuration keys are supplied via environment variables and no secret is hardcoded in repository. | Submission/Delivery | DEL-004, NFR-007; BR-056; UC-027 | PRD §14.2; §1 p1 |
| AC-106 | Server database configuration is inspected. | Config/env usage is reviewed. | MongoDB credentials are supplied via environment variables and not committed in repository. | Submission/Delivery | DEL-005, NFR-007; BR-056; UC-027 | PRD §14.2; §1 p1 |
| AC-107 | Production deployment is live. | Core server endpoints are exercised from deployed frontend. | Server works without CORS, 404, or 504 errors. | Submission/Delivery | DEL-006, NFR-009; BR-056; UC-027 | PRD §14.3; Deployment p2 |
| AC-108 | Live front-end URL is opened. | Landing page is loaded. | No error is shown on landing. | Submission/Delivery | DEL-007, NFR-009; BR-056; UC-027 | PRD §14.3; Deployment p2 |
| AC-109 | Live app is open on public and private routes. | Browser reloads each route. | No route throws an error on reload. | Submission/Delivery | DEL-008, NFR-009; BR-056; UC-003, UC-027 | PRD §14.3; Deployment p2 |
| AC-110 | Logged-in user is on a private route. | Browser reloads the private route. | User is not redirected to login and remains on the private route without error. | Submission/Delivery | DEL-009, NFR-009; BR-056; UC-003, UC-027 | PRD §14.3; Deployment p2 |
| AC-111 | Submission is prepared. | Submission fields are inspected. | Submission includes Admin email, Admin password, front-end live site link, client-side GitHub repo link, and server-side GitHub repo link. | Submission/Delivery | DEL-010–DEL-013; BR-056; UC-027 | PRD §14.7; What to Submit p12 |
| AC-112 | Project/design is reviewed for originality. | Similarity/design review is performed. | Project/design is original and not similar to prior/module/conceptual/assignment projects; recruiter-friendly contrast, alignment, spacing, non-gobindo design are present. | Submission/Delivery | DEL-014, FR-127, FR-137; BR-055, BR-056; UC-027 | PRD §14.5, §10.7; §1 p1, UI p9 |
| AC-113 | Deployment status is reviewed. | Live deployment is checked. | Deployment is successful and functional (failure would fail the assignment delivery requirement). | Submission/Delivery | DEL-015; FR-114; FR-137; BR-056; UC-027 | PRD §14.3; Deployment p2 |
| AC-114 | Implemented stack is inspected. | Stack review is performed. | Stack follows assignment constraints: Next.js App Router, allowed UI library (Hero UI/Daisy UI/ShadCN UI), TypeScript/JavaScript, Better Auth, MongoDB Adapter, JWT with role-based authentication, Express, MongoDB, modular pattern, and SSLCommerz/Stripe integration. | Submission/Delivery | DEL-016; FR-097–FR-101, FR-114, FR-136; BR-056; UC-027 | PRD §14.6; Tech Stack p12 |

### UC-027/UI — Dashboard and UI acceptance

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-115 | Authenticated user opens a dashboard page. | Layout is inspected. | Dashboard layout has a sidebar and not a top navbar. | Mandatory | FR-126; BR-055; UC-009, UC-016, UC-021 | PRD §10.6; §4 p3 |
| AC-116 | Dashboard is viewed at mobile, tablet, and desktop widths. | Layout is inspected. | Dashboard is fully responsive; navigation/content remain usable at each viewport. | Mandatory | FR-126, FR-135; NFR-010; BR-055; UC-009, UC-016, UC-021 | PRD §10.6, §10.7; §4 p3, UI p9, Dashboard UI p10 |
| AC-117 | Dashboard UI is reviewed. | Content/components are inspected. | Dashboard has consistent color theme, full-width layout, user profile section, and general charts/graphs for quick data visualization; specific chart forms/scope remain ASM-AMB-20 unresolved. | Mandatory | FR-136; BR-055, BR-076; UC-016 | PRD §10.6; Dashboard UI p10 |
| AC-118 | All public/dashboard sections are reviewed. | Heading/button/navbar styles are compared. | Main heading style (font, size, color) is consistent; button style matches Home page; navbar heading/logo matches Home page style/size; spacing/alignment are proper; paragraph spacing readable; images uniform; grid uses equal image sizes; cards have equal height/width. | Mandatory | FR-128–FR-134; BR-055; UC-005, UC-009 | PRD §10.7; UI p9 |
| AC-119 | Website design is reviewed. | Visual/originality check is performed. | Design is unique and not similar to previous/module/conceptual examples; contrast is eye-pleasing; alignment/spacing proper; not “gobindo” design. | Mandatory | FR-127, FR-137; BR-055; UC-005, UC-027 | PRD §14.5, §10.7; §1 p1, UI p9 |
| AC-120 | Public and dashboard pages are viewed on mobile, tablet, desktop. | Responsiveness check is performed. | Pages are responsive and visually consistent across all three device categories. | Mandatory | FR-135; NFR-010; BR-055; UC-005, UC-009, UC-016 | PRD §10.7; UI p9 |

### Optional tasks

| AC ID | Given | When | Then (pass condition) | Class | Related FR/BR/UC | PRD §; PDF reference |
|---|---|---|---|---|---|---|
| AC-121 | Optional animation is implemented. | Site is reviewed for animation. | Animation using framer motion or AOS is present and does not break UI/functionality. | Optional | OPT-001; UC-005 | PRD §15.3; Optional p11 |
| AC-122 | Optional search PDF download is implemented. | User searches and triggers PDF download from Search page. | Search results can be downloaded as PDF. | Optional | OPT-002; FR-109–FR-113; BR-047; UC-024 | PRD §15.3; Optional p11 |
| AC-123 | Optional donation request chart is implemented. | Admin dashboard home is inspected. | Daily, weekly, and monthly donation request chart is present on Admin dashboard home. | Optional | OPT-003; FR-136; BR-055; UC-016 | PRD §15.3; Optional p11 |

---

## 3. Classification summary

| Class | AC range | Assignment basis |
|---|---|---|
| Mandatory | AC-001–AC-011, AC-014–AC-036, AC-038–AC-056, AC-058–AC-087, AC-100, AC-115–AC-120 | §§1–8, UI/Dashboard UI, Deployment, Tech Stack |
| Challenge | AC-037, AC-057, AC-088–AC-099 | Challenges Requirements p10; pagination p5; total funds p9 |
| Optional | AC-121–AC-123 | Optional Tasks p11 |
| Submission/Delivery | AC-012–AC-013, AC-102–AC-114 | §1 p1, Deployment p1–2, What to Submit p12 |

*Note:* Challenge classification per row is authoritative; AC-037 (JWT protection for donation confirmation), AC-057 (pagination), AC-088–AC-091 (JWT private API access), AC-092–AC-099 (search/chatbot challenge) are Challenge. AC-087 payment initiation is Mandatory (§8 p9) while total-funds dashboard scope is Challenge but unresolved (ASM-AMB-02) and therefore not separately asserted. **AC-101 is retained with its unique ID in the §4.1 deferred/undefined verification register and is not an ordinary Mandatory pass/fail criterion; it has no class assignment in this summary.**

---

## 4. Ambiguity handling, deferred verification, and unresolved coverage

### 4.1 Deferred/undefined verification register (including AC-101 disposition)

| Register ID | Source requirement(s) | Disposition | Basis | Verification handling |
|---|---|---|---|---|
| AC-101 | FR-124; BR-062 (ASM-AMB-06) | Deferred/undefined — not a Mandatory pass/fail criterion | The original AC-101 asserted only that content-management behavior is undefined. “Content management” is mentioned on p1/p2 but no workflow, entities, permissions, or observable behavior are specified. | Unique ID `AC-101` retained; removed from the §2 Mandatory pass/fail table and from the Mandatory class range in §3. No invented workflow passes/fails; re-evaluate only if the assignment/stakeholder clarifies content management. |

Other deferred/undefined requirement traces are itemized in §4.2 and are not converted into invented pass/fail criteria.

### 4.2 Direct/deferred trace links for remediated FR/BR coverage

The following register makes the previously implicit or missing links explicit for 14 FRs and 15 BRs. “Direct” links are asserted by the cited AC rows within confirmed boundaries; “Deferred” links identify confirmed surrounding AC coverage while withholding pass/fail judgment on the unresolved/undefined aspect.

| Trace type | FR/BR | AC link(s) | Basis and boundary |
|---|---|---|---|
| Direct | FR-052 | AC-043–AC-045, AC-048, AC-052–AC-054 | Confirmed assignment fields/default/ownership/blocked restriction are asserted through create, edit, delete, status, and block tests. |
| Deferred | FR-057 | AC-027–AC-030 (surrounding confirmed listing behavior) | Public pending-list behavior is asserted; route for the page remains unresolved ASM-AMB-08 and no specific route is asserted. |
| Deferred | FR-063 | AC-034–AC-037 (surrounding modal/confirmation behavior) | Modal fields and `pending`→`inprogress` confirmation are asserted; allowed roles, multiple donors, and non-`pending` confirmation remain ASM-AMB-09. |
| Deferred | FR-064 | AC-059–AC-063, AC-083 (surrounding confirmed transitions/page rule) | Donor `inprogress`→`done`/`canceled` and §4.3 volunteer page restriction are asserted; full cross-role transition matrix remains ASM-AMB-10. |
| Deferred | FR-065 | AC-032, AC-034, AC-051 (surrounding private-details behavior) | Private-details content/access/modal behavior is asserted; private-details route remains unresolved ASM-AMB-08. |
| Direct | FR-070 | AC-064 | Confirmed icon/count/title card composition is asserted; team-owned visual styling beyond the PDF-listed elements is not prescribed. |
| Deferred | FR-079 | AC-066 (surrounding Admin All Users page only) | Permissive “nicer to look at” three-dot menu note is Class O, **not** an assignment Optional Task or mandatory pass/fail criterion; no AC asserts or requires the menu. |
| Deferred | FR-080 | AC-066 (surrounding Admin All Users page only) | Permissive “You can implement pagination” note is Class O, **not** an assignment Optional Task/Challenge and not mandatory; AC-057 covers separate Challenge pagination on My Donation Requests and does not assert All Users pagination. |
| Deferred | FR-083 | AC-069–AC-075, AC-077 (surrounding confirmed block/unblock/promotion) | Block/unblock and promotion/bootstrap are asserted; demotion, blocking Admin, and self-block remain ASM-AMB-05. |
| Deferred | FR-084 | AC-101 (deferred/undefined register §4.1) | Content management is undefined ASM-AMB-06; no pass/fail criterion exists. |
| Deferred | FR-095 | AC-064 (confirmed p6 total-funding card presence only) | p9 challenge total-funds dashboard task is confirmed as PDF wording, but classification/relationship/calculation remains ASM-AMB-02; no invented pass/fail or metric is asserted. |
| Deferred | FR-096 | AC-084–AC-087 (surrounding Funding-page behavior) | Private funding page, list fields, and Give Fund initiation are asserted; Funding route ASM-AMB-08 and visibility/role details ASM-AMB-16 remain unresolved. |
| Deferred | FR-102 | AC-088–AC-091 (surrounding JWT behavior) | Missing/invalid token rejection and server-side role/status authorization are asserted; JWT issuance/storage/expiry/refresh/claims/revocation/freshness remain ASM-AMB-15. |
| Deferred | FR-125 | AC-021, AC-030, AC-038, AC-066, AC-078, AC-084–AC-087, AC-092 (surrounding page behavior) | Explicit PDF routes are asserted; unspecified routes for public pending page, private details, funding, search, and chatbot remain ASM-AMB-08. |
| Direct | BR-013 | AC-064, AC-066–AC-080 | Confirmed Admin dashboard-statistics, user-management, and all-request page-specific capabilities are asserted; broader “all features” scope remains ASM-AMB-22 and content management ASM-AMB-06. |
| Direct | BR-014 | AC-038–AC-063 | Confirmed detailed §4.1 Donor dashboard, request creation/manage, profile/donation behavior is asserted; p2 role-summary omission remains ASM-AMB-21 noted, not silently resolved. |
| Deferred | BR-049 | AC-064 (confirmed p6 card presence only) | Card presence is asserted; p9 total-funds challenge classification/relationship/metric remains ASM-AMB-02/03; no invented pass/fail. |
| Deferred | BR-059 | AC-064 (confirmed card presence only) | “total user(Donors)” card presence is asserted; all-users vs donors-only calculation remains ASM-AMB-03. |
| Deferred | BR-060 | AC-078–AC-080 (surrounding Admin page-specific actions) | Admin donor-equivalent actions from My Donation Requests page are asserted; broader donate/respond/create scope remains ASM-AMB-04/22. |
| Deferred | BR-061 | AC-069–AC-075, AC-077 (surrounding confirmed actions) | Block/unblock, promotions, and DB bootstrap are asserted; relationship, demotion, Admin-block/self-block remain ASM-AMB-05. |
| Deferred | BR-064 | AC-021, AC-038, AC-066, AC-078 (explicit routes); AC-027–AC-030, AC-032–AC-034, AC-051, AC-084–AC-087, AC-092 (surrounding unspecified-route pages) | Only explicit PDF routes are asserted; unspecified routes remain ASM-AMB-08. |
| Deferred | BR-065 | AC-034–AC-037 (surrounding modal/confirmation) | Modal fields and pending transition are asserted; allowed roles, multiple donors, and non-pending confirmation remain ASM-AMB-09. |
| Deferred | BR-066 | AC-059–AC-063, AC-083 (surrounding confirmed transitions/page rule) | Confirmed Donor transitions and §4.3 volunteer page rule are asserted; complete role/transition matrix remains ASM-AMB-10. |
| Deferred | BR-068 | AC-015 (surrounding profile display) | Every-user profile display is asserted; source/provisioning of fields for promoted/DB-created Admin/Volunteer accounts remains ASM-AMB-12. |
| Deferred | BR-071 | AC-088–AC-091 (surrounding JWT behavior) | JWT rejection/authorization behavior is asserted; Better Auth issuance/storage/expiry/refresh/claims/revocation/freshness remain ASM-AMB-15. |
| Deferred | BR-074 | AC-045, AC-069–AC-071 (surrounding blocked/status behavior) | Block status effects and creation restriction are asserted; blocked login/view/respond/donate/funding/session behavior remains ASM-AMB-18. |
| Deferred | BR-075 | AC-057, AC-081, AC-087, AC-092–AC-099 (surrounding challenge/optional items) | Listed challenge/optional items are asserted per their classes; whether challenges are required for 100% or bonus remains ASM-AMB-19. |
| Deferred | BR-077 | AC-038–AC-044, AC-048–AC-063 (surrounding detailed Donor behavior) | Detailed §4.1 Donor create/manage own requests is asserted; p2 role-summary omission remains ASM-AMB-21 source inconsistency. |
| Deferred | BR-078 | AC-064, AC-078–AC-080 (surrounding confirmed Admin scope) | Confirmed page-specific Admin capabilities are asserted; broader p2 “all features” and admin create/donate elsewhere remain ASM-AMB-22. |

---

### 4.3 Unresolved ambiguity coverage

All 23 ambiguities remain **UNRESOLVED** as to the stated conflict/undefined aspect. Criteria assert only confirmed surrounding assignment behavior; no criterion asserts or decides the unresolved aspect itself.

| ID | Related AC / confirmed boundary vs unresolved aspect |
|---|---|
| ASM-AMB-01 | AC-083 asserts confirmed §4.3 p7 page-specific view/filter + status-only restriction; §2.1 create/manage allowance/denial beyond that page remains unresolved and is neither granted nor asserted as denied globally. |
| ASM-AMB-02 | AC-064/AC-081 assert confirmed p6 card-set presence; total-funding placement/classification/calculation and challenge-task overlap remain unresolved (AC-087 asserts Give Fund initiation only). |
| ASM-AMB-03 | AC-064 asserts card presence; “total user(Donors)” all-users vs donors-only calculation remains unresolved. |
| ASM-AMB-04 | AC-079 asserts confirmed Admin donor-equivalent actions from My Donation Requests page for all requests; broader donate/respond/create scope remains unresolved. |
| ASM-AMB-05 | AC-069–AC-075 and AC-077 assert confirmed block/unblock, promotions, and DB bootstrap; demotion, Admin-block, and self-block remain unresolved. |
| ASM-AMB-06 | AC-101 is retained in §4.1 deferred/undefined register, not pass/fail; content management remains undefined. |
| ASM-AMB-07 | AC-026/AC-100 assert Contact Us form and number presence; submission/storage/recipient behavior remains undefined. |
| ASM-AMB-08 | AC-030/AC-051 etc. assert confirmed access behavior and explicit PDF routes; unspecified routes remain unresolved. |
| ASM-AMB-09 | AC-034–AC-037 assert modal fields and `pending`→`inprogress` confirmation; non-`pending`, multiple-donor, and role-allowlist behavior remain unresolved. |
| ASM-AMB-10 | AC-059–AC-063 assert Donor done/cancel and status values; AC-083 asserts the §4.3 page rule; full Admin/Volunteer transition matrix remains unresolved. |
| ASM-AMB-11 | AC-001/AC-004 assert the default non-privileged donor role using working code `DONOR`; exact default-role wording and canonical enum remain unresolved. |
| ASM-AMB-12 | AC-015 asserts profile field display; promoted/DB-created account field source/provisioning remains unresolved. |
| ASM-AMB-13 | AC-006/AC-020 assert ImageBB integration; upload/key/size/type/error/retry details remain unresolved. |
| ASM-AMB-14 | AC-092–AC-094 assert search form, no default data, and list after Search; required/optional filters, result fields, and role scope remain unresolved. |
| ASM-AMB-15 | AC-088–AC-091 assert missing/invalid JWT rejection, server-side authorization, and public access without JWT; token issuance/storage/expiry/refresh/claims/revocation/freshness remain unresolved. |
| ASM-AMB-16 | AC-084–AC-087 assert private funding list and SSLCommerz/Stripe wiring; provider choice/currency/limits/visibility/return/webhook remain unresolved. |
| ASM-AMB-17 | AC-096–AC-099 assert chatbot knowledge scope and disclaimer; provider/model/key/access/route/persistence/limits remain unresolved. |
| ASM-AMB-18 | AC-045/AC-069 assert blocked user cannot create and status changes; blocked login/view/respond/donate/funding/session behavior remains unresolved. |
| ASM-AMB-19 | AC-057, AC-081, AC-087, AC-092–AC-099 assert listed challenge/optional items under their stated classes; 100%-vs-bonus scoring remains unresolved. |
| ASM-AMB-20 | AC-117 asserts confirmed p10 general charts/graphs; exact required chart forms/scope remains unresolved; AC-123 asserts the OPT-003 chart only when that Optional task is implemented. |
| ASM-AMB-21 | AC-038–AC-044 assert confirmed detailed §4.1 donor create/manage own requests; p2 role-summary omission remains noted as an unresolved source inconsistency. |
| ASM-AMB-22 | AC-064 and AC-078–AC-080 assert confirmed page-specific Admin capabilities; broader p2 “all features” / admin create or donate elsewhere remains unresolved. |
| ASM-AMB-23 | AC-052–AC-054 assert confirmation and deletion/ownership; hard/soft delete semantics, retention, and related-data effects remain unresolved. |

---

## 5. Traceability and validation checklist

1. Every `AC-###` is unique (AC-001 through AC-123); AC-101 is retained in §4.1 and is not an ordinary Mandatory pass/fail criterion.
2. Every UC-001 through UC-027 has at least one acceptance criterion.
3. Every criterion references related FR/BR/UC (or DEL where delivery), PRD section, and PDF page/section. Every FR-001–FR-137 and BR-001–BR-079 has a direct AC link or an explicit deferred trace; the 14 remediated FRs and 15 remediated BRs are itemized in §4.2.
4. All `ASM-AMB-01` through `ASM-AMB-23` are preserved explicitly unresolved in §4.3, with confirmed surrounding coverage distinguished from unresolved aspects; no ambiguity is resolved or removed.
5. Mandatory, Challenge, Optional, and Submission/Delivery classes are assigned per row and summarized in §3; AC-101 has no class because it is deferred/undefined.
6. No criterion invents provider-specific payment success/failure, chatbot provider scope, routes, content management, contact-form behavior, or omitted role permissions.
7. Roles used: only `ADMIN`, `DONOR`, `VOLUNTEER`; account statuses: `ACTIVE`, `BLOCKED`; donation statuses: `pending`, `inprogress`, `done`, `canceled`.
8. The five Stage 1 requirements documents (`PRD.md`, `SRS.md`, `BUSINESS_RULES.md`, `USE_CASES.md`, `ACCEPTANCE_CRITERIA.md`) are coordinated at v2.1 for Stage 1.4 consistency remediation, pending final audit acceptance. Stage 2 architecture/ADRs are outside this baseline and were not modified.
