# FinLedger

Financial operations workspace built with Python (FastAPI), SQLAlchemy, and a React frontend written in JavaScript. This repository currently delivers the initial sandbox foundation. The complete requested product remains in development.

![FinLedger overview using synthetic sandbox records](docs/screenshots/overview.png)

## Implemented workflows

- Choose a reusable public form or a request addressed to a particular customer. Configure editable or fixed fields and highlight identifying answers. Update published forms while keeping their link and historical receipts.
- Build and publish an itemized payment page at `/payments/new`, add custom questions, copy its random public URL, collect payer responses and download a PDF receipt after test payment completion.
- Monitor per-page response counts, completed payments, collected totals and individual answers in Payment pages.
- Register an account and organization, sign in, switch organizations and revoke the current session.
- Create customers and products with tenant-scoped persistent storage.
- Create idempotent sandbox payment records and resolve them as captured or failed.
- Inspect immutable balanced postings, workspace activity and payment details.
- View database-derived collections, payment method distribution and daily trends.
- Search and paginate records, export payment CSV, and select light, dark or system appearance.

## Local setup

Requires Python 3.13 and Node 24. Run from the repository root in PowerShell.

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r apps/api/requirements.txt
Set-Location apps/api
..\..\.venv\Scripts\alembic upgrade head
..\..\.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000
```

In a second terminal, run the frontend.

```powershell
Set-Location apps/web
npm ci
npm run dev
```

Open the URL printed by Vite. Register a new workspace to begin with empty records. The local fallback database is `apps/api/finledger.db`. API documentation is available at `http://127.0.0.1:8000/docs`.

For synthetic demonstration records, set a unique `DEMO_PASSWORD` of at least 12 characters and run `python -m app.seed` with the virtual environment Python from `apps/api`. Sign in as `demo@finledger.example.com`. Seeding is explicit and idempotent. All demonstration records carry sandbox evidence.

## PostgreSQL development

Copy `.env.example` to `.env`, choose a local database password, then run `docker compose up --build`. The frontend is served at `http://127.0.0.1:8080`. Compose runs the migration before the API starts. Use `docker compose exec -e DEMO_PASSWORD api python -m app.seed` to seed when `DEMO_PASSWORD` is set in your shell.

Compose is a development configuration. The API uses a restricted non-owner role with tenant row-level policies; migrations use a separate owner connection. Redis, RabbitMQ and Mailpit can be started with the `extensions` profile for subsequent work. Their consumers are pending.

## Verification

```powershell
Set-Location apps/api
..\..\.venv\Scripts\python -m pytest tests -q
Set-Location ../web
npm test
npm run build
```

The tests exercise capture replay, idempotency conflicts, tenant isolation, viewer permissions, CSRF, revocation, failed payments and integer amount validation. SQLite tests do not establish PostgreSQL concurrency or Row-Level Security guarantees.

## Deploy to Render

