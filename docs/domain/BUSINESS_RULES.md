# Business Rules — Blood Donation Management System

| Field | Value |
|---|---|
| Document ID | BDMS-BR |
| Version | 2.1 |
| Status | Assignment-aligned baseline — pending final audit acceptance |
| Date | 2026-12-22 |
| Scope | Enforceable business rules, state transitions, decision tables, validation, security invariants, exceptional business scenarios, and unresolved business ambiguities. No database tables, API contracts, or implementation code. |
| Source of truth | `docs/assignment/Assignment-10_CAT_0002.pdf` (official Assignment-10_CAT_0002, 12 PDF pages, verified) |
| Product baseline | `docs/requirements/PRD.md` v2.1; `docs/requirements/SRS.md` v2.1 |
| Related documents | Aligned Stage 1 baselines v2.1: `docs/requirements/PRD.md`, `docs/requirements/SRS.md`, `docs/requirements/USE_CASES.md`, `docs/requirements/ACCEPTANCE_CRITERIA.md` |

## Change history

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-12-22 | Initial Stage 1 business rules baseline (earlier product model). Superseded where it conflicts with the official assignment. |
| 2.0 | 2026-12-22 | Assignment-aligned business rules derived from official PDF (pages 1–12), PRD v2.0, and SRS v2.0; all BR IDs, roles, statuses, funding/JWT/chatbot/search rules, and ASM-AMB-01…23 preserved. Prepared in the earlier business-rules revision stage. |
| 2.1 | 2026-12-22 | Stage 1.4 requirements consistency remediation (coordinated five-document v2.1 baseline): clarified confirmed-vs-unresolved boundaries in confirmed and unresolved rules, reconciled working role-code wording and UI/total-funding statements with ASM-AMB boundaries, removed stale related-document alignment wording, and aligned source references to v2.1. Pending final audit acceptance. |

---

## 1. Purpose, scope, and source rules

This document defines the enforceable business behavior for the Blood Donation Application. It is derived from the official assignment PDF and PRD v2.1/SRS v2.1.

- The official assignment PDF is authoritative; page references are verified PDF pages 1–12.
- Each rule has a unique `BR-###` ID, affected roles, source reference (PRD section + PDF section/page), and status.
- **Confirmed** rules are enforceable now.
- **Unresolved** rules correspond to `ASM-AMB-01` through `ASM-AMB-23`. They must not be implemented as a chosen interpretation until clarified.
- No unsupported policies are invented. The assignment defines **only** roles `ADMIN`, `DONOR`, `VOLUNTEER`; there is no fourth role.
- PDF source artifacts: p4 “cancled” is normalized to `canceled`; p11 “Polling and Survey application” is a copy-paste artifact; p2 “donner”/“use(donor)” are typos read as “donor”.

---

## 2. Terminology

| Term | Meaning |
|---|---|
| Guest | Unauthenticated public visitor (access state, not a role). |
| Admin (`ADMIN`) | Role with access to all assignment features including user management, donation requests, and content management (content management undefined — ASM-AMB-06). |
| Donor (`DONOR`, working code) | Default registered non-privileged role (exact wording/canonical enum ASM-AMB-11 unresolved); can view donation requests, respond/donate, maintain own profile, create/manage own donation requests per detailed §4.1 (p2 summary omission ASM-AMB-21 retained). |
| Volunteer (`VOLUNTEER`) | Detailed §4.3 p7 page-specific permissions are view all requests with filtering and update donation status only (other actions on that page restricted); §2.1 create/manage conflict remains unresolved (ASM-AMB-01). |
| Account status | `ACTIVE` (default) or `BLOCKED`. |
| Donation request | Request created by a Donor containing requester identity snapshot, recipient details, hospital/address, blood group, donation date/time, request message, status. |
| Donor dashboard | Private `/dashboard` area with role-specific home page, profile, requests, admin/volunteer pages. |
| Donation status | Exactly `pending`, `inprogress`, `done`, `canceled`; default `pending`. |
| Donation confirmation | Action on private details page via Donate modal + Confirm, changing status `pending` → `inprogress`. |
| Funding | Private page showing all funds (user name, amount, date) and Give Fund payment integration. |
| JWT | JSON Web Token used to verify and protect private APIs. |
| Chatbot | AI-powered blood donation information assistant with healthcare-professional disclaimer. |
| Unresolved ambiguity | A documented `ASM-AMB-##` question or contradiction in the assignment that is not decided here. |

---

## 3. Rule classification and format

| Column | Meaning |
|---|---|
| ID | Unique business rule ID (`BR-001`–`BR-079`). |
| Status | `Confirmed` or `Unresolved (ASM-AMB-##)`. |
| Rule | Testable business statement. |
| Affected roles | Roles/actors to which the rule applies. |
| Source | PRD section and official PDF section/page. |

---

## 4. Confirmed business rules

