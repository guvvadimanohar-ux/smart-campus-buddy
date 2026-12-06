# SmartCampus Buddy

A Next.js student portal for shared academic files, cohort timetables, campus events and confidential grievance tracking. The site uses Supabase Auth, PostgreSQL and private Storage. AI Buddy reads academic records and approved documents through server-side tools.

## Run on a Mac

1. Use Node 22.18 or newer. Install the locked dependencies with `npm ci`.
2. For a new installation, copy `.env.example` to `.env.local`. Preserve an existing local configuration. Keep the private file on your Mac.
3. In your staging Supabase project, open **Settings → API Keys**. Copy the project URL, the publishable key or legacy anon JWT, and the secret key or legacy service-role JWT into the corresponding variables. The private key must belong to the same project. The project reference, database password and Supabase account token serve different purposes.
4. Personal and college email addresses are accepted. Existing installations should apply 008_personal_emails.sql once.
5. Install the database as described below. In **Authentication → URL Configuration**, set the site URL to your staging origin. Add the local and hosted confirmation redirects ending in `/auth/confirm` and `/auth/confirm?flow=recovery`. Enable email/password sign-in and email confirmation. Configure transactional email for your institution.
6. Run `npm run dev` and open http://localhost:3000. Open `/api/health` to check whether the public catalog function and private upload metadata can be read. A 503 reports the failed dependency.

## Install on staging

The migrations support a fresh Supabase project and the recovered schema. They retain existing rows, revoke the old public complaint policies and hide legacy resource URLs that do not refer to verified private objects. Review any existing policies on storage.objects before applying to an existing project. A pre-existing policy that grants blanket object access can defeat bucket isolation. Existing duplicate timetable rows for the same cohort/day must be reconciled before applying the unique index.

For the first installation, run the following in the project folder on macOS. This copies the ordered SQL to the clipboard.

```sh
npm run --silent staging:sql | pbcopy
```

Open **Supabase → SQL Editor → New query**, paste, inspect, and run once. The installer wraps the ordered migrations in one transaction. A failure rolls it back. Keep applied migration history if applying individual files instead. Do not rerun the full installer after success. The SQL creates both private buckets. The vector extension must be available in the extensions schema.

Sign up, verify the email and inspect the new UUID in **Authentication → Users**. In SQL Editor promote only the intended account, substituting its verified UUID. Subsequent role changes can also use the admin-only set_campus_role function.

```sql
update public.profiles set role = 'admin' where id = '<verified user UUID>';
```

Use `grievance_staff` instead of `admin` for a desk reviewer. Staff and admins manage weekly schedules and date-specific overrides under `/manage`. Staff and admins manage events, approved documents and the grievance queue. Publish announcements through the announcements table using the admin role.

## Environment

| Variables | Purpose |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY | Project endpoint and browser-safe publishable credential |
| SUPABASE_SERVICE_ROLE_KEY | Private signed uploads, file operations, tracking, ingestion and rate limits |
| NEXT_PUBLIC_SITE_URL | Confirmation origin |
| LLM_ENDPOINT, LLM_MODEL, LLM_API_KEY | OpenAI-compatible chat completions service. For Groq use https://api.groq.com/openai/v1/chat/completions and a model available to your account |
| EMBEDDING_ENDPOINT, EMBEDDING_MODEL, EMBEDDING_API_KEY | Embeddings endpoint returning 1536-dimensional vectors. Configure the same model for the app and worker |
| CRON_SECRET | Random secret for Vercel’s scheduled cleanup request |
| RESEND_API_KEY, MAIL_FROM, STAFF_EMAIL | Verified sender and recipient for urgent grievance alerts |

## Project structure

| Directory | Responsibility |
| --- | --- |
| app/(auth), app/auth | Registration, login, profile editing, recovery and PKCE callback |
| app/api | Validated campus queries, signed transfers, grievance tracking, AI, readiness and cleanup |
| components/portal | Shared student and staff views, forms, upload progress and chat dialog |
| lib/db, lib/campus | Session/profile resolution, academic queries, date handling and calendar export |
| lib/validation, lib/resources, lib/grievances | Input contracts, content checks, upload lifecycle and desk workflow |
| lib/supabase, lib/http | Session-aware clients, private-key client and same-origin write guard |
| supabase/migrations, supabase/tests | Ordered schema, grants, policies, locking functions and rollback-only staging checks |
| workers | Approved PDF indexing, OCR, embeddings and urgent mail delivery |
| tests | Domain tests, production request tests and staging browser workflows |

## Important operation details

