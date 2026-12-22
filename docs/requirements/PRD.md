# Product Requirements Document — Blood Donation Management System

| Field | Value |
|---|---|
| Document ID | BDMS-PRD |
| Version | 2.1 |
| Status | Assignment-aligned baseline — pending final audit acceptance |
| Date | 2026-12-22 |
| Scope | Product scope and requirements only. No architecture, database schema, API contract, or implementation code. |
| Source of truth | `docs/assignment/Assignment-10_CAT_0002.pdf` (official Assignment-10_CAT_0002, 12 PDF pages, verified) |
| Related documents | Aligned Stage 1 baselines v2.1: `docs/requirements/SRS.md`, `docs/requirements/USE_CASES.md`, `docs/requirements/ACCEPTANCE_CRITERIA.md`, `docs/domain/BUSINESS_RULES.md` |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-22 | Initial Stage 1 product baseline (earlier product model). Superseded where it conflicts with the official assignment. |
| 2.0 | 2026-12-22 | Assignment-aligned PRD revision based on verified `Assignment-10_CAT_0002.pdf` (PDF pages 1–12). Re-baselines roles, registration, profile, dashboards, request lifecycle, public pages, funding, JWT, chatbot, UI, delivery, and unresolved assignment ambiguities. Prepared in the separate PRD revision stage. |
| 2.1 | 2026-12-22 | Stage 1.4 requirements consistency remediation (coordinated five-document v2.1 baseline): reconciled document control and related-document references, clarified confirmed-vs-unresolved boundaries for ASM-AMB-01…23, updated success criteria/links, and removed stale downstream-alignment statements. Pending final audit acceptance. |

---

## 1. Document control, purpose, scope, and source notes

### 1.1 Purpose

This document defines the product scope, users, capabilities, rules, delivery requirements, and open questions for the Blood Donation Application required by **Programming Hero Assignment-10_CAT_0002**.

This PRD defines **what** the product must do. Detailed behavior requirements, use cases, acceptance criteria, and domain rules are maintained in the aligned Stage 1 requirements documents listed in the header (v2.1, pending final audit acceptance). Architecture and other Stage 2 artifacts are outside this Stage 1 baseline.

### 1.2 Scope and source rules

- The official PDF **`docs/assignment/Assignment-10_CAT_0002.pdf`** is the single authoritative source. All page references in this PRD are verified PDF page numbers (1–12).
- Requirements are classified as **Mandatory**, **Challenge**, **Optional**, or **Submission/delivery** based on the PDF headings and wording.
- Ambiguous or contradictory statements are preserved in §17 and are not silently resolved.
- Product scope only: database schemas, API contracts, code, infrastructure details, and implementation choices are outside this document.
- The earlier product model is not retained where it conflicts with the assignment. Requirements not stated in the assignment are not added as mandatory features.

### 1.3 Source notes: PDF formatting artifacts

The official PDF contains minor typos/copy-paste artifacts. They are recorded here as **source notes**, not product requirements:

| PDF page | Artifact | Treatment |
|---|---|---|
| p1 | Parenthetical “( No mark will contain)” after “100% mark” is unclear wording. | Treated as an editorial artifact; the listed “Ensure the Following things” items remain mandatory submission/delivery requirements. |
| p2 | “use(donor)” and p3 “donner” typos. | Read as “donor”. |
| p4 | “cancled” appears in the transition sentence while the status list uses “canceled”. | Canonical status spelling is **`canceled`**. |
| p6 | “total funding” note refers to a “bonus section” for donating money; p9 places Funding Page in the main numbered sections and calls showing total funds on dashboards a challenge task. | Preserve as ambiguity **ASM-AMB-02 / ASM-AMB-16**; do not decide which label governs. |
| p11 | Optional Tasks/Guidelines copy-paste text refers to a “Polling and Survey application”. | Non-substantive artifact; ignore for Blood Donation requirements. |

---

## 2. Problem statement and product context

Blood donation coordination often depends on fragmented personal networks, social posts, and phone calls. People needing blood need a simple way to publish a donation request, disclose the recipient location and required blood group, and connect with a donor willing to donate. Donors need a simple way to create and manage their own requests, respond to requests, and keep their profile current. Volunteers and Administrators need role-appropriate visibility and management tools, and the public needs an accessible home page and pending-request listing.

The Blood Donation Application provides a role-based platform with:

- Public home, public pending donation-request listing, public donor search (Challenge), and chatbot access (access scope unresolved per ASM-AMB-17).
- Registered Donor accounts that create and manage their own donation requests and respond to requests.
- Volunteer accounts that follow the detailed Volunteer requirements in assignment §4.3 (see unresolved conflict with §2.1).
- Administrator accounts that manage users, roles, account status, donation requests, dashboard statistics, and other assignment-required capabilities.
- Funding via SSLCommerz or Stripe integration, JWT protection for private APIs, and an AI-powered blood-donation information chatbot.

No existing data migration is required. All accounts, requests, funding records, and related data are created through the product.

---

## 3. Objectives and success criteria

### 3.1 Product objectives

| ID | Objective | Assignment reference |
|---|---|---|
| OBJ-001 | Provide public discovery of blood donation needs and donors through the home page, pending-request listing, and search page. | §5 p7–8; §6 p8; §9 p10 |
| OBJ-002 | Let users register with the required identity, avatar, blood group, district/upazila, and password fields, defaulting to the Donor role and active status. | §3.1 p2–3 |
| OBJ-003 | Let Donors create, view, update, and delete their own donation requests and track request statuses. | §4.1 p3–5 |
| OBJ-004 | Let registered users confirm donations on private request details, moving requests from `pending` to `inprogress`, and let Donors complete or cancel their own in-progress requests. | §4.1 p4; §7 p8 |
| OBJ-005 | Let Administrators manage users, block/unblock accounts, promote Donor/Volunteer roles, manage all donation requests, and view dashboard statistics. | §2.1 p2; §4.2 p5–7 |
| OBJ-006 | Provide Volunteer dashboard/request access per detailed §4.3 requirements while preserving the §2.1 permission conflict as unresolved. | §2.1 p2; §4.3 p7 |
| OBJ-007 | Provide every role with a profile page where profile details can be viewed/edited, with email immutable. | §4 Profile Page p3 |
| OBJ-008 | Provide a private Funding page and payment integration using SSLCommerz or Stripe. | §8 p9; Tech Stack p12 |
| OBJ-009 | Protect private APIs with JWT verification and role-based authentication. | §10 p10; Tech Stack p12 |
| OBJ-010 | Provide an AI-powered blood donation chatbot covering basic donor eligibility, preparation, donation process, and aftercare, with a healthcare-professional disclaimer. | §11 p10–11 |
| OBJ-011 | Deliver a responsive, consistent, recruiter-friendly UI and responsive sidebar dashboard. | §1 p1; UI Design p9; Dashboard UI p10 |
| OBJ-012 | Deliver a live, production-working application with required README, environment security, GitHub repositories, commit counts, and submission details. | §1 p1; Deployment Guideline p1–2; What to Submit p12 |

### 3.2 Measurable product success criteria