| ID | Status | Rule | Affected role(s) | Source (PRD §; PDF §/page) |
|---|---|---|---|---|
| BR-001 | Confirmed | Only roles `ADMIN`, `DONOR`, and `VOLUNTEER` exist. Guest is an unauthenticated access state, not a role. Each account has exactly one role. | All | PRD §4.1, §7 PR-001; §2.1 p2 |
| BR-002 | Confirmed | A newly registered account receives the default non-privileged donor role (working code `DONOR`; exact wording/canonical enum remains ASM-AMB-11 unresolved); registration cannot select `ADMIN` or `VOLUNTEER`. | Guest, Donor | PRD §4.2, §7.1 PR-002; §2.1 p2, §3.1 p2 |
| BR-003 | Confirmed | Every new user account receives default status `ACTIVE`; account statuses are only `ACTIVE` and `BLOCKED`. | All | PRD §4.2, §7.1 PR-006; §3.1 p3, §4.2 p6 |
| BR-004 | Confirmed | Registration requires: email, name, avatar (ImageBB upload), blood group, district, upazila, password, confirm_password. | Guest | PRD §7.1 PR-003; §3.1 p2–3 |
| BR-005 | Confirmed | confirm_password must match password; mismatches reject registration. | Guest | PRD §7.1 PR-003; §3.1 p2–3 |
| BR-006 | Confirmed | Blood group must be one of `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`. | All | PRD §7.1 PR-003; §3.1 p2 |
| BR-007 | Confirmed | District and upazila must come from the provided dataset (`bangladesh-geocode`, p11); upazila must belong to the selected district. | All | PRD §7.1 PR-004; §3.1 p2–3, p11 |
| BR-008 | Confirmed | Avatar upload must use ImageBB. Key handling, upload side, size/type/error rules are unresolved ASM-AMB-13. | All | PRD §7.1 PR-010; §3.1 p2 |
| BR-009 | Confirmed | Email verification must not be enforced in MVP. | All | PRD §7.1 PR-005; §3.1 p2 |
| BR-010 | Confirmed | Forgot/reset password must not be enforced in MVP. | All | PRD §7.1 PR-005; §3.1 p2 |
| BR-011 | Confirmed | Social login is not required. | All | PRD §7.1 PR-005; §3.1 p3 |
| BR-012 | Confirmed | Login requires email and password; users can navigate between login and registration pages. | All | PRD §7.1 PR-008; §3.2 p3 |
| BR-013 | Confirmed | Admin role has access to confirmed assignment features including user management, all donation requests, and dashboard statistics; “all features” broader scope remains ASM-AMB-22 unresolved, and content management is mentioned but undefined (ASM-AMB-06). | Admin | PRD §4.1, §7.6; §1 p1, §2.1 p2, §4.2 p5–7 |
| BR-014 | Confirmed | Donor role can register, view donation requests, respond/donate, maintain own profile, and create/manage own donation requests per detailed §4.1 dashboard; p2 role-summary omission remains ASM-AMB-21 unresolved as a source inconsistency. | Donor | PRD §4.1, §7.2; §2.1 p2, §4.1 p3–5 |
| BR-015 | Confirmed | Initial Admin access may be established by editing the user role in the database. | Admin, Operations | PRD §4.2 PR-007; §2.1 p2 |
| BR-016 | Confirmed | Admin may block an `ACTIVE` user (status becomes `BLOCKED`) and unblock a `BLOCKED` user (status becomes `ACTIVE`). | Admin | PRD §4.2, §7.1 PR-006; §3.1 p3, §4.2 p6 |
| BR-017 | Confirmed | A `BLOCKED` user cannot create any donation request; only an `ACTIVE` user can create a donation request. | Blocked users, Donor | PRD §7.1 PR-006, §7.2 PR-013; §4.1 p5 |
| BR-018 | Confirmed | Every role (Admin, Donor, Volunteer) has a profile page at `/dashboard/profile` displaying name, email, avatar, address (district, upazila), and blood group. | Admin, Donor, Volunteer | PRD §7.1 PR-009; §4 Profile Page p3 |
| BR-019 | Confirmed | The profile form is initially non-editable and shows an Edit button at the top. | Admin, Donor, Volunteer | PRD §7.1 PR-009; §4 Profile Page p3 |
| BR-020 | Confirmed | Clicking Edit makes profile fields editable and shows a Save button; Save updates the profile and returns the form to non-editable state with Edit shown again. | Admin, Donor, Volunteer | PRD §7.1 PR-009; §4 Profile Page p3 |
| BR-021 | Confirmed | Email is immutable: it cannot be edited after clicking Edit, and profile update must not change email. | Admin, Donor, Volunteer | PRD §7.1 PR-009; §4 Profile Page p3 |
| BR-022 | Confirmed | Profile updates validate name/avatar/blood group/district/upazila using the same constraints as registration; email remains unchanged. | Admin, Donor, Volunteer | PRD §7.1 PR-009; §4 Profile Page p3, §3.1 p2–3 |
| BR-023 | Confirmed | Donation request creation form contains: requester name (read-only, logged-in user name), requester email (read-only, logged-in user email), recipient name, recipient district, recipient upazila, hospital name, full address line, blood group, donation date, donation time, request message. | Donor | PRD §7.2 PR-011; §4.1 p5 |
| BR-024 | Confirmed | The create form has no status field; clicking the request button creates the donation request with default status `pending`. | Donor | PRD §7.2 PR-012; §4.1 p5 |
| BR-025 | Confirmed | Donation request statuses are exactly `pending`, `inprogress`, `done`, `canceled`. No other status values exist for the assignment MVP. | All | PRD §7.2 PR-014; §4.1 p4–5 |
| BR-026 | Confirmed | Donor dashboard `/dashboard` shows a welcome message with the logged-in user’s name and at most 3 recent donation requests requested by that Donor; if none exist, the section is hidden. | Donor | PRD §7.2 PR-015; §4.1 p4 |
| BR-027 | Confirmed | Each Donor dashboard row shows recipient name, recipient location (district and upazila only), donation date, donation time, blood group, donation status; donor information (name, email) is shown while status is `inprogress`; Edit/Delete/View actions are shown; “view my all request” button appears below. | Donor | PRD §7.2 PR-015; §4.1 p4 |
| BR-028 | Confirmed | While status is `inprogress`, the Donor sees Done and Cancel buttons; Done sets `done` and Cancel sets `canceled`; when status is `done` or `canceled`, both buttons are hidden. Exact role/transition matrix for all roles remains ASM-AMB-10. | Donor, Admin, Volunteer | PRD §7.2 PR-016; §4.1 p4, §4.2 p7, §4.3 p7 |
| BR-029 | Confirmed | Donor Edit redirects to an edit page where the request can be edited and updated via Update Donation Request; the PDF does not separately enumerate editable fields. | Donor | PRD §7.2 PR-017; §4.1 p4 |
| BR-030 | Confirmed | Donor Delete shows a confirmation modal; confirming deletes the donation request. Hard vs soft delete semantics remain unresolved ASM-AMB-23. | Donor | PRD §7.2 PR-017; §4.1 p4 |
| BR-031 | Confirmed | `/dashboard/my-donation-requests` shows all of the logged-in Donor’s own requests in the same table format/content as recent requests, with filtering for `pending`, `inprogress`, `done`, `canceled`. | Donor | PRD §7.2 PR-018; §4.1 p5 |
| BR-032 | Confirmed | Pagination on My Donation Requests is a Challenge requirement; if not implemented, all data must be shown in a single table. | Donor | PRD §7.2 PR-018; §4.1 p5 |
| BR-033 | Confirmed | Donor can manage only own donation requests; Admin can manage all users’ requests from `/dashboard/all-blood-donation-request` with the same features/content as Donor My Donation Requests Page. | Donor, Admin | PRD §7.2 PR-020; §4.1 p4, §4.2 p7 |
| BR-034 | Confirmed | Private Blood Donation Request Details page shows all information provided during request creation; unauthenticated visitors are redirected to login. | All authenticated users | PRD §7.2 PR-019; §6 p8, §7 p8 |
| BR-035 | Confirmed | Details page Donate button opens a modal with donor name (read-only logged-in user name) and donor email (read-only logged-in user email) plus a Confirm button; confirming changes status from `pending` to `inprogress`. | All authenticated users (allowed donate roles unresolved ASM-AMB-09) | PRD §7.2 PR-019; §7 p8 |
| BR-036 | Confirmed | After status becomes `done` or `canceled`, Done and Cancel buttons are hidden; the assignment specifies no further transition or reopening behavior. | Donor, Admin, Volunteer | PRD §7.2 PR-016; §4.1 p4 |
| BR-037 | Confirmed | Admin `/dashboard/all-users` shows all users in tabular format with per-row avatar, email, name, role, status and filtering for `ACTIVE`/`BLOCKED`. | Admin | PRD §7.6; §4.2 p6 |
| BR-038 | Confirmed | In All Users, Block is available while user is `ACTIVE` and sets status to `BLOCKED`; Unblock is available while user is `BLOCKED` and sets status to `ACTIVE`. | Admin | PRD §7.6; §4.2 p6 |
| BR-039 | Confirmed | Make Volunteer changes a user from `DONOR` to `VOLUNTEER`; Make Admin changes a user from `DONOR` or `VOLUNTEER` to `ADMIN`; these role changes are Admin-only and server-authorized. | Admin, Donor, Volunteer | PRD §7.6, §8; §4.2 p6 |
| BR-040 | Confirmed | Admin dashboard `/dashboard` has the same welcome section as Donor home and the p6 set of 3 featured cards: total user(Donors), total funding, total blood donation request. Card presence is confirmed; “total user(Donors)” calculation ASM-AMB-03 and total-funding classification/calculation ASM-AMB-02 remain unresolved and are not asserted. | Admin | PRD §7.6; §4.2 p6 |
| BR-041 | Confirmed | Volunteer dashboard home `/dashboard` is the same page as Admin Dashboard Home Page. | Volunteer | PRD §7.6; §4.3 p7 |
| BR-042 | Confirmed | Volunteer `/dashboard/all-blood-donation-request` uses the same page as Admin All Blood Donation Request Page; per §4.3 p7 page-specific rules, Volunteer can see all requests with filtering same as Admin and update donation status only; all other management actions on that page are restricted. Whether §2.1 p2 grants broader create/manage capability remains ASM-AMB-01 unresolved and is not asserted. | Volunteer | PRD §7.6; §4.3 p7, §2.1 p2 |
| BR-043 | Confirmed | Public Home Page at `/` has navbar (before login: logo, donation requests, login; after login: logo, donation requests, funding links, avatar dropdown with dashboard/logout), banner heading with “Join as a donor” → registration and “Search Donors” → search page, featured section, Contact Us form + contact number, and footer with useful links. | Guest, All authenticated | PRD §7.3 PR-022; §5 p7–8 |
| BR-044 | Confirmed | Public Blood Donation requests page shows only `pending` donation requests with recipient name, location, blood group, date, time, and View button. | Guest, All | PRD §7.3 PR-023; §6 p8 |
| BR-045 | Confirmed | Public pending listing does not include donor name, donor email, or donor contact details; only assignment-listed public fields are shown. | Guest, All | PRD §7.3 PR-023/PR-025; §6 p8 |
| BR-046 | Confirmed | Clicking View on a public pending request opens private details; if not logged in, the user is redirected to login. | Guest | PRD §7.3 PR-023; §6 p8, §7 p8 |
| BR-047 | Confirmed | Public search page has blood group, district, upazila selectors and a Search button; by default no donor data is shown; after clicking Search, donor list is shown based on the search. | Guest, All | PRD §7.3 PR-024; §9 p10 (Challenge) |
| BR-048 | Confirmed | Funding page is private; it shows all funds in tabular form with user name, fund amount, and funding date; a Give Fund button at top allows users to give fund via SSLCommerz or Stripe payment integration. Provider/currency/visibility details remain ASM-AMB-16. | Authenticated users | PRD §7.4 PR-026; §8 p9 |
| BR-049 | Confirmed | p9 states showing total funds on Admin and Volunteers dashboards is part of a challenging task, while p6 Admin Home lists total funding as a statistics card. Card presence is confirmed; relationship/overlap, classification and metric calculation remain ASM-AMB-02/03 unresolved (deferred validation trace; no invented pass/fail). | Admin, Volunteer | PRD §7.4 PR-026, §15.2; §4.2 p6, §8 p9 |
| BR-050 | Confirmed | JWT token verification must protect private APIs; role-based JWT authentication is required; missing/invalid token requests must not access private data. | All | PRD §7.5 PR-028; §10 p10, Tech Stack p12 |
| BR-051 | Confirmed | Roles and account statuses are server-owned; client-supplied role/status claims must not grant capabilities; frontend route protection is not a substitute for server-side authorization. | All | PRD §7.5 PR-028, §13; §2.1 p2, Tech Stack p12 |
| BR-052 | Confirmed | Public home, public pending listing, public search page, registration/login, and public content do not require JWT; private dashboards, profile, request management, private details, funding, admin, and volunteer surfaces require authentication and JWT-protected private APIs. | All | PRD §7.3, §7.5, §13; §5–§10 p7–10 |
| BR-053 | Confirmed | AI chatbot provides basic blood donation knowledge (donor eligibility, preparation, donation process, aftercare) in relevant, easy-to-understand responses and must clarify that users should consult a healthcare professional for personal medical advice. | Users (access scope ASM-AMB-17) | PRD §7.4 PR-027; §11 p10–11 |
| BR-054 | Confirmed | Chatbot provides general information only and must not replace professional medical advice, diagnosis, or treatment; provider/model/key/access/route/persistence/limit details remain ASM-AMB-17. | Users | PRD §7.5 PR-029, §12; §11 p11 |
| BR-055 | Confirmed | UI design must follow assignment requirements: dashboard layout uses sidebar not top navbar and is fully responsive; UI is unique and consistent; headings/button/navbar styles consistent; paragraph spacing, image sizes, alignment, equal-height cards, equal-size grid; use new X logo; responsive mobile/tablet/desktop; dashboard UI responsive, consistent color theme, full-width, general charts/graphs for quick data visualization, profile section. The p10 general charts/graphs requirement is confirmed; the specific p11 daily/weekly/monthly chart is OPT-003 Optional and exact chart forms/scope remain ASM-AMB-20 unresolved. | All | PRD §7.6, §10.7, §15.3; UI p9, Dashboard UI p10, Optional p11 |
| BR-056 | Confirmed | Delivery requirements: at least 20 meaningful client commits and 12 meaningful server commits; README with project name/purpose/live URL/key features/npm packages; frontend config keys and MongoDB credentials in environment variables; live deployment with no CORS/404/504 errors, no landing errors, no route-reload errors, logged-in user not redirected to login on private-route reload; submission includes Admin email/password, live link, client and server GitHub links; originality required. | Project team, Operators | PRD §14; §1 p1, Deployment p1–2, What to Submit p12 |

