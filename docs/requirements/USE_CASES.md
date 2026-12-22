# Use Cases — Blood Donation Management System

| Field | Value |
|---|---|
| Document ID | BDMS-UC |
| Version | 2.1 |
| Status | Assignment-aligned baseline — pending final audit acceptance |
| Date | 2026-12-22 |
| Scope | Product-level use cases only. No API endpoints, storage schemas, UI components, or implementation code. |
| Source of truth | `docs/assignment/Assignment-10_CAT_0002.pdf` (official Assignment-10_CAT_0002, 12 PDF pages, verified) |
| Requirement baselines | `docs/requirements/PRD.md` v2.1; `docs/requirements/SRS.md` v2.1; `docs/domain/BUSINESS_RULES.md` v2.1 |
| Related documents | `docs/requirements/ACCEPTANCE_CRITERIA.md` v2.1 |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-22 | Initial Stage 1 use cases baseline (earlier product model). Superseded where it conflicts with the official assignment. |
| 2.0 | 2026-12-22 | Assignment-aligned use cases derived from official PDF (pages 1–12), PRD v2.0, and SRS v2.0. Replaces obsolete actors/workflows and preserves ASM-AMB-01…23 unresolved. Prepared in the earlier use-cases revision stage. |
| 2.1 | 2026-12-22 | Stage 1.4 requirements consistency remediation (coordinated five-document v2.1 baseline): updated use-case inventory and cross-cutting FR/BR mappings for previously missing requirements, clarified confirmed-vs-unresolved ASM-AMB boundaries, aligned baseline references to v2.1, and removed stale change-scope statements. Pending final audit acceptance. |

---

## 1. Interpretation rules

1. Roles are only `ADMIN`, `DONOR`, and `VOLUNTEER`. Guest is an unauthenticated access state, not a role.
2. Account statuses are `ACTIVE` and `BLOCKED`; new registration defaults to the non-privileged donor role (working code `DONOR`; exact label/enum wording ASM-AMB-11 unresolved) and `ACTIVE`.
3. Donation statuses are `pending`, `inprogress`, `done`, `canceled`; new donation requests default to `pending`.
4. The assignment PDF is authoritative. Where behavior is ambiguous, this document records the ambiguity (`ASM-AMB-##`) and does not choose an interpretation; confirmed surrounding behavior may be documented and tested without deciding the unresolved aspect.
5. `ASM-AMB-01` (Volunteer permission conflict, PDF p2 §2.1 vs p7 §4.3) is explicitly unresolved throughout this document.
6. No unsupported features, payment provider choices, chatbot providers, routes, or permissions are invented.
7. Most use cases are Mandatory; challenge use cases are marked `[Challenge]` and optional tasks are listed only in the acceptance criteria/scope classification.

---

## 2. Actor definitions

| Actor ID | Actor | Type | Description |
|---|---|---|---|
| ACT-001 | Guest | Human access state | Unauthenticated public visitor. Can use public home, public pending listing, public search, public content, registration, and login. |
| ACT-002 | Donor | Human role (`DONOR`) | Default registered user; views/responds to donation requests, maintains profile, creates/manages own donation requests, confirms donations per assignment flows. |
| ACT-003 | Volunteer | Human role (`VOLUNTEER`) | Detailed §4.3 permissions: dashboard home same as Admin home, view all requests with Admin-equivalent filtering, update donation status only; other management actions restricted. §2.1 create/manage conflict unresolved (ASM-AMB-01). |
| ACT-004 | Administrator | Human role (`ADMIN`) | Manages users, roles, block/unblock, all donation requests, dashboard statistics; access to all assignment features (content management undefined — ASM-AMB-06). |
| ACT-005 | Authentication/Authorization/JWT Subsystem | Internal supporting system | Verifies credentials, JWT tokens, roles, account status, and server-side permissions; enforces private API protection. |
| ACT-006 | ImageBB | External service | Avatar upload destination specified by assignment (§3.1 p2). |
| ACT-007 | Payment Provider | External service | SSLCommerz or Stripe integration for Funding page; provider choice unresolved (ASM-AMB-16). |
| ACT-008 | AI Provider | External service | Provider for AI blood donation chatbot; provider/details unresolved (ASM-AMB-17). |
| ACT-009 | Operations / Project Team | Outside-application actor | Performs database Admin role edit, deployment, environment configuration, README, Git delivery, and submission steps. |

---

## 3. Actor-goal overview and diagram

```mermaid
flowchart LR
    Guest[ACT-001 Guest] --> UC001[UC-001 Register]
    Guest --> UC002[UC-002 Login]
    Guest --> UC005[UC-005 Home Page]
    Guest --> UC006[UC-006 Public Pending Listing]
    Guest --> UC024[UC-024 Public Search Challenge]
    Guest --> UC026[UC-026 Contact/Content Scope]

    Donor[ACT-002 Donor] --> UC004[UC-004 Profile]
    Donor --> UC009[UC-009 Donor Dashboard]
    Donor --> UC010[UC-010 Create Request]
    Donor --> UC014[UC-014 My Donation Requests]
    Donor --> UC007[UC-007 Private Details]
    Donor --> UC008[UC-008 Confirm Donation]
    Donor --> UC022[UC-022 Funding]
    Donor --> UC025[UC-025 Chatbot Challenge]

    Volunteer[ACT-003 Volunteer] --> UC021[UC-021 Volunteer Dashboard/Restricted Requests]
    Admin[ACT-004 Admin] --> UC016[UC-016 Admin Dashboard/Stats]
    Admin --> UC017[UC-017 List/Filter Users]
    Admin --> UC018[UC-018 Block/Unblock]
    Admin --> UC019[UC-019 Role Changes]
    Admin --> UC020[UC-020 Admin All Requests]

    UC007 --> UC023[UC-023 JWT Private API]
    UC008 --> UC023
    UC004 --> UC023
    Ops[ACT-009 Operations] --> UC027[UC-027 Deployment/Delivery/Submission]
```

## 4. Use case inventory

