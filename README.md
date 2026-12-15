# UpTimeChecker

Checks websites, emails you when one goes down or comes back up, and sends clients a monthly update about their website.

- `backend`: Node.js, Express and MySQL or MariaDB
- `frontend`: React, built with Vite into static files

## Run it locally

You need Node.js 22.19 or newer, and MySQL or MariaDB.

1. Install the packages:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
2. Copy `backend/.env.example` to `backend/.env` and fill in `JWT_SECRET` and the database settings.
3. Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL=http://localhost:5002`.
4. Create the database:
   ```bash
   cd backend && node setup-db.js
   ```
5. Start both parts. On Windows, double-click `start.bat`. Otherwise, in two terminals:
   ```bash
   cd backend && npm run dev
   cd frontend && npm run dev
   ```
6. Open http://localhost:3002. On a new install the login page offers to create the first admin. After that only admins can add people, under **Users**.

| Part | Address |
| --- | --- |
| Frontend | http://localhost:3002 |
| Backend | http://localhost:5002 |
| Version and status | http://localhost:5002/health |

## Settings

The backend reads these from `backend/.env`, or from the hosting panel on a server. Never commit a `.env` file.

Generate each secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

| Name | What it does |
| --- | --- |
| `JWT_SECRET` | **Required**, at least 32 characters. Signs logins. Changing it logs everyone out. |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | The database. |
| `NODE_ENV` | `production` on a server, `development` locally. |
| `PORT` | Port of the backend. Default: `5002`. |
| `CRON_SECRET` | **Required in production.** The password the scheduler sends to start the checks. |
| `EXTERNAL_CRON` | `true` when a scheduler starts the checks. Otherwise the backend starts them itself, every minute. |
| `ENCRYPTION_KEY` | At least 32 characters. Encrypts the mail password in the database. Without it the password is stored unencrypted. After changing it, enter the mail password again under **Settings**. |
| `APP_URL` | Address of the frontend. Alert emails need it for their "View monitor" link. |
| `CORS_ORIGINS` | Websites that may call the backend from a browser, separated by commas. Default: `APP_URL`. |
| `ALLOW_PRIVATE_ADDRESSES` | `true` allows monitors for local addresses. Ignored in production. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_SECURE`, `EMAIL_NOTIFICATIONS_ENABLED` | Optional. Only used the first time, to fill in the mail settings. After that, change them in the app under **Settings**. |

The frontend has one setting, `VITE_API_URL`: the address of the backend. It is read while building. `npm run build` uses the live address in `frontend/.env.production`.

## Scheduler

With `EXTERNAL_CRON=true`, run this every minute:

```bash
curl -fsS -X POST -H "x-cron-secret: YOUR_CRON_SECRET" https://uptime.bitdynamics.sr/service/run-checks
```

Each monitor is only checked when its own interval has passed.

## Database changes

The backend updates the database itself when it starts. The updates are in `backend/src/migrations`, and each one runs once. If one fails, the backend does not start and the log says why.

To change the database:

1. Add a numbered file in `backend/src/migrations`, for example `0006-something.js`.
2. Add it to the list in `backend/src/migrations/index.js`.

Never change a migration that has already run on the live database, and never change the live tables by hand.

## Tests

```bash
cd backend && npm test
```

## Deploy

Follow [DEPLOY-v2.md](DEPLOY-v2.md). Every push to `master` goes live.