---

## 5. Unresolved business rules (must not be decided silently)

| ID | Status | Rule / unresolved question | Affected role(s) | Source (PRD §; PDF §/page) |
|---|---|---|---|---|
| BR-057 | Unresolved (ASM-AMB-01) | Confirmed §4.3 p7 page-specific rule: Volunteer views all requests with filtering and updates donation status only; other actions on that page restricted. Unresolved conflict: §2.1 p2 “Can create and manage donation requests” and whether broader capability exists; no rule chooses either interpretation. | Volunteer, Admin | PRD §4.4, §7.2 PR-021, §17; §2.1 p2 vs §4.3 p7 |
| BR-058 | Unresolved (ASM-AMB-02) | Confirmed p6 Admin Home lists 3 stat cards including total funding and p9 Funding Page exists. Unresolved: relationship with p9 challenging task for total funds on Admin/Volunteers dashboards, p6 “bonus section” wording, mandatory vs challenge/bonus classification, and metric rule. | Admin, Volunteer | PRD §7.6, §17; §4.2 p6, §8 p9 |
| BR-059 | Unresolved (ASM-AMB-03) | Confirmed p6 “total user(Donors)” card exists. Unresolved: total users of all roles vs donors only; calculation not fixed. | Admin | PRD §7.6, §17; §4.2 p6 |
| BR-060 | Unresolved (ASM-AMB-04) | Confirmed p7 Admin has same privilege as Donor from donor dashboard → “My Donation Requests Page” for all requests. Unresolved: broader p2 “all features” / whether Admin may donate, respond, or create requests elsewhere. | Admin, Donor | PRD §7.6, §17; §2.1 p2, §4.2 p7 |
| BR-061 | Unresolved (ASM-AMB-05) | Confirmed p2 initial Admin via database edit and p6 All Users promotion buttons exist. Unresolved: relationship/procedure, demotion, blocking Admin/self, and blocking/unblocking privileges for Admin accounts. | Admin | PRD §4.2, §7.6, §17; §2.1 p2, §4.2 p6 |
| BR-062 | Unresolved (ASM-AMB-06) | Confirmed “Content management” is mentioned in Objective p1 and Admin role p2; completely undefined. No content rules or pass/fail behavior may be invented. | Admin | PRD §4.1, §7.6, §17; §1 p1, §2.1 p2 |
| BR-063 | Unresolved (ASM-AMB-07) | Confirmed p8 Contact Us has form + contact number. Unresolved: form behavior, storage, submission target, reply process. | Guest, All | PRD §7.3, §10.2, §17; §5 p8 |
| BR-064 | Unresolved (ASM-AMB-08) | Confirmed only explicit routes in PDF. Unresolved: routes for public pending requests page, private details page, Funding page, Search page, and AI chatbot (deferred trace). | All | PRD §10.1, §17; §5–§11 p7–11 |
| BR-065 | Unresolved (ASM-AMB-09) | Confirmed p8 donate modal fields + pending→inprogress confirmation. Unresolved: which logged-in roles may donate/confirm, multiple donors per request, whether only `pending` accepts confirmation. | Donor, Admin, Volunteer | PRD §7.2 PR-019, §17; §7 p8 |
| BR-066 | Unresolved (ASM-AMB-10) | Confirmed p4 donor done/cancel controls, p7 Volunteer status-only page rule, p8 confirmation transition. Unresolved: complete role/transition matrix for Donor/Admin/Volunteer. | Donor, Admin, Volunteer | PRD §7.2, §17; §4.1 p4, §4.3 p7, §7 p8 |
| BR-067 | Unresolved (ASM-AMB-11) | Confirmed p2 default is non-privileged donor/user and working code `DONOR` is used; registration cannot choose privileged role. Unresolved: exact wording “donor”/“user” and canonical role enum/label. | Guest, Donor | PRD §4.2, §17; §3.1 p2 |
| BR-068 | Unresolved (ASM-AMB-12) | Confirmed p3 every user profile displays name, email, avatar, address, blood group. Unresolved: whether Admin/Volunteer promoted/DB-created profiles must carry avatar/blood group/district/upazila or how missing values are sourced. | Admin, Volunteer | PRD §4.2, §17; §2.1 p2, §4 p3 |
| BR-069 | Unresolved (ASM-AMB-13) | Confirmed ImageBB avatar upload required and frontend keys env vars. Unresolved: key placement, client/server upload, max size/type, failure/retry behavior. | All | PRD §7.1 PR-010, §17; §3.1 p2, §1 p1 |
| BR-070 | Unresolved (ASM-AMB-14) | Confirmed p10 search form selectors + Search button, no default data, list after search. Unresolved: whether all filters required/optional, result fields, donor-role scope, challenge scoring. | Guest, All | PRD §7.3 PR-024, §17; §9 p10 |
| BR-071 | Unresolved (ASM-AMB-15) | Confirmed JWT protects private APIs and role-based JWT auth required. Unresolved: Better Auth issuance, storage/transport, expiry/refresh, claims, logout/revocation, role/blocked freshness. | All | PRD §7.5, §13, §17; §10 p10, Tech Stack p12 |
| BR-072 | Unresolved (ASM-AMB-16) | Confirmed private Funding list + Give Fund via SSLCommerz/Stripe. Unresolved: provider choice, currency/amount limits, visibility/roles, confirmation/return/webhook, dashboard total-funds rule. | Authenticated users, Admin, Volunteer | PRD §7.4, §11, §17; §8 p9, Tech Stack p12 |
| BR-073 | Unresolved (ASM-AMB-17) | Confirmed chatbot basic knowledge + disclaimer. Unresolved: AI provider/model/API key, public vs authenticated access, route/placement, streaming, persistence/privacy, rate limits. | Users | PRD §7.4, §12, §17; §11 p10–11 |
| BR-074 | Unresolved (ASM-AMB-18) | Confirmed `BLOCKED` status exists and blocked user cannot create a donation request. Unresolved: login, viewing pages, responding/donating, funding, existing-session behavior. | Blocked users, All | PRD §4.2, §17; §3.1 p3, §4.1 p5 |
| BR-075 | Unresolved (ASM-AMB-19) | Confirmed Challenges/Optional headings and listed items. Unresolved: whether challenges are required for 100% marks or bonus tasks; scoring not asserted. | Project team | PRD §15, §17; Challenges p10, §4.1 p5, §8 p9 |
| BR-076 | Unresolved (ASM-AMB-20) | Confirmed p10 Dashboard UI lists general charts/graphs and p11 Optional Tasks lists specific daily/weekly/monthly chart as OPT-003. Unresolved: required chart forms/scope for general p10 requirement; specific chart remains optional, not mandatory. | Admin, Volunteer, Team | PRD §10.6, §15.3, §17; Dashboard UI p10, Optional p11 |
| BR-077 | Unresolved (ASM-AMB-21) | Confirmed detailed p4–5 Donor Dashboard requires creating/managing own requests. Unresolved source inconsistency: p2 Donor role summary omits request creation; detailed requirement retained without resolving wording discrepancy. | Donor | PRD §5.1, §17; §2.1 p2, §4.1 p4–5 |
| BR-078 | Unresolved (ASM-AMB-22) | Confirmed p7 Admin donor-equivalent actions from My Donation Requests page for all requests and p6 user/role management. Unresolved: scope of Admin “access to all features” (p2) beyond confirmed pages; whether Admin can create/donate elsewhere. | Admin | PRD §4.1, §17; §2.1 p2, §4.2 p7 |
| BR-079 | Unresolved (ASM-AMB-23) | Confirmed p4–p5 Delete shows confirmation and deletion occurs. Unresolved: hard vs soft delete, audit retention, effect on related donor/funding data. | Donor, Admin | PRD §7.2 PR-017, §17; §4.1 p4–5 |