| UC ID | Use case | Primary actor | Supporting actors | Related FRs / BRs | Class |
|---|---|---|---|---|---|
| UC-001 | Register Account | Guest | ACT-005, ACT-006 | FR-001–FR-011; BR-001–BR-011, BR-067 | Mandatory |
| UC-002 | Log In | Guest / registered user | ACT-005 | FR-012–FR-016; BR-012, BR-051 | Mandatory |
| UC-003 | Log Out and Protected-Route Reload Behavior | Donor/Admin/Volunteer | ACT-005 | FR-015; DEL-008/009; BR-050–BR-052, BR-056 | Mandatory |
| UC-004 | View and Edit Profile | Admin/Donor/Volunteer | ACT-005, ACT-006 | FR-017–FR-024; BR-018–BR-023, BR-068, BR-069 | Mandatory |
| UC-005 | Navigate Public Home Page | Guest/All | — | FR-114–FR-125, FR-127–FR-135, FR-137; BR-043, BR-055, BR-063, BR-064 | Mandatory |
| UC-006 | Browse Public Pending Donation Requests | Guest/All | ACT-005 | FR-053–FR-057; BR-044–BR-046, BR-064 | Mandatory |
| UC-007 | View Private Donation Request Details | Authenticated users | ACT-005 | FR-058–FR-060, FR-065; BR-034, BR-064, BR-065 | Mandatory |
| UC-008 | Confirm Donation via Modal | Authenticated user (role scope unresolved) | ACT-005 | FR-046, FR-060–FR-063; BR-035, BR-065, BR-066 | Mandatory |
| UC-009 | View Donor Dashboard and Recent Requests | Donor | ACT-005 | FR-025–FR-033, FR-039, FR-126; BR-014, BR-026, BR-027, BR-055, BR-077 | Mandatory |
| UC-010 | Create Donation Request | Donor | ACT-005 | FR-035–FR-038, FR-045, FR-052; BR-014, BR-017, BR-023–BR-025, BR-077, BR-078 | Mandatory |
| UC-011 | Edit Own Donation Request | Donor | ACT-005 | FR-030, FR-039, FR-040, FR-052; BR-029, BR-033 | Mandatory |
| UC-012 | View Own Donation Request Details | Donor | ACT-005 | FR-042, FR-058–FR-059; BR-034 | Mandatory |
| UC-013 | Delete Own Donation Request | Donor | ACT-005 | FR-031, FR-039, FR-041, FR-052; BR-030, BR-033, BR-079 | Mandatory |
| UC-014 | Manage My Donation Requests (Filter + Pagination Challenge) | Donor | ACT-005 | FR-034, FR-039, FR-050, FR-051; BR-031, BR-032, BR-075 | Mandatory + Challenge (pagination) |
| UC-015 | Update Donation Status (Done/Cancel) | Donor (own); Admin/Volunteer scoped by assignment | ACT-005 | FR-032, FR-045–FR-049, FR-064; BR-025, BR-028, BR-036, BR-065, BR-066 | Mandatory (role transitions ASM-AMB-10) |
| UC-016 | View Admin Dashboard and Statistics | Admin | ACT-005 | FR-066–FR-070, FR-126, FR-136; BR-013, BR-040, BR-049, BR-055, BR-058, BR-059, BR-075, BR-076, BR-078 | Mandatory |
| UC-017 | List and Filter Users | Admin | ACT-005 | FR-071–FR-073, FR-079, FR-080; BR-037 | Mandatory |
| UC-018 | Block/Unblock User | Admin | ACT-005 | FR-074, FR-075, FR-081; BR-016, BR-017, BR-038, BR-061, BR-074 | Mandatory |
| UC-019 | Manage Role Changes and Initial Admin Setup | Admin / Operations | ACT-005 | FR-076–FR-078, FR-081–FR-084; BR-002, BR-015, BR-039, BR-061, BR-062, BR-068 | Mandatory |
| UC-020 | Manage All Donation Requests | Admin | ACT-005 | FR-043, FR-044, FR-047–FR-049, FR-064; BR-033, BR-060, BR-066, BR-078 | Mandatory |
| UC-021 | Volunteer Dashboard and Restricted Request Management | Volunteer | ACT-005 | FR-085–FR-090, FR-126, FR-136; BR-041, BR-042, BR-055, BR-057, BR-066, BR-076 | Mandatory (ASM-AMB-01 unresolved) |
| UC-022 | View Funding and Initiate Give Fund | Authenticated users | ACT-005, ACT-007 | FR-091–FR-096; BR-048, BR-049, BR-064, BR-072, BR-075 | Mandatory; total funds Challenge/deferred (ASM-AMB-02) |
| UC-023 | Access JWT-Protected Private APIs | All actors | ACT-005 | FR-097–FR-102; BR-050–BR-052, BR-071, BR-074 | Challenge (§10 JWT) |
| UC-024 | Search Donors Publicly (Challenge) | Guest/All | ACT-005 | FR-109–FR-113; BR-047, BR-064, BR-070, BR-075 | Challenge |
| UC-025 | Use AI Blood Donation Chatbot (Challenge) | Users (access unresolved) | ACT-008 | FR-103–FR-108; BR-053, BR-054, BR-064, BR-073, BR-075 | Challenge |
| UC-026 | Submit Contact Form and Content Management Scope | Guest/All | — | FR-120, FR-121, FR-124; BR-062, BR-063, BR-064 | Mandatory UI presence; behavior unresolved/deferred |
| UC-027 | Deploy, Deliver, and Submit Project | Operations/Project Team | — | DEL-001–DEL-017; FR-137; BR-055, BR-056 | Submission/Delivery |

---

## 5. Detailed use cases

### UC-001 — Register Account

**Primary actor:** Guest (ACT-001). **Supporting actors:** Auth subsystem (ACT-005), ImageBB (ACT-006).
**Preconditions:** Guest is on public registration page. **Trigger:** Guest submits registration form.
**Main success flow:**
1. Guest provides email, name, avatar uploaded via ImageBB, blood group from 8-value selector, district select, upazila select, password, confirm_password.
2. System validates required fields, password confirmation match, blood group value, and district/upazila dataset relationship.
3. System creates account with role `DONOR` and status `ACTIVE`.
4. System does not require email verification; social login is not offered.
**Alternative flows:** Guest navigates to login page; password/confirm fields may be masked.
**Exception flows:** Missing/invalid field or password mismatch → reject with safe error, no account created. Attempt to select `ADMIN`/`VOLUNTEER` → account still default `DONOR`; no privileged role granted.
**Postconditions:** Account exists with `DONOR`/`ACTIVE`; no email verification/reset required.
**Authorization/role conditions:** Public registration only; server assigns default role; clients cannot assign privileged roles.
**Related:** FR-001–FR-011; BR-001–BR-011, BR-067; PRD §7.1, §9.1; PDF §3.1 p2–3.
**Ambiguities:** ASM-AMB-11 (role wording), ASM-AMB-13 (ImageBB details).