| ID | Success criterion | Verification reference |
|---|---|---|
| SC-001 | A guest can register with name, email, avatar via ImageBB, blood group, district, upazila, password, and confirm_password; the new account has the default non-privileged donor role (working code `DONOR`) and status `ACTIVE`. | §3.1 p2–3; AC-001, AC-004 |
| SC-002 | Admin can block an active user and unblock a blocked user; statuses are `ACTIVE`/`BLOCKED`; blocked users cannot create donation requests. | §3.1 p3; §4.2 p6; §4.1 p5 |
| SC-003 | Every role can view and edit their profile at `/dashboard/profile`; email is immutable after edit is enabled. | §4 Profile Page p3 |
| SC-004 | A Donor can create a donation request (default `pending`), view up to 3 recent own requests on `/dashboard`, manage all own requests on `/dashboard/my-donation-requests`, edit, delete with confirmation, and view details. | §4.1 p3–5 |
| SC-005 | Donation status follows `pending`, `inprogress`, `done`, `canceled`; confirming a donation moves `pending→inprogress`; Done/Cancel are available only while `inprogress`; terminal statuses hide both buttons. | §4.1 p4; §7 p8; §4.2 p7; §4.3 p7 |
| SC-006 | Admin can view dashboard statistics, manage all users (block/unblock, make volunteer, make admin), and manage all users’ donation requests from `/dashboard/all-blood-donation-request`. | §4.2 p5–7 |
| SC-007 | Volunteer dashboard home mirrors Admin dashboard home, and Volunteer can view all requests with filtering and update donation status only per §4.3; §2.1 conflict remains unresolved. | §4.3 p7; §2.1 p2 |
| SC-008 | Public home, public pending-request listing, private request details, and the donate modal operate with the specified fields and redirect unauthenticated users from private details to login. | §5 p7–8; §6 p8; §7 p8 |
| SC-009 | Private Funding page lists funds and supports Give Fund through SSLCommerz or Stripe once the provider is clarified. | §8 p9; ASM-AMB-16 |
| SC-010 | Private APIs require JWT token verification and role-based authorization. | §10 p10; Tech Stack p12 |
| SC-011 | AI chatbot answers basic blood-donation questions and includes the healthcare-professional disclaimer. | §11 p10–11 |
| SC-012 | Production deployment has a working live link, works without CORS/404/504 errors, shows no route-reload errors, and preserves logged-in state on private-route reload. | Deployment Guideline p1–2 |

---

## 4. Stakeholders, roles, and account model

### 4.1 System roles (only these three roles)

| Role | Code | Assignment description (PDF p2) | Dashboard scope |
|---|---|---|---|
| Administrator | `ADMIN` | Has access to all features, including user management, donation requests, and content management. | `/dashboard` welcome + statistics; `/dashboard/all-users`; `/dashboard/all-blood-donation-request`; profile. |
| Donor | `DONOR` (working code; exact wording/canonical enum ASM-AMB-11 unresolved) | Can register, view donation requests, respond to them, and maintain their own profile; detailed dashboard gives Donor own-request creation/management (§4.1 p3–5; p2 role-summary omission ASM-AMB-21 noted). | `/dashboard`; `/dashboard/my-donation-requests`; `/dashboard/create-donation-request`; profile. |
| Volunteer | `VOLUNTEER` | §2.1 p2: “Can create and manage donation requests.” §4.3 p7: restricted to view all requests with filtering and update donation status only. | `/dashboard` same as Admin home; `/dashboard/all-blood-donation-request` restricted; profile. |

**Guest** is an unauthenticated public visitor, not a role. Guests can use public home, public pending-request listing, public search page, registration/login, and access permitted public content. Private pages/APIs require login and JWT-protected access.

There is **no other role**. Only `ADMIN`, `DONOR`, and `VOLUNTEER` exist.

### 4.2 Account defaults and status rules

1. **Default role:** a newly registered account receives the non-privileged default role (assignment p2 wording “donor” or “user”); registration cannot select a privileged role. This baseline uses the working role code `DONOR` for that role. The exact wording and canonical role-label/enum decision remain **UNRESOLVED — ASM-AMB-11**.
2. **Default status:** `ACTIVE` (p3).
3. **Status values:** `ACTIVE` and `BLOCKED` (p3, p6). Admin can block an `ACTIVE` user → `BLOCKED`, and unblock a `BLOCKED` user → `ACTIVE` (p6).
4. **Blocked users:** cannot create any donation request; only `ACTIVE` users can create a donation request (p5). Other blocked-user behavior (login/view/respond/donate) is **unresolved — ASM-AMB-18**.
5. **Role management:** Admin can make a user `VOLUNTEER` from `DONOR`, and make a user `ADMIN` from `DONOR` or `VOLUNTEER` via `/dashboard/all-users` (p6). Role demotion or blocking Admin accounts is not specified (**ASM-AMB-05**).
6. **Initial Admin access:** “Make a user admin by editing from database” (p2). Initial Admin bootstrap via database edit is supported; whether Admins can also create/promote via UI is part of the All Users requirement (p6). Procedure/ownership is unresolved (**ASM-AMB-05**).
7. **Account creation inputs:** See §7 registration rules. No social login is required (p3).
8. **Email verification and forgot/reset password:** Do **not** enforce email verification or forgot/reset password (p2). They may be added after receiving the assignment result; they are not MVP requirements.
9. **Content management:** mentioned in the Objective (p1) and Admin role (p2) but never defined; treated as **unresolved — ASM-AMB-06**, not implemented as an invented feature.

### 4.3 Supporting parties (not system users)

| Party | Relationship |
|---|---|
| Hospitals / medical staff / healthcare professionals | External parties where donations occur and who provide personal medical advice. The platform does not replace professional medical advice. |
| Public visitors (Guest) | Can browse public pages/search/pending requests and register/login; not a role. |

### 4.4 Volunteer permission contradiction (must remain unresolved)

- **§2.1 (PDF p2):** “Volunteer 🤝: Can create and manage donation requests.”
- **§4.3 (PDF p7):** On the All Blood Donation Request page, Volunteer can see all blood donation requests with filtering (same as Admin) and update donation status only; “Only these two functions are allowed for volunteers. Volunteers are restricted to do all other action in All Blood Donation Request management.”
- **Confirmed page-specific behavior:** The §4.3 p7 rules for the Volunteer dashboard home and Volunteer All Blood Donation Request page are documented below as confirmed page-specific behavior.
- **Unresolved conflict:** Whether §2.1 grants Volunteer broader create/manage capability outside that page, or how §2.1 relates to the §4.3 page-specific restriction, is **UNRESOLVED — ASM-AMB-01**. This PRD does not choose either interpretation and does not treat §4.3 as silently overriding §2.1.

---

## 5. Personas and user needs

### 5.1 Donor persona

- **Needs:** quick registration with avatar, blood group, district/upazila, and password; a profile page with edit/save behavior and immutable email; a dashboard welcome; up to 3 recent own donation requests; create/edit/delete/view own requests; respond/donate to requests; done/cancel actions while `inprogress`; status filtering and pagination; public pending request discovery; public donor search; funding; chatbot information.
- **Role nuance:** §2.1 mentions viewing/responding/maintaining profile and omits request creation, while the detailed §4.1 Donor dashboard explicitly requires creating/managing own requests. The detailed §4.1 workflow is confirmed and included in this baseline; the summary-vs-detail omission remains **UNRESOLVED — ASM-AMB-21** as a source wording inconsistency, not as a reason to discard §4.1.

### 5.2 Volunteer persona

- **Detailed dashboard need (§4.3 p7):** same dashboard home as Admin; all-requests page with filtering same as Admin; ability to update donation status only; all other request-management actions restricted.
- **Conflict:** §2.1 says Volunteer can create and manage donation requests (**ASM-AMB-01**, unresolved).

### 5.3 Administrator persona

- **Needs:** dashboard home with welcome and 3 statistics cards; All Users page with avatar/email/name/role/status, active/blocked filter, block/unblock, make volunteer/make admin; All Blood Donation Request page managing all users’ requests with donor-equivalent privileges from My Donation Requests; profile page; funding and chatbot access as assignment features; content management mentioned but undefined (**ASM-AMB-06**).

### 5.4 Public Guest persona

- **Needs:** home page with navbar, banner CTAs (“Join as a donor”, “Search Donors”), featured section, Contact Us section, footer; public pending request listing; public search page with no default donor data; login/registration navigation; chatbot access scope unresolved (**ASM-AMB-17**).

---

## 6. MVP capabilities and feature inventory

