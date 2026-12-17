# Silvester-Planer

Private trip planner for a small group. Friends join with an 8-character invite code, pick a unique name and emoji, then save a personal link for later visits. UI is German.

## Stack

Nuxt 4, Vue, shadcn-vue, Drizzle, PostgreSQL, Docker.

## Local development

```bash
pnpm install
cp .env.example .env
make db-up
pnpm db:migrate
pnpm dev
```

App: http://localhost:3020. Database: `localhost:5434`.

Docker dev stack: `make dev` (same ports). After `package.json` changes: `make dev-rebuild`.

## Invites

The first account is an admin invite:

```bash
pnpm invite -- --admin --label Orga
```

With the dev stack running: `make dev-invite ARGS="--admin --label Orga"`.

The command prints an 8-character code and a URL. Codes last 48 hours. In production they last through the end of 31.12.2026 (Europe/Berlin). On production startup, codes that were not revoked are moved to that deadline, including ones that already expired. Admin invites are single-use; group invites from Mitglieder are unlimited until that same deadline. After registering, the person gets a reusable personal link that lasts 30 days.

## Tests

```bash
pnpm test
```

Manual checks after the app is up: a bad, expired, or revoked invite is rejected; a single-use admin code fails on reuse; a group code works for two people; a duplicate name in a different case returns 409; `/api/trip` is 401 without a cookie and admin routes are 403 for a member; two claims on one item return 409; a cross-origin POST is rejected; invite and access tokens are gone from the address bar after the page loads; a personal link works twice; regenerating the link invalidates the old one.

## Deploy

See [deploy/README.md](deploy/README.md). Production listens on `127.0.0.1:3002`.