---

## 6. Decision tables

### 6.1 Account status transitions

| From | To | Actor | Trigger | Guard | Effect / notes |
|---|---|---|---|---|---|
| (new) | `ACTIVE` | System | Registration | Valid registration fields | Default role `DONOR`; status `ACTIVE` (p2–3). |
| `ACTIVE` | `BLOCKED` | Admin | Block action on All Users | Target status is `ACTIVE` | User status becomes `BLOCKED`; blocked cannot create donation requests (p5–6). |
| `BLOCKED` | `ACTIVE` | Admin | Unblock action on All Users | Target status is `BLOCKED` | User status becomes `ACTIVE` again (p6). |
| `BLOCKED` | Any | — | Login/view/respond/donate attempts | Unresolved ASM-AMB-18 | No rule invented beyond cannot create donation request. |

### 6.2 Role change actions

| Action | Allowed actor | From role | To role | Status |
|---|---|---|---|---|
| Make Volunteer | Admin | `DONOR` | `VOLUNTEER` | Confirmed (p6) |
| Make Admin | Admin | `DONOR` or `VOLUNTEER` | `ADMIN` | Confirmed (p6) |
| Initial Admin bootstrap | Database edit | Any user record | `ADMIN` | Confirmed (p2); procedure ASM-AMB-05 |
| Demote / block Admin / block self | Admin | `ADMIN`/other | Any | Unresolved ASM-AMB-05 |
| Volunteer create/manage requests | Volunteer | N/A | N/A | Unresolved ASM-AMB-01 (§2.1 vs §4.3) |

