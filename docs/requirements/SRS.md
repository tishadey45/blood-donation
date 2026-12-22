# Software Requirements Specification — Blood Donation Management System

| Field | Value |
|---|---|
| Document ID | BDMS-SRS |
| Version | 2.1 |
| Status | Assignment-aligned baseline — pending final audit acceptance |
| Date | 2026-12-22 |
| Scope | Product behavior, functional and non-functional requirements, constraints, exceptional scenarios, and traceability. No architecture, database schema, API contract, or implementation code. |
| Source of truth | `docs/assignment/Assignment-10_CAT_0002.pdf` (official Assignment-10_CAT_0002, 12 PDF pages, verified) |
| Product baseline | `docs/requirements/PRD.md` v2.1 |
| Related documents | Aligned Stage 1 baselines v2.1: `docs/requirements/PRD.md`, `docs/requirements/USE_CASES.md`, `docs/requirements/ACCEPTANCE_CRITERIA.md`, `docs/domain/BUSINESS_RULES.md` |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-22 | Initial Stage 1 requirements baseline (earlier product model). Superseded where it conflicts with the official assignment. |
| 2.0 | 2026-12-22 | Assignment-aligned SRS revision derived from official PDF (pages 1–12) and PRD v2.0: roles, registration/profile, dashboards, donation request lifecycle, public/private pages, funding, JWT, chatbot, search, UI/dashboard, delivery, NFRs, exceptions, and ASM-AMB-01…23 preservation. Prepared in the earlier SRS revision stage. |
| 2.1 | 2026-12-22 | Stage 1.4 requirements consistency remediation (coordinated five-document v2.1 baseline): normalized FR/DEL classes strictly to M/C/O/S/D with separate Status register; clarified permissive UI notes versus assignment Optional Tasks; separated project NFR targets from assignment citations; clarified confirmed-vs-unresolved ASM-AMB boundaries; removed stale downstream-alignment statements. Pending final audit acceptance. |

---

## 1. Document control and source references

### 1.1 Purpose

This SRS specifies the complete behavior required for the Blood Donation Application in **Programming Hero Assignment-10_CAT_0002**. It translates PRD v2.1 into stable, testable requirements.

### 1.2 Authority, page references, and classification

- The official PDF `docs/assignment/Assignment-10_CAT_0002.pdf` is authoritative. All page references are verified PDF page numbers (1–12).
- Requirements are classified by a **Class** column using exactly one of these values:
  - **M** = Mandatory per assignment.
  - **C** = Challenge requirement explicitly under the “Challenges Requirements” heading or stated as part of a challenge.
  - **O** = Optional/non-mandatory item, including assignment Optional Tasks (`OPT-001`–`OPT-003`) and permissive UI/presentation notes. Assignment Optional Tasks are distinguished from permissive notes in the separate Status register and §20.4; permissive notes are not Optional Tasks and are not mandatory pass/fail requirements.
  - **S/D** = Submission/delivery requirement from §1, Deployment Guideline, Guidelines, or What to Submit.
- The Class column never combines classes or carries unresolved status. Ambiguity and permissive-note status is recorded in the separate **Status** register below and in §24.3. Requirements with unresolved status reference an `ASM-AMB-###` item and must not be implemented as a chosen interpretation without stakeholder clarification.
- Source notes for PDF typos/copy-paste artifacts: p4 “cancled” normalized to `canceled`; p11 references a “Polling and Survey application” in copy-paste text (ignored); p2 “donner”/“use(donor)” typos read as “donor”; p1 “( No mark will contain)” is unclear editorial wording.

### 1.3 Product scope

The product is a blood donation coordination platform with public home, public pending request listing, public donor search (Challenge), registration/login, role-specific dashboards and profile, donation request management, donation confirmation, private funding with payment integration, JWT-protected private APIs, and an AI blood donation chatbot. Only roles `ADMIN`, `DONOR`, and `VOLUNTEER` exist.

### 1.4 Out of scope

- Database schemas, API endpoint contracts, code, framework configuration, and infrastructure details (architecture stage).
- Features not supported by the assignment: content management behavior (mentioned but undefined — ASM-AMB-06), unspecified routes/behaviors (ASM-AMB-07/08), and any invented business policy.

---

## 2. System overview and scope

The platform connects people creating donation requests with donors. Donors register, maintain a profile, create/manage their own donation requests, and respond/donate. Administrators manage all users, roles, account status, donation requests, and dashboard statistics. Volunteers follow the detailed §4.3 dashboard permissions while the §2.1 permission conflict remains unresolved. Public visitors can use the home page, public pending requests, public search, and public content; private details and dashboards require authentication and JWT-protected private APIs.

### 2.1 Business requirements

| ID | Business requirement | Assignment reference | PRD reference |
|---|---|---|---|
| BUS-001 | Provide public home, pending-request discovery, and public donor search (Challenge). | §5 p7–8; §6 p8; §9 p10 | §3 OBJ-001 |
| BUS-002 | Provide self-registration with required fields, default non-privileged donor role (working code `DONOR`; ASM-AMB-11), and default `ACTIVE` status. | §3.1 p2–3 | §3 OBJ-002 |
| BUS-003 | Let Donors create, view, edit, delete, filter, and manage their own donation requests. | §4.1 p3–5 | §3 OBJ-003 |
| BUS-004 | Support donation confirmation from `pending` to `inprogress` and status transitions `inprogress` to `done` or `canceled`. | §4.1 p4; §7 p8 | §3 OBJ-004 |
| BUS-005 | Let Admin manage users, block/unblock, change roles, manage all requests, and view statistics. | §2.1 p2; §4.2 p5–7 | §3 OBJ-005 |
| BUS-006 | Provide Volunteer dashboard and restricted permissions per §4.3 while preserving ASM-AMB-01 unresolved. | §2.1 p2; §4.3 p7 | §3 OBJ-006 |
| BUS-007 | Provide profile page and editing for every role with immutable email. | §4 Profile p3 | §3 OBJ-007 |
| BUS-008 | Provide private Funding page and SSLCommerz/Stripe payment integration. | §8 p9; Tech Stack p12 | §3 OBJ-008 |
| BUS-009 | Protect private APIs with JWT verification and role-based authentication. | §10 p10; Tech Stack p12 | §3 OBJ-009 |
| BUS-010 | Provide AI blood-donation chatbot with healthcare-professional disclaimer. | §11 p10–11 | §3 OBJ-010 |
| BUS-011 | Deliver responsive, consistent, recruiter-friendly UI and dashboards. | §1 p1; UI p9; Dashboard UI p10 | §3 OBJ-011 |
| BUS-012 | Meet deployment, environment, README, commit, GitHub, and submission requirements. | §1 p1; Deployment p1–2; What to Submit p12 | §3 OBJ-012 |

---

## 3. User roles and account states

### 3.1 Roles

| ID | Role | Code | Description | Assignment source |
|---|---|---|---|---|
| ROLE-001 | Administrator | `ADMIN` | Access to all assignment features including user management, donation requests, and content management (content management undefined — ASM-AMB-06). Manages all users/roles/account status, all donation requests, dashboard statistics. | §2.1 p2; §4.2 p5–7 |
| ROLE-002 | Donor | `DONOR` (working code) | Default registered non-privileged role (exact label/enum wording ASM-AMB-11 unresolved); can view donation requests, respond/donate, maintain own profile, create/manage own donation requests per detailed §4.1 (p2 summary omission ASM-AMB-21 retained). | §2.1 p2; §4.1 p3–5 |
| ROLE-003 | Volunteer | `VOLUNTEER` | Detailed §4.3 permissions: dashboard home same as Admin Home; view all requests with filtering and update donation status only. §2.1 “create and manage donation requests” conflicts (ASM-AMB-01 unresolved). | §2.1 p2; §4.3 p7 |

**Guest** is an unauthenticated access state, not a role. No other role exists.

### 3.2 Account states

| State | Code | Meaning | Default |
|---|---|---|---|
| Active | `ACTIVE` | Account can use assignment-permitted functions including creating donation requests (p5). | Yes for new registration (p3). |
| Blocked | `BLOCKED` | Set by Admin block action; cannot create donation requests (p3, p5). Other blocked behaviors unresolved ASM-AMB-18. | No. |

### 3.3 Permission matrix

Cells: **Yes**, **No**, or **UNRESOLVED — ASM-AMB-##**. “Yes” means supported by PDF and PRD; unresolved cells must not be implemented as fixed permissions.

