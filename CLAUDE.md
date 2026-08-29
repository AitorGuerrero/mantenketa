Stack: Vite + React + TypeScript PWA on Cloudflare Workers · local-first, data
in browser IndexedDB via Dexie, synced to Supabase (Postgres+RLS, Auth via
Google SSO, Realtime) for signed-in users. Mobile-first UI. Use pnpm, never npm.

Documentation model — read `docs/framework.md` before doing project work:

- `docs/constitution.md` — project invariants. Nothing may violate them.
- `docs/specs/*.md` — living specs: what the app is today, per domain, with
  stable requirement IDs (`TAR-014`). Source of truth.
- `changes/NNN-slug.md` — append-only record of what was asked and why.

The framework is still a draft (`docs/framework.md`); its skills do not exist
yet and `docs/specs/` is not seeded.