### 6.3 Donation request status transitions

| From | To | Actor | Trigger | Guard | Effects / notes |
|---|---|---|---|---|---|
| (new) | `pending` | Donor (creator) | Request button on create form | Valid fields; `ACTIVE` user only | Default status; no status input on form (p5). |
| `pending` | `inprogress` | Authenticated user confirming donation (roles unresolved ASM-AMB-09) | Confirm in Donate modal | Request status `pending` (guard not explicitly stated beyond flow; see ASM-AMB-09) | Sets status `inprogress`; donor name/email from logged-in user shown in modal and donor info shown while inprogress (p4, p8). |
| `inprogress` | `done` | Donor (own request, p4); Admin donor-equivalent from My Donation Requests (p7); other role transitions unresolved ASM-AMB-10 | Done button | Status is `inprogress` | Status `done`; Done/Cancel buttons hidden (p4). |
| `inprogress` | `canceled` | Donor (own request, p4); Admin donor-equivalent from My Donation Requests (p7); other role transitions unresolved ASM-AMB-10 | Cancel button | Status is `inprogress` | Status `canceled`; Done/Cancel buttons hidden (p4). |
| `done` | Any | — | Any further action | Not specified | No further transition specified; buttons hidden; no reopening rule invented. |
| `canceled` | Any | — | Any further action | Not specified | No further transition specified; buttons hidden; no reopening rule invented. |
| Any | Any | Volunteer | Update donation status only (p7) | Transition scope unresolved ASM-AMB-10 | Role/transition matrix must be clarified before fixing rules. |