| ID | Capability | Guest | Donor | Volunteer | Admin | Source / notes |
|---|---|---:|---:|---:|---:|---|
| PERM-001 | View public home (`/`) and public content | Yes | Yes | Yes | Yes | §5 p7–8 |
| PERM-002 | Self-register as default Donor account | Yes | No | No | No | §3.1 p2–3 |
| PERM-003 | Log in / log out | Yes (login) | Yes | Yes | Yes | §3.2 p3; Tech Stack p12 |
| PERM-004 | View public pending donation requests | Yes | Yes | Yes | Yes | §6 p8 |
| PERM-005 | View public search page | Yes | Yes | Yes | Yes | §9 p10 (Challenge) |
| PERM-006 | View and edit own profile (email immutable) | No | Yes | Yes | Yes | §4 Profile p3 |
| PERM-007 | Create donation request | No | Yes | **UNRESOLVED — ASM-AMB-01** | **UNRESOLVED — ASM-AMB-22** | §4.1 p4–5; §2.1 p2 vs §4.3 p7 |
| PERM-008 | View/manage own donation requests | No | Yes (own only) | **UNRESOLVED — ASM-AMB-01** | Yes (all users’ requests) | §4.1 p4–5; §4.2 p7 |
| PERM-009 | Edit/delete own or all requests | No | Yes (own only) | No per §4.3; **UNRESOLVED vs §2.1 — ASM-AMB-01** | Yes (all users’ requests) | §4.1 p4; §4.2 p7; §4.3 p7 |
| PERM-010 | View private request details | No | Yes | Yes | Yes | §7 p8 requires login |
| PERM-011 | Respond/donate and confirm donation on private details | No | Yes | **UNRESOLVED — ASM-AMB-01/10** | **UNRESOLVED — ASM-AMB-04/22** | §2.1 p2; §7 p8 |
| PERM-012 | Update donation status | No | Yes (own; `inprogress→done/canceled` p4; `pending→inprogress` via confirm p8; role details ASM-AMB-10) | Yes (status only, p7; transitions ASM-AMB-10) | Yes (same as donor from My Donation Requests for all, p7; transitions ASM-AMB-10) | §4.1 p4; §4.2 p7; §4.3 p7; §7 p8 |
| PERM-013 | View all donation requests with filtering | No | No (own only; public pending listing separately) | Yes | Yes | §4.2 p7; §4.3 p7 |
| PERM-014 | Manage all users / block / unblock | No | No | No | Yes | §4.2 p6 |
| PERM-015 | Make Volunteer / Make Admin role changes | No | No | No | Yes | §4.2 p6 |
| PERM-016 | View Admin/Volunteer dashboard home statistics | No | No (Donor has welcome + recent own requests) | Yes (same page as Admin home; total funds ASM-AMB-02) | Yes | §4.2 p6; §4.3 p7 |
| PERM-017 | View Funding page / Give Fund | No | Yes | Yes | Yes | §8 p9 (private; role details ASM-AMB-16) |
| PERM-018 | Use AI chatbot | **UNRESOLVED — ASM-AMB-17** | **UNRESOLVED — ASM-AMB-17** | **UNRESOLVED — ASM-AMB-17** | **UNRESOLVED — ASM-AMB-17** | §11 p10–11 |
| PERM-019 | Content management | No | No | No | **UNRESOLVED — ASM-AMB-06** | Mentioned p1–2 only |
| PERM-020 | Block/unblock Admin or self; demote roles | No | No | No | **UNRESOLVED — ASM-AMB-05** | §2.1 p2; §4.2 p6 |
| PERM-021 | Admin create requests/donate beyond My Donation Requests scope | No | N/A | N/A | **UNRESOLVED — ASM-AMB-04/22** | §2.1 p2; §4.2 p7 |

**Authorization rule:** Server-side enforcement shall derive role and account status from persisted account data and enforce JWT verification on private APIs. Client-supplied role or status claims shall not grant capabilities. Frontend route guards are UX only.

---

## 4. Functional requirements — structure and index

Each requirement has a unique ID `FR-###`. Requirements state product behavior only; implementation choices remain in architecture. Class values are strictly `M`, `C`, `O`, or `S/D`; ambiguity/permissive status is recorded separately below.

| Area | Requirement IDs | Section |
|---|---|---|
| Registration and login | FR-001–FR-016 | §5 |
| User profile | FR-017–FR-024 | §6 |
| Donor dashboard | FR-025–FR-034 | §7 |
| Donation request management and lifecycle | FR-035–FR-052 | §8 |
| Public pending donation request listing | FR-053–FR-057 | §9 |
| Private details and donation confirmation | FR-058–FR-065 | §10 |
| Admin dashboard and statistics | FR-066–FR-070 | §11 |
| User management, roles, blocking | FR-071–FR-084 | §12 |
| Volunteer dashboard and restrictions | FR-085–FR-090 | §13 |
| Funding and payment | FR-091–FR-096 | §14 |
| JWT private APIs and role-based auth | FR-097–FR-102 | §15 |
| AI chatbot | FR-103–FR-108 | §16 |
| Public donor search (Challenge) | FR-109–FR-113 | §17 |
| Home page, navigation, contact, content | FR-114–FR-125 | §18 |
| UI, responsive, accessibility, dashboard | FR-126–FR-137 | §19 |
| Delivery, deployment, environment, submission | DEL-001–DEL-017 | §20 |
| Optional tasks | OPT-001–OPT-003 | §20.4 |

#### Requirement Status register (separate from Class)

| Requirement / range | Class | Status |
|---|---|---|
| FR-006, FR-024 | M | Confirmed ImageBB integration; upload/key/error details unresolved — ASM-AMB-13. |
| FR-031, FR-041 | M | Confirmed confirmation modal and delete; hard/soft delete semantics unresolved — ASM-AMB-23. |
| FR-032, FR-048 | M | Confirmed donor controls and §4.3 status-only page rule; full cross-role transition matrix unresolved — ASM-AMB-10. |
| FR-035–FR-044 | M | Confirmed detailed §4.1 Donor create/manage own requests; p2 role-summary omission retained as source inconsistency — ASM-AMB-21. |
| FR-044 | M | Confirmed Admin donor-equivalent actions from My Donation Requests page; broader scope unresolved — ASM-AMB-04/22. |
| FR-057, FR-065, FR-096, FR-125 | M | Confirmed surrounding behavior; unspecified routes remain unresolved — ASM-AMB-08 (deferred trace in AC register). |
| FR-063, FR-064 | M | Confirmed modal/status surrounding text; allowed donation roles, multiple/non-pending confirmation, and cross-role transition matrix unresolved — ASM-AMB-09/10 (deferred trace in AC register). |
| FR-067 | M | Confirmed p6 Admin Home 3-card set; metric meaning and total-funding classification/calculation not asserted — ASM-AMB-02/03. |
| FR-068 | M | Confirmed “total user(Donors)” card exists; count meaning unresolved — ASM-AMB-03. |
| FR-069 | M | p6 total-funding card presence confirmed; p9 challenge/bonus overlap and mandatory-vs-challenge classification unresolved — ASM-AMB-02. |
| FR-079 | O | Permissive UI note (“nicer to look at” three-dot menu, p7); NOT an assignment Optional Task and not a mandatory pass/fail requirement; deferred trace in AC register. |
| FR-080 | O | Permissive note (“You can implement pagination”, p6); NOT an assignment Optional Task and not a Challenge requirement; deferred trace in AC register. |
| FR-083 | M | Confirmed block/unblock and promotions; demotion/Admin-block/self-block unresolved — ASM-AMB-05 (deferred trace in AC register). |
| FR-084, FR-124 | M | Content management mentioned but undefined — ASM-AMB-06; no testable behavior; deferred/undefined trace in AC register (AC-101 disposition). |
| FR-088, FR-089 | M | Confirmed §4.3 p7 page-specific Volunteer rules (view/filter + status update only, other actions on that page restricted); §2.1 create/manage conflict remains unresolved — ASM-AMB-01. |
| FR-090 | M | Volunteer §2.1 create/manage vs §4.3 restriction conflict unresolved — ASM-AMB-01. |
| FR-094 | M | Confirmed SSLCommerz/Stripe integration and Give Fund initiation; provider/currency/limits/confirmation details unresolved — ASM-AMB-16. |
| FR-095 | C | Challenge total-funds dashboard task confirmed as p9 wording; mandatory-vs-challenge/relationship with p6 card unresolved — ASM-AMB-02; explicit deferred trace in AC register, no invented pass/fail. |
| FR-100, FR-101 | M | Confirmed role/status authorization and public/private access split; JWT implementation/scoring also relates to Challenge FR-097/FR-099 and unresolved mechanics ASM-AMB-15/19. |
| FR-102 | M | JWT mechanics unresolved — ASM-AMB-15; deferred trace in AC register. |
| FR-108 | C | Confirmed chatbot knowledge/disclaimer scope; provider/access/route/persistence/limits unresolved — ASM-AMB-17. |
| FR-109 | C | Confirmed public Search page under Challenge heading; route unspecified — ASM-AMB-08. |
| FR-113 | C | Confirmed search page existence and post-search list; filter requirements, result fields, donor-role scope, and challenge scoring unresolved — ASM-AMB-14/19. |
| FR-121 | M | Confirmed Contact Us section/form presence; submission behavior/storage/recipient undefined — ASM-AMB-07. |
| FR-136 | M | Confirmed general Dashboard UI charts/graphs requirement; specific chart forms/scope unresolved — ASM-AMB-20. |
| DEL-017 | S/D | Guidance only (recommended regular commits/README updates and optional sample-data assistance); not a scored pass/fail requirement. |

