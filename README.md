# DevNest

## Run locally

Requirements: Node.js, MongoDB (local or hosted), and an SMTP account for signup verification and password reset emails.

Install frontend and backend dependencies:

```powershell
npm --prefix client install
npm --prefix backend install
```

Create `backend/.env` from the sample:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

Set `OTP_SECRET` to a random secret of at least 32 characters. For example, generate one with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Configure `MONGODB_URI` and the `SMTP_*` settings in `backend/.env`. For Gmail, use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, and `SMTP_SECURE=false`; set `SMTP_USER` to your Gmail address and `SMTP_FROM` to the same address. Set `SMTP_PASS` to a Google App Password, not your normal account password. Create one in your Google Account's App Passwords settings after enabling 2-Step Verification. SMTP is required for verification and reset email delivery; do not commit `.env` or share its secrets.

Start the frontend and API together from the project root:

```powershell
npm run dev
```

The Vite frontend is available at `http://localhost:5173` and proxies `/api` requests to the Express API at `http://localhost:3001`. To start either side separately, use `npm run dev:frontend` or `npm run dev:backend` from the root.

The API stores users, opaque server-side sessions, tasks, habits, DSA progress, skills, projects, core subjects and their resources, hackathons, and job applications in MongoDB. Passwords are bcrypt-hashed, and authentication uses an HttpOnly cookie. User-owned tracker data is isolated by the authenticated account. DSA progress, bookmarks, and notes fall back to per-account browser localStorage when the API is unavailable. Analytics combines saved task, habit, project, application, and DSA progress data.

For production, run `npm run build` to create `client/dist`, set `NODE_ENV` to `production` for the backend process, then run `npm --prefix backend start`. Express serves the built frontend and API from the same origin.

All current workspace features are available to signed-in users. Payment integration is not enabled yet.

If MongoDB Atlas SRV lookup fails in Node but your OS can resolve it, `NODE_DNS_SERVERS` can optionally be set to your current system DNS resolver in `backend/.env`. This overrides DNS for the backend process only; remove it if your network or VPN changes.

## Structure

- `client/` — React frontend and Vite configuration
- `client/src/data/dsaProblems.json` — source problem sheet; theory-only lesson is excluded from the tracker view
- `client/src/pages/Hackathons.jsx` and `client/src/pages/Placements.jsx` — career event and job application trackers
- `client/src/pages/Tasks.jsx` and `client/src/pages/Analytics.jsx` — task planner and account progress summary
- `client/src/pages/Projects.jsx` and `client/src/pages/CoreSubjects.jsx` — project portfolio and per-subject resource library
- `client/src/pages/Skills.jsx` — per-account skill levels, practice progress, and learning resources
- `backend/` — Express API, MongoDB models, authentication, and email services
- `scripts/` — root development-process launcher