### UC-002 — Log In

**Primary actor:** Guest or registered user. **Supporting actors:** ACT-005.
**Preconditions:** Registered account exists. **Trigger:** User submits email/password on login page.
**Main success flow:**
1. User enters email and password.
2. System validates credentials and determines persisted role and status.
3. System establishes authenticated session/token and routes user to role-appropriate dashboard/public page.
**Alternative flows:** User navigates to registration page and back.
**Exception flows:** Invalid credentials → no authenticated session/token, safe error. `BLOCKED` account login behavior is unresolved ASM-AMB-18 (only cannot create request is explicit).
**Postconditions:** Authenticated user with persisted role; public pages remain accessible.
**Authorization/role conditions:** All `ADMIN`, `DONOR`, `VOLUNTEER` use email/password login; role is never trusted from client input.
**Related:** FR-012–FR-016; BR-012, BR-051; PRD §7.1, §9.1, §13; PDF §3.2 p3; Tech Stack p12.
**Ambiguities:** ASM-AMB-15 (JWT/session mechanics), ASM-AMB-18 (blocked login).

### UC-003 — Log Out and Protected-Route Reload Behavior

**Primary actor:** Authenticated Donor/Admin/Volunteer. **Supporting actors:** ACT-005.
**Preconditions:** User is logged in. **Trigger:** User chooses logout, or reloads a private route while logged in.
**Main success flow:**
1. Logout ends authenticated session/token; subsequent private route/API access requires login/JWT.
2. On reload of any private route while logged in, page does not throw error and user is not redirected to login; logged-in state is preserved.
**Alternative flows:** Reload public route works without authentication.
**Exception flows:** Logged-out user opens private route → redirect to login (except public routes).
**Postconditions:** Logout invalidates auth; reload keeps logged-in user on private route without error.
**Authorization/role conditions:** Private routes/APIs require valid authentication/JWT; frontend guard alone is not authority.
**Related:** FR-015, FR-097–FR-101; DEL-008, DEL-009; BR-050–BR-052, BR-056; PRD §13–§14; PDF Deployment p2, §3.2 p3.
**Ambiguities:** ASM-AMB-15 (token persistence/refresh mechanics).

### UC-004 — View and Edit Profile

**Primary actor:** Admin/Donor/Volunteer. **Supporting actors:** ACT-005, ImageBB.
**Preconditions:** User authenticated. **Trigger:** User opens `/dashboard/profile`.
**Main success flow:**
1. System displays name, email, avatar, district, upazila, blood group in non-editable form with Edit button.
2. User clicks Edit → fields become editable and Save appears; email remains non-editable.
3. User changes valid fields and clicks Save → system persists updates and returns form to non-editable state with Edit button.
**Alternative flows:** User clicks Edit and then navigates away without saving → no change.
**Exception flows:** Invalid blood group/district/upazila/name values → reject save with safe error. Any attempt to change email → rejected/ignored; email unchanged.
**Postconditions:** Profile reflects saved valid data; email unchanged; form state reset.
**Authorization/role conditions:** Every role may view/edit own profile; no role may edit another user's profile.
**Related:** FR-017–FR-024; BR-018–BR-023, BR-068, BR-069; PRD §7.1, §9.2, §10.5; PDF §4 Profile Page p3.
**Ambiguities:** ASM-AMB-12 (profile fields for promoted/DB-created Admin/Volunteer), ASM-AMB-13 (ImageBB details).

### UC-005 — Navigate Public Home Page

**Primary actor:** Guest or any user. **Trigger:** Open `/`.
**Main success flow:**
1. System displays public Home page.
2. Before login navbar shows logo, donation requests link, login link; after login it shows logo, donation requests, funding links, avatar dropdown with dashboard/logout.
3. Banner has heading with “Join as a donor” → registration and “Search Donors” → search page.
4. Featured section, Contact Us form + contact number, and footer with useful links are present; new X logo is used.
**Alternative flows:** Authenticated user uses avatar dropdown to open dashboard or logout.
**Exception flows:** Contact form submission behavior undefined ASM-AMB-07; no behavior invented.
**Postconditions:** Public navigation available without auth.
**Authorization/role conditions:** Public; navbar content conditional on login state.
**Related:** FR-114–FR-125, FR-127–FR-135, FR-137; BR-043, BR-055, BR-063, BR-064; PRD §7.3, §10.2, §10.7; PDF §5 p7–8; UI p9.
**Ambiguities:** ASM-AMB-07 (contact form), ASM-AMB-08 (search route).

### UC-006 — Browse Public Pending Donation Requests

**Primary actor:** Guest/All. **Supporting actors:** ACT-005.
**Preconditions:** None (public). **Trigger:** Open public Blood Donation requests page.
**Main success flow:**
1. System displays only donation requests with status `pending` in card or table view.
2. Each item shows recipient name, location, blood group, date, time, and View button.
3. Clicking View goes to private details; unauthenticated visitor is redirected to login.
**Alternative flows:** No pending requests → empty listing.
**Exception flows:** Non-pending requests must not appear; donor name/email/contact must not appear.
**Postconditions:** Public sees pending requests only; private details protected.
**Authorization/role conditions:** Public page; no donor contact/email exposed; View redirects to login if needed.
**Related:** FR-053–FR-057; BR-044–BR-046, BR-064; PRD §7.3, §10.3; PDF §6 p8.
**Ambiguities:** ASM-AMB-08 (public listing route).

### UC-007 — View Private Donation Request Details

**Primary actor:** Authenticated user (Donor/Admin/Volunteer). **Supporting actors:** ACT-005.
**Preconditions:** User logged in with valid JWT; request exists. **Trigger:** Click View from listing/dashboard.
**Main success flow:**
1. Private details page displays all information provided at request creation.
2. Details page includes Donate button.
**Alternative flows:** Unauthenticated user is redirected to login before private details show.
**Exception flows:** Missing/invalid JWT or unauthenticated → deny/redirect without private data.
**Postconditions:** Request details visible only to authenticated user; no mutation.
**Authorization/role conditions:** Private page/API; login/JWT required.
**Related:** FR-058–FR-060, FR-065; BR-034, BR-050–BR-052, BR-064, BR-065; PRD §7.2, §10.4, §13; PDF §7 p8.
**Ambiguities:** ASM-AMB-08 (details route), ASM-AMB-09 (roles allowed to donate).

