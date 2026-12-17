# DevNest authentication update

This version replaces email OTP signup with direct email/password signup and adds Google sign-in. Existing users, workspace collections, and AuthSession documents are not deleted. Existing password hashes remain valid.

## Install dependencies

From the repository root:

```powershell
cd backend
npm install
cd ../frontend
npm install
```

## Render environment

Keep `MONGODB_URI`, `NODE_ENV=production`, `FRONTEND_URL=https://devnest-murex-nine.vercel.app`, and `TRUST_PROXY=1`. Add `GOOGLE_CLIENT_ID` using the OAuth Web client ID. `OTP_SECRET` and all `SMTP_*` variables are no longer used by this authentication implementation and may be removed after deployment.

## Vercel environment

Keep `VITE_API_URL=https://devnest-backend-nr01.onrender.com`. Add `VITE_GOOGLE_CLIENT_ID` with the same OAuth Web client ID. Redeploy after changing environment variables.

## Google Cloud OAuth

Create an OAuth 2.0 Client ID of type Web application. Add `https://devnest-murex-nine.vercel.app` as an Authorized JavaScript origin. For local development also add `http://localhost:5173`. Use the same client ID in Render and Vercel. Configure the OAuth consent screen and publish/allow test users as appropriate.

## Behavior and limitations

- Email signup creates an account immediately and starts a session. Email ownership is not verified.
- Google ID tokens are verified by the backend against the configured client ID.
- A verified Google email matching an existing local account links the Google identity to that account.
- Forgot-password/reset-by-email is removed because it requires an email delivery provider. Users who forget a local password need a recovery flow before public launch.
- Google-only users cannot use password login unless a future password-setting flow is added.
- Existing legacy pending signup and password reset records are left untouched in MongoDB; they are no longer used.