### 6.4 Request ownership and action entitlements

| Actor | Own requests | All users’ requests | Create | View details | Donate/confirm | Edit/Delete | Update status |
|---|---|---|---|---|---|---|---|
| Guest | No | Public pending fields only | No | No (redirect login) | No | No | No |
| Donor | Yes | Public pending listing + own | Yes if `ACTIVE` | Own (and other private details as authenticated per p8) | Yes (p2, p8; role/duplicate ASM-AMB-09) | Own only | Own `inprogress→done/canceled` (p4) |
| Volunteer | Unresolved ASM-AMB-01 | View all with Admin-equivalent filtering (p7) | Unresolved ASM-AMB-01 | Yes (authenticated) | Unresolved ASM-AMB-01/10 | No per §4.3; unresolved vs §2.1 | Status only (p7; transitions ASM-AMB-10) |
| Admin | Manage all users’ requests (p7) | Yes | Unresolved ASM-AMB-22 | Yes | Unresolved ASM-AMB-04 | Yes (same as donor from My Donation Requests for all, p7) | Same as donor for all (p7; transitions ASM-AMB-10) |

### 6.5 Public visibility rules

| Surface | Required authentication | Allowed data | Source |
|---|---|---|---|
| Home `/` | No | Public navbar/banner/featured/contact/footer | §5 p7–8 |
| Public Blood Donation requests page | No | Only `pending` requests: recipient name, location, blood group, date, time, View | §6 p8 |
| Public Search page | No | No donor data by default; donor list after Search (scope ASM-AMB-14) | §9 p10 |
| Private request details | Yes; JWT private API | All creation information + donate modal | §7 p8 |
| Dashboard/profile/requests/funding/admin/volunteer | Yes; JWT private API | Assignment-specified role views; funding table shows user name/amount/date | §4 p3–7; §8 p9 |
| Chatbot | Unresolved ASM-AMB-17 | Basic knowledge + healthcare-professional disclaimer | §11 p10–11 |