This repository is ready for one-click deployment on [Render](https://render.com) via the included [`render.yaml`](render.yaml) Blueprint and root [`Dockerfile`](Dockerfile).

1. Connect `https://github.com/MeowMan007/stealthproject.git` in Render as a **Blueprint** (or **New > Blueprint**).
2. Render provisions:
   - **`finledger-db`**: Managed PostgreSQL database (`finledger`).
   - **`finledger`**: Unified Docker Web Service built from the root `Dockerfile`, which compiles the React SPA (`apps/web/dist`), bundles it into `/app/static`, runs `alembic upgrade head` via [`apps/api/start.sh`](apps/api/start.sh), and serves both the SPA and FastAPI API from a single origin on `$PORT`.
3. Configured environment variables in `render.yaml`:
   - `DATABASE_URL`: automatically wired from `finledger-db` (normalized to `postgresql+psycopg://` at startup).
   - `COOKIE_SECURE`: `"true"` for HTTPS session cookies.
   - `FRONTEND_DIST_DIR`: `/app/static`.
   - Health check path: `/health/ready`.

For a web service created manually, open the Render PostgreSQL database and
copy its **Internal Database URL** from the **Connect** menu. In the web
service's **Environment** tab, add `DATABASE_URL` with that value, then save
and redeploy. Use a database in the same Render workspace and region. The
connection string contains credentials and belongs in Render's environment
settings. If startup reports an SQLite file error, check that the service
received the PostgreSQL URL. The Blueprint supplies it automatically.

To build and test the unified production container locally:

```powershell
docker build -t finledger:prod .
docker run --rm -p 8000:8000 -e COOKIE_SECURE=false -e DATABASE_URL=sqlite:////tmp/finledger-smoke.db finledger:prod
```

### Automatic wakeup and keep-alive

The Render Blueprint enables the in-app liveness ping every 10 minutes.
It uses Render's `RENDER_EXTERNAL_URL` while the process is awake.
If the app goes idle or restarts, GitHub Actions can send an independent
request and wait for the API and database to become ready.

1. In GitHub, open **Settings → Secrets and variables → Actions → Variables**
   and set `APP_URL` to the deployed HTTPS base URL, such as
   `https://finledger.onrender.com`.
2. Push the workflow to the default branch. In **Actions → Render keep-alive**,
   choose **Run workflow** to verify the URL and readiness response.
3. GitHub will check `/health/ready` every 10 minutes and retry cold starts.
   A run fails if the app still cannot report readiness.

Scheduled GitHub Actions runs can be delayed. Render Free can still go idle
and is subject to the workspace's free instance-hour limit. Use paid compute
when continuous availability matters.
[GitHub schedule limits](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
· [Render Free limits](https://render.com/docs/free)

## Delivery status

See [architecture and product plan](docs/architecture.md), [implementation backlog](docs/backlog.md), [security and operating limits](docs/security.md), and the [verification record](docs/verification.md). Phases 0 and 1 are partial. Subsequent phases remain open except for the narrow sandbox payment and journal slice described above.

Live provider integrations, statutory invoices, refunds, reconciliation, bank imports, advanced forms, recurring billing, documents, email verification, password recovery, MFA, custom roles, worker dispatch, production infrastructure and regulatory readiness are pending. No production-readiness or compliance certification is claimed.

See [payment collection redesign](docs/payment-collection-redesign.md) for the researched product direction, implemented workflow, financial rules and Razorpay integration requirements. Payment pages use the local simulator by default and can connect to Razorpay for a designated workspace. External sharing requires a hosted domain.

### Hosted payments on Render or another Docker host

The root Docker image serves the frontend and API together. Use PostgreSQL via
`DATABASE_URL`, a public HTTPS origin, `COOKIE_SECURE=true`, and an HTTP readiness
check at `/health/ready`. For long-lived payment records use a persistent,
backed-up database. The included free Render Blueprint is for previewing.
[Render free service limits](https://render.com/docs/free) and
[Render readiness checks](https://render.com/docs/health-checks) explain the
hosting requirements.

FinLedger's built-in sandbox works without payment credentials. To connect
Razorpay, use a dedicated workspace and set these values in the host's
environment. Its workspace ID is available in the response from
`/api/v1/auth/me` while signed in.

| Variable | Value |
| --- | --- |
| `RAZORPAY_WORKSPACE_ID` | ID of the workspace that owns this merchant account |
| `RAZORPAY_MODE` | `test` for validation or `live` for an activated merchant |
| `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` | Matching Razorpay keys for that mode |
| `RAZORPAY_ACCOUNT_ID` | Account ID carried in the signed Razorpay event |
| `RAZORPAY_WEBHOOK_SECRET` | Secret configured on the matching Razorpay webhook |

In Razorpay, subscribe to `payment_link.paid` at
`https://YOUR-HOST/api/v1/webhooks/razorpay`. Run a test payment from a
published public form and confirm the payment reference, ledger entry, and PDF
receipt. Keep test and live deployments or workspaces separate so the reporting
totals represent the intended environment. Live activation requires merchant
credentials and a successful provider test on your hosted domain.

FinLedger uses a server-priced Razorpay Payment Link with a stable reference
for each submission. The signed webhook must match the merchant account,
payment link, order, currency, amount and captured status before it posts the
payment and opens the receipt. Repeated delivery does not duplicate the ledger
entry. Checkout currently handles full payment capture. Refunds, disputes,
expired links and settlement reconciliation require separate workflows.
[Razorpay Payment Links](https://razorpay.com/docs/api/payments/payment-links/create-standard)
and [webhook validation](https://razorpay.com/docs/webhooks/validate-test).

### Direct UPI payments

Enter your merchant UPI ID in the form builder to generate a QR and app link
for each bill. After paying, the customer submits a 12-digit UPI reference
and a PNG, JPEG, or WebP screenshot up to 3 MB. Open the payment in **Payments**
or **Overview** to review the proof. Screenshots are stored in the database,
and the screenshot route requires workspace access.

A proof submission stays pending and does not count as collected or release
a paid receipt. Overview separates live payment records from test activity.