### UC-008 — Confirm Donation via Modal

**Primary actor:** Authenticated user clicking Donate (roles unresolved). **Supporting actors:** ACT-005.
**Preconditions:** Request details open; user authenticated; request status `pending` per flow. **Trigger:** User clicks Donate and confirms modal.
**Main success flow:**
1. Clicking Donate opens modal with form and Confirm button.
2. Form shows donor name (read-only logged-in user name) and donor email (read-only logged-in user email).
3. Clicking Confirm changes donation request status from `pending` to `inprogress`.
**Alternative flows:** User closes modal → no status change.
**Exception flows:** Non-pending request, duplicate/multiple donors, or roles allowed to confirm are unresolved ASM-AMB-09; not tested as fixed behavior. Missing/invalid JWT → denied.
**Postconditions:** Status becomes `inprogress` on successful confirm; donor identity from logged-in user displayed in modal.
**Authorization/role conditions:** Private/JWT-protected; role scope unresolved ASM-AMB-09.
**Related:** FR-046, FR-060–FR-063; BR-035, BR-065, BR-066; PRD §7.2, §10.4; PDF §7 p8.
**Ambiguities:** ASM-AMB-09 (who may donate/duplicates/non-pending), ASM-AMB-10 (role transition matrix).

### UC-009 — View Donor Dashboard and Recent Requests

**Primary actor:** Donor. **Supporting actors:** ACT-005.
**Preconditions:** Authenticated Donor. **Trigger:** Open `/dashboard`.
**Main success flow:**
1. System shows welcome message with logged-in user's name.
2. Below welcome, shows up to 3 recent donation requests requested by this Donor in tabular format; section hidden if none.
3. Rows show recipient name, recipient location (district + upazila only), donation date, donation time, blood group, status; donor information (name, email) while `inprogress`; Edit/Delete/View actions.
4. “view my all request” button appears below and redirects to `/dashboard/my-donation-requests`.
**Alternative flows:** No requests → recent section hidden, view-all button behavior as permitted by page.
**Exception flows:** Donor cannot see other users' private requests on this dashboard; unauthorized access denied.
**Postconditions:** Only Donor's own requests displayed; no mutation.
**Authorization/role conditions:** Private, JWT-protected; role `DONOR`; ownership own requests.
**Related:** FR-025–FR-033, FR-039, FR-126; BR-014, BR-026, BR-027, BR-055, BR-077; PRD §7.2, §10.6; PDF §4.1 p3–4; Dashboard UI p10.
**Ambiguities:** ASM-AMB-21 (role summary vs detailed donor request creation).

### UC-010 — Create Donation Request

**Primary actor:** Donor. **Supporting actors:** ACT-005.
**Preconditions:** Authenticated `ACTIVE` Donor at `/dashboard/create-donation-request`. **Trigger:** Donor submits creation form.
**Main success flow:**
1. Form shows requester name/email read-only from logged-in user; Donor enters recipient name, recipient district/upazila, hospital name, full address line, blood group, donation date, donation time, request message.
2. No status input is shown.
3. Donor clicks request button → request created with default status `pending`.
**Alternative flows:** Donor cancels/navigates away → no request.
**Exception flows:** Missing/invalid field → safe validation error, no request. `BLOCKED` user → creation denied; only `ACTIVE` user can create. Non-Donor roles' ability to create unresolved ASM-AMB-01/22 (no rule chosen).
**Postconditions:** New request exists with status `pending`, owned by logged-in Donor.
**Authorization/role conditions:** Private/JWT; active status required; requester identity derived from logged-in user.
**Related:** FR-035–FR-038, FR-045, FR-052; BR-014, BR-017, BR-023–BR-025, BR-077, BR-078; PRD §7.2, §9.3; PDF §4.1 p5.
**Ambiguities:** ASM-AMB-01 (Volunteer), ASM-AMB-22 (Admin), ASM-AMB-08 (route explicit here).

### UC-011 — Edit Own Donation Request

**Primary actor:** Donor. **Supporting actors:** ACT-005.
**Preconditions:** Donor owns an existing request; authenticated. **Trigger:** Click Edit on own request row.
**Main success flow:**
1. Donor is redirected to edit page for the request.
2. Donor modifies request and clicks “Update Donation Request”.
3. System saves updated request; Donor returns to management view.
**Alternative flows:** Donor leaves edit page without saving → no change.
**Exception flows:** Donor attempts to edit another user's request → denied. Invalid input → rejected safely. Exact editable field set is not separately enumerated by the PDF (not invented).
**Postconditions:** Own request updated with valid values.
**Authorization/role conditions:** Donor owns request; private/JWT-protected.
**Related:** FR-030, FR-039, FR-040, FR-052; BR-029, BR-033; PRD §7.2; PDF §4.1 p4.
**Ambiguities:** None beyond exact editable field list not enumerated in PDF.

### UC-012 — View Own Donation Request Details

**Primary actor:** Donor. **Supporting actors:** ACT-005.
**Preconditions:** Donor owns request; authenticated. **Trigger:** Click View on own request.
**Main success flow:**
1. System opens private details page showing all creation information.
2. Details include Donate button per UC-007/UC-008.
**Alternative flows:** Unauthenticated visitor is redirected to login.
**Exception flows:** Invalid/missing JWT → denied/redirect; no private data.
**Postconditions:** Details visible; no mutation.
**Related:** FR-042, FR-058–FR-059; BR-034; PRD §7.2; PDF §4.1 p4, §7 p8.
**Ambiguities:** ASM-AMB-08 (details route).

### UC-013 — Delete Own Donation Request

**Primary actor:** Donor. **Supporting actors:** ACT-005.
**Preconditions:** Donor owns request; authenticated. **Trigger:** Click Delete.
**Main success flow:**
1. System displays confirmation modal.
2. Donor confirms → request is deleted.
**Alternative flows:** Donor cancels confirmation → request remains unchanged.
**Exception flows:** Donor attempts delete another user's request → denied. Hard vs soft delete semantics unresolved ASM-AMB-23.
**Postconditions:** Request removed from Donor's management views after confirmation (or per clarified deletion policy).
**Authorization/role conditions:** Donor owns request; private/JWT-protected.
**Related:** FR-031, FR-039, FR-041, FR-052; BR-030, BR-033, BR-079; PRD §7.2; PDF §4.1 p4.
**Ambiguities:** ASM-AMB-23 (hard vs soft delete).

