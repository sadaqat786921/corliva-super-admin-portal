# AGENTS.md — CORLIVA Super Admin Portal

Read this before changing anything. This app is a finished, approved design. Do **not** redesign it, restyle it, swap the layout, add Tailwind, add a UI kit, or "modernise" it. Only make the change you are asked for, in the same style.

## What this is
CORLIVA is a home care platform. This repo is the **Super Admin** (Platform Admin) web portal. The signed-in person is **Nadia Karim**, Platform Admin at **CORLIVA** — she looks after **every agency** on the platform, not one agency. It is a clickable React prototype with built-in demo data. It shares its design system with the Agency Admin, Care Coordinator, Care Supervisor, Director of Nursing, HR Officer, Finance Officer, Caregiver and Client & Family portals.

From the BRD (Platform Admin — platform-level access and edit rights; 3.2 Scope: commercial multi-agency subscription management, SMS and WhatsApp, certified EVV / state aggregator connections, AI assistant / document reading / workload check; UM-01 to UM-09; AUD-01 to AUD-06; permission principles; non-functional rules for session security, backup and recovery, monitoring, environment separation and retention; NOT-07 delivery failures): the Platform Admin **adds agencies and their first Agency Admin, manages plans and subscriptions, switches features on per agency, keeps the permission matrix, runs connections, sign-in security, backups and record keeping, and reads the platform-wide audit history**.
**No access** to client care records, care plans, visits, caregivers' documents, pay or an agency's own invoices to its clients. Support access to an agency is **view only, time-limited, with a reason, and the Agency Admin is told**.

## Stack
- React 19 + Vite + TypeScript. Only extra packages: `react-router-dom` and `lucide-react`. Plain web app at the top level of the repo: `index.html` (with `<div id="root">`) and entry `src/main.tsx`. No backend, no API calls, no `.env`.
- `HashRouter` (keep it — the app must work from any static host and in Figma Make)
- Icons: `lucide-react` only
- Styling: plain CSS in `src/styles.css` using CSS variables. **No Tailwind, no CSS reset libraries, no styled-components.**
- Font: Inter, from the font files in `src/fonts` (`src/fonts/inter.css`, imported in `src/main.tsx`). No Google Fonts link.
- Images live in `public/images/` and are referenced with relative paths like `./images/corliva-logo-white.svg`

## Design system (mirrors the Figma file "Corliva", page "03 · Foundations & Components")
- Page background: brand blue `--bg-page #105CBC`. The sidebar sits directly on the blue.
- Sidebar: width 236px, white text and icons, uppercase section labels (11px semibold), nav items 44px tall. The **active item is a white pill** (radius 37px) with dark text `#292D32`.
- Main content: a rounded light panel `--bg-panel #F8F6F6`, radius 24px, with a white header bar (radius 8px, border `#E5EAF1`, height 59px).
- Cards: white, 1px border `#E5EAF1`, radius 12px.
- Primary action colour `--action-primary #0E66D4`. Status colours: success `#18794A`, warning `#9A5B00`, danger `#C0322B`, each with a soft background.
- Status is always a **word plus a colour** (chips), never colour alone.
- Every token is in `:root` at the top of `src/styles.css`. Use the variables; don't hard-code new colours.

## Writing style
The client is non-technical and over 50. Use short, plain English: "Add an agency", "Pause agency", "Record payment", "Not delivered", "Keeping records". No jargon (no "tenant", "RBAC", "SSO", "MFA", "webhook", "SLA").

