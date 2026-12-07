# Shifora

**Diabet bemorlarini shifoxonadan keyin kuzatish tizimi** — a hospital-to-home
diabetes monitoring MVP. The entire user interface is in Uzbek; code, tables and
API routes are in English.

The product answers one question:

> After a diabetes patient leaves the hospital, how does the care team know
> whether the patient is following the approved plan, and whether something
> needs attention?

## Medical safety boundaries

These are enforced by the design, not just documented:

- The platform **does not diagnose**, prescribe, or change a dose.
- AI is a **suggestion layer only**. Every AI output is labelled **"AI tavsiyasi"**
  and cannot become active on its own — a nurse or doctor must approve the plan.
- Clinical thresholds, escalation windows and medication priority are **per-patient
  configuration approved by staff**, never universal constants in code.
- Reminders and escalation are handled by a **deterministic rules engine**, not AI.
- The platform never tells a patient to take an extra dose. It reminds, records,
  and escalates to a human.
- Manual entry only. No fake device data: CGM/wearable integration is declared as
  planned, and the code has an empty provider registry ready for a real one.

## Running it

Two processes. From the project root:

```bash
cd server && npm install && npm run seed && npm start
```

```bash
cd web && npm install && npm run dev
```

Then open http://localhost:5173. The API runs on port 4000; the dev server
proxies `/api` to it.

To rebuild the demo hospital from scratch at any time:

```bash
cd server && npm run reset
```

For a single-process deployment, build the client first — the API then serves it:

```bash
cd web && npm run build && cd ../server && npm start
```

## Demo accounts