### UC-014 — Manage My Donation Requests (Filter + Pagination Challenge)

**Primary actor:** Donor. **Supporting actors:** ACT-005.
**Preconditions:** Authenticated Donor. **Trigger:** Open `/dashboard/my-donation-requests` or click “view my all request”.
**Main success flow:**
1. System lists all own donation requests in same table format/content as recent requests.
2. Donor filters by `pending`, `inprogress`, `done`, or `canceled`.
3. Challenge: pagination is provided for the table; if pagination is not implemented, all data is shown in a single table.
**Alternative flows:** No requests → empty table/state.
**Exception flows:** Donor cannot see other users' requests; invalid filter value rejected/ignored safely.
**Postconditions:** Only own requests shown; filter applied; pagination or single-table fallback works.
**Authorization/role conditions:** Private/JWT; `DONOR` own data only.
**Related:** FR-034, FR-039, FR-050, FR-051; BR-031, BR-032, BR-075; PRD §7.2, §15.2; PDF §4.1 p5.
**Ambiguities:** ASM-AMB-19 (challenge scoring).

### UC-015 — Update Donation Status (Done/Cancel)

**Primary actor:** Donor (own request); Admin donor-equivalent for all requests; Volunteer status-only per §4.3 (exact role transitions unresolved ASM-AMB-10). **Supporting actors:** ACT-005.
**Preconditions:** Request status `inprogress`; authorized user. **Trigger:** Click Done or Cancel.
**Main success flow:**
1. While status is `inprogress`, Done and Cancel buttons are available.
2. Done changes status to `done`; Cancel changes status to `canceled`.
3. When status is `done` or `canceled`, both buttons are hidden.
**Alternative flows:** Status `pending` → Done/Cancel buttons not shown (p4).
**Exception flows:** Role/transition permissions for Admin and Volunteer beyond confirmed statements are unresolved ASM-AMB-10; no extra rules invented. Further transition after done/canceled not specified.
**Postconditions:** Status updated to `done` or `canceled`; buttons hidden.
**Authorization/role conditions:** Donor own; Admin same privilege from My Donation Requests for all (p7); Volunteer status only (p7); exact matrix ASM-AMB-10.
**Related:** FR-032, FR-045–FR-049, FR-064; BR-025, BR-028, BR-036, BR-065, BR-066; PRD §7.2; PDF §4.1 p4, §4.2 p7, §4.3 p7, §7 p8.
**Ambiguities:** ASM-AMB-10 (role transitions), ASM-AMB-09 (confirmation roles).

### UC-016 — View Admin Dashboard and Statistics

**Primary actor:** Admin. **Supporting actors:** ACT-005.
**Preconditions:** Authenticated Admin. **Trigger:** Open `/dashboard`.
**Main success flow:**
1. Admin sees same welcome section as Donor home.
2. Below welcome, 3 featured statistics cards each with relevant icon, count number, title: total user(Donors), total funding, total blood donation request.
**Alternative flows:** Design of cards is left to team.
**Exception flows:** Non-Admin access denied; private/JWT-protected.
**Postconditions:** Statistics cards displayed to Admin.
**Authorization/role conditions:** Admin only dashboard stats.
**Related:** FR-066–FR-070, FR-126, FR-136; BR-013, BR-040, BR-049, BR-055, BR-058, BR-059, BR-075, BR-076, BR-078; PRD §7.6, §10.6; PDF §4.2 p6, §8 p9, Dashboard UI p10.
**Ambiguities:** ASM-AMB-02 (total funding mandatory vs challenge), ASM-AMB-03 (total user/Donors meaning).

### UC-017 — List and Filter Users

**Primary actor:** Admin. **Supporting actors:** ACT-005.
**Preconditions:** Authenticated Admin. **Trigger:** Open `/dashboard/all-users`.
**Main success flow:**
1. System shows all users in tabular format with avatar, email, name, role, status.
2. Admin filters by `ACTIVE` or `BLOCKED` status.
**Alternative flows:** Pagination may be implemented (“can implement”); three-dot dropdown optional.
**Exception flows:** Non-Admin access denied; invalid filter rejected/ignored.
**Postconditions:** User list/filter displayed; no mutation.
**Authorization/role conditions:** Admin-only, private/JWT-protected.
**Related:** FR-071–FR-073, FR-079, FR-080; BR-037; PRD §7.6; PDF §4.2 p6–7.
**Ambiguities:** None.

### UC-018 — Block/Unblock User

**Primary actor:** Admin. **Supporting actors:** ACT-005.
**Preconditions:** Admin on `/dashboard/all-users`; target user visible. **Trigger:** Click Block or Unblock.
**Main success flow:**
1. For `ACTIVE` user, Block button sets status to `BLOCKED`.
2. For `BLOCKED` user, Unblock button sets status to `ACTIVE`.
3. A `BLOCKED` user cannot create donation requests; only `ACTIVE` users can.
**Alternative flows:** Invalid action on non-matching status is not offered/rejected with no status change.
**Exception flows:** Non-Admin attempt denied. Blocking Admin/self or demotion behavior unresolved ASM-AMB-05. Blocked user login/view/respond/donate behavior unresolved ASM-AMB-18.
**Postconditions:** Target status updated; blocked restriction on creating requests enforced.
**Authorization/role conditions:** Admin-only, server-side authorized.
**Related:** FR-074, FR-075, FR-081; BR-016, BR-017, BR-038, BR-061, BR-074; PRD §7.6; PDF §3.1 p3, §4.1 p5, §4.2 p6.
**Ambiguities:** ASM-AMB-05, ASM-AMB-18.

### UC-019 — Manage Role Changes and Initial Admin Setup

