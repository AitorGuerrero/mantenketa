Stack: Vite + React + TypeScript PWA on Cloudflare Workers · local-first, data
in browser IndexedDB via Dexie, synced to Supabase (Postgres+RLS, Auth via
Google SSO, Realtime) for signed-in users. Mobile-first UI. Use pnpm, never npm.

Project principles (local-first, SQL in migrations only, testing gates,
mobile-first, …) live in `docs/constitution.md`.

Feature docs (spec / plan / tasks per feature) live in `specs/NNN-short-name/`.
The feature currently in flight is `specs/019-push-notifications-server/`; read
its `plan.md` for technologies, project structure and shell commands.
