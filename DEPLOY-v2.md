# Deploy checklist

For v2.0.0 and later versions. Read it once completely before you start.

**How it works:** a push to `master` makes Hostinger install the backend and restart it. The push also empties the website folder (`public_html`), so the website is offline until you upload the frontend again. Have the build ready before you push.

## Before

- [ ] Run the tests: `cd backend && npm test`.
- [ ] Check that `VERSION`, both `package.json` files and `CHANGELOG.md` have the new version.
- [ ] Build the frontend: `cd frontend && npm ci && npm run build`. Pack the files in `frontend/dist`, so they can be uploaded at once.
- [ ] Back up the live database, and check that the backup opens. Keep it outside `public_html`.
- [ ] Also back up the current backend and `public_html`. You need these to go back.
- [ ] Write down how many monitors, users and clients there are.

## Settings in Hostinger

Check that these exist. [README.md](README.md#settings) explains each one.

- [ ] `JWT_SECRET` (at least 32 characters). Do not change it: that logs everyone out.
- [ ] `CRON_SECRET`, the same as in the scheduler, and `EXTERNAL_CRON=true`.
- [ ] `NODE_ENV=production`
- [ ] `ENCRYPTION_KEY` (at least 32 characters). Keep a copy in your password manager.
- [ ] `APP_URL=https://uptime.bitdynamics.sr`

Saving settings can restart the app and may also empty `public_html`. So change them right before you deploy, and upload the frontend once for both.

## Deploy

- [ ] Merge the release into `master` and push it.
- [ ] Wait until https://uptime.bitdynamics.sr/health shows the new version. This takes about 30 seconds. The database updates itself during this start.
- [ ] Upload the packed frontend into `public_html` right away. Keep the `.htaccess` that Hostinger put there.
- [ ] Tag the release, for example `v2.0.0`, and push the tag.

## Check

- [ ] The website opens, and the login page shows the new version.
- [ ] Log in. The monitors, users and clients are the same numbers as before, and a monitor still shows its old checks.
- [ ] Wait five minutes. The monitors have new checks.
- [ ] Under **Settings**, send a test email.
- [ ] With alert emails on, add a test monitor with the address of a page that does not exist. After two failed checks the DOWN email arrives.
- [ ] Change that monitor to a page that works. The UP email arrives. Then delete the monitor.
- [ ] Under **Clients**, choose **Send template** and then **Send test to me**. Check the email in Outlook.

## Going back

1. Make a new commit on `master` that undoes the release (`git revert`), and push it.
2. Upload the old `public_html` from the backup as soon as `/health` shows the old version.

Version 2.0.0 does not change the database compared with 1.3.0, so going back to 1.3.0 needs no database restore. Only restore the database backup if data is damaged: everything after the backup is lost.

If the backend does not start, read the log in Hostinger. It says which setting is missing or which database update failed.