**Primary actor:** Admin / Operations (DB edit). **Supporting actors:** ACT-005.
**Preconditions:** Admin authenticated or operator editing database. **Trigger:** Click Make Volunteer/Make Admin or database role edit.
**Main success flow:**
1. Make Volunteer changes `DONOR` → `VOLUNTEER`.
2. Make Admin changes `DONOR` or `VOLUNTEER` → `ADMIN`.
3. Initial Admin can be established by editing user role in database.
**Alternative flows:** No change on canceled action.
**Exception flows:** Non-Admin/client role claim attempts rejected. Demotion/Admin blocking unresolved ASM-AMB-05. Content management undefined ASM-AMB-06.
**Postconditions:** Role updated per action.
**Authorization/role conditions:** Admin-only UI actions; server-side enforcement; registration cannot set privileged roles.
**Related:** FR-076–FR-078, FR-081–FR-084; BR-002, BR-015, BR-039, BR-061, BR-062, BR-068; PRD §4.2, §7.6; PDF §2.1 p2, §4.2 p6.
**Ambiguities:** ASM-AMB-05, ASM-AMB-06.

### UC-020 — Manage All Donation Requests

**Primary actor:** Admin. **Supporting actors:** ACT-005.
**Preconditions:** Authenticated Admin. **Trigger:** Open `/dashboard/all-blood-donation-request`.
**Main success flow:**
1. Page shows same features/content as Donor My Donation Requests Page for all users' requests.
2. Admin can do anything a Donor can from that page for all users' requests (view/filter/status actions/edit/delete per donor-equivalent page scope).
**Alternative flows:** Empty state when no requests.
**Exception flows:** Non-Admin denied. Admin donating/responding/creating beyond that page unresolved ASM-AMB-04/22; exact role transitions ASM-AMB-10.
**Postconditions:** All users' requests visible/manageable by Admin within donor-equivalent page scope.
**Authorization/role conditions:** Admin-only; server-side authorization; ownership not restricted to Admin.
**Related:** FR-043, FR-044, FR-047–FR-049, FR-064; BR-033, BR-060, BR-066, BR-078; PRD §7.2, §7.6; PDF §2.1 p2, §4.2 p7.
**Ambiguities:** ASM-AMB-04, ASM-AMB-22, ASM-AMB-10.

### UC-021 — Volunteer Dashboard and Restricted Request Management

**Primary actor:** Volunteer. **Supporting actors:** ACT-005.
**Preconditions:** Authenticated Volunteer. **Trigger:** Open `/dashboard` or `/dashboard/all-blood-donation-request`.
**Main success flow:**
1. `/dashboard` is same page as Admin Dashboard Home.
2. `/dashboard/all-blood-donation-request` is same page as Admin All Blood Donation Request Page, but Volunteer can see all requests with Admin-equivalent filtering and update donation status only.
3. All other request-management actions are restricted per §4.3.
**Alternative flows:** Non-matching filter yields empty state.
**Exception flows:** Volunteer create/manage donation requests conflicts with §2.1; unresolved ASM-AMB-01. Exact status transitions unresolved ASM-AMB-10. No fixed behavior asserted for these.
**Postconditions:** Volunteer sees dashboard home and all-requests page with status-only action per §4.3.
**Authorization/role conditions:** Private/JWT; `VOLUNTEER` role; detailed §4.3 restrictions; conflict ASM-AMB-01 remains unresolved.
**Related:** FR-085–FR-090, FR-126, FR-136; BR-041, BR-042, BR-055, BR-057, BR-066, BR-076; PRD §4.4, §7.2, §7.6, §10.6; PDF §2.1 p2, §4.3 p7, Dashboard UI p10.
**Ambiguities:** ASM-AMB-01 (explicit unresolved), ASM-AMB-10.

### UC-022 — View Funding and Initiate Give Fund

**Primary actor:** Authenticated user (Donor/Volunteer/Admin). **Supporting actors:** ACT-005, payment provider (ACT-007).
**Preconditions:** User authenticated. **Trigger:** Open private Funding page; click Give Fund.
**Main success flow:**
1. Funding page displays all funds in tabular form with user name, fund amount, funding date.
2. Give Fund button at top starts payment integration with SSLCommerz or Stripe.
**Alternative flows:** No funds → empty table.
**Exception flows:** Unauthenticated access denied/redirect. Provider-specific failure/return/webhook behavior unresolved ASM-AMB-16; no provider-specific success/failure criterion invented.
**Postconditions:** Funding list displayed; payment flow initiated via selected provider once clarified.
**Authorization/role conditions:** Private/JWT; authenticated users; role visibility details ASM-AMB-16.
**Related:** FR-091–FR-096; BR-048, BR-049, BR-064, BR-072, BR-075; PRD §7.4, §11, §15.2; PDF §8 p9, Tech Stack p12.
**Ambiguities:** ASM-AMB-02, ASM-AMB-08, ASM-AMB-16.

### UC-023 — Access JWT-Protected Private APIs

**Primary actor:** All actors. **Supporting actors:** ACT-005.
**Preconditions:** Request targets a private API. **Trigger:** Client sends private API request.
**Main success flow:**
1. System verifies JWT token on private API.
2. System checks role (`ADMIN`/`DONOR`/`VOLUNTEER`), account status, and ownership permissions.
3. Authorized request proceeds; public surfaces do not require JWT.
**Alternative flows:** Public home/pending listing/search/registration/login accessible without JWT.
**Exception flows:** Missing/invalid/expired JWT → rejected without private data. Token issuance/storage/expiry/refresh/claims/revocation and role/blocked freshness unresolved ASM-AMB-15; not implemented as guessed mechanics.
**Postconditions:** Only authenticated/authorized private API access succeeds.
**Authorization/role conditions:** Server-side JWT verification; role-based authorization; frontend guards not authority.
**Related:** FR-097–FR-102; BR-050–BR-052, BR-071, BR-074; PRD §7.5, §13; PDF §10 p10, Tech Stack p12.
**Ambiguities:** ASM-AMB-15, ASM-AMB-18.

### UC-024 — Search Donors Publicly (Challenge)

**Primary actor:** Guest/All. **Supporting actors:** ACT-005.
**Preconditions:** Public search page accessible. **Trigger:** User opens search page and clicks Search after selecting filters.
**Main success flow:**
1. Search page shows form with blood group selector, district select, upazila select, Search button.
2. Initially no donor data is shown.
3. After filling form and clicking Search, donor list is shown below based on search.
**Alternative flows:** No match → empty donor list.
**Exception flows:** Whether all filters are required, which fields results show, and donor-role scope unresolved ASM-AMB-14; challenge scoring unresolved ASM-AMB-19.
**Postconditions:** No donor data before Search; results after Search.
**Authorization/role conditions:** Public page; no JWT required; search behavior beyond confirmed requirements unresolved.
**Related:** FR-109–FR-113; BR-047, BR-064, BR-070, BR-075; PRD §7.3, §15.2; PDF §9 p10 (Challenges Requirements).
**Ambiguities:** ASM-AMB-14, ASM-AMB-19, ASM-AMB-08 (route).

