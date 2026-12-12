# Orbit — Supabase + GitHub Pages frontend

A responsive React/Vite project and task dashboard. It includes:
- Supabase email/password signup, sign-in, password reset and sign-out
- Profile display
- Project CRUD (create, read, delete)
- Task CRUD (create, read, update status, delete)
- Responsive overview, project and task views
- Supabase client configured with a publishable key

## 1. Requirements
- Node.js 20.19+ or 22.12+
- A Supabase project
- A GitHub repository

## 2. Connect Supabase
1. Copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` to your Supabase Project URL.
3. Set `VITE_SUPABASE_PUBLISHABLE_KEY` to your `sb_publishable_...` key.
4. Set `VITE_BASE_PATH` to `/YOUR-REPOSITORY/` for a project repository on GitHub Pages. Use `/` for `username.github.io`.

Only use the publishable key in this frontend. Never use a service-role or secret key.

## 3. Database
Run the SQL schema and RLS policies from the implementation guide in the Supabase SQL Editor before using the app. The app expects these tables:
- `profiles`
- `projects`
- `tasks`

The profile trigger should create a row in `profiles` after signup. RLS must be enabled and correctly configured. The frontend does not bypass RLS.

## 4. Run locally
```bash
npm install
npm run dev
```

## 5. Build
```bash
npm run build
npm run preview
```

## 6. Deploy to GitHub Pages
1. Push this project to GitHub.
2. In repository Settings → Pages, select **GitHub Actions** as the build and deployment source.
3. Add repository Actions secrets:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
4. Add repository Actions variable `VITE_BASE_PATH` with `/YOUR-REPOSITORY/` (or `/` for a user site).
5. Add a workflow at `.github/workflows/deploy.yml` that builds `dist` and deploys it to Pages. See the included example workflow.

After deployment, add the exact GitHub Pages URL under Supabase Authentication → URL Configuration → Redirect URLs, for example:
`https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`

## Notes
- Email confirmation and password recovery redirects must be configured in Supabase.
- The task form requires at least one project.
- The schema shown in the companion guide is a starter schema; adapt it to your real product and test RLS policies with separate accounts before production.
- GitHub Pages hosts static frontend assets only. Any privileged server-side operations must run in a trusted backend such as Supabase Edge Functions.