---

## 5. Registration and login requirements

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-001 | The system shall provide a public registration page where a Guest can create an account. | M | §3.1 p2 |
| FR-002 | The registration form shall contain: email, name, avatar (upload through ImageBB), blood group selector, district select, upazila select, password, and confirm_password. | M | §3.1 p2–3 |
| FR-003 | The system shall require confirm_password to match password and reject mismatches with a safe validation error. | M | §3.1 p2–3 |
| FR-004 | Blood group shall be selected from exactly `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`. | M | §3.1 p2; §4.1 p4–5 |
| FR-005 | District and upazila shall be selectable from the provided district/upazila dataset (`bangladesh-geocode`); upazila must belong to the selected district. | M | §3.1 p2–3; Resources p11 |
| FR-006 | Avatar upload shall use ImageBB as required by the assignment; upload/key/timeout details are unresolved (ASM-AMB-13). | M | §3.1 p2; §1 p1 |
| FR-007 | A newly registered account shall receive the default non-privileged donor role (working code `DONOR`; exact wording/canonical enum unresolved — ASM-AMB-11) and status `ACTIVE`. | M | §3.1 p2–3 |
| FR-008 | Registration shall not allow the Guest to select a privileged role; the server shall assign only the default non-privileged donor role (working code `DONOR`; ASM-AMB-11). | M | §2.1 p2; §3.1 p2 |
| FR-009 | The system shall not enforce email verification. | M | §3.1 p2 |
| FR-010 | The system shall not enforce forgot/reset password in MVP. | M | §3.1 p2 |
| FR-011 | Social login shall not be required or implemented. | M | §3.1 p3 |
| FR-012 | The system shall provide a public login page where registered users log in with email and password. | M | §3.2 p3 |
| FR-013 | Invalid login credentials shall be rejected without creating an authenticated session/token. | M | §3.2 p3 |
| FR-014 | Users shall be able to navigate from the login page to registration and from registration to login. | M | §3.2 p3 |
| FR-015 | An authenticated user shall be able to log out, ending the authenticated session/token. | M | Tech Stack p12; §3.2 p3 |
| FR-016 | All three roles (`ADMIN`, `DONOR`, `VOLUNTEER`) shall authenticate through the same email/password login; login must not create a role solely from client input. | M | §2.1 p2; §3.2 p3 |

---

## 6. User profile requirements

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-017 | The system shall provide private route `/dashboard/profile` for every authenticated role (Admin, Donor, Volunteer). | M | §4 Profile Page p3 |
| FR-018 | The profile page shall display name, email, avatar, address (district, upazila), and blood group. | M | §4 Profile Page p3 |
| FR-019 | The profile form shall initially be non-editable and show an Edit button at the top. | M | §4 Profile Page p3 |
| FR-020 | Clicking Edit shall make profile fields editable and show a Save button. | M | §4 Profile Page p3 |
| FR-021 | Clicking Save shall persist valid updated data and return the form to its initial non-editable state with the Edit button shown. | M | §4 Profile Page p3 |
| FR-022 | Email shall not be editable even after Edit is clicked; server-side profile update shall reject email changes. | M | §4 Profile Page p3 |
| FR-023 | Profile updates shall apply the same field validation as registration for name, avatar, blood group, district, and upazila; email remains unchanged. | M | §4 Profile Page p3; §3.1 p2–3 |
| FR-024 | Profile avatar changes shall use ImageBB upload; related handling details remain ASM-AMB-13. | M | §3.1 p2; §4 p3 |

---

## 7. Donor dashboard requirements

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-025 | Private `/dashboard` for a Donor shall display a welcome message containing the logged-in user’s name. | M | §4.1 p3–4 |
| FR-026 | Below the welcome section, the Donor dashboard shall display the Donor’s maximum 3 recent donation requests that were requested by that Donor, in tabular format; if the Donor has no requests, this section shall be hidden. | M | §4.1 p4 |
| FR-027 | Each dashboard request row shall show: recipient name; recipient location (recipient district and upazila only); donation date; donation time; blood group; donation status. | M | §4.1 p4 |
| FR-028 | While a request’s donation status is `inprogress`, the row shall display donor information (donor name and donor email). | M | §4.1 p4 |
| FR-029 | Each request row shall provide Edit, Delete, and View buttons. | M | §4.1 p4 |
| FR-030 | Clicking Edit shall redirect the Donor to an edit page where the donation request can be edited and updated via an “Update Donation Request” button. | M | §4.1 p4 |
| FR-031 | Clicking Delete shall show a confirmation modal; confirming shall delete the donation request. Hard/soft delete semantics are unresolved (ASM-AMB-23). | M | §4.1 p4 |
| FR-032 | While status is `inprogress`, the Donor shall see Done and Cancel buttons; Done changes status to `done`, Cancel changes status to `canceled`; while status is `done` or `canceled`, both buttons shall be hidden. Exact role-transition matrix remains ASM-AMB-10. | M | §4.1 p4 |
| FR-033 | Below recent requests, the Donor shall see a “view my all request” button that redirects to `/dashboard/my-donation-requests`. | M | §4.1 p4 |
| FR-034 | `/dashboard/my-donation-requests` shall show all of the Donor’s own donation requests in the same tabular format/content as the recent-request table, with a filtering option for `pending`, `inprogress`, `done`, `canceled`. | M | §4.1 p4–5 |

---