### UC-025 — Use AI Blood Donation Chatbot (Challenge)

**Primary actor:** User (access scope unresolved). **Supporting actors:** AI provider (ACT-008).
**Preconditions:** Chatbot accessible per resolved scope. **Trigger:** User asks a blood donation question.
**Main success flow:**
1. Chatbot responds with relevant, easy-to-understand basic blood donation information including donor eligibility, preparation, donation process, and aftercare.
2. Response clarifies that users should consult a healthcare professional for personal medical advice.
**Alternative flows:** General information responses only.
**Exception flows:** Provider failure → safe error without secrets; AI provider/model/key, access scope, route, persistence, rate limits unresolved ASM-AMB-17.
**Postconditions:** User receives general educational response with disclaimer.
**Authorization/role conditions:** Access scope unresolved ASM-AMB-17; no clinical diagnosis/treatment.
**Related:** FR-103–FR-108; BR-053, BR-054, BR-064, BR-073, BR-075; PRD §7.4, §12; PDF §11 p10–11 (Challenge).
**Ambiguities:** ASM-AMB-17, ASM-AMB-08.

### UC-026 — Submit Contact Form and Content Management Scope

**Primary actor:** Guest/All (contact) / Admin (content management mention). **Trigger:** User opens Contact Us section or Admin seeks content management.
**Main success flow:**
1. Home page displays Contact Us section with contact form and contact number.
2. Contact form submission behavior is undefined; no submission outcome is implemented as requirement.
**Alternative flows:** Content management is mentioned in assignment but undefined; no capability defined.
**Exception flows:** Any content-management action or contact submission storage/notification is unresolved; must not be invented.
**Postconditions:** Contact section exists on Home page; no invented side effect.
**Authorization/role conditions:** Contact section public; content management Admin mention unresolved.
**Related:** FR-120, FR-121, FR-124; BR-062, BR-063, BR-064; PRD §10.2, §17; PDF §5 p8, §1 p1, §2.1 p2.
**Ambiguities:** ASM-AMB-06, ASM-AMB-07.

### UC-027 — Deploy, Deliver, and Submit Project

**Primary actor:** Operations/Project Team (ACT-009). **Trigger:** Prepare release/submission.
**Main success flow:**
1. Client repo has at least 20 meaningful commits; server repo at least 12 meaningful commits.
2. README includes project name, purpose, live URL, key features, npm packages.
3. Frontend config keys and MongoDB credentials use environment variables.
4. Production server works without CORS/404/504; live link landing works; routes reload without errors; logged-in user not redirected to login on private-route reload.
5. Submission includes Admin email/password, live link, client GitHub link, server GitHub link.
**Alternative flows:** None.
**Exception flows:** Deployment failure or similarity to prior/module projects risks 0 per assignment; missing commits/README/env security/submission details fail delivery requirements.
**Postconditions:** Submission package satisfies p1–2, p12 requirements.
**Authorization/role conditions:** Operational activity outside normal user roles.
**Related:** DEL-001–DEL-017; FR-137; BR-055, BR-056; PRD §14, §10.7; PDF §1 p1, Deployment p1–2, Tech Stack p12, What to Submit p12.
**Ambiguities:** None (delivery requirements explicit).

---

## 6. Ambiguity notes attached to use cases

The following ambiguities affect use cases and remain **UNRESOLVED** as to the stated conflict/undefined aspect. Confirmed surrounding flows in the detailed use cases remain valid and are not withdrawn; no alternate flow or postcondition chooses the unresolved answer.

| ID | Related UC(s) | Confirmed boundary vs unresolved aspect |
|---|---|---|
| ASM-AMB-01 | UC-010, UC-015, UC-020, UC-021 | Confirmed §4.3 p7 page-specific Volunteer view/filter + status-only restriction; unresolved §2.1 create/manage conflict/broader scope. Both interpretations preserved; no decision. |
| ASM-AMB-02 | UC-016, UC-022 | Confirmed p6 total-funding card and p9 Funding page/task statements; unresolved card placement/classification/calculation and challenge/bonus overlap. |
| ASM-AMB-03 | UC-016 | Confirmed “total user(Donors)” card exists; unresolved all-users vs donors-only meaning. |
| ASM-AMB-04 | UC-007, UC-008, UC-015, UC-020 | Confirmed Admin donor-equivalent actions from My Donation Requests page; unresolved scope beyond that page. |
| ASM-AMB-05 | UC-018, UC-019 | Confirmed DB-edit bootstrap and UI promotion buttons; unresolved relationship, demotion/Admin blocking/self-block. |
| ASM-AMB-06 | UC-019, UC-026 | Confirmed content management mention; undefined behavior (deferred trace). |
| ASM-AMB-07 | UC-005, UC-026 | Confirmed Contact Us form + number presence; undefined submission/storage/recipient. |
| ASM-AMB-08 | UC-005, UC-006, UC-007, UC-012, UC-022, UC-024, UC-025 | Confirmed explicit routes in PDF; unresolved routes for public pending page, private details, funding, search, chatbot. |
| ASM-AMB-09 | UC-007, UC-008, UC-015 | Confirmed modal fields + pending→inprogress confirmation; unresolved donate roles, multiple donors, non-`pending` behavior. |
| ASM-AMB-10 | UC-008, UC-015, UC-020, UC-021 | Confirmed p4 donor controls, p7 Volunteer status-only page rule, p8 confirm transition; unresolved complete cross-role matrix. |
| ASM-AMB-11 | UC-001 | Confirmed default non-privileged donor/user role with working code `DONOR`; unresolved wording/canonical enum. |
| ASM-AMB-12 | UC-004 | Confirmed profile displays fields; unresolved source/provisioning for promoted/DB-created accounts. |
| ASM-AMB-13 | UC-001, UC-004 | Confirmed ImageBB avatar upload; unresolved upload/key/size/error details. |
| ASM-AMB-14 | UC-024 | Confirmed search form and list-after-search; unresolved filter requirements/result fields/role scope. |
| ASM-AMB-15 | UC-002, UC-003, UC-023 | Confirmed JWT protects private APIs; unresolved issuance/storage/expiry/refresh/claims/freshness with Better Auth. |
| ASM-AMB-16 | UC-022 | Confirmed private funding list + Give Fund via SSLCommerz/Stripe; unresolved provider choice/currency/visibility/confirmation. |
| ASM-AMB-17 | UC-025 | Confirmed chatbot knowledge + disclaimer; unresolved provider/access/route/limits. |
| ASM-AMB-18 | UC-002, UC-018, UC-023 | Confirmed blocked user cannot create requests; unresolved login/view/respond/donate/session behavior. |
| ASM-AMB-19 | UC-014, UC-016, UC-022, UC-024, UC-025 | Confirmed challenge/optional heading classification; unresolved scoring (100% vs bonus). |
| ASM-AMB-20 | UC-016 | Confirmed general p10 charts/graphs and p11 OPT-003 specific optional chart; unresolved required chart forms/scope. |
| ASM-AMB-21 | UC-009, UC-010 | Confirmed detailed §4.1 donor create/manage own requests; unresolved p2 role-summary omission. |
| ASM-AMB-22 | UC-010, UC-016, UC-020 | Confirmed page-specific Admin capabilities; unresolved broader “all features” scope. |
| ASM-AMB-23 | UC-013 | Confirmed delete confirmation/deletion; unresolved hard vs soft delete/retention. |