---

## 7. Rule evaluation flows

### 7.1 Registration and account status

```mermaid
flowchart TD
    A[Guest submits registration] --> B{Required fields valid?}
    B -- No --> R[Reject with safe error]
    B -- Yes --> C[Create account role DONOR status ACTIVE]
    C --> D[Profile editing available at /dashboard/profile]
    D --> E{Admin action on All Users}
    E -- Block active --> F[Status BLOCKED; cannot create donation requests]
    E -- Unblock blocked --> G[Status ACTIVE]
    E -- Make Volunteer --> H[Role VOLUNTEER]
    E -- Make Admin --> I[Role ADMIN]
```

### 7.2 Donation request lifecycle

```mermaid
flowchart TD
    A[Active Donor submits create form] --> B[Request status pending]
    B --> C[Visible on public pending listing and own dashboards]
    B --> D{Donate modal confirmed}
    D -- Yes --> E[Status inprogress; donor info name/email shown]
    E --> F{Donor/authorized action while inprogress}
    F -- Done --> G[Status done; buttons hidden]
    F -- Cancel --> H[Status canceled; buttons hidden]
    E --> I{Volunteer status update only}
    I --> J[Exact allowed transitions unresolved ASM-AMB-10]
```

### 7.3 Private API access check

```mermaid
flowchart LR
    A[Private API request] --> B{Valid JWT and server-side auth?}
    B -- No --> C[Reject; no private data exposed]
    B -- Yes --> D{Role/status permitted for capability?}
    D -- No --> C
    D -- Yes --> E[Perform action under BR rules]
    B -.-> U[JWT mechanics unresolved ASM-AMB-15]
```

---

## 8. Data validation and integrity rules

| Area | Rule | Source |
|---|---|---|
| Role | Only `ADMIN`, `DONOR`, `VOLUNTEER`; registration default `DONOR`; client-supplied privileged role ignored/rejected. | BR-001/BR-002; §2.1 p2, §3.1 p2 |
| Status | `ACTIVE`/`BLOCKED`; default `ACTIVE`; only Admin block/unblock changes status. | BR-003/BR-016; §3.1 p3, §4.2 p6 |
| Registration fields | All required fields from BR-004 present; confirm_password matches password. | BR-004/BR-005; §3.1 p2–3 |
| Blood group | Exactly 8 values `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`. | BR-006; §3.1 p2 |
| Location | District and upazila from bangladesh-geocode dataset; upazila belongs to district. | BR-007; §3.1 p2–3, p11 |
| Email immutability | Email cannot be changed via profile form or server update. | BR-021; §4 p3 |
| Donation request fields | Fields listed in BR-023 required for creation (read-only requester identity from logged-in user); status not accepted from form input. | BR-023/BR-024; §4.1 p5 |
| Donation status | Only `pending`, `inprogress`, `done`, `canceled`; default `pending`; transitions only per BR-025/BR-035/BR-028 as far as assignment defines; unresolved transitions remain ASM-AMB-10. | BR-025/BR-028/BR-035; §4.1 p4–5, §7 p8 |
| Ownership | Donor manages own requests only; Admin manages all users’ requests from the admin page; no cross-user access through Donor actions. | BR-033; §4.1 p4, §4.2 p7 |
| Public contract | Public pending page shows only assignment fields; donor email/contact not shown publicly. | BR-045; §6 p8 |
| Funding | Funding table fields name/amount/date; Give Fund integration; provider mechanics unresolved ASM-AMB-16. | BR-048; §8 p9 |
| Chatbot | Must include healthcare-professional disclaimer; general information only. | BR-053/BR-054; §11 p11 |

---

## 9. Security-related business invariants

1. **Server-side authority:** roles/status/ownership are enforced server-side; frontend route protection and hidden buttons are not authorization controls (BR-051; PRD §13).
2. **JWT private APIs:** all private APIs require verified JWT; public pages/search/register/login do not (BR-050/BR-052; §10 p10).
3. **Public/private data separation:** public pending listing contains only `pending` request fields and no donor contact/email; details page requires login (BR-044–BR-046; §6 p8, §7 p8).
4. **Credential and env security:** frontend configuration keys and MongoDB credentials are environment variables; no secrets in source/logs (BR-056; §1 p1).
5. **Role escalation prevention:** registration always creates the default non-privileged donor role (working code `DONOR`; exact label ASM-AMB-11 unresolved); Admin role/status actions are server-authorized (BR-002/BR-039/BR-051).
6. **Email immutability:** profile and server updates cannot change email (BR-021).
7. **Chatbot safety:** medical-advice disclaimer and general-information boundary (BR-053/BR-054; §11 p11).
8. **Ambiguity safety:** no unresolved ASM-AMB rule is implemented as a guessed policy (BR-057–BR-079; PRD §17).

