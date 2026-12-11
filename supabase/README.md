# Supabase Edge Functions

This repo now includes a real Supabase Edge Function scaffold for the sensitive admin, moderation, and public-write operations used by the app.

## Required deployment settings

Set these in the Supabase Dashboard for the project that hosts the app:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `APP_ENV`
- `ANTHROPIC_API_KEY`
- `ONESIGNAL_API_KEY`

## Important security notes

- No `VITE_*` secrets are used for sensitive server calls.
- The current app login flow remains unchanged and still uses the existing admin/editor tables.
- Session validation is performed on the server via HTTP-only cookies and a `sessions` table, without Supabase Auth.
- Actual deployment still requires the project URL/ref and the Supabase dashboard to deploy the functions and configure secrets.
