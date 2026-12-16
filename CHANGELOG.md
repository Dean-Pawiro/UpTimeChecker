# Changelog

Versions follow [semantic versioning](https://semver.org): patch for fixes, minor for features, major for breaking changes.

## 2.1.1 (2026-12-16)

### Security
- Updated `semver` to 7.8.6, which fixes a denial of service problem (CVE-2026-137201). The app was not exposed: it never reads version ranges from users.

## 2.1.0 (2026-12-16)

### Added
- "Add monitor" on a client lets you choose an existing monitor or add a new one. The app says so when the monitor moves from another client.
- The monthly update can show the outages of the month next to the uptime: how many, and how long in total. You can change the text before sending.
- The monthly update form explains why the uptime is empty when there are no checks for that month.

## 2.0.0 (2026-12-15)

### Added
- Every page has its own address, such as `/#/monitors/4`. The back button works, and reloading keeps you on the same page. Links in older alert emails still work.
- A menu button on phones and small screens.
- Removing someone's access to a monitor, deleting a user, a monitor, a client or all checks asks for confirmation in the app's own window, which names what is deleted.
- Short messages after saving, adding, deleting or sending. Errors stay on the page until they are solved.
- Every list shows when it is loading, empty or failed. Failed lists have a "Try again" button.
- Point at the response time chart, or use the arrow keys, to read each check.
- A deploy checklist, `DEPLOY-v2.md`. The README now covers every setting, the scheduler and database changes.

### Changed
- New design for all pages, with one set of colours, sizes and fonts in `frontend/src/styles/tokens.css`.
- Up, down and unknown always have an icon, text or shape as well as a colour.
- The logo is in the menu and on the login page.
- Dates, times and uptime percentages look the same on every page.
- The dashboard shows monitors with a problem first.
- Alert recipients are chosen with checkboxes instead of Ctrl and click.
- The app can be used with only the keyboard, and buttons are larger on touch screens.
- `backend/.env.example` lets the backend start the checks itself, so a new local install checks websites without a scheduler.

### Fixed
- The login page flashed after reloading while logged in.
- Lists said there was nothing while they were still loading.

## 1.3.0 (2026-12-15)

### Added
- A Clients tab with each client's contact details and monitors, including their status and uptime over the last 30 days. You can search, add, edit and delete clients, and add a monitor for a client.
- Clients have a website or company name, CC addresses, an email language (Dutch or English) and notes.
- Deleting a client asks whether to keep its monitors or delete them too.
- A Send template page for the monthly website update, opened from a client. It fills in the client's details, last month, the standard texts and the SSL expiry date, in Dutch or English, with a live preview.
- Monthly updates can have attachments (pdf, png, jpg, xlsx, docx and csv; 10 MB per file, 20 MB together). They are checked by content and not kept on the server.
- Optional uptime of the month in the monthly update.
- "Send test to me", a warning before sending the same month twice, and a history of sent updates per client.

### Changed
- A new monitor needs a client: choose an existing one or add a new one in the same form. Existing monitors can stay without a client.
- The monitor details page shows the client instead of the contact info.
- Existing contact info becomes a client automatically. Contacts of the same user with the same email address become one client. The old table is kept for now.
- Monitors that have not been checked yet no longer show a red badge.

## 1.2.0 (2026-12-15)

### Added
- Deleting a monitor and clearing its logs ask for confirmation first.
- An expired login returns you to the login page instead of showing errors.

### Changed
- Updated all packages, including React 19, Vite 8, Express 5 and nodemailer 10. Node.js 22.19 or newer is required.
- Split the monitor details page and the monitor routes into smaller files, and moved all backend calls in the frontend into `frontend/src/api`.
- The dashboard and the monitor list refresh every minute.
- The dashboard shows how many monitors are down, instead of a "Paused" number that was always 0.
- Server errors show a general message. The details are in the server log.

### Fixed
- "Currently Up" on the dashboard counted every monitor, including those that were down.
- "Clear Logs" did nothing.
- A dismissed notification came back after a few seconds while the site was still down.
- Deleting a monitor left its check logs in the database.

### Removed
- The unused `axios` package and `/api` development proxy.

### Security
- The app does not start without a `JWT_SECRET` of at least 32 characters, or in production without a `CRON_SECRET`.
- `POST /service/run-checks` needs the cron secret or an admin login. It was open to everyone when no secret was set.
- A deleted user or changed role counts at once, instead of after up to 24 hours.
- After 4 wrong passwords for an account within 24 hours, that visitor is blocked from it for 12 hours, also after a restart. The login page shows how many attempts are left. Other public routes have limits too.
- Monitors can only check public websites, not the server itself or its internal network, also after a redirect. `ALLOW_PRIVATE_ADDRESSES=true` turns this off during development.
- The SMTP password is encrypted in the database once the new `ENCRYPTION_KEY` is set. An existing password is encrypted on the next start.
- Only our own website may call the API from a browser (`CORS_ORIGINS`), and responses have security headers.
- All input is checked on the server, and requests are limited to 50 KB.
- Passwords are hashed more strongly. Existing ones are upgraded at the next login.

## 1.1.0 (2026-12-15)

### Added
- The app version is shown in `GET /health`, the left menu and the login page.
- Each monitor has its own alert threshold: the number of failed checks in a row before a DOWN email goes out (default 2).
- The monitor details page shows the alert history, including failed and unsent alerts.
- Alert emails have a "View monitor" link, which needs the new `APP_URL` setting, and BACK UP emails show the outage duration.
- Email settings have a From name and a Reply-To address. Settings shows the active sender, and so does `GET /health` for admins.
- Admins can add users on the Users page.
- Backend tests: `npm test`.

### Changed
- Registration is closed. It only works on a new install, to create the first admin. New passwords need at least 10 characters.
- Database changes now run as migrations on startup. Existing data is kept.
- HTTP 401, 403 and 429 no longer count as DOWN: the site is running but blocks automated checks.
- Failed checks are retried after 2 and 5 seconds instead of at once, and up to 5 sites are checked at the same time.
- Alert emails show Suriname time.

### Fixed
- DOWN alerts were never sent, and BACK UP alerts went out for outages nobody had been told about.
- An alert that fails to send is tried again on the next check, and one bad address no longer stops the other recipients.
- Monitors were checked about a minute later than their interval.
- An error on one monitor no longer stops the checks of the others.
- Contact info showed the first contact in the database for every monitor.

### Security
- Contact info can only be read and changed by people with access to the monitor.
- Names, URLs and errors are escaped in alert emails.

### Removed
- The Service tab and `GET /service/clients`, which showed every client to any logged-in user.

## 1.0.0

Live version, baseline.