| Rol | Telefon | Parol |
| --- | --- | --- |
| Hamshira (Dilnoza Rahimova) | `901112233` | `hamshira` |
| Shifokor (Anvar Qodirov) | `901112244` | `shifokor` |
| Administrator (Nodira Yusupova) | `901112255` | `admin` |
| Bemor (Zilola Karimova) | `901234567` | `bemor` |
| Bemor (Bahodir To'xtayev) | `901234570` | `bemor` |
| Yaqin kishi (Sardor Karimov) | `901234568` | `yaqin` |
| Yaqin kishi (Nilufar To'xtayeva) | `901234571` | `yaqin` |

The login screen lists these too — clicking one fills the form.

The seed builds one hospital with 128 patients. Their statuses, adherence figures
and alerts are **not written in by hand**: the seed generates 14 days of history
and runs it through the real care-plan approval and alert-engine code, so the
dashboard shows what the running system would actually produce.

## Architecture

One backend, one database, three role-specific interfaces.

```
server/                     Node 20+ / Express, no build step
  src/db/schema.sql         Full relational schema
  src/db/seed.js            Demo hospital, generated through the real services
  src/lib/                  auth (scrypt + opaque session tokens), time, audit
  src/middleware/           requireAuth / requireRole / requireHospitalStaff
  src/services/
    access.js               Central patient-access gate for every role
    carePlan.js             Versioning, approval, task materialisation
    alertEngine.js          Deterministic rules, thresholds, escalation
    scheduler.js            Reminder + escalation loop (60s tick)
    aiService.js            Suggestion provider interface + local heuristic
    devices.js              Device integration registry (intentionally empty)
    reporting.js            Adherence / report aggregation
  src/routes/               REST API under /api

web/                        React + TypeScript + Vite
  src/lib/uz.ts             Every user-facing string, in one file
  src/components/           Shared UI, measurement forms, inline SVG charts
  src/pages/hospital/       Dashboard, patients, registration wizard, plans,
                            alert centre, reports, patient profile
  src/pages/patient/        Today's plan, medications, measurements, alerts, profile
  src/pages/caregiver/      Home, care, status, alerts
```

Storage is SQLite via Node's built-in `node:sqlite` — no native dependency to
compile. The data model is plain relational SQL and ports to PostgreSQL directly.

### Roles and routing

One authentication system with role-based routing. The landing screen only picks
which roles may sign in there; the user's role decides the destination:

| Rol | Marshrut |
| --- | --- |
| `nurse` / `doctor` / `hospital_admin` | `/shifoxona` |
| `patient` | `/bemor` |
| `caregiver` | `/yaqin` |

### Care plan lifecycle

A patient has at most one **active** plan. Editing never mutates it — a new draft
version is created, approved by a professional, and only then replaces the
previous one, which is archived alongside an immutable JSON snapshot recording
who approved it and when. Superseded future tasks are removed; history is kept.

### Alert engine

Thresholds live in `alert_rules`, scoped to a care plan and approved by staff.
The engine compares measurements against *those* values and hands the result to a
human. While an alert is open it is updated rather than duplicated; closing it
frees the dedup key so a genuine recurrence raises a fresh alert.

Escalation windows come from the care plan, per medication priority
(`Oddiy` / `Muhim` / `Juda muhim`). Nothing is hard-coded.

### Security

- Role-based access checked **server-side on every route** — never by hiding UI.
- Hospital-level isolation: staff cannot read another hospital's patients, plans,
  alerts or AI summaries.
- Caregiver access is explicit and permission-scoped (`caregiver_permissions`).
  Nothing about the medical record is exposed by default; ungranted fields come
  back as `null`, and the underlying endpoints refuse the request outright.
- Passwords hashed with scrypt; sessions are opaque, expiring tokens.
- `audit_logs` records logins, registrations, plan approvals, chart views,
  measurement entries, alert actions and AI usage.

### Extending it

- **Devices** — implement the `DeviceProvider` interface in `services/devices.js`
  and register it. Readings already carry a `source` column (`manual` today) and
  `device_ref`, so nothing in the schema changes.
- **AI** — register a provider with `registerAiProvider(name, provider)` and set
  `SHIFORA_AI_PROVIDER`. The approval workflow stays the same by construction.
- **Notifications** — `registerChannel(name, deliver)` in `services/notifications.js`
  adds SMS / Telegram / push next to the in-app channel.
- **Languages** — every string lives in `web/src/lib/uz.ts`.

## Uzbek terminology

Bemor · Hamshira · Shifokor · Shifoxona · Dori · Dori qabul qilish jadvali ·
Davolash va kuzatuv rejasi · Glyukoza · Qon bosimi · Belgi · Ogohlantirish ·
Eslatma · Davolashga rioya qilish · Gipoglikemiya · Giperglikemiya · Glyukometr

Patient status is a **monitoring workflow state, not a diagnosis**, and is always
shown as icon + word so it never depends on colour alone:

🟢 Barqaror · 🟡 E'tibor kerak · 🔴 Shoshilinch ko'rib chiqish

## Care-platform redesign (November 2026)

Run `npm run dev:web` and choose **Namuna tizimni ochish** on the sign-in screen. The browser-only demo contains 40 fictional patients, catalogue entries, readings, questions, alerts and approved plans. Demo data persists locally; the demo role selector lets you inspect nurse, doctor, patient and caregiver views. Demo tokens never call the real API. `resetDemoData()` in `web/src/lib/demo.ts` resets only the fictional browser data.

The patient medication calendar supports day/week/month/year views and bounded date navigation. Green circles show recorded intake, red circles show unconfirmed scheduled doses, and hollow white circles show waiting doses. Red does not establish that medicine was not taken. Future circles are schedule projections; historical confirmations come from stored dose records. Empty historical periods stay empty.

Clinic medication flow: **Dori kutubxonasi** adds catalogue metadata; a patient's **Davolash rejasi** selects medicines and sets the prescribed dose, meal instructions and exact times. Saving creates an inactive draft. A clinician reviews the chronological schedule, enters a reason, and explicitly approves it. The previous approved version remains in the history.

The shared nurse/doctor demo panel has a **40-patient pilot planning capacity**, not a universal safe staffing ratio. It assumes 300 protected monitoring minutes per staffed day: 80 record review + 80 follow-up + 20 missing-record contacts + 30 onboarding + 30 handoff/documentation + 60 reserve. These are hypotheses to measure in a stable-adult pilot; clinical acuity, actual task times, coverage and doctor review time determine the eventual limit. The doctor oversees the same 40 patients, not an additional 40. Method reference: [WHO WISN](https://www.who.int/tools/wisn).

Before deploying real-account catalogue support, apply the narrow idempotent migration `server/src/db/migrations/20261102_medication_catalog.sql` to the intended database. This task did not migrate the live database. The existing full `schema.sql` also contains the new table for fresh installations. The medication catalogue stores metadata, not prescribing recommendations.

Validation commands:

- `npm --prefix web run build`
- `node --test web/src/lib/demo.test.mjs`
- `npm --prefix server run test:unit` (does not require a database)
- `TEST_DATABASE_URL=postgres://127.0.0.1:PORT/DISPOSABLE_DB npm --prefix server test` (the integration suite resets and seeds its test database)

## December 2026 additions

**Platform (web/).** Tailwind v4 utilities are available (no preflight, so the existing CSS is untouched) and new
parts live in `web/src/components/kit/`: Ctrl/⌘+K command palette, collapsible sidebar (Ctrl/⌘+B, peeks open on
hover), notification popover, toasts (sonner), sortable patient table, care-plan approval queue with slide-to-confirm,
alert status history, 30-day adherence heatmap, pilot readiness checklist, animated KPI numbers, progress rings,
sliding segmented controls and the patient tab-bar pill. A read-only audit log screen (`/shifoxona/audit`) is
available to doctors and administrators, backed by `GET /api/audit` and by the demo clinic.

**SMS sign-in.** Patients and caregivers can sign in with a one-time SMS code (`/api/auth/otp/*`). It is disabled in
production until an SMS provider is registered in `server/src/services/sms.js` and `SMS_PROVIDER` is set; locally the
`console` provider prints codes to the server log. Apply `server/src/db/migrations/20261207_login_codes.sql` to the
production database before enabling it.