## 8. Donation request creation, viewing, editing, deletion, filtering, and status transitions

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-035 | The system shall provide private route `/dashboard/create-donation-request` for creating a donation request; detailed §4.1 p4–5 Donor create/manage requirement is confirmed, while the p2 Donor-summary omission remains ASM-AMB-21 unresolved as a source inconsistency. | M | §4.1 p5; §2.1 p2 |
| FR-036 | The create form shall contain: requester name (read-only, logged-in user’s name); requester email (read-only, logged-in user’s email); recipient name; recipient district (select); recipient upazila (select); hospital name; full address line; blood group selector; donation date; donation time; request message. | M | §4.1 p5 |
| FR-037 | The create form shall not include a status input; submitting via the request button shall create the request with default status `pending`. | M | §4.1 p5 |
| FR-038 | A `BLOCKED` user shall not be able to create a donation request; only an `ACTIVE` user shall be able to create one. | M | §4.1 p5 |
| FR-039 | A Donor shall be able to manage only the Donor’s own donation requests; the Donor shall not edit or delete another user’s request through Donor dashboard actions. Detailed §4.1 create/manage scope is confirmed; ASM-AMB-21 summary wording remains unresolved, not discarded. | M | §4.1 p4; §4.2 p7; §2.1 p2 |
| FR-040 | A Donor shall be able to edit an own donation request on the edit page and submit via Update Donation Request; the PDF does not separately enumerate which fields are editable. | M | §4.1 p4 |
| FR-041 | A Donor shall be able to delete an own donation request only after a confirmation modal; delete semantics remain ASM-AMB-23. | M | §4.1 p4 |
| FR-042 | A Donor shall be able to open the private details page via View for an own request. | M | §4.1 p4; §7 p8 |
| FR-043 | Admin route `/dashboard/all-blood-donation-request` shall have the same features and content as the Donor “My Donation Requests Page”, and Admin shall be able to do anything a Donor can from that page for all users’ donation requests. | M | §4.2 p7 |
| FR-044 | Admin shall be able to manage all users’ donation requests (not only own requests); broader Admin capabilities beyond the My Donation Requests scope remain ASM-AMB-04/22 unresolved. | M | §2.1 p2; §4.2 p7 |
| FR-045 | Donation request statuses shall be exactly `pending`, `inprogress`, `done`, `canceled`; new requests default to `pending`. | M | §4.1 p4–5 |
| FR-046 | Confirming donation from the private details modal shall change status from `pending` to `inprogress`. | M | §7 p8 |
| FR-047 | A Donor shall be able to change an own request’s status from `inprogress` to `done` and from `inprogress` to `canceled` while `inprogress`; buttons hide after `done` or `canceled`. | M | §4.1 p4 |
| FR-048 | Admin shall have donor-equivalent status/action privileges from `/dashboard/all-blood-donation-request` for all requests; Volunteer shall update donation status only; exact role/transition permissions remain ASM-AMB-10 unresolved. | M | §4.2 p7; §4.3 p7; §4.1 p4 |
| FR-049 | After a request reaches `done` or `canceled`, the Done and Cancel buttons shall be hidden; the assignment does not specify any further transition or reopening behavior. | M | §4.1 p4 |
| FR-050 | `/dashboard/my-donation-requests` shall support pagination as a **Challenge requirement**; if pagination is not implemented, all data shall be shown in a single table. | C | §4.1 p5 |
| FR-051 | The My Donation Requests filter shall support `pending`, `inprogress`, `done`, `canceled` and display matching own requests only. | M | §4.1 p5 |
| FR-052 | Donation request creation/editing/deletion shall preserve the assignment fields, default status, ownership, and blocked-user restriction; no expiry or time-based automatic status transition is defined by the assignment. | M | §4.1 p4–5 |

---

## 9. Public pending donation request listing

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-053 | The system shall provide a public Blood Donation requests page showing only donation requests whose status is `pending`. | M | §6 p8 |
| FR-054 | The public listing may use card or tabular view and each item shall show: recipient name, location, blood group, date, time, and a View button. | M | §6 p8 |
| FR-055 | Clicking View shall navigate to the private donation request details page; if the user is not logged in, the system shall redirect the user to the login page. | M | §6 p8 |
| FR-056 | The public pending listing shall not expose donor name, donor email, or other donor contact information; only the assignment-listed fields are public. | M | §6 p8; §4.1 p4 |
| FR-057 | The route for the public Blood Donation requests page is not specified by the assignment and remains unresolved (ASM-AMB-08). | M | §6 p8 |

---

## 10. Private donation request details and donation confirmation modal

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-058 | The Blood Donation Request Details page shall be private; unauthenticated visitors shall be redirected to login. | M | §6 p8; §7 p8 |
| FR-059 | The details page shall display all information provided during creation of the donation request. | M | §7 p8 |
| FR-060 | The details page shall include a Donate button; clicking it shall open a modal containing a form and a Confirm button. | M | §7 p8 |
| FR-061 | The modal form shall contain donor name (read-only, logged-in user’s name) and donor email (read-only, logged-in user’s email). | M | §7 p8 |
| FR-062 | Clicking Confirm shall change the donation request status from `pending` to `inprogress`. | M | §7 p8 |
| FR-063 | The roles allowed to donate/confirm, whether multiple donors may respond to one request, and whether only `pending` requests accept confirmation are unresolved (ASM-AMB-09); no additional rule is invented. | M | §7 p8; §2.1 p2 |
| FR-064 | Which role transitions are permitted for status changes involving Donor, Admin, and Volunteer remains unresolved (ASM-AMB-10); detailed §4.3 Volunteer status-only rule is preserved without resolving §2.1 conflict (ASM-AMB-01). | M | §4.1 p4; §4.2 p7; §4.3 p7 |
| FR-065 | The route for the private details page is not specified by the assignment and remains unresolved (ASM-AMB-08). | M | §8 p8 |

---

## 11. Admin dashboard and statistics

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-066 | Private `/dashboard` for Admin shall display the same welcome section as the Donor Dashboard Home Page. | M | §4.2 p6 |
| FR-067 | Below the welcome section, Admin dashboard shall display the p6 set of 3 featured statistics cards; each card shall have a relevant icon, count number, and title: total user(Donors), total funding, total blood donation request. Card-set presence is confirmed; metric calculations and total-funding classification remain unresolved — ASM-AMB-02/03. | M | §4.2 p6 |
| FR-068 | “total user(Donors)” meaning (all users vs donors only) is unresolved (ASM-AMB-03); no calculation rule is invented. | M | §4.2 p6 |
| FR-069 | Total funding card/display: p6 Admin Home lists total funding as one of the 3 featured cards (confirmed card presence), while p9 states showing total funds on Admin and Volunteer dashboards is part of a challenging task; relationship/overlap and mandatory-vs-challenge/bonus status remain unresolved (ASM-AMB-02), and no calculation/placement rule is invented. | M | §4.2 p6; §8 p9 |
| FR-070 | Statistics card design is left to the team (“Design it on your own”); no specific visual design is mandated beyond icon, count number, and title. | M | §4.2 p6 |

---

## 12. User management, role changes, and block/unblock behavior

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-071 | The system shall provide private route `/dashboard/all-users` for Admin. | M | §4.2 p6 |
| FR-072 | All Users page shall show all users in tabular format with per-row fields: user avatar, user email, user name, user role, and user status. | M | §4.2 p6 |
| FR-073 | All Users page shall provide a filtering option for `ACTIVE` and `BLOCKED` user status. | M | §4.2 p6 |
| FR-074 | While a user status is `ACTIVE`, a Block button shall be available; clicking it shall set the user status to `BLOCKED`. | M | §4.2 p6 |
| FR-075 | While a user status is `BLOCKED`, an Unblock button shall be available; clicking it shall set the user status to `ACTIVE`. | M | §4.2 p6 |
| FR-076 | A Make Volunteer button shall be available to change a user from `DONOR` to `VOLUNTEER`. | M | §4.2 p6 |
| FR-077 | A Make Admin button shall be available to change a user from `DONOR` or `VOLUNTEER` to `ADMIN`. | M | §4.2 p6 |
| FR-078 | Initial Admin access shall be possible by editing a user role in the database; the assignment says “Make a user admin by editing from database”. | M | §2.1 p2 |
| FR-079 | Admin role may use a three-dot menu with dropdown for row actions; this is described as “nicer to look at” (permissive UI presentation note, p7; NOT an assignment Optional Task, Challenge, or mandatory pass/fail requirement — Status register). | O | §4.2 p7 |
| FR-080 | Pagination on All Users table may be implemented (“You can implement pagination”, p6); permissive note, NOT an assignment Optional Task or Challenge requirement and not a mandatory pass/fail requirement — Status register. | O | §4.2 p6 |
| FR-081 | All Users actions (block/unblock/make volunteer/make admin) shall be authorized server-side for Admin only; non-Admin attempts shall be denied. | M | §2.1 p2; §4.2 p6 |
| FR-082 | Role changes from non-Admin actors or client-supplied role claims shall not be accepted; registration always defaults to `DONOR`. | M | §3.1 p2; §4.2 p6 |
| FR-083 | Demotion, blocking Admin accounts, or blocking self is not specified by the assignment and remains unresolved (ASM-AMB-05). | M | §2.1 p2; §4.2 p6 |
| FR-084 | Content management is mentioned for Admin (p1, p2) but undefined; no capability is specified until clarified (ASM-AMB-06). | M | §1 p1; §2.1 p2 |

---