- File publication locks the upload session and uses its UUID as the published row ID. Completing the same upload again returns the same ID. Storage objects live at kind/owner/UUID.extension. PDF/JPEG/PNG signatures and the DOCX package are checked after storage. File checks do not constitute malware scanning.
- The download endpoint checks access, signs a 60-second URL and increments the count on issuance. Deletion removes the catalog row transactionally, then removes the object. A daily sweep retries incomplete deletions and abandons pending uploads older than 24 hours.
- Timetable lookups resolve the authenticated profile’s cohort. All class dates use Asia/Kolkata. Event calendar exports encode the underlying instant in UTC.
- Grievance receipts use a public ticket number and a separate random 256-bit token. Only a hash is stored. Reports are never tied to an account ID, so the dashboard requires the receipt to track a report. Only staff can see descriptions or internal notes. Admins can reopen a resolved case. Review hosting and proxy log retention before making privacy claims.
- AI Buddy shares a single backend between the page and dialog. It validates the selected read-only tool and its arguments. Academic retrieval uses the viewer’s session. Grievance records are excluded. The model provider processes the conversation and returned records. Document embedding providers process approved text.
- The worker queues PDF editions, extracts text by page, applies OCR to pages with insufficient text, indexes bounded chunks, then activates the edition atomically. Failed editions leave the previous version active. To retry a failed edition, set its state back to queued in the staff-operated database.
- Install Python 3.11+ and Tesseract on the worker host. In a virtual environment run `pip install -r workers/requirements.txt`. Inject the private environment through your process manager. Schedule `python workers/campus.py index` and `python workers/campus.py notify` every minute. The website’s Vercel deployment does not run these Python jobs. The notification email contains a staff-queue link and no grievance narrative.

### Run the workers in a container

Build from the worker directory so the image contains only the worker and its dependencies.

```sh
docker build -t smartcampus-worker ./workers
```

Configure two scheduled jobs on the worker host using this image. Pass `index` to one and `notify` to the other. Each invocation processes one batch and exits. For a staging run, pass the environment at runtime with `docker run --rm --env-file .env.local smartcampus-worker index` or the same command ending in `notify`. Set `NEXT_PUBLIC_SITE_URL` to a URL staff can open before using live mail delivery.

## Verification

```sh
npm run lint
npx tsc --noEmit
npm run build
npm test
npm audit
```

The Node tests run against the built Next request handler. They cover public rendering, anonymous redirects, API error status, personal and college email validation, consent, upload limits, file type checks, campus clock boundaries and iCalendar output.

Use a dedicated staging database to run `supabase/tests/access.sql` in SQL Editor. It creates short-lived access-control fixtures and rolls back. Test with two confirmed students and a separate staff reviewer. In a Python virtual environment install Playwright (`pip install playwright`, then `python -m playwright install chromium`). Export TEST_SITE_URL, TEST_EMAIL_A, TEST_PASSWORD_A, TEST_EMAIL_B and TEST_PASSWORD_B to the test process. Run `python tests/staging.py` for a real upload, completion retry, second-session download, forbidden deletion, owner delete and logout. Run `python tests/viewports.py` for five guest pages at four widths.

Before production, verify email confirmation and recovery via real mail, staff queue transitions, RAG citations for the correct edition, urgent email delivery, and failure recovery. Measure Lighthouse on a production build, separate from the development server.

## Vercel

Import the project with the Next.js preset. Add the environment variables for the intended Preview or Production environment. Apply migrations to the matching database, configure authentication redirects and supply the separate worker. Build and test a preview before promoting it. The daily cleanup is declared in vercel.json. Use different credentials and databases for staging and production.

## Recovery audit and removals

The previous login, signup and navigation trusted browser identity. Notes and papers saved browser-local references. The timetable, events and dashboard used hard-coded records. Both grievance pages read a local complaint list, and chat returned keyword-based claims. The home page displayed invented counts and a zero-trace guarantee.

Removed lib/data/mock-store.ts, the superseded lib/supabase/middleware.ts and root middleware.ts, and replaced supabase/schema.sql with migrations. Removed the recovered Navbar, Footer, MobileBottomNav, FloatingActionButton and AiChatWidget components in favor of the shared shell, resource dialog and shared chat. Removed the unused PostCSS config, Tailwind tooling, React Hook Form, clsx and tailwind-merge after replacing the old UI. Removed five unused starter SVGs, replaced the starter favicon with the campus bookmark, and removed the unused browser-client wrapper after switching to signed transfers. DESIGN.md records the current design decisions.

Have a lawyer review the policy pages. The campus operator must provide its legal identity, privacy contact, retention periods and erasure process for launch.