| ID | Capability | Summary | Classification / refs |
|---|---|---|---|
| CAP-001 | Registration and login | Public registration with required fields; default `DONOR`/`ACTIVE`; email/password login; no email verification or forgot/reset enforcement; no social login. | Mandatory §3.1–3.2 p2–3 |
| CAP-002 | Generic profile and avatar | `/dashboard/profile` for all roles; name, email, avatar, district, upazila, blood group; edit button toggles form; save returns to read-only; email immutable; ImageBB avatar upload. | Mandatory §4 Profile p3; §3.1 p2 |
| CAP-003 | Donor dashboard and own requests | `/dashboard` welcome + max 3 recent own requests; `/dashboard/my-donation-requests` all own requests with status filters; `/dashboard/create-donation-request` form; edit/delete/view actions; blocked users cannot create. | Mandatory §4.1 p3–5; pagination Challenge p5 |
| CAP-004 | Donation confirmation and status lifecycle | Private request details + donate modal (read-only donor name/email) + confirm; status `pending→inprogress`; `inprogress→done/canceled`; terminal statuses hide Done/Cancel buttons. | Mandatory §4.1 p4; §7 p8; role transition details ASM-AMB-09/10 |
| CAP-005 | Admin dashboard, users, roles, and all requests | Welcome + 3 stats cards; `/dashboard/all-users` table/filter/block/unblock/make volunteer/make admin; `/dashboard/all-blood-donation-request` manage all requests. | Mandatory §4.2 p5–7 |
| CAP-006 | Volunteer dashboard and restricted access | Home same as Admin home; all-requests page with filtering and status update only. | Mandatory §4.3 p7; conflict ASM-AMB-01 |
| CAP-007 | Public home page | `/` navbar (before/after login), banner with Join/Search buttons, featured section, Contact Us form + contact number, footer. | Mandatory §5 p7–8 |
| CAP-008 | Public pending requests listing | Public page showing only pending requests with recipient name, location, blood group, date, time, View button. | Mandatory §6 p8 |
| CAP-009 | Private request details and donate modal | All creation information; donate button opens modal with read-only donor name/email and confirm; login required. | Mandatory §7 p8 |
| CAP-010 | Funding and payment | Private Funding page; all-funds table (user name, amount, date); Give Fund button; SSLCommerz/Stripe integration. | Mandatory §8 p9; totals Challenge p9 |
| CAP-011 | Public donor search | Public search page with blood group, district, upazila selectors and Search; no donor data by default; results shown after search. | Challenge §9 p10 |
| CAP-012 | JWT-protected private APIs | JWT token verification protects private APIs; JWT with role-based authentication per Tech Stack. | Challenge §10 p10; Tech Stack p12 |
| CAP-013 | AI blood donation chatbot | General blood-donation knowledge (eligibility, preparation, process, aftercare) with healthcare-professional disclaimer. | Challenge §11 p10–11 |
| CAP-014 | Responsive UI and dashboard | Assignment-specified UI design and dashboard UI requirements; sidebar dashboard; consistent theme/typography/cards; X logo. | Mandatory UI p9; Dashboard UI p10 |
| CAP-015 | Delivery, deployment, and submission | Live deployment, env security, README, GitHub repos, commits, submission fields, originality. | Mandatory/Submission p1–2, p12 |
| CAP-016 | Content management | Mentioned in Objective/Admin role but undefined in assignment. | Unresolved ASM-AMB-06; not implemented without clarification |

---

## 7. Core product rules

### 7.1 Account and registration rules

