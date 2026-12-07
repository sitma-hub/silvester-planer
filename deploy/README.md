# Deploy

The production app binds `127.0.0.1:3002`. Caddy on the VPS proxies the public hostname to that port. An example site file is [`caddy/sites/silvester-planer.caddy`](caddy/sites/silvester-planer.caddy).

```bash
cp .env.production.example .env
make prod-build
make prod-migrate
make prod-up
make prod-invite ARGS="--admin --label Orga"
```

`make prod-backup` writes a `pg_dump` into `backups/` (gitignored). `PURGE=1 make prod-purge` stops the stack and deletes the database volume.

CrowdSec is optional and uses its own container names so it does not share volumes with another site on the same host. Local ports are `127.0.0.1:8090` (LAPI) and `127.0.0.1:8098` (bouncer).