---

## 7. Traceability and coverage checklist

1. Every UC-001 through UC-027 has a unique ID and at least one acceptance criterion in `ACCEPTANCE_CRITERIA.md` v2.1.
2. Each detailed use case references related FR/BR IDs, PRD section(s), and official PDF page/section; the inventory and cross-cutting matrix below also map every FR-001–FR-137 and BR-001–BR-079 to at least one UC.
3. Challenge use cases/workflows: UC-014 pagination, UC-023 JWT, UC-024 public search, UC-025 chatbot, and total-funds challenge within UC-016/UC-022 are marked Challenge/ambiguous per ASM-AMB-02/19; optional tasks remain outside normal use-case pass/fail scope (see AC deferred register).
4. Roles used: only `ADMIN`, `DONOR`, `VOLUNTEER`; Guest is access state.
5. Account statuses used: only `ACTIVE`, `BLOCKED`.
6. Donation statuses used: only `pending`, `inprogress`, `done`, `canceled`.
7. All **ASM-AMB-01 through ASM-AMB-23** are preserved as unresolved in §6; confirmed surrounding flows are identified separately, and no ambiguity is resolved, merged, or removed.
8. Unspecified behaviors (content management, contact form, routes, provider choices, omitted permissions) are not invented.
9. The five Stage 1 requirements documents (`PRD.md`, `SRS.md`, `BUSINESS_RULES.md`, `USE_CASES.md`, `ACCEPTANCE_CRITERIA.md`) are coordinated at v2.1 for Stage 1.4 consistency remediation, pending final audit acceptance. Stage 2 architecture/ADRs are outside this baseline and were not modified.

### 7.1 Cross-cutting FR/BR coverage matrix (including previously omitted items)

| Requirement range | Covered by use case(s) |
|---|---|
| FR-001–FR-011 | UC-001 |
| FR-012–FR-016 | UC-002, UC-003 |
| FR-017–FR-024 | UC-004 |
| FR-025–FR-033 | UC-009 |
| FR-034, FR-039, FR-050, FR-051 | UC-014 (FR-039 also UC-009/011/013) |
| FR-035–FR-038, FR-045, FR-052 | UC-010 (FR-052 also UC-011/013) |
| FR-039–FR-042 | UC-007, UC-009, UC-011, UC-012, UC-013 |
| FR-043–FR-044, FR-047–FR-049 | UC-020 (FR-047–FR-049 also UC-015) |
| FR-046, FR-060–FR-063 | UC-008 (FR-060 also UC-007) |
| FR-053–FR-057 | UC-006 |
| FR-058–FR-059, FR-065 | UC-007, UC-012 |
| FR-064 | UC-015, UC-020 |
| FR-066–FR-070 | UC-016 |
| FR-071–FR-073, FR-079, FR-080 | UC-017 |
| FR-074–FR-075, FR-081 | UC-018 |
| FR-076–FR-078, FR-082–FR-084 | UC-019 |
| FR-085–FR-090 | UC-021 |
| FR-091–FR-096 | UC-022 |
| FR-097–FR-102 | UC-023 |
| FR-103–FR-108 | UC-025 |
| FR-109–FR-113 | UC-024 |
| FR-114–FR-125 | UC-005 (FR-120/121/124 also UC-026) |
| FR-126 | UC-009, UC-016, UC-021 |
| FR-127–FR-135, FR-137 | UC-005, UC-027 |
| FR-136 | UC-016, UC-021 |
| BR-001–BR-011, BR-067 | UC-001 |
| BR-012, BR-051 | UC-002, UC-003 |
| BR-013, BR-040, BR-049, BR-058, BR-059, BR-076, BR-078 | UC-016 |
| BR-014, BR-026, BR-027, BR-077 | UC-009, UC-010 |
| BR-015, BR-039, BR-061, BR-062, BR-068 | UC-018, UC-019 |
| BR-016–BR-017, BR-038, BR-074 | UC-010, UC-018, UC-023 |
| BR-018–BR-023, BR-069 | UC-004 |
| BR-024–BR-025, BR-065, BR-066 | UC-008, UC-010, UC-015, UC-020, UC-021 |
| BR-028–BR-030, BR-033, BR-079 | UC-009, UC-011, UC-012, UC-013, UC-020 |
| BR-031–BR-032, BR-075 | UC-014 |
| BR-034–BR-036 | UC-007, UC-008, UC-012 |
| BR-037 | UC-017 |
| BR-041–BR-042, BR-055, BR-057 | UC-005, UC-009, UC-016, UC-021, UC-027 |
| BR-043, BR-063–BR-064 | UC-005, UC-006, UC-007, UC-022, UC-024, UC-025, UC-026 |
| BR-044–BR-046 | UC-006 |
| BR-047, BR-070 | UC-024 |
| BR-048, BR-072 | UC-022 |
| BR-050, BR-052, BR-071 | UC-003, UC-023 |
| BR-053–BR-054, BR-073 | UC-025 |
| BR-056 | UC-003, UC-027 |
| BR-060 | UC-020 |