---

## 10. Exceptional business scenarios

| Scenario | Business outcome | Rule / status |
|---|---|---|
| Password and confirm_password differ | Registration rejected. | BR-005 |
| Invalid blood group or district/upazila mismatch | Registration/profile update rejected. | BR-006/BR-007 |
| Registration attempts to become Admin/Volunteer | Account still only created as `DONOR`; no privileged role from registration. | BR-002; PRD §7.1 |
| Blocked user tries to create donation request | Rejected; only `ACTIVE` users can create. | BR-017; p5 |
| Admin clicks block on blocked user or unblock on active user | Action only applies to matching status; no invalid status. | BR-016/BR-038; p6 |
| Admin blocks/demotes Admin or self | Unresolved; must be clarified. | BR-061 (ASM-AMB-05) |
| Profile edit attempts to change email | Email update rejected/ignored; email remains unchanged. | BR-021 |
| Donor tries to edit/delete another user’s request | Denied; Donor manages own only. | BR-033 |
| Donor opens details of another user’s pending request | Private details accessible to authenticated users per p8; actions restricted by ownership/role (donate roles ASM-AMB-09). | BR-034/BR-035 |
| Volunteer attempts create/edit/delete or management action other than status update | §4.3 restricts; conflict with §2.1 remains unresolved — must not decide silently. | BR-057/BR-042 (ASM-AMB-01) |
| Donation confirm on non-`pending` request or duplicate donor | Unresolved; must be clarified. | BR-065 (ASM-AMB-09) |
| Non-Admin calls user management/role change API | Denied; Admin-only server enforcement. | BR-039/BR-051 |
| Public search submitted with no match | Donor list empty after search; fields/result scope ASM-AMB-14. | BR-047 |
| Missing/invalid JWT on private API | Rejected; no private data exposed. | BR-050 |
| Logged-in user reloads private route | Must remain logged in and not redirect to login; no error. | BR-056; Deployment p2 |
| Payment provider fails/cancels | No invented behavior; provider mechanics unresolved ASM-AMB-16; secrets must not be exposed. | BR-072 (ASM-AMB-16) |
| Chatbot unavailable | Safe failure; no secret exposure; disclaimer remains part of chatbot requirement. | BR-053/BR-054 |
| Contact form submitted / content management used | Behavior undefined; no invented workflow. | BR-062/BR-063 (ASM-AMB-06/07) |

---

## 11. Validation and verification checklist

1. Every confirmed rule BR-001–BR-056 is supported by SRS v2.1 and PRD v2.1/PDF pages, while unresolved aspects noted in a confirmed rule remain governed by the corresponding ASM-AMB item.
2. Every unresolved rule BR-057–BR-079 maps one-to-one with `ASM-AMB-01`–`ASM-AMB-23`; no ambiguity is resolved, merged, renumbered, or removed. Confirmed surrounding requirements are identified separately within each unresolved rule.
3. All status values used in this document are `pending`, `inprogress`, `done`, `canceled`.
4. All roles used in this document are `ADMIN`, `DONOR`, `VOLUNTEER`.
5. Challenge/optional classification: pagination (BR-032) and total-funds dashboard display (BR-049) are challenge; optional animation/PDF/chart tasks are not business rules (handled in SRS/PRD).
6. No rule invents payment provider, chatbot provider, routes, omitted permissions, or content-management behavior.
7. Source references use PRD section and PDF page/section.

---

## 12. Unresolved decisions and ambiguity reference index

| ID | Related BR | Status |
|---|---|---|
| ASM-AMB-01 | BR-057 | Unresolved |
| ASM-AMB-02 | BR-058 | Unresolved |
| ASM-AMB-03 | BR-059 | Unresolved |
| ASM-AMB-04 | BR-060 | Unresolved |
| ASM-AMB-05 | BR-061 | Unresolved |
| ASM-AMB-06 | BR-062 | Unresolved |
| ASM-AMB-07 | BR-063 | Unresolved |
| ASM-AMB-08 | BR-064 | Unresolved |
| ASM-AMB-09 | BR-065 | Unresolved |
| ASM-AMB-10 | BR-066 | Unresolved |
| ASM-AMB-11 | BR-067 | Unresolved |
| ASM-AMB-12 | BR-068 | Unresolved |
| ASM-AMB-13 | BR-069 | Unresolved |
| ASM-AMB-14 | BR-070 | Unresolved |
| ASM-AMB-15 | BR-071 | Unresolved |
| ASM-AMB-16 | BR-072 | Unresolved |
| ASM-AMB-17 | BR-073 | Unresolved |
| ASM-AMB-18 | BR-074 | Unresolved |
| ASM-AMB-19 | BR-075 | Unresolved |
| ASM-AMB-20 | BR-076 | Unresolved |
| ASM-AMB-21 | BR-077 | Unresolved |
| ASM-AMB-22 | BR-078 | Unresolved |
| ASM-AMB-23 | BR-079 | Unresolved |
