# Silvester-Planer — Agent Guide

Private German trip planner. Informal "du". One trip, invite-only registration, session cookie, personal access links.

Do not commit `.env`, invite codes, access links, or database dumps. Token hashes only; the raw code or personal link is shown once.

## Commands

```bash
pnpm dev          # host app on :3020 (make db-up first)
pnpm db:migrate   # apply Drizzle migrations
pnpm test         # token unit tests
make dev          # Docker app :3020, Postgres :5434
make dev-invite ARGS="--admin --label Orga"
```

## Conventions

- UI strings live in the Vue templates. Titles and short functional labels only. Leave longer trip text (house rules, notes, addresses) empty for the people using the app.
- API: Zod via `readValidBody`, then Drizzle via `useDb()`.
- Auth middleware covers `/api/*` except health, invite check, register, and access.
- State-changing requests must send an `Origin` matching `NUXT_PUBLIC_APP_URL` (localhost and 127.0.0.1 match each other in development).
- Invite codes are 8 characters from a no-lookalike alphabet and last 48 hours. In production (`NUXT_SIGNUP_UNTIL=2026-12-31`) they last through the end of 31.12.2026, Europe/Berlin. Production startup extends every non-revoked invite to that deadline, including expired ones. Personal access links last 30 days and can be reused until they expire or are replaced.