## Rules that must keep working
- **Agency status** (`src/data/platform.ts → STATUS_ABOUT`): Trial · Active · Payment late · Paused · Closed.
  - **Add an agency** (`/agencies/new`): details, 30-day free trial or paid plan, first Agency Admin. Duplicate agency names and emails that already have an account are refused. An invite is emailed; the agency starts with set-up 0 of 4 (Agency details, Branches, Services, Invite the team — the same 4 steps as the Agency Admin portal). A paid start sends the first invoice (due in 14 days).
  - Trial: **Start paid plan** (sends the first invoice) or **Extend trial** (up to 30 days at a time, reason).
  - **Pause** (reason): nobody at the agency can sign in; every record kept. **Restart** (reason) goes back to Trial, Active or Payment late.
  - **Close** (reason + type the agency's name): nobody signs in, no more invoices, records kept read-only for the time in Keeping records; unpaid invoices stay open. Can't be undone here.
  - Recording payment of the late invoice turns **Payment late** back to Active; undoing a payment on a past-due invoice turns it back.
- **Plans** (`/plans`): price a month, limits (branches, clients, staff users — empty means no limit), features. Editing a plan used by agencies needs a reason and applies from each agency's next renewal. "Stop offering" hides a plan from new agencies; agencies on it keep it.
- **Change plan** on an agency: from next renewal (shown as "Changes to … on …", can be cancelled) or straight away. Warns when the agency is over the new plan's limits (nothing removed, they can't add more) and lists features that will be switched off.
- **Features** per agency: Family app, Text messages (SMS), WhatsApp, State EVV connection, AI assistant, AI document reading, AI workload check. A feature can only be switched on if it's **in the plan and its connection works** (`featureBlock`). AI features show what data the AI may see before switching on. Switching off needs a reason.
- **Subscriptions** (`/subscriptions`): Waiting for payment / Late / Paid / Cancelled / Renewals coming up. CORLIVA doesn't take payments — money arrives by bank, card or cheque and is recorded (day, how, reference; full amount only). Undo payment and Cancel invoice need a reason. Renewals list agencies renewing in 30 days with no invoice yet → **Send invoice** (uses the planned new plan if it starts then).
- **Support access**: reason, 30 minutes / 1 hour / 4 hours, view only, the Agency Admin is told, ends on its own or **End now**, every opening kept. Not possible for closed agencies.
- **People** (`/users`): office staff at every agency. Resend invite, Send password reset, Sign out everywhere, Change role (reason), Switch off / back on (reason). **The only active Agency Admin of an agency can't be switched off or moved to another role.** People at a paused or closed agency see why they can't sign in. Passwords are never shown.
- **Roles and permissions** (`/roles`): role × area × See / Add / Change / Approve / Download / Manage (the BRD's read, create, edit, approve, export, admin). Editing makes a new version (reason) that is **waiting for sign-off** — agencies keep the signed-off version until **Record sign-off** (who, date). Locked: an Agency Admin always manages users and roles; families can only see and send requests.
- **Connections** (`/integrations`): Email (can't be switched off), Text messages, WhatsApp (waiting for approval), State EVV (problem), AI provider (what data it may see, nothing kept by the provider, a person checks every result). Check now, Change settings (reason), Connect / Disconnect (reason). **Not delivered** (NOT-07): CORLIVA tries 3 times on its own; **Try again** or **Close** (reason, e.g. agency told).
- **System** (`/system`): How it's running (errors — Mark as looked at; right now checks), Sign-in security (sign out after no use, code again after, shortest password ≥ 8, lock after wrong tries, security code by text or email, who must use a code — Agency Admin always; saving needs a reason), Backups (nightly; a failed one is flagged; **Ask to restore** with a reason → needs a second Platform Admin; cancel with a reason), Live and test (kept apart; real records never copied to Test), Keeping records (waiting for approval; change a rule with a reason; Record approval).
- **Audit history** (`/audit`): every change — who, when, what, record, before → after, reason. Filters by agency and type, search, CSV download (the download itself is recorded). **Read only — nobody can change or delete it.**
- Nothing is ever deleted. Every change is recorded in the record's history and in Audit history.

## Structure
```
src/
  styles.css               design tokens + all component styles
  data/seed.ts             demo data: plans, agencies (Royality Home Care = the same agency and people as the other portals), people, subscription invoices, permissions, connections, not-delivered items, errors, backups, security, record keeping, audit
  data/platform.ts         status words and colours, invoice state, set-up steps, plan usage and limits, feature rules, CSV download
  data/store.tsx           app state (saved in sessionStorage), changeAgency / changeUser (history + audit), toasts, Reset demo data
  components/ui.tsx        Button, Field, Input, Select, Chip, Modal, Tabs, Toggle, StatTile, AlertBanner, EmptyState, ReasonDialog, Pager, ...
  components/Shell.tsx     sidebar + header (search agencies / people / invoices, date, alerts, profile menu)
  components/PlatformBits.tsx  back link + DetailHead, HistoryList
  pages/                   Dashboard, Agencies (+ NewAgency, AgencyDetail), Users (+ UserDetail), Subscriptions (+ SubscriptionDetail),
                           Plans (+ PlanDetail), Roles, Integrations (+ IntegrationDetail), System, Audit, Settings, Auth
```

## Demo data
Six agencies: **Royality Home Care** (Active, Standard, North and South Branch, Agency Admin Fred Morgan, the same 8 office people as the Agency Admin portal — Daniel Reed's invite is waiting, Tom Walsh is switched off), **Sunrise Home Health** (Active, Plus, WhatsApp and AI on), **Golden Years Care** (Trial, 2 of 4 set-up steps), **Harbor Care Partners** (Payment late — SUB-1044 is 18 days late; its State EVV sends are refused), **Maple Senior Services** (Paused while moving offices), **Evergreen Home Aides** (Closed). Plans: Starter $149, Standard $349, Plus $699, Pilot (old, not offered) — sample prices. Permissions version 3 signed off by Fred Morgan. WhatsApp is waiting for approval; last Tuesday's backup failed; record keeping is waiting for approval. Every change is saved in **sessionStorage**. **Reset demo data** is in the profile menu and at the bottom of Settings.

## Demo sign-in
Any email and any password → **Sign in** → security code **246810** → **Verify and sign in**. Opens **My work** (signed in as Nadia Karim, Platform Admin).

## Screens (full screens, never side panels; pop-ups only for small decisions)
- **My work** (`/`) — greeting, 4 numbers (agencies using CORLIVA, late subscription payments, renewals in 30 days, how the platform is running), **Needs you now** (late payments, connection problems, not delivered, restore requests, failed backup, new errors, Agency Admin invites not used, agencies still setting up, renewals to invoice, permissions waiting for sign-off, record keeping waiting for approval, open support access), agencies by status, trials, latest changes.
- **Agencies** (`/agencies`) — All / Active / Trial / Payment late / Paused / Closed; search; Add an agency.
- **Agency** (`/agencies/:id`) — tabs Overview (details — Edit, set-up checklist — Send a reminder, Agency Admin — Resend invite, size, subscription), People (Invite an Agency Admin), Subscription (plan, usage against limits, Change plan, invoices), Features, Support access, History. Actions by status: Start paid plan, Extend trial, Pause / Restart, Close.
- **People** (`/users`, `/users/:id`) — filters by agency, role, status; person screen with details, signing in (security code, password), history and the actions above.
- **Subscriptions** (`/subscriptions`, `/subscriptions/:id`) — numbers, tabs, renewals; invoice as the agency sees it (print), payment, agency, history; Record payment, Send a reminder, Undo payment, Cancel invoice.
- **Plans** (`/plans`, `/plans/:id`, `/plans/new`) — plan cards; plan screen with price, limits, features, agencies on it, history; Stop offering / Offer again.
- **Roles and permissions** (`/roles`) — matrix per role, Edit permissions → Save as version → Record sign-off; versions.
- **Connections** (`/integrations`, `/integrations/:id`) — connection cards and Not delivered; connection screen with settings, not delivered for that channel, agencies using it, changes.
- **System** (`/system`) — How it's running / Sign-in security / Backups / Live and test / Keeping records.
- **Audit history** (`/audit`).
- **Settings** — profile, password, where you're signed in, Reset demo data.

## Waiting for the client
- Plan names, prices, limits and which features are in which plan (now: sample Starter / Standard / Plus).
- Trial length and how payment is taken (now: 30 days; bank, card or cheque recorded by hand).
- How long records are kept (now: suggested times, waiting for approval with legal advice).
- Who signs off the permission matrix for all agencies (now: recorded by name).
- Is there more than one Platform Admin? (Now: restores need a second one to check.)

## Other roles
- **Agency Admin** — `sadaqat786921/Corliva-agency-admin-portal` (runs one agency: users, branches, services, rules; finishes the set-up started here).
- **Care Coordinator** — `sadaqat786921/Corliva-care-cordinator-portal`.
- **Care Supervisor** — `sadaqat786921/Corliva-care-supervisor-portal`.
- **Director of Nursing** — `sadaqat786921/Corliva-don-portal`.
- **HR Officer** — `sadaqat786921/Corliva-hr-officer-portal`.
- **Finance Officer** — `sadaqat786921/corliva-finance-officer-portal`.
- **Caregiver** — `sadaqat786921/corliva-caregiver-portal`.
- **Client & Family** — `sadaqat786921/corliva-client-family-portal`.

## Run
```
npm install
npm run dev     # preview
npm run build   # must finish with no errors
```
