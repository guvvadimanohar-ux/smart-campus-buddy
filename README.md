# SmartCampus Buddy

[Open the live website](https://smartcampus-buddy.vercel.app/) · [Sign in](https://smartcampus-buddy.vercel.app/login) · [Create an account](https://smartcampus-buddy.vercel.app/signup) · [Check service health](https://smartcampus-buddy.vercel.app/api/health)

SmartCampus Buddy brings course materials, class schedules, campus events and grievance tracking into one student portal. Students can find a past paper, check a schedule change or ask AI Buddy about an upcoming event. Staff manage campus information and review reports through a separate desk.

## Explore the portal

| Feature | What you can do |
| --- | --- |
| Student dashboard | Review recent materials, upcoming events and your academic schedule. |
| Notes and question papers | Browse shared files, upload resources, download a copy and remove your own uploads. |
| Timetable | Check the weekly schedule for your branch, semester and section, including date-specific changes. |
| Events | Browse the campus calendar and export events to a calendar app. |
| AI Buddy | Ask questions such as “What events are coming up?” and follow links to campus records. |
| Grievance desk | Submit a report without an account. The receipt shows the ticket number; use the private token to check status. |
| Staff workspace | Manage events, schedules and approved documents, update cases and keep internal notes. |

**Keep your grievance receipt.** Reports are separate from student accounts. Signing in again cannot recover a lost tracking token.

## How it works

The web app uses Next.js 16 App Router, React 19 and TypeScript. Tailwind CSS 4, Framer Motion and Three.js support the interface. Vercel hosts the web app and API routes. Supabase provides authentication, PostgreSQL and private file storage.

1. **Sign-in** — Supabase Auth verifies the user. The server reads their profile to determine their cohort and role.
2. **File sharing** — The server authorizes a signed upload and checks the stored file before publishing it. Retrying completion uses the same upload ID. Downloads use short-lived signed links.
3. **Campus questions** — AI Buddy uses read-only tools under the student's session. Grievance records are excluded. For document questions, a separate Python worker extracts approved PDF text, runs OCR where needed and indexes passages for retrieval.
4. **Grievances** — The database stores a hash of the tracking token. Staff can review case details and internal notes. The optional notification worker sends a link to the staff queue without including the report narrative.

## Run locally

Install Node.js 22.18 or newer, npm and Git. Use a separate Supabase project for development.

```sh
git clone https://github.com/guvvadimanohar-ux/smart-campus-buddy.git
cd smart-campus-buddy
npm ci
cp -n env.env.example.txt .env.local
```

### Configure the environment

Fill in `.env.local` using credentials from the same Supabase project; [the template](env.env.example.txt) lists the supported names. Keep this file out of Git. Only browser-safe values belong in variables starting with `NEXT_PUBLIC_`.

| Variables | Purpose |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY | Project endpoint and browser-safe publishable credential |
| SUPABASE_SERVICE_ROLE_KEY | Private signed uploads, file operations, tracking, ingestion and rate limits |
| NEXT_PUBLIC_SITE_URL | Confirmation origin |
| LLM_ENDPOINT, LLM_MODEL, LLM_API_KEY | OpenAI-compatible chat completions service. For Groq use https://api.groq.com/openai/v1/chat/completions and a model available to your account |
| EMBEDDING_ENDPOINT, EMBEDDING_MODEL, EMBEDDING_API_KEY | Embeddings endpoint returning 1536-dimensional vectors. Configure the same model for the app and worker |
| CRON_SECRET | Random secret for Vercel’s scheduled cleanup request |
| RESEND_API_KEY, MAIL_FROM, STAFF_EMAIL | Verified sender and recipient for urgent grievance alerts |

Set `NEXT_PUBLIC_SITE_URL` to `http://localhost:3000` for local development. Configure the model, embeddings and email credentials for the integrations you plan to run.

### Initialize Supabase

For a **fresh database**, run the following from the repository root on macOS.

```sh
npm run --silent staging:sql | pbcopy
```

On other platforms, run `npm run --silent staging:sql` and copy the SQL output. Review it in **Supabase → SQL Editor** and run it once. The installer creates the schema and private buckets. The migrations create the `vector` extension in the `extensions` schema if it is not already installed; check where it is installed if your project already uses pgvector. For an existing database, review migration history and apply only pending migrations.

In **Authentication → URL Configuration**, set the site URL to your app origin. Allow the following callbacks for local development and add the corresponding URLs for your hosted domain.

- `http://localhost:3000/auth/confirm`
- `http://localhost:3000/auth/confirm?flow=recovery`

Enable email/password authentication and email confirmation. Personal and college email addresses are supported. The confirmation route handles a PKCE code or a supported email token hash; for PKCE password recovery, open the email link in the browser where you requested the reset.

### Start the app

```sh
npm run dev
```

Open [localhost:3000](http://localhost:3000), create an account and verify your email. Check [local health](http://localhost:3000/api/health). A successful response looks like this.

```json
{"ready":true,"catalog":"ready","uploadMetadata":"ready"}
```

This checks the catalog function and upload metadata access. Test actual file transfers, email delivery and AI responses separately.

## Repository guide

| Directory | Responsibility |
| --- | --- |
| [`app/(auth)`](app/%28auth%29/), [`app/auth`](app/auth/) | Registration, login, profile editing, recovery and PKCE callback |
| [`app/api`](app/api/) | Validated campus queries, signed transfers, grievance tracking, AI, readiness and cleanup |
| [`components/portal`](components/portal/) | Shared student and staff views, forms, upload progress and chat dialog |
| lib/db, lib/campus | Session/profile resolution, academic queries, date handling and calendar export |
| lib/validation, lib/resources, lib/grievances | Input contracts, content checks, upload lifecycle and desk workflow |
| lib/supabase, lib/http | Session-aware clients, private-key client and same-origin write guard |
| supabase/migrations, supabase/tests | Ordered schema, grants, policies, locking functions and rollback-only staging checks |
| [`workers`](workers/) | Approved PDF indexing, OCR, embeddings and urgent mail delivery |
| [`tests`](tests/) | Domain tests, production request tests and staging browser workflows |

## Staff setup

Verify the intended account UUID under **Authentication → Users** before assigning a role. Use `grievance_staff` for a reviewer. Reserve `admin` for administrators who need role management or case reopening. The first administrator can be provisioned by the database operator in SQL Editor.

```sql
update public.profiles
set role = 'admin'
where id = '<verified user UUID>';
```

## Background jobs

The Vercel web deployment runs separately from the Python jobs. On a worker host with Python 3.11+ and Tesseract, install the dependencies in a virtual environment.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r workers/requirements.txt
```

Supply secrets through the worker host. Run these in a supervised scheduler, for example once per minute. `index` claims one approved document job; `notify` tries up to 20 pending alerts. Each invocation exits.

```sh
python workers/campus.py index
python workers/campus.py notify
```

The indexer activates a new document edition only after processing succeeds. Use the same 1536-dimensional embedding model in the web app and worker. For urgent alerts, configure a verified sender, staff inbox and reachable site URL.

## Testing

```sh
npm run lint
npx tsc --noEmit
npm run build
npm test
```

For browser tests, use a dedicated staging database, two confirmed student accounts and a separate staff reviewer. Configure test credentials locally according to the scripts in [`tests/`](tests/). Create or activate the root `.venv` first: the grievance and chat scripts explicitly use `.venv/bin/python`. The chat check runs a provider-backed event lookup and needs the target deployment’s AI provider configured.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install playwright
python -m playwright install chromium
npm run test:uploads
npm run test:grievances
npm run test:chat
```

Check upload retries, owner-only deletion, logout, ticket tracking and internal-note privacy. Also verify email recovery with a real inbox and compare AI answers with the calendar or approved document edition.

## Deploy to Vercel

1. Import the [GitHub repository](https://github.com/guvvadimanohar-ux/smart-campus-buddy) using the Next.js preset.
2. Add environment variables to the intended Vercel environment. Use separate Supabase projects for preview and production. Keep service credentials server-side.
3. Set the production site URL in Vercel and Supabase, then allow the production confirmation and recovery callbacks.
4. Apply pending migrations, deploy and check [production health](https://smartcampus-buddy.vercel.app/api/health). Redeploy after changing environment variables.
5. The schedule in [`vercel.json`](vercel.json) sends a daily request to `/api/resources/cleanup` at 02:00 UTC. Configure `CRON_SECRET` and the separate workers, then test sign-in, uploads and staff workflows.

## Operational notes

- Campus schedules use Asia/Kolkata. Calendar exports encode event times in UTC.
- File format checks do not scan for malware. Review storage access policies before opening uploads to a wider audience.
- Configure transactional email for confirmation and recovery. Urgent staff notifications use a separate delivery path.
- Review provider data handling, log retention and institutional privacy requirements before processing sensitive reports. AI providers may process conversations and retrieved academic content.