## 13. Volunteer dashboard and restricted permissions

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-085 | Private `/dashboard` for Volunteer shall be the same page as Admin Dashboard → Home Page. | M | §4.3 p7 |
| FR-086 | Private `/dashboard/all-blood-donation-request` for Volunteer shall use the same page as Admin Dashboard → All Blood Donation Request Page, subject to the restrictions below. | M | §4.3 p7 |
| FR-087 | Volunteer shall be able to see all blood donation requests with filtering functionality same as Admin. | M | §4.3 p7 |
| FR-088 | Volunteer shall be able to update donation status only. | M | §4.3 p7 |
| FR-089 | On the All Blood Donation Request page, Volunteer shall be restricted from all other actions per §4.3 p7 (confirmed page-specific behavior). Whether §2.1 p2 grants broader create/manage capability outside that page remains ASM-AMB-01 unresolved; this requirement does not resolve the conflict or deny §2.1. | M | §4.3 p7; §2.1 p2 |
| FR-090 | Volunteer permission to “create and manage donation requests” per §2.1 (p2) conflicts with §4.3 (p7) restrictions. The conflict is explicitly unresolved (ASM-AMB-01); this SRS neither grants nor denies create/manage based on either side. | M | §2.1 p2; §4.3 p7 |

---

## 14. Funding page and payment requirements

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-091 | The Funding page shall be private and accessible to authenticated users. | M | §8 p9 |
| FR-092 | The Funding page shall show all funds made by users in tabular form; each entry shall display the name of the user who gave the fund, fund amount, and funding date. | M | §8 p9 |
| FR-093 | At the top of the Funding page, a Give Fund button shall be provided. | M | §8 p9 |
| FR-094 | Clicking Give Fund shall allow users to give fund for the organization using SSLCommerz or Stripe payment integration. Provider choice, currency, limits, and confirmation mechanics remain unresolved (ASM-AMB-16). | M | §8 p9; Tech Stack p12 |
| FR-095 | Showing total funds on Admin and Volunteers dashboards is explicitly part of a challenging task. | C | §8 p9 |
| FR-096 | The route for the Funding page is not specified by the assignment and remains unresolved (ASM-AMB-08); funding visibility/role details remain ASM-AMB-16. | M | §8 p9 |

---

## 15. JWT private API verification and role-based authorization

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-097 | The system shall implement JWT token verification to protect private APIs. | C | §10 p10 |
| FR-098 | The authentication/authorization stack shall use Better Auth, MongoDB Adapter, and JWT with Role Based Authentication. | M | Tech Stack p12 |
| FR-099 | Private APIs shall reject requests without a valid verified JWT; unauthorized/missing/invalid token responses shall not expose private data. | C | §10 p10 |
| FR-100 | Role-based authorization shall enforce the roles `ADMIN`, `DONOR`, `VOLUNTEER` and account status `ACTIVE`/`BLOCKED`; frontend route protection is not a substitute for server-side verification. JWT-specific role/auth aspects also relate to Challenge FR-097/FR-099; mechanics remain ASM-AMB-15 unresolved. | M | §10 p10; Tech Stack p12; §2.1 p2; §3.1 p3 |
| FR-101 | Public surfaces (home, public pending requests, public search page, registration, login, public content) shall not require JWT; private dashboards/profile/request management/private details/funding/admin/volunteer APIs shall require JWT protection. This public/private split is confirmed; JWT challenge implementation/scoring aspects relate to FR-097/FR-099 and ASM-AMB-15/19. | M | §5–§10 p7–10; §10 p10 |
| FR-102 | JWT issuance with Better Auth, token transport/storage, expiration/refresh, claims, logout/revocation, and how role/blocked changes affect active tokens are unresolved (ASM-AMB-15); no mechanism is invented here. | M | §10 p10; Tech Stack p12 |

---

## 16. AI blood donation chatbot requirements and medical disclaimer

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-103 | The system shall provide an AI-powered blood donation chatbot. | C | §11 p10–11 |
| FR-104 | The chatbot shall allow users to ask questions and receive basic knowledge about blood donation, including donor eligibility, preparation, the donation process, and aftercare. | C | §11 p10–11 |
| FR-105 | Chatbot responses shall be relevant and easy to understand. | C | §11 p11 |
| FR-106 | The chatbot shall clarify that users should consult a healthcare professional for personal medical advice. | C | §11 p11 |
| FR-107 | The chatbot shall provide general blood-donation information only and shall not replace professional medical advice, diagnosis, or treatment. | C | §11 p11 |
| FR-108 | Chatbot AI provider/model/key, public vs authenticated access, placement/route, streaming, conversation persistence, privacy, and rate limits are unresolved (ASM-AMB-17); none is invented. | C | §11 p10–11 |

---

