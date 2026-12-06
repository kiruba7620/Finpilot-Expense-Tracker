# FinPilot

FinPilot is an India-focused personal finance app for tracking salary, income, expenses, budgets, and EMI commitments.

## Stack

- Next.js 16 App Router
- React 19 and TypeScript
- Tailwind CSS 4
- Mongoose 9 and MongoDB Atlas
- Zod
- bcrypt password hashing
- Signed HttpOnly session cookies

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and configure:

   ```text
   MONGODB_URI=your_mongodb_atlas_connection_string
   AUTH_SECRET=a_long_random_secret
   SUPER_ADMIN_EMAIL=admin@example.com
   SUPER_ADMIN_PASSWORD=a_long_unique_password
   ```

   `AUTH_SECRET` is mandatory in production. Local development also has a non-production fallback for convenience.
   Super-admin credentials are optional and separate from regular user accounts. If configured, set a unique password of at least 16 characters, then restart the server.

3. Start the application:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`.

## MongoDB setup

Create a MongoDB Atlas cluster or use a local MongoDB instance. Add the database connection string to `MONGODB_URI`. Ensure the database user has read/write access to the selected database. A deployed app must use a remotely reachable database; `localhost` on Vercel refers to the Vercel runtime, not your development machine.

Mongoose creates the models and indexes when they are used. Financial values are stored as integer paise, not floating-point rupees.

## Core routes

- `/dashboard` - Financial summary
- `/expense` - Income and expense CRUD
- `/budgets` - Monthly budgets
- `/emi` - EMI commitments
- `/settings` - Salary, plan, export, and account deletion
- `/login` and `/register` - Authentication
- `/admin/login` - Separate environment-provisioned super-admin sign-in
- `/admin/dashboard` - User account and recent activity monitor

The admin dashboard considers users active if their last heartbeat was within five minutes. Signed-in app users send a heartbeat every minute. The dashboard lists account name, email, join date, and last seen; it does not expose financial records.

Protected APIs validate a signed session cookie and scope every user-owned query to the authenticated user.

## Free plan

- 100 transactions per month
- 5 active budgets per month
- 3 months of history

The Free and Pro plan limits are present, but payment processing is not implemented. Pro upgrades are disabled.

## Commands

```bash
npm run lint
npm run build
npm run dev
```

## Android and subscriptions

The app exposes a PWA manifest at `/manifest.webmanifest` and can be installed from a supported browser when deployed over HTTPS. This does not yet create a Play Store package or enable paid subscriptions.

Before publishing an Android wrapper, deploy the site to its permanent HTTPS domain, prepare the production app icon and store assets, and configure domain verification for the wrapper. Keep financial API responses out of service-worker caches.

Subscriptions are not enabled yet. The current Pro upgrade button is disabled, and `/api/subscription` only reports the user's plan. A production launch needs a web checkout, Google Play Billing for digital features purchased in the Android app, server-side purchase verification, and a shared entitlement updated from verified payment events. Do not grant Pro based only on a client-supplied plan value.

## Deployment

1. Provision a remote MongoDB database and restrict database access to the deployment environment where possible.
2. Push this project to your Git provider and import it into Vercel. Set the project root to the directory containing `package.json`.
3. Configure `MONGODB_URI` and a strong, unique `AUTH_SECRET` as Vercel environment variables. Configure `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` only if the super-admin dashboard is needed.
4. Attach the production domain `finpilot.com` in Vercel and verify HTTPS.
5. Deploy and verify registration, login, protected routes, transaction CRUD, and MongoDB connectivity before creating the Android wrapper.
6. For a Trusted Web Activity, generate the Android project from the production web manifest and publish the matching Digital Asset Links file at `https://finpilot.com/.well-known/assetlinks.json`.

## Launch notes

- Do not use the local `AUTH_SECRET` fallback in production.
- Passwords are hashed with bcrypt and plaintext passwords are never stored.
- Bank credentials, OTPs, SMS access, and direct bank integration are not collected.
- A formal data-retention and privacy review is still required before public launch.
- Add rate limiting before exposing public authentication endpoints at production scale.