- **PR-001:** Only three roles exist: `ADMIN`, `DONOR`, `VOLUNTEER`. No other role exists.
- **PR-002:** New self-registered users receive role `DONOR` and status `ACTIVE`.
- **PR-003:** Registration form fields are: email, name, avatar (uploaded using ImageBB), blood group selector (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`), district select, upazila select, password, confirm_password.
- **PR-004:** District and upazila data come from the provided dataset resource (`https://github.com/nuhil/bangladesh-geocode`, p11).
- **PR-005:** Email verification and forgot/reset password are **not enforced** in MVP (p2). Social login is not required (p3).
- **PR-006:** User status defaults to `ACTIVE`; Admin can block (`ACTIVE→BLOCKED`) and unblock (`BLOCKED→ACTIVE`). Blocked users cannot create donation requests; only `ACTIVE` users can (p3, p5, p6).
- **PR-007:** Admin role actions on `/dashboard/all-users`: make `VOLUNTEER` from `DONOR`; make `ADMIN` from `DONOR` or `VOLUNTEER` (p6). Initial Admin can be created by editing the database (p2). Demotion/Admin-blocking rules are unresolved (**ASM-AMB-05**).
- **PR-008:** Login uses email and password; users can navigate between login and registration pages (p3).
- **PR-009:** Profile page `/dashboard/profile` is available to every role and shows name, email, avatar, address (district, upazila), and blood group. Form is initially non-editable; Edit toggles editable fields and shows Save; after Save the form returns to non-editable with Edit shown. Email is never editable, including in edit mode (p3).
- **PR-010:** Avatar upload uses ImageBB; upload/key details are unresolved (**ASM-AMB-13**).

### 7.2 Donation request rules

- **PR-011:** Donation request fields (create form, p5) are: requester name (read-only — logged-in user name), requester email (read-only — logged-in user email), recipient name, recipient district (select), recipient upazila (select), hospital name, full address line, blood group (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`), donation date, donation time, request message.
- **PR-012:** The create form has no status input; every new donation request gets default status `pending` (p5).
- **PR-013:** A `BLOCKED` user cannot create a donation request; only an `ACTIVE` user can (p5).
- **PR-014:** Donation request statuses are exactly `pending`, `inprogress`, `done`, `canceled` (p4–5). The PDF p4 typo “cancled” is normalized to `canceled`.
- **PR-015:** Donor dashboard `/dashboard` (p4): welcome message with logged-in user name; below it, maximum 3 recent own donation requests in tabular form; if the Donor has no requests, the section is hidden. Each request row shows recipient name, recipient location (district and upazila only), donation date, donation time, blood group, donation status; donor information (name, email) while status is `inprogress`; Edit, Delete (confirmation modal), and View buttons.
- **PR-016:** While status is `inprogress`, the Donor can change status to `done` or `canceled`; when status is `done` or `canceled`, both buttons are hidden (p4). The exact permissions for other roles/transitions are unresolved (**ASM-AMB-10**).
- **PR-017:** Donor Edit button opens an edit page where the request can be updated via an Update Donation Request button (p4). Delete shows a confirmation modal; confirming deletes the request (p4; hard/soft delete semantics unresolved **ASM-AMB-23**). View opens the details page.
- **PR-018:** Donor dashboard has a “view my all request” button leading to `/dashboard/my-donation-requests` (p4). My Donation Requests shows all own requests in the same table format, with status filtering (`pending`, `inprogress`, `done`, `canceled`) and pagination; pagination is a challenge requirement and if omitted all data must be shown in a single table (p5).
- **PR-019:** Private Blood Donation Request Details page shows all information provided during creation; a Donate button opens a modal with a form and confirm button; form has donor name (read-only logged-in user name) and donor email (read-only logged-in user email); confirming donation changes status `pending→inprogress` (p8). Roles allowed to confirm and multiple-donor behavior are unresolved (**ASM-AMB-09**, **ASM-AMB-10**).
- **PR-020:** Admin `/dashboard/all-blood-donation-request` has the same features/content as Donor “My Donation Requests Page”; Admin has the same privileges as a Donor from that page and manages all users’ donation requests (p7). Whether Admin can donate/respond/create requests beyond that page is unresolved (**ASM-AMB-04**, **ASM-AMB-22**).
- **PR-021:** Volunteer `/dashboard/all-blood-donation-request` mirrors Admin page layout, but Volunteer permissions per §4.3 are limited to viewing all requests with filtering and updating donation status only; all other management actions are restricted (p7). **No decision is made between §4.3 and §2.1 “create and manage donation requests” — ASM-AMB-01 remains unresolved.**

### 7.3 Public page and visibility rules

- **PR-022:** Public Home page `/` has navbar (before login: logo, donation requests, login link; after login: logo, donation requests, funding links, user avatar dropdown with dashboard and logout), banner heading with “Join as a donor” → registration and “Search Donors” → search page, featured section, Contact Us form + contact number, and footer with useful links (p7–8).
- **PR-023:** Public Blood Donation requests page shows only `pending` donation requests; each shows recipient name, location, blood group, date, time, and View button. View goes to private details; unauthenticated users are redirected to login (p8). Route is unspecified (**ASM-AMB-08**).
- **PR-024:** Public search page (`§9`, p10) has blood group selector, district selector, upazila selector, and Search button; by default no donor data is shown; after search, donor list is shown based on search. Required/optional filter rules and result fields are unresolved (**ASM-AMB-14**).
- **PR-025:** Public pages and private pages must not expose private information beyond assignment-specified fields; public pending listing contains only the fields listed in PR-023 and no donor information; donor contact/email is not shown publicly.

### 7.4 Funding and chatbot rules

- **PR-026:** Funding page is private (`§8`, p9) and shows all funds made by users in tabular form with user name, fund amount, and funding date. A Give Fund button at the top lets users give fund to the organization using SSLCommerz/Stripe payment integration. The Admin Home statistics requirement includes a total funding card (p6), while p9 separately states that showing total funds on Admin and Volunteer dashboards is part of a challenging task; the relationship/overlap and classification remain unresolved (**ASM-AMB-02**). Provider/currency/visibility details are unresolved (**ASM-AMB-16**).
- **PR-027:** AI chatbot (`§11`, p10–11) lets users ask questions and get basic knowledge about blood donation, including donor eligibility, preparation, donation process, and aftercare. Responses must be relevant and easy to understand and must clearly state that users should consult a healthcare professional for personal medical advice. Provider, access scope, and route are unresolved (**ASM-AMB-17**).

### 7.5 Authentication, private access, and safety

- **PR-028:** Email/password authentication uses Better Auth and MongoDB Adapter per Tech Stack (p12); JWT token verification protects private APIs (`§10`, p10); JWT with role-based authentication is required by Tech Stack (p12). Implementation mechanics (issuance, storage, expiry, claims, refresh) are unresolved (**ASM-AMB-15**).
- **PR-029:** The chatbot and platform must not replace professional medical advice; they provide general information only and direct users to consult a healthcare professional for personal medical advice. The platform does not provide clinical diagnosis or treatment.
- **PR-030:** The interface and design must follow the assignment UI requirements in §10 below, including responsiveness, consistency, equal-height cards, new X logo, sidebar-based responsive dashboards, full-width dashboard, charts/graphs, and user profile section.

### 7.6 Role-specific dashboard rules

- **Admin dashboard home `/dashboard` (p6):** same welcome section as Donor home; below it three featured statistics cards with relevant icon, count number, and title: total user(Donors), total funding, total blood donation request. The p6 total-funding card is confirmed as part of the Admin Home card set; p9 separately describes total funds on Admin and Volunteer dashboards as a challenging task. Their relationship/overlap and mandatory-vs-challenge classification remain (**ASM-AMB-02**) unresolved, and “total user(Donors)” meaning remains (**ASM-AMB-03**) unresolved; no calculation rule is asserted for either card.
- **Admin All Users `/dashboard/all-users` (p6):** tabular list of all users; filter active/blocked; per-row avatar, email, name, role, status; Block when active; Unblock when blocked; Make Volunteer (donor→volunteer); Make Admin (donor/volunteer→admin). Pagination “can implement” (permissive, not labeled a challenge requirement); three-dot dropdown menu is optional (“nicer”).
- **Admin All Blood Donation Request `/dashboard/all-blood-donation-request` (p7):** same features/content as Donor My Donation Requests for all users; Admin can do anything a Donor can from that page; management across all users’ requests.
- **Volunteer home `/dashboard` (p7):** same page as Admin Dashboard Home. Volunteer All Blood Donation Request `/dashboard/all-blood-donation-request` (p7): same page as Admin All Blood Donation Request but restricted to viewing all requests with filtering and updating status only; all other management actions restricted. Conflict with §2.1 create/manage remains **ASM-AMB-01**.
- **Donor dashboard and My Donation Requests (p3–5):** as PR-015–PR-018 above.
- **Profile page `/dashboard/profile` (p3):** as PR-009 above.

---

## 8. Role permission summary

The SRS will contain the authoritative detailed permission matrix. Product-level summary based on verified PDF:

| Capability area | Guest | Donor | Volunteer | Admin |
|---|---:|---:|---:|---:|
| View public home / public pending requests / public search page | Yes | Yes | Yes | Yes |
| Register / login | Yes (register/login) | Login/logout | Login/logout | Login/logout |
| View and edit own profile (email immutable) | No | Yes | Yes | Yes |
| Create donation request | No | Yes (p4–5) | **UNRESOLVED — ASM-AMB-01** (§2.1 p2 vs §4.3 p7) | **UNRESOLVED — ASM-AMB-22** (p2 “all features” vs admin pages p5–7) |
| Manage own donation requests (view/edit/delete/status) | No | Yes (own only, p3–5) | **UNRESOLVED — ASM-AMB-01** (§2.1 “manage” vs §4.3 restricted) | Yes for all users’ requests (p7; scope ASM-AMB-04) |
| Respond/donate on private request details | No | Yes (p2, p8) | **UNRESOLVED — ASM-AMB-01/10** (§4.3 only status update; p2 says create/manage) | **UNRESOLVED — ASM-AMB-04/22** (p2 all features vs p7 My Donation Requests scope) |
| View all donation requests with filtering | No | No (own requests only; public pending list is separate) | Yes (p7) | Yes (p7) |
| Update donation status | No | Own requests: `done`/`canceled` while `inprogress` (p4); `pending→inprogress` via donate confirm (p8); exact role transitions ASM-AMB-10 | Status only (p7); exact transitions ASM-AMB-10 | Same as donor for all users’ requests (p7); exact transitions ASM-AMB-10 |
| Manage all users (block/unblock, make volunteer, make admin) | No | No | No | Yes (p6; demotion/Admin-block rules ASM-AMB-05) |
| Dashboard home statistics cards | No | Welcome + 3 recent own requests | Same page as Admin home (p7); total-funding card ASM-AMB-02 | Welcome + 3 stats cards (p6; total-funds ASM-AMB-02; total user(Donors) ASM-AMB-03) |
| Funding page / Give Fund | No | Yes (private page; p9; provider/visibility ASM-AMB-16) | Yes (p9; ASM-AMB-16) | Yes (p9; ASM-AMB-16) |
| AI chatbot | **UNRESOLVED — ASM-AMB-17** | Yes (users; p10–11; access scope ASM-AMB-17) | Yes (ASM-AMB-17) | Yes (ASM-AMB-17) |
| Content management (undefined in assignment) | No | No | No | **UNRESOLVED — ASM-AMB-06** |

**Notes:** “Yes” cells are supported by the PDF; ambiguous cells are intentionally marked unresolved rather than invented. Blocked users cannot create requests (p5); their other access is unresolved (**ASM-AMB-18**).

---

## 9. Key product journeys

### 9.1 Registration and login

1. Guest opens registration page from login page or home CTA.
2. Guest submits email, name, avatar (ImageBB upload), blood group, district, upazila, password, confirm_password.
3. Account is created with role `DONOR` and status `ACTIVE`.
4. User can log in with email/password and navigate between login and registration pages.
5. No email verification or forgot/reset password is enforced.

### 9.2 Profile editing

1. Any logged-in role opens `/dashboard/profile`.
2. Form displays name, email, avatar, district, upazila, blood group in non-editable state with an Edit button.
3. Clicking Edit makes profile fields editable and shows Save; email remains non-editable.
4. Save updates profile; form returns to non-editable state with Edit button visible again.

### 9.3 Donor creates and manages donation requests

1. Active Donor opens `/dashboard/create-donation-request`.
2. Form shows read-only requester name/email from logged-in user; Donor enters recipient name, district, upazila, hospital name, full address line, blood group, donation date, donation time, request message.
3. Submitting creates request with default status `pending`.
4. Donor `/dashboard` shows up to 3 recent own requests (section hidden if none), with View/Edit/Delete and status actions; “view my all request” leads to `/dashboard/my-donation-requests` with status filters and pagination (challenge).
5. Edit opens edit page with Update Donation Request; Delete opens confirmation modal; View opens private details.

### 9.4 Donation confirmation and status lifecycle

1. Authenticated user opens private Blood Donation Request Details page (all creation information).
2. Clicking Donate opens modal with read-only donor name/email and Confirm button.
3. Confirm changes status `pending→inprogress`.
4. While `inprogress`, Donor (own request) sees Done and Cancel buttons; Done changes status to `done`; Cancel changes status to `canceled`; both buttons hide after terminal status.
5. Donor information (name, email) is shown with request while status is `inprogress`.
6. Exact permissions for other roles and transitions remain **ASM-AMB-09/10** unresolved.

### 9.5 Admin manages users, roles, requests, and statistics

1. Admin `/dashboard` shows welcome and three statistics cards.
2. Admin `/dashboard/all-users` filters active/blocked and performs block/unblock, make volunteer, make admin actions on the specified rows.
3. Admin `/dashboard/all-blood-donation-request` views/filter all users’ requests and performs donor-equivalent management actions from My Donation Requests for all users.
4. Initial Admin can be established by database edit; role promotion actions are on All Users page (ambiguity ASM-AMB-05 retained).

### 9.6 Volunteer dashboard (detailed §4.3 flow, conflict unresolved)

1. Volunteer `/dashboard` sees same page as Admin Dashboard Home.
2. Volunteer `/dashboard/all-blood-donation-request` sees all requests with Admin-equivalent filtering and can update donation status only; all other management actions restricted.
3. §2.1 “Can create and manage donation requests” is not reconciled; **ASM-AMB-01 remains unresolved**.

### 9.7 Public browse, search, private details, and donation

1. Guest opens `/` home page; banner buttons navigate to registration or search.
2. Guest browses public Blood Donation requests page (only `pending` requests; fields specified).
3. Clicking View redirects unauthenticated visitor to login; authenticated user sees private details.
4. Public search page starts with no donor data; after filling blood group/district/upazila and clicking Search, donor list is shown (filters/results ASM-AMB-14).
5. Private funding page exposes funds table and Give Fund flow (ASM-AMB-16).

### 9.8 AI chatbot

1. User opens the AI chatbot (placement/access unresolved ASM-AMB-17).
2. User asks basic blood donation questions; chatbot provides relevant, easy-to-understand information on eligibility, preparation, donation process, and aftercare.
3. Responses clarify that users should consult a healthcare professional for personal medical advice.

---

## 10. Public pages, dashboards, and UI requirements

### 10.1 Explicit routes from the assignment

| Route | Role/view | Requirements | PDF page |
|---|---|---|---|
| `/` | Public | Home page with navbar, banner, featured, Contact Us, footer. | p7–8 |
| `/dashboard` | Donor / Admin / Volunteer (private) | Role-specific dashboard home; sidebar layout, responsive. | p3–7 |
| `/dashboard/profile` | All roles (private) | Profile form with edit toggle and immutable email. | p3 |
| `/dashboard/my-donation-requests` | Donor (private) | All own requests table, filters, pagination challenge. | p4–5 |
| `/dashboard/create-donation-request` | Donor (private) | Request creation form with specified fields; default `pending`. | p5 |
| `/dashboard/all-users` | Admin (private) | All users table, filters, block/unblock, make volunteer/admin. | p6 |
| `/dashboard/all-blood-donation-request` | Admin / Volunteer (private) | All users’ requests; Admin donor-equivalent management; Volunteer restricted per §4.3. | p7 |

Routes **not specified** by the assignment (**ASM-AMB-08**): public Blood Donation requests page, private Blood Donation Request Details page, Funding page, Search page, AI chatbot placement. Architecture may propose routes only after clarification; PRD does not invent them.

### 10.2 Public home page (`/`, p7–8)

- **Navbar:** before login — logo, donation requests, login link; after login — logo, donation requests, funding links, user avatar with dropdown (dashboard, logout).
- **Banner:** heading with “Join as a donor” button → registration page and “Search Donors” button → search page.
- **Featured section:** created from the team’s own relevant thinking.
- **Contact Us section:** contact form and contact number. Form submission behavior/target is **unresolved — ASM-AMB-07**.
- **Footer:** relevant to website theme with useful links.

### 10.3 Public Blood Donation requests page (p8)

- Shows only `pending` donation requests in card or tabular view.
- Every request displays: recipient name, location, blood group, date, time, View button.
- View opens private details; unauthenticated user is redirected to login.

### 10.4 Private Blood Donation Request Details page (p8)

- Displays all information provided at request creation.
- Below information: Donate button opening modal with Confirm button; fields donor name (read-only logged-in user name) and donor email (read-only logged-in user email).
- Confirming changes status `pending→inprogress`.
- Access requires authentication; login redirect for unauthenticated visitors.

### 10.5 Profile page (`/dashboard/profile`, p3)

- Every user (Admin, Donor, Volunteer) sees name, email, avatar, address (district, upazila), blood group.
- Form initially non-editable; Edit button on top; click Edit → editable + Save button; save updates database and returns to non-editable/Edit state; email never editable.

### 10.6 Dashboard shell and role home pages

- **Dashboard layout:** sidebar (not top navbar), fully responsive; dashboard UI requirements: responsive mobile/tablet, consistent color theme, full-width dashboard, charts and graphs for quick data visualization, user profile section (p3, p10).
- **Donor home `/dashboard`:** welcome with user name; max 3 recent own requests table or hidden if none; fields and actions per PR-015–PR-018 (p3–5).
- **Admin home `/dashboard`:** same welcome as Donor home; three featured statistics cards with icon, count, title: total user(Donors), total funding, total blood donation request (p6). Meanings/classification ambiguities ASM-AMB-02/03.
- **Volunteer home `/dashboard`:** same page as Admin Dashboard Home (p7).
- **Charts/graphs:** Dashboard UI Requirements list charts and graphs for quick data visualization (p10), which is confirmed as a general Dashboard UI requirement. Optional Tasks separately list a daily/weekly/monthly donation request chart on the Admin dashboard home (p11); that specific chart is **OPT-003 and remains Optional**, not mandatory. The exact chart forms/scope needed to satisfy the general p10 requirement remain **UNRESOLVED — ASM-AMB-20**; no specific chart type is asserted as mandatory.

### 10.7 UI design requirements (p9)

- Unique design; not similar to previous projects, modules, or conceptual examples.
- Consistent main heading style (font, size, color) across sections.
- Balanced paragraph spacing and readable text.
- Uniform image sizes and spacing.
- Same button style as home page.
- Good spacing and proper alignment.
- Navbar heading/logo same style and size as home page.
- Grid layout with equal image sizes.
- All cards equal height and width (especially services/projects/products sections).
- Use the new **X logo** instead of old Twitter bird.
- Responsive for mobile, tablet, and desktop.

---

## 11. Funding and payment requirements

- **Page visibility:** private (`§8`, p9); accessible to authenticated users; specific role visibility/provider details unresolved (**ASM-AMB-16**).
- **Content:** table of all funds made by users; each row shows name of user who gave the fund, fund amount, funding date.
- **Action:** “Give Fund” button at the top; clicking lets users give fund to the organization.
- **Integration:** integrate SSLCommerz or Stripe payment method (p9); Tech Stack lists “Stripe/SSLCommerz(recommended)” (p12). Provider choice, currency, limits, and confirmation/webhook behavior are **unresolved — ASM-AMB-16**; PRD does not choose.
- **Dashboard funds:** showing total funds on Admin and Volunteers dashboards is explicitly part of a challenging task (p9). Admin Home also lists a total funding statistics card (p6); ambiguity retained (**ASM-AMB-02**).
- **Security:** frontend configuration keys and payment credentials must be secured with environment variables per p1; no credential values are documented in product requirements.

---

## 12. AI chatbot and medical-advice disclaimer

- **Capability:** AI-powered blood donation chatbot (`§11`, p10–11).
- **Allowed knowledge/response scope:** basic blood donation knowledge, including donor eligibility, preparation, donation process, and aftercare; relevant, easy-to-understand responses.
- **Required disclaimer:** chatbot must clarify that users should consult a healthcare professional for personal medical advice (p11).
- **Safety boundary:** general educational information only; does not replace professional medical advice, diagnosis, or treatment.
- **Unresolved implementation/product questions (ASM-AMB-17):** AI provider/model, API key/environment variable, public vs authenticated access, placement/route, streaming, conversation persistence/privacy, rate limiting. PRD does not invent these.

---

## 13. Authentication and private-access requirements

- **Methods:** email/password registration and login (`§3`, p2–3); no social login required (p3); do not enforce email verification or forgot/reset password (p2).
- **JWT private API protection:** implement JWT token verification to protect private APIs (`§10`, p10).
- **Role-based JWT authentication:** Tech Stack (p12) requires JWT with Role Based Authentication alongside Better Auth and MongoDB Adapter.
- **Public vs private surfaces (product level):** public home `/`, public pending request listing, public search page, registration/login, public content; private dashboards/profile/donation-request management/private details/funding/admin/volunteer pages require authentication and JWT-protected private APIs.
- **Authorization:** roles `ADMIN`, `DONOR`, `VOLUNTEER` and status `ACTIVE`/`BLOCKED` determine access; server-side authorization is mandatory; frontend route guards are UX only. Details belong in Stage 2 architecture and SRS but must align with assignment roles/statuses.
- **Unresolved details (ASM-AMB-15):** JWT issuance with Better Auth, token transport/storage, expiry/refresh, claims, logout/revocation, and how role/blocked-status changes take effect. PRD does not specify implementation choices.
- **Role/status access:** blocked users cannot create donation requests (p5); other blocked-user behaviors remain unresolved (**ASM-AMB-18**).

---

## 14. Delivery, deployment, environment, and submission requirements

### 14.1 Required commits and README (p1)

- At least **20 meaningful client-side commits** with descriptive messages.
- At least **12 meaningful server-side commits** with descriptive messages.
- README must include: project name, purpose, live URL, key features, and npm packages used.
- Guidelines (p11–12) recommend regular commits and README updates as work progresses.

### 14.2 Environment and secret security (p1)

- Secure frontend configuration keys using environment variables.
- Secure MongoDB credentials using environment variables.
- Payment, AI, JWT, and ImageBB credential handling must follow the same environment-security principle; exact variable names belong to architecture/implementation, not this PRD.

### 14.3 Live deployment and reliability (p1–2)

- Server must work on production without CORS/404/504 errors.
- Live link must work without errors on landing.
- No errors when reloading any route.
- Logged-in user must not be redirected to login when reloading any private route.
- Deployment failing is explicitly a 0/penalty condition per assignment.

### 14.4 Repository and submission details (p12)

- Client-side GitHub repository link required.
- Server-side GitHub repository link required.
- Front-end live site link required.
- Admin email and Admin password required in submission.
- Admin setup reference: “Make a user admin by editing from database” (p2); provisioning details remain **ASM-AMB-05**.

### 14.5 Originality and design (p1, p9)

- Project must not be similar to any module/conceptual/assignment project; similarity yields 0 and may forfeit rewards.
- Design must encourage recruiters, have pleasing contrast, proper alignment/spacing, and not express “gobindo” design (p1).
- Unique website idea distinct from previous projects/modules/conceptual sessions (p9).

### 14.6 Assignment tech stack constraints (p12)

Product-level constraints confirmed for later architecture alignment (not prescriptions of schema/code):

- **Frontend:** Next.js (App Router); Hero UI/Daisy UI/ShadCN UI; TypeScript/JavaScript.
- **Authentication & authorization:** Better Auth; MongoDB Adapter; JWT with Role Based Authentication.
- **Backend:** Express JS; MongoDB; TypeScript/JavaScript; modular pattern.
- **Payment method:** Stripe/SSLCommerz (recommended; exact provider unresolved ASM-AMB-16).

### 14.7 What to Submit (p12)

1. Admin email
2. Admin password
3. Front-end Live Site Link
4. Client Side GitHub Repository Link
5. Server Side GitHub Repository Link

---

## 15. Scope classification

Classification follows the official PDF headings/wording. Challenge requirements are not optional tasks; however whether they are required for 100% marks or are bonus is not explicitly stated (**ASM-AMB-19**).

### 15.1 Mandatory requirements

- §1 Objective and 100% mark conditions (commits, README, env security, designer quality, originality) — p1.
- Deployment Guideline (production, CORS/404/504, live landing, route reload, private-route logged-in persistence) — p1–2.
- §2/§2.1 Roles ADMIN/DONOR/VOLUNTEER; Admin/Donor/Volunteer descriptions; database-edit Admin — p2.
- §3.1 Registration (fields, ImageBB, blood group, district/upazila, password/confirm, default donor, default active, no email verification/reset, no social login) — p2–3.
- §3.2 Login (email/password, navigation) — p3.
- §4 Dashboard private, sidebar responsive layout, `/dashboard/profile` for all roles with immutable email — p3.
- §4.1 Donor Dashboard home, My Donation Requests (filters; pagination is Challenge), Create Donation Request (fields, default pending, blocked-user restriction) — p3–5.
- §4.2 Admin Dashboard home stats, All Users page actions, All Blood Donation Request page — p5–7.
- §4.3 Volunteer Dashboard home and restricted all-requests page (subject to §2.1 conflict ASM-AMB-01) — p7.
- §5 Home Page public — p7–8.
- §6 Public Blood Donation requests page (pending only) — p8.
- §7 Private details + donate modal + pending→inprogress — p8.
- §8 Funding Page private + Give Fund + SSLCommerz/Stripe integration — p9 (total funds dashboard card classified Challenge p9).
- UI Design Requirements and Dashboard UI Requirements — p9–10.
- Resources (bangladesh-geocode district/upazila data) — p11.
- Tech Stack constraints — p12.
- What to Submit fields — p12.

### 15.2 Challenge requirements

- **§9 Search page (public)** — p10 (under “Challenges Requirements” heading).
- **§10 JWT** — JWT token verification to protect private APIs — p10 (under “Challenges Requirements” heading); role-based JWT auth also in Tech Stack p12.
- **§11 AI-Powered Blood Donation Chatbot** — p10–11 (under “Challenges Requirements” heading).
- **Pagination on My Donation Requests** — explicitly “part of the challenge requirement”; fallback if omitted is showing all data in a single table (p5).
- **Showing total funds on Admin and Volunteer dashboards** — explicitly “part of a challenging task” (p9); ambiguity with Admin Home stats card retained as ASM-AMB-02.

### 15.3 Optional tasks

- Animations using framer motion or AOS (p11).
- Download search results as PDF from Search page (p11).
- Daily, weekly, monthly donation request chart on Admin dashboard home page (p11).

### 15.4 Submission/delivery requirements

- At least 20 meaningful client commits and 12 meaningful server commits (p1).
- README with project name, purpose, live URL, key features, npm packages (p1).
- Frontend config keys via env vars; MongoDB credentials via env vars (p1).
- Working live deployment; no CORS/404/504; no landing/reload errors; logged-in user not redirected to login on private-route reload (p1–2).
- Client and server GitHub repositories; Admin email/password in submission (p12).

### 15.5 Non-assignment/undefined items

- **Content management** is mentioned (p1–2) but undefined (**ASM-AMB-06**); not implemented as an invented feature until clarified.
- **Contact form behavior** is undefined (**ASM-AMB-07**).
- Routes for public pending requests, private details, funding, search, chatbot are unspecified (**ASM-AMB-08**).
- All other ambiguities are listed in §17.

---

## 16. Assumptions, dependencies, constraints, and risks

### 16.1 Assumptions

| ID | Assumption |
|---|---|
| ASM-001 | The assignment PDF is the authoritative specification; page references are PDF pages 1–12. |
| ASM-002 | Users have valid email addresses and passwords; district/upazila selections come from the provided bangladesh-geocode dataset. |
| ASM-003 | ImageBB is used for avatar uploads; exact upload/key handling is unresolved (ASM-AMB-13). |
| ASM-004 | One of SSLCommerz or Stripe will be selected later for payment integration (ASM-AMB-16). |
| ASM-005 | An AI provider for the chatbot will be selected later (ASM-AMB-17). |
| ASM-006 | The assignment text is in English; no separate localization requirement is stated. |
| ASM-007 | Challenge requirements are implemented for full compliance unless the stakeholder clarifies they are bonus-only (ASM-AMB-19). |
| ASM-008 | No existing data requires migration. |

### 16.2 Dependencies

| ID | Dependency |
|---|---|
| DEP-001 | Bangladesh district/upazila dataset from `https://github.com/nuhil/bangladesh-geocode` (p11). |
| DEP-002 | ImageBB avatar upload service (p2). |
| DEP-003 | SSLCommerz or Stripe payment integration (p9, p12). |
| DEP-004 | AI provider/API for the blood donation chatbot (p10–11). |
| DEP-005 | Better Auth + MongoDB Adapter + JWT with role-based authentication (p12). |
| DEP-006 | Deployed live frontend/backend and GitHub repositories (p1–2, p12). |
| DEP-007 | Clarification of unresolved assignment ambiguities in §17 before locking affected acceptance criteria. |

### 16.3 Constraints

| ID | Constraint |
|---|---|
| CON-001 | Only roles `ADMIN`, `DONOR`, `VOLUNTEER` exist; no other role. |
| CON-002 | New registrations default to `DONOR` and `ACTIVE`; statuses are `ACTIVE` and `BLOCKED`. |
| CON-003 | Do not enforce email verification or forgot/reset password in MVP; social login not required. |
| CON-004 | Donation request statuses are exactly `pending`, `inprogress`, `done`, `canceled`; default is `pending`. |
| CON-005 | Blocked users cannot create donation requests. |
| CON-006 | No product requirement may be invented beyond the assignment; ambiguities remain unresolved in §17. |
| CON-007 | Profile email is immutable; all roles have profile pages. |
| CON-008 | Private APIs are JWT-protected; role-based JWT auth is required. |
| CON-009 | Public pending listing shows only pending requests and no donor contact/email. |
| CON-010 | Challenge and Optional requirements must not be silently reclassified as mandatory. |

### 16.4 Risks

| ID | Risk | Mitigation/consideration |
|---|---|---|
| RSK-001 | Public pending request listing exposes recipient name/location per assignment; privacy expectations must be set. | Show only assignment-specified public fields; no donor email/contact publicly; private details require login. |
| RSK-002 | Volunteer role permissions conflict (§2.1 vs §4.3) could cause incorrect authorization. | Keep ASM-AMB-01 unresolved; obtain stakeholder decision before implementation; document explicitly. |
| RSK-003 | Payment integration failure/misconfiguration (CORS/404/504/live deployment) risks assignment failure. | Select provider per clarification; environment-variable secrets; live production verification; new ADR in Stage 2. |
| RSK-004 | JWT + Better Auth integration and private-route reload behavior could fail. | Validate token issuance/verification and reload persistence in architecture spike; preserve logged-in state on reload. |
| RSK-005 | AI chatbot may give unsafe/overconfident medical responses. | Scope to basic knowledge; require healthcare-professional disclaimer; no diagnosis; provider selection per ASM-AMB-17. |
| RSK-006 | ImageBB upload/config key handling could expose keys or fail. | Use environment variables; validate upload behavior in architecture/implementation (ASM-AMB-13). |
| RSK-007 | Public home/search/profile/dashboard UI requirements and responsive design may be incomplete. | Verify with UI acceptance criteria AC-115–AC-120; check mobile/tablet/desktop; X logo; consistent design. |
| RSK-008 | Originality requirement could be violated if design/docs resemble prior projects. | Original domain design; remove reference-derived material; verify distinct visual identity. |
| RSK-009 | Undefined content management/contact form/routes could be forgotten or invented incorrectly. | Keep ASM-AMB-06/07/08 unresolved; do not invent until clarified. |
| RSK-010 | Challenge scoring ambiguity (ASM-AMB-19) affects delivery scope. | Confirm with stakeholder; treat challenge requirements as planned scope pending clarification. |

---

## 17. Unresolved assignment ambiguities and legacy decision disposition

### 17.1 Unresolved assignment ambiguities (ASM-AMB-01 through ASM-AMB-23)

All items below remain **explicitly unresolved** as to the stated conflict or undefined decision. Requirements may assert confirmed surrounding PDF text, but no PRD requirement chooses between conflicting statements or invents undefined behavior.

| ID | Confirmed surrounding text vs unresolved aspect | PDF page(s) |
|---|---|---|
| ASM-AMB-01 | **Confirmed surrounding text:** §4.3 p7 page-specific Volunteer All Blood Donation Request rules (view all/filter, update status only, other actions on that page restricted). **Unresolved conflict:** §2.1 p2 “Can create and manage donation requests” vs those §4.3 restrictions; broader create/manage scope and which statement governs remain unresolved. **No resolution chosen.** | p2, p7 |
| ASM-AMB-02 | **Confirmed surrounding text:** p6 Admin Home lists 3 stat cards including “total funding”; p9 Funding Page is defined. **Unresolved:** relationship/overlap with p9 challenge task for total funds on Admin/Volunteer dashboards, and mandatory vs challenge vs bonus classification; total-funding metric/calculation is not fixed. | p6, p9 |
| ASM-AMB-03 | **Confirmed surrounding text:** p6 Admin Home card titled “total user(Donors)” exists. **Unresolved:** whether the count means all users or donors only; calculation not asserted. | p6 |
| ASM-AMB-04 | **Confirmed surrounding text:** p7 Admin has same privileges as Donor from donor dashboard “My Donation Requests Page” for all requests. **Unresolved:** broader p2 “all features” / whether Admin can donate, respond, or create requests elsewhere. | p2, p7 |
| ASM-AMB-05 | **Confirmed surrounding text:** p2 initial Admin via database edit; p6 All Users has Make Volunteer/Make Admin buttons. **Unresolved:** relationship between bootstrap and UI promotion; demotion, blocking Admin accounts, and self-blocking are unspecified. | p2, p6 |
| ASM-AMB-06 | **Confirmed surrounding text:** “Content management” is mentioned p1 Objective and p2 Admin role. **Unresolved:** no workflows, entities, permissions, or acceptance behavior are defined. | p1, p2 |
| ASM-AMB-07 | **Confirmed surrounding text:** p8 Contact Us section has a contact form and contact number. **Unresolved:** form submission, storage, recipient, and reply behavior are undefined. | p8 |
| ASM-AMB-08 | **Confirmed surrounding text:** explicit routes `/`, `/dashboard`, `/dashboard/profile`, `/dashboard/my-donation-requests`, `/dashboard/create-donation-request`, `/dashboard/all-users`, `/dashboard/all-blood-donation-request` are fixed. **Unresolved:** routes for public pending-request page, private details page, Funding page, Search page, and AI chatbot are unspecified. | p5, p8–11 |
| ASM-AMB-09 | **Confirmed surrounding text:** p8 Donate modal has read-only donor name/email and Confirm changes `pending→inprogress`. **Unresolved:** which logged-in roles may donate/confirm, single vs multiple donors per request, and whether only `pending` requests accept confirmation. | p7–8 |
| ASM-AMB-10 | **Confirmed surrounding text:** p4 Donor `inprogress→done/canceled` controls; p7 Volunteer update status only on All Blood Donation Request page; p8 confirmation `pending→inprogress`. **Unresolved:** complete cross-role transition/permission matrix for Donor/Admin/Volunteer. | p4, p7, p8 |
| ASM-AMB-11 | **Confirmed surrounding text:** p2 registration default is non-privileged donor/user and registration cannot select privileged roles; this baseline uses working code `DONOR` for that default role. **Unresolved:** exact wording “donor” vs “user” and canonical role enum/label. | p2 |
| ASM-AMB-12 | **Confirmed surrounding text:** p3 every user profile displays name, email, avatar, address, blood group. **Unresolved:** whether promoted/DB-created Admin/Volunteer accounts must carry avatar/blood group/district/upazila or how missing values are sourced. | p2, p3 |
| ASM-AMB-13 | **Confirmed surrounding text:** p2 avatar upload uses ImageBB; p1 frontend config keys use env vars. **Unresolved:** ImageBB API key handling, client/server upload, size/type/error/retry rules. | p1–2 |
| ASM-AMB-14 | **Confirmed surrounding text:** p10 Search page has blood group/district/upazila selectors and Search button; no donor data by default; list shown after Search. **Unresolved:** whether all filters are required, exact result fields, donor-role scope, and challenge scoring. | p10 |
| ASM-AMB-15 | **Confirmed surrounding text:** p10/p12 JWT token verification protects private APIs and role-based JWT authentication is required. **Unresolved:** issuance with Better Auth, token transport/storage, expiry/refresh, claims, logout/revocation, and role/blocked-status freshness. | p10, p12 |
| ASM-AMB-16 | **Confirmed surrounding text:** p9/p12 Funding page is private, lists name/amount/date, and Give Fund uses SSLCommerz or Stripe. **Unresolved:** provider choice, currency/amount limits, role visibility, and confirmation/return/webhook behavior. | p9, p12 |
| ASM-AMB-17 | **Confirmed surrounding text:** p10–11 chatbot gives basic blood donation knowledge with healthcare-professional disclaimer. **Unresolved:** AI provider/model/key, public vs authenticated access, route/embedding, persistence, privacy, and rate limits. | p10–11 |
| ASM-AMB-18 | **Confirmed surrounding text:** p3/p5 `BLOCKED` status exists and a blocked user cannot create donation requests. **Unresolved:** blocked-user login, viewing, responding/donating, funding, and existing-session behavior. | p3, p5 |
| ASM-AMB-19 | **Confirmed surrounding text:** PDF headings classify Challenges Requirements p10 (§9–11), pagination p5, and total-funds p9 as challenge, and Optional Tasks p11 as optional. **Unresolved:** whether challenge requirements are required for 100% marks or bonus; scoring not asserted. | p5, p9, p10–11 |
| ASM-AMB-20 | **Confirmed surrounding text:** p10 Dashboard UI lists charts/graphs for quick data visualization; p11 Optional Tasks lists a specific daily/weekly/monthly chart as OPT-003. **Unresolved:** exact chart forms/scope needed to satisfy the p10 general UI requirement; no specific chart type is asserted as mandatory. | p10–11 |
| ASM-AMB-21 | **Confirmed surrounding text:** p4–p5 detailed Donor Dashboard requires creating/managing own requests (included as confirmed requirement). **Unresolved source inconsistency:** p2 Donor role summary omits creating requests; wording discrepancy is retained, not explained away. | p2, p3–5 |
| ASM-AMB-22 | **Confirmed surrounding text:** p7 Admin donor-equivalent actions from My Donation Requests page for all requests; p6 user/role management. **Unresolved:** scope of p2 “Admin has access to all features” beyond confirmed pages, including whether Admin can create requests/donate elsewhere. | p2, p7 |
| ASM-AMB-23 | **Confirmed surrounding text:** p4–p5 Delete shows confirmation and deleting removes the request. **Unresolved:** hard vs soft delete, audit retention, and impact on related donor/funding data. | p4–5 |

### 17.2 Legacy PRD v1.0 decision disposition

- The PRD v1.0 product decisions, roles, request lifecycle, notifications, moderation model, contact-disclosure model, and deferred items that conflict with the assignment are **superseded by the v2.0 assignment-aligned baseline, carried forward in v2.1**.
- Features not required by the assignment are not retained as MVP requirements unless explicitly supported by the PDF.
- Items from v1.0 that remain compatible with the assignment: environment-variable secret handling, accessibility/responsive intent, security/privacy discipline, and documentation traceability.
- Deferred items that remain unresolved in the assignment are tracked as ASM-AMB-01…23, not as invented resolutions.

---

## 18. Traceability

### 18.1 Assignment section/page to PRD section mapping

| Assignment section/heading | PDF page(s) | Proposed/revised PRD section(s) |
|---|---|---|
| §1 Objective; “100% mark” conditions; originality | p1 | §1, §2, §3 (OBJ/SC), §14, §15, §16 |
| Deployment Guideline | p1–2 | §3 SC-012, §14.3, §15.1, §16.4 |
| §2 User Roles and Permissions; §2.1 Role Management | p2 | §4, §5, §7.1/7.6, §8, §17 (ASM-AMB-01–06/11/12/18/21/22) |
| §3 User Authentication(public); §3.1 Registration | p2–3 | §4.2, §7.1, §8, §9.1, §13, §17 (ASM-AMB-11–13/18) |
| §3.2 Login | p3 | §7.1 PR-008, §9.1, §13 |
| §4 Dashboard(private); Profile Page | p3 | §6 CAP-002/014, §7.1 PR-009/010, §8, §9.2, §10.5 |
| §4.1 Donor Dashboard — Home; My Donation Requests; Create Donation Request | p3–5 | §6 CAP-003/004, §7.2 PR-011–018, §8, §9.3/9.4, §10.1/10.6, §15.2 (pagination), §17 (ASM-AMB-09/10/19/21/23) |
| §4.2 Admin Dashboard — Home; All Users; All Blood Donation Request | p5–7 | §6 CAP-005, §7.6, §8, §9.5, §10.1/10.6, §17 (ASM-AMB-02–05/22) |
| §4.3 Volunteer Dashboard — Home; All Blood Donation Request | p7 | §4.4, §6 CAP-006, §7.2 PR-021/7.6, §8, §9.6, §17 (ASM-AMB-01/10) |
| §5 Home Page(public) | p7–8 | §6 CAP-007, §7.3 PR-022, §9.7, §10.2, §17 (ASM-AMB-07/08) |
| §6 Blood Donation requests(public) | p8 | §6 CAP-008, §7.3 PR-023/025, §9.7, §10.3, §17 (ASM-AMB-08) |
| §7 Blood Donation Request Details Page(private) | p8 | §6 CAP-004/009, §7.2 PR-019, §7.5/7.6, §9.4/9.7, §10.4, §13, §17 (ASM-AMB-08–10) |
| §8 Funding Page(private) | p9 | §6 CAP-010, §7.4 PR-026, §9.7, §11, §14, §15.1/15.2, §17 (ASM-AMB-02/16) |
| UI Design Requirements | p9 | §3 OBJ-011, §10.7, §14.5, §15.1 |
| Dashboard UI Requirements | p10 | §6 CAP-014, §10.6, §15.1, §17 (ASM-AMB-20) |
| Resources (bangladesh-geocode; design links) | p10–11 | §7.1 PR-004, §16.1/16.2, §18 |
| Challenges Requirements; §9 Search page(public) | p10 | §6 CAP-011, §7.3 PR-024, §8, §9.7, §10.1, §15.2, §17 (ASM-AMB-14/19) |
| §10 JWT | p10 | §6 CAP-012, §7.5 PR-028, §9, §13, §15.2, §17 (ASM-AMB-15) |
| §11 AI-Powered Blood Donation Chatbot | p10–11 | §6 CAP-013, §7.4 PR-027/PR-029, §8, §9.8, §12, §15.2, §17 (ASM-AMB-17) |
| Optional Tasks | p11 | §15.3, §17 (ASM-AMB-20) |
| Guidelines | p11–12 | §14.1, §16.1, §16.3 |
| Tech Stack | p12 | §7.5 PR-028, §11, §13, §14.6, §15.1/15.2 |
| What to Submit | p12 | §14.4, §14.7, §15.4 |

### 18.2 Coverage rules

1. Every mandatory, challenge, optional, and submission requirement identified from the official PDF maps to at least one PRD section in the table above.
2. All **ASM-AMB-01 through ASM-AMB-23** remain unresolved in §17.1 and are not silently decided in product rules.
3. Challenge and Optional items are classified per PDF headings/wording and are not converted into mandatory requirements; the challenge scoring question (**ASM-AMB-19**) remains unresolved.
4. The four related Stage 1 requirements documents (`SRS.md`, `USE_CASES.md`, `ACCEPTANCE_CRITERIA.md`, `BUSINESS_RULES.md`) are coordinated at v2.1 with this PRD for Stage 1.4 consistency remediation. Stage 2 architecture/ADRs are outside the Stage 1 requirements baseline and were not modified by this remediation; no alignment of those artifacts is claimed here.

No feature outside the assignment-supported scope may be implemented unless the official assignment is clarified and this PRD is updated through an approved change.