## 17. Public donor search challenge requirements

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-109 | The system shall provide a public Search page (route not specified — ASM-AMB-08). | C | §9 p10 |
| FR-110 | The search form shall contain a blood group selector (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`), district select, upazila select, and a Search button. | C | §9 p10 |
| FR-111 | By default, the search page shall not show any donor data. | C | §9 p10 |
| FR-112 | After filling the search form and clicking Search, a donor list shall be shown below based on the search. | C | §9 p10 |
| FR-113 | Whether all three filters are required or optional, the result fields, donor-role search scope, and whether Search is mandatory for 100% or bonus are unresolved (ASM-AMB-14, ASM-AMB-19); no answer is invented. | C | §9 p10; Challenges heading p10 |

---

## 18. Home page, navigation, contact form, and content management scope

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-114 | The system shall provide a public Home Page at route `/`. | M | §5 p7 |
| FR-115 | Before login, the Home navbar shall have a logo, donation requests link, and login link. | M | §5 p8 |
| FR-116 | After login, the Home navbar shall have a logo, donation requests link, funding links, and a user avatar with dropdown containing dashboard and logout. | M | §5 p8 |
| FR-117 | The Home banner shall have a heading with a “Join as a donor” button and a “Search Donors” button. | M | §5 p8 |
| FR-118 | Clicking “Join as a donor” shall redirect to the registration page; clicking “Search Donors” shall redirect to the search page. | M | §5 p8 |
| FR-119 | The Home page shall include a Featured section created from the team’s own relevant thinking; no specific content is mandated. | M | §5 p8 |
| FR-120 | The Home page shall include a Contact Us section with a contact form and a contact number. | M | §5 p8 |
| FR-121 | Contact form submission behavior, storage, and recipient are not specified by the assignment (ASM-AMB-07); no behavior is invented. | M | §5 p8 |
| FR-122 | The Home page shall include a footer relevant to the website theme and containing useful links. | M | §5 p8 |
| FR-123 | The system shall use the new X logo instead of the old Twitter bird to match the latest rebrand. | M | UI Design p9 |
| FR-124 | Content management is mentioned in the assignment Objective/Admin role but is undefined (ASM-AMB-06); no content entities or capabilities are specified, and no pass/fail behavior is invented (deferred/undefined trace in AC register). | M | §1 p1; §2.1 p2 |
| FR-125 | Routes for the public pending request page, private details page, search page, funding page, and chatbot are unspecified by the assignment (ASM-AMB-08); no routes are invented (deferred trace in AC register). | M | §5–§11 p7–11 |

---

## 19. UI, responsive behavior, accessibility, and dashboard requirements

| ID | Requirement | Class | Source |
|---|---|---|---|
| FR-126 | All dashboard layouts shall have a sidebar (not a navbar on top) and shall be fully responsive. | M | §4 p3 |
| FR-127 | UI design shall be unique and not similar to projects done before or examples in modules/conceptual sessions. | M | §1 p1; UI p9 |
| FR-128 | Main heading style (font, size, color) shall be consistent across all sections. | M | UI p9 |
| FR-129 | Paragraph spacing shall be balanced and text easily readable. | M | UI p9 |
| FR-130 | Image sizes and spacing shall be uniform. | M | UI p9 |
| FR-131 | Buttons shall use the same style as on the Home page. | M | UI p9 |
| FR-132 | Spacing and alignment shall be proper. | M | UI p9 |
| FR-133 | Navbar heading/logo shall have the same style and size as on the Home page. | M | UI p9 |
| FR-134 | Grid layout shall use equal image sizes, and all cards shall have equal height and width. | M | UI p9 |
| FR-135 | The website shall be responsive for mobile, tablet, and desktop views. | M | UI p9 |
| FR-136 | Dashboard UI shall include responsive design for mobile and tablet screens, consistent color theme, full-width dashboard, charts and graphs for quick data visualization, and a user profile section. Chart scope ambiguity remains ASM-AMB-20. | M | Dashboard UI p10 |
| FR-137 | The design shall encourage recruiters, use eye-pleasing color contrast, proper alignment/spacing, and not express “gobindo” design. | M | §1 p1 |

---

## 20. Deployment, environment variables, security, and delivery requirements

### 20.1 Delivery and deployment requirements

| ID | Requirement | Class | Source |
|---|---|---|---|
| DEL-001 | The client side shall include at least 20 meaningful commits with descriptive messages. | S/D | §1 p1 |
| DEL-002 | The server side shall include at least 12 meaningful commits with descriptive messages. | S/D | §1 p1 |
| DEL-003 | A README file shall include project name, purpose, live URL, key features, and npm packages used. | S/D | §1 p1 |
| DEL-004 | Frontend configuration keys shall be secured using environment variables. | S/D | §1 p1 |
| DEL-005 | MongoDB credentials shall be secured using environment variables. | S/D | §1 p1 |
| DEL-006 | The production server shall work without CORS, 404, or 504 errors. | S/D | Deployment p2 |
| DEL-007 | The live link shall work without errors on landing. | S/D | Deployment p2 |
| DEL-008 | The page shall not throw errors when reloading any route. | S/D | Deployment p2 |
| DEL-009 | A logged-in user shall not be redirected to login when reloading any private route. | S/D | Deployment p2 |
| DEL-010 | Submission shall include Admin email and Admin password. | S/D | What to Submit p12 |
| DEL-011 | Submission shall include the front-end live site link. | S/D | What to Submit p12 |
| DEL-012 | Submission shall include client-side GitHub repository link. | S/D | What to Submit p12 |
| DEL-013 | Submission shall include server-side GitHub repository link. | S/D | What to Submit p12 |
| DEL-014 | Project shall not be similar to any module, conceptual, or assignment project; similarity yields 0 and may forfeit rewards. | S/D | §1 p1 |
| DEL-015 | Project shall be deployed successfully; failing deployment yields 0 and may forfeit rewards. | S/D | Deployment p2 |
| DEL-016 | The implemented stack shall conform to assignment tech stack constraints: Next.js App Router; Hero UI/Daisy UI/ShadCN UI; TypeScript/JavaScript; Better Auth; MongoDB Adapter; JWT with Role Based Authentication; Express; MongoDB; modular pattern; Stripe/SSLCommerz (recommended). | S/D | Tech Stack p12 |
| DEL-017 | Guidelines recommend committing/updating README regularly and using ChatGPT for initial sample data; these are non-mandatory process guidance, not scored product features (Status register). | S/D | Guidelines p11–12 |

### 20.2 Environment variable security requirement

- Frontend configuration keys and MongoDB credentials shall never be committed in source; they shall be supplied through environment variables (p1).
- Payment, AI chatbot, JWT, and ImageBB credentials must follow the same secret-handling principle; exact variable names are architecture-stage decisions.
- Secrets shall not be shown in client bundles, logs, error messages, or documentation values.

### 20.3 Tech stack constraints (assignment p12)

- Frontend: Next.js (App Router); Hero UI/Daisy UI/ShadCN UI; TypeScript/JavaScript.
- Authentication & Authorization: Better Auth; MongoDB Adapter; JWT with Role Based Authentication.
- Backend: Express JS; MongoDB; TypeScript/JavaScript; modular pattern.
- Payment Method: Stripe/SSLCommerz (recommended; provider unresolved ASM-AMB-16).

### 20.4 Optional tasks

| ID | Optional requirement | Class | Source |
|---|---|---|---|
| OPT-001 | Add animation on the website using framer motion or AOS. | O | Optional Tasks p11 |
| OPT-002 | Download search results as PDF from the Search page. | O | Optional Tasks p11 |
| OPT-003 | Implement daily, weekly, and monthly donation request chart on Admin dashboard home page. | O | Optional Tasks p11 |

Assignment Optional tasks are classified `O` and are explicitly optional; they shall not be treated as mandatory requirements. This assignment-level Optional Task classification is distinct from the permissive UI notes FR-079/FR-080 (also Class `O`, labelled separately in the Status register as non-assignment permissive notes).

---

## 21. Non-functional requirements

Numeric targets labeled **initial engineering targets** are project quality thresholds, not assignment-mandated SLAs.

| ID | Requirement and verification | Type / source |
|---|---|---|
| NFR-001 | **Authorization enforcement.** Every non-public capability shall enforce the role/status/ownership rules in §3.3; automated authorization tests cover Guest/Donor/Volunteer/Admin and unresolved cells remain unimplemented until clarified. | Security; PRD §8/§13 |
| NFR-002 | **Credential protection.** Passwords and secrets shall never be stored or logged in plain text; authentication uses Better Auth with MongoDB Adapter per tech stack. Verification: security review and tests. | Security; Tech Stack p12 |
| NFR-003 | **JWT verification.** Every private API shall verify the JWT; missing, invalid, or unauthorized tokens shall not expose private data. Verification: API tests across private endpoints. | Security; §10 p10 |
| NFR-004 | **Server-side authority.** Client-supplied role, status, owner, or permission claims shall be ignored/rejected; persisted server-side role/status decide. Verification: tampering tests. | Security; §2.1 p2; §3.1 p3 |
| NFR-005 | **Public/private separation.** Public pending listing exposes only assignment-listed request fields; donor email/contact is not public. Private details require login/JWT. Verification: content and access tests. | Privacy; §6 p8; §7 p8 |
| NFR-006 | **Transport security (project engineering target).** Production traffic should use HTTPS. This is a project security target; the assignment Deployment Guideline (p2) requires error-free production deployment but does not explicitly mandate HTTPS. Verification: deployment configuration and HTTP denial test. | Security; project target (not assignment-mandated; Deployment p2 does not specify HTTPS) |
| NFR-007 | **Secret management.** Frontend config keys and MongoDB credentials shall come from environment variables; no secrets in repository, client bundle, or logs. Verification: config/secret scan and code review. | Security; §1 p1 |
| NFR-008 | **Input validation and safe errors (project engineering target).** Invalid inputs shall be rejected with safe user-facing messages that do not expose stack traces, secrets, or other users’ data. Verification: validation/error-path tests. | Security; project target (general secure-error practice, not an explicit assignment citation) |
| NFR-009 | **Deployment reliability.** Production smoke tests shall verify: live landing without errors; no CORS/404/504; no route-reload errors; logged-in private-route reload preserves authentication and does not redirect to login. Verification: deployment test checklist. | Reliability; Deployment p1–2 |
| NFR-010 | **Responsive UI.** Core public pages and dashboards shall be usable and visually consistent on mobile, tablet, and desktop viewports; sidebar dashboard responsive. Verification: viewport testing (for example 360px, 768px, 1280px as initial test widths). | Usability; UI p9; Dashboard UI p10 |
| NFR-011 | **Visual quality and accessibility (initial engineering target).** Text contrast, readability, focus visibility, and form labels should meet WCAG 2.1 AA intent; verification via automated checks and manual review. This is a project accessibility quality target informed by assignment contrast/readability requirements; WCAG 2.1 AA certification is not assignment-mandated. | Usability; project target (assignment §1 p1/UI p9 contrast/readability only; WCAG not cited by assignment) |
| NFR-012 | **Data integrity.** Donation request status changes shall only follow the assignment-supported transitions and confirmed surrounding rules; unresolved role/transition combinations remain ASM-AMB-10. Profile email shall remain immutable; concurrent/unauthorized updates shall not create invalid states. Verification: state/ownership tests. | Reliability; §4.1 p4; §7 p8 |
| NFR-013 | **Performance (initial engineering target).** Core read/write requests should target p95 server response below 500 ms reads and 1 second writes under a staging-like test with up to 10,000 profiles/5,000 requests and 100 concurrent users; these are project engineering targets, not assignment SLAs or requirements cited by the PDF. Verification: load-test report. | Performance; project target (not assignment-mandated) |
| NFR-014 | **Service availability (initial engineering target).** Monthly availability target 99% excluding announced maintenance, measured by external checks; not a contractual SLA or assignment-mandated target. | Reliability; project target (not assignment-mandated) |
| NFR-015 | **Data minimization and privacy.** Only assignment-required fields are collected; no clinical diagnoses or medical records are stored; public pages do not expose donor email/contact; funding page shows only required name/amount/date fields. Verification: field inventory and privacy tests. | Privacy; §3.1 p2–3; §8 p9 |
| NFR-016 | **Chatbot safety.** Chatbot responses include the healthcare-professional disclaimer; no clinical diagnosis/treatment is provided; provider failure shall produce a safe error without exposing secrets. Verification: content/error tests. | Safety; §11 p11 |
| NFR-017 | **Payment security.** Payment integration uses environment-variable secrets and a reputable provider (SSLCommerz/Stripe); no secret keys exposed to unauthorized parties or logs. Provider mechanics remain ASM-AMB-16. Verification: security review; sandbox integration tests after provider selection. | Security; §8 p9; §1 p1 |
| NFR-018 | **Modular maintainability.** Backend shall follow the assignment’s modular pattern and TypeScript/JavaScript; frontend uses Next.js App Router and an allowed UI library. Verification: architecture review. | Maintainability; Tech Stack p12 |
| NFR-019 | **Originality and design consistency.** UI/design shall be unique, consistent, recruiter-friendly, with proper alignment/spacing/contrast; verification via design review checklist. | Quality; §1 p1; UI p9 |
| NFR-020 | **Ambiguity safety.** Any unresolved ASM-AMB item shall not be implemented as a silent assumption; verification: traceability review before implementation. | Governance; PRD §17 |

---

## 22. External dependencies and integration requirements

| ID | Dependency / integration | Requirement | Source |
|---|---|---|---|
| DEP-001 | District/upazila data | District and upazila selectors shall use data from `https://github.com/nuhil/bangladesh-geocode` (or provided dataset matching it). | §3.1 p2–3; Resources p11 |
| DEP-002 | ImageBB | Avatar uploads shall use ImageBB; API key/upload mechanics unresolved ASM-AMB-13. | §3.1 p2; §1 p1 |
| DEP-003 | Payment provider | One of SSLCommerz or Stripe shall be integrated; provider selection/currency/credentials mechanics unresolved ASM-AMB-16. | §8 p9; Tech Stack p12 |
| DEP-004 | AI provider | Chatbot requires an AI provider; provider/model/API key unresolved ASM-AMB-17. | §11 p10–11 |
| DEP-005 | Better Auth + MongoDB Adapter + JWT | Authentication/authorization stack per Tech Stack p12; JWT token mechanics unresolved ASM-AMB-15. | Tech Stack p12; §10 p10 |
| DEP-006 | Deployment/hosting | Live site and server hosting required; provider/hosting choice belongs to architecture and deployment planning. | Deployment p1–2; What to Submit p12 |
| DEP-007 | GitHub repositories | Separate client-side and server-side GitHub repository links required for submission. | What to Submit p12 |
| DEP-008 | Stakeholder clarifications | ASM-AMB-01…23 must be clarified before locking affected behavior/acceptance criteria. | PRD §17 |

---

## 23. Error handling and exceptional scenarios

| ID | Scenario | Required handling |
|---|---|---|
| EX-001 | Registration missing required fields, invalid blood group/district/upazila, or password/confirm mismatch. | Reject with safe validation error; do not create account. |
| EX-002 | Guest attempts to access a private page (dashboard/profile/request management/details/funding/admin/volunteer) or private API. | Redirect to login for pages; reject private API without JWT/authentication; no private data exposed. |
| EX-003 | `BLOCKED` user attempts to create a donation request. | Deny creation; only `ACTIVE` users may create (p5). |
| EX-004 | Non-Admin attempts user management (block/unblock/make volunteer/make admin) or server receives client-supplied privileged role. | Deny unauthorized action; role changes only via Admin/DB process. |
| EX-005 | Donor attempts to edit/delete/view another user’s request through Donor actions. | Deny; Donor manages own requests only (p4/p7); Admin manages all. |
| EX-006 | Admin attempts Block on a `BLOCKED` user or Unblock on an `ACTIVE` user. | Action is only offered for matching status (p6); invalid state request rejected/no-op with safe message. |
| EX-007 | Admin attempts to block/demote another Admin or self, or demote Volunteer/Admin. | Unresolved ASM-AMB-05; do not invent; requires clarification. |
| EX-008 | Profile edit attempt changes email. | Reject email change; email is immutable (p3). |
| EX-009 | User attempts to confirm donation on non-`pending` request or duplicate/multiple donor confirmation. | Behavior unresolved ASM-AMB-09; must not be implemented as an invented rule. |
| EX-010 | Volunteer attempts create/edit/delete actions or other request management beyond status update. | §4.3 restricts all other action, but §2.1 conflict unresolved ASM-AMB-01; do not silently choose; use clarified decision. |
| EX-011 | Public search page loaded before search. | Show no donor data (p10). No matching results after search → empty result list (no invented fields). |
| EX-012 | Missing/invalid/expired JWT on private API. | Reject request without exposing private data; token mechanics unresolved ASM-AMB-15. |
| EX-013 | Payment provider failure/cancellation/return handling. | Not specified by assignment; must not expose secrets; provider-specific behavior remains ASM-AMB-16 and architecture work. |
| EX-014 | Chatbot provider/AI failure or prompt abuse. | Return safe error/fallback without secrets; preserve healthcare-professional disclaimer; rate/logging/privacy details unresolved ASM-AMB-17. |
| EX-015 | `BLOCKED` user attempts login or other actions besides request creation. | Only cannot create request is explicit (p5); other behavior unresolved ASM-AMB-18; do not invent. |
| EX-016 | Unauthenticated visitor clicks View on a public pending request. | Redirect to login page before showing private details (p8). |
| EX-017 | Admin/Donor access to Funding page while unauthenticated. | Funding page is private (p9); require authentication. |
| EX-018 | Contact form submitted / content management requested. | Behavior undefined ASM-AMB-07 / ASM-AMB-06; no unsupported workflow invented. |
| EX-019 | Concurrent status updates or conflicting edit/delete actions. | Must not produce invalid statuses or unauthorized changes; server-side integrity rules apply; specific concurrency behavior not specified by assignment. |
| EX-020 | Route reload on private route by logged-in user. | Must not throw error and must not redirect to login (p2). |

---

## 24. Constraints, assumptions, dependencies, and unresolved ambiguities

### 24.1 Constraints

| ID | Constraint | Source |
|---|---|---|
| CON-001 | Only roles `ADMIN`, `DONOR`, `VOLUNTEER` exist; no other role. | §2.1 p2; PRD §7 |
| CON-002 | New registrations default to `DONOR` and `ACTIVE`; account statuses are `ACTIVE`/`BLOCKED`. | §3.1 p2–3 |
| CON-003 | Email verification and forgot/reset password are not enforced in MVP; social login not required. | §3.1 p2–3 |
| CON-004 | Donation request statuses are exactly `pending`, `inprogress`, `done`, `canceled`; default `pending`. | §4.1 p4–5 |
| CON-005 | Blocked users cannot create donation requests. | §4.1 p5 |
| CON-006 | Profile email is immutable. | §4 p3 |
| CON-007 | Private APIs require JWT verification; role-based JWT auth is required. | §10 p10; Tech Stack p12 |
| CON-008 | Assignment ambiguities ASM-AMB-01…23 are not silently resolved. | PRD §17 |
| CON-009 | Optional tasks are optional; challenge requirements are not optional tasks but their scoring remains ASM-AMB-19 unresolved. | p5, p9, p10–11 |
| CON-010 | Only assignment-required fields/features are mandatory; content management/contact behavior/routes unspecified cannot be invented. | p1–2, p8–11 |
| CON-011 | Public pending listing must not expose donor contact/email. | §6 p8 |
| CON-012 | No automatic clinical diagnosis/treatment; chatbot provides general information and healthcare-professional disclaimer. | §11 p11 |

### 24.2 Assumptions and dependencies

- Users have valid email/password; email is the login identifier.
- The `bangladesh-geocode` dataset (DEP-001) will be available for district/upazila data.
- ImageBB (DEP-002), payment provider (DEP-003), AI provider (DEP-004), and JWT/Better Auth integration (DEP-005) are external/technical dependencies to be detailed in architecture.
- Deployment/GitHub/submission environments (DEP-006/007) will be provided before submission.
- Assignment text is in English; no localization requirement is stated.

### 24.3 Unresolved assignment ambiguities (preserved unresolved)

Confirmed surrounding requirements may be implemented/tested; the unresolved aspect in each row is not chosen or invented.

| ID | Confirmed boundary vs unresolved aspect (see PRD §17 for full detail) | PDF page(s) |
|---|---|---|
| ASM-AMB-01 | Confirmed §4.3 p7 page-specific Volunteer view/filter + status-only rule (other actions on that page restricted); unresolved §2.1 create/manage conflict/broader scope — no choice made. | p2, p7 |
| ASM-AMB-02 | Confirmed p6 Admin Home lists total-funding card and p9 Funding Page exists; unresolved relationship/classification with p9 challenge/bonus total-funds dashboard task and metric calculation. | p6, p9 |
| ASM-AMB-03 | Confirmed p6 card titled “total user(Donors)” exists; unresolved all-users vs donors-only calculation. | p6 |
| ASM-AMB-04 | Confirmed p7 Admin donor-equivalent actions from My Donation Requests page for all requests; unresolved broader “all features” / donate/respond/create elsewhere. | p2, p7 |
| ASM-AMB-05 | Confirmed p2 database-edit Admin and p6 All Users promotion buttons; unresolved relationship, demotion/Admin/self-block rules. | p2, p6 |
| ASM-AMB-06 | Confirmed content management is mentioned p1/p2; unresolved/undefined behavior, entities, permissions (deferred trace; no testable pass/fail). | p1, p2 |
| ASM-AMB-07 | Confirmed p8 Contact Us form + contact number exist; unresolved submission/storage/recipient/reply. | p8 |
| ASM-AMB-08 | Confirmed explicit routes in PDF; unresolved routes for public pending page, private details, funding, search, chatbot. | p5, p8–11 |
| ASM-AMB-09 | Confirmed p8 donate modal fields and pending→inprogress confirm; unresolved allowed roles, single/multiple donors, non-pending confirmation. | p7–8 |
| ASM-AMB-10 | Confirmed p4 donor done/cancel, p7 Volunteer status-only page rule, p8 confirm transition; unresolved complete cross-role transition/permission matrix. | p4, p7, p8 |
| ASM-AMB-11 | Confirmed p2 default is non-privileged donor/user and working code `DONOR` is used; unresolved exact wording and canonical role enum/label. | p2 |
| ASM-AMB-12 | Confirmed p3 every user profile displays listed fields; unresolved promoted/DB-created account field source/provisioning. | p2, p3 |
| ASM-AMB-13 | Confirmed ImageBB integration and env-var frontend keys; unresolved key placement/upload side/size/type/error/retry details. | p1–2 |
| ASM-AMB-14 | Confirmed p10 search form fields, no default donor data, list after Search; unresolved filter required/optional, result fields, donor-role scope. | p10 |
| ASM-AMB-15 | Confirmed JWT protects private APIs and role-based JWT auth required; unresolved Better Auth issuance, storage/transport, expiry/refresh, claims, revocation, freshness. | p10, p12 |
| ASM-AMB-16 | Confirmed private Funding list + Give Fund with SSLCommerz/Stripe; unresolved provider choice, currency/limits, visibility, confirmation/return/webhook. | p9, p12 |
| ASM-AMB-17 | Confirmed chatbot basic knowledge + healthcare-professional disclaimer; unresolved provider/model/key, access scope, route, persistence, limits. | p10–11 |
| ASM-AMB-18 | Confirmed `BLOCKED` exists and cannot create donation requests; unresolved login/view/respond/donate/funding/session behavior. | p3, p5 |
| ASM-AMB-19 | Confirmed challenge/optional headings and listed items; unresolved whether challenges are required for 100% or bonus scoring. | p5, p9, p10–11 |
| ASM-AMB-20 | Confirmed general p10 Dashboard UI charts/graphs and p11 OPT-003 specific optional chart; unresolved required chart scope/forms; no specific chart mandatory. | p10–11 |
| ASM-AMB-21 | Confirmed detailed §4.1 donor create/manage own requests; unresolved p2 role-summary omission/source inconsistency. | p2, p3–5 |
| ASM-AMB-22 | Confirmed p7 Admin page-specific capabilities and p6 user/role management; unresolved broader Admin “all features” scope. | p2, p7 |
| ASM-AMB-23 | Confirmed delete confirmation and deletion; unresolved hard/soft delete, retention, related-data effect. | p4–5 |

---

## 25. Requirement traceability to PRD sections and official PDF pages

| Assignment section / heading | PDF page(s) | PRD § | SRS requirement IDs |
|---|---|---|---|
| §1 Objective; 100% mark conditions; originality | p1 | §1, §3, §14, §15 | BUS-001–BUS-012, DEL-001–DEL-015, NFR-019 |
| Deployment Guideline | p1–2 | §14.3 | DEL-006–DEL-009, DEL-015, NFR-009, EX-020 |
| §2 Roles; §2.1 Role Management | p2 | §4, §7.1, §8 | ROLE-001–ROLE-003, PERM-001–PERM-021, FR-007–FR-008, FR-076–FR-084 |
| §3.1 Registration | p2–3 | §4.2, §7.1, §9.1 | FR-001–FR-011, NFR-002, NFR-007 |
| §3.2 Login | p3 | §7.1, §9.1, §13 | FR-012–FR-016, FR-098–FR-101 |
| §4 Dashboard; Profile Page | p3 | §7.1, §10.5 | FR-017–FR-024, FR-126 |
| §4.1 Donor Dashboard — Home; My Donation Requests; Create | p3–5 | §7.2, §10.1, §10.6 | FR-025–FR-052, FR-050 [C], FR-053–FR-057 |
| §4.2 Admin Dashboard — Home; All Users; All Requests | p5–7 | §7.6, §10.6 | FR-066–FR-084, PERM-014–PERM-016 |
| §4.3 Volunteer Dashboard | p7 | §4.4, §7.2, §9.6 | FR-085–FR-090 (ASM-AMB-01 unresolved) |
| §5 Home Page(public) | p7–8 | §7.3, §10.2 | FR-114–FR-125, FR-123 (X logo) |
| §6 Blood Donation requests(public) | p8 | §7.3, §10.3 | FR-053–FR-057, FR-058, EX-016 |
| §7 Blood Donation Request Details Page(private) | p8 | §7.2, §10.4 | FR-058–FR-065, FR-047–FR-049, FR-097–FR-101 |
| §8 Funding Page(private) | p9 | §7.4, §11 | FR-091–FR-096, FR-095 [C], NFR-017 |
| UI Design Requirements | p9 | §10.7 | FR-127–FR-135, FR-137, NFR-010–NFR-011, NFR-019 |
| Dashboard UI Requirements | p10 | §10.6 | FR-126, FR-136, NFR-010, ASM-AMB-20 |
| Resources (bangladesh-geocode; design links) | p10–11 | §7.1, §16 | DEP-001, FR-005 |
| Challenges Requirements; §9 Search page(public) | p10 | §7.3, §15.2 | FR-109–FR-113 [C], ASM-AMB-14/19 |
| §10 JWT | p10 | §7.5, §13, §15.2 | FR-097, FR-099–FR-102 [C], NFR-003, ASM-AMB-15 |
| §11 AI-Powered Blood Donation Chatbot | p10–11 | §7.4, §12 | FR-103–FR-108 [C], NFR-016, ASM-AMB-17 |
| Optional Tasks | p11 | §15.3 | OPT-001–OPT-003 [O] |
| Guidelines | p11–12 | §14.1, §16.1 | DEL-017 |
| Tech Stack | p12 | §14.6 | DEL-016, FR-098, NFR-002, NFR-018 |
| What to Submit | p12 | §14.4, §14.7 | DEL-010–DEL-013 |

### 25.1 Coverage rules

1. Every requirement ID in this SRS is unique and traceable to PRD v2.1 and the assignment PDF page/section.
2. Class values are strictly `M`, `C`, `O`, or `S/D`. Challenge requirements are tagged `C` (FR-050, FR-095, FR-097, FR-099, FR-103–FR-108, FR-109–FR-113) with pages; assignment Optional Tasks are `OPT-001`–`OPT-003` (and permissive UI notes FR-079/FR-080 are `O` with a distinct Status label, not assignment Optional Tasks); mandatory/submission requirements are `M`/`S/D`. Unresolved/permissive status is tracked separately in the Status register and §24.3.
3. All 23 ambiguities `ASM-AMB-01` through `ASM-AMB-23` are preserved in §24.3 and also appear in `BUSINESS_RULES.md`, `USE_CASES.md`, and `ACCEPTANCE_CRITERIA.md`; none is resolved.
4. The five Stage 1 requirements documents (`PRD.md`, `SRS.md`, `BUSINESS_RULES.md`, `USE_CASES.md`, `ACCEPTANCE_CRITERIA.md`) are coordinated at v2.1 for Stage 1.4 consistency remediation, pending final audit acceptance. Stage 2 architecture/ADRs are outside this baseline and were not modified.
