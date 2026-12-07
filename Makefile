.PHONY: help \
	db-up db-down db-logs db-shell \
	up down build logs ps shell migrate \
	dev dev-up dev-down dev-build dev-rebuild dev-logs dev-shell dev-migrate dev-invite \
	staging-migrate staging-up staging-down staging-logs staging-build \
	prod-migrate prod-up prod-down prod-logs prod-build prod-deploy prod-invite prod-backup prod-purge \
	crowdsec-env crowdsec-up crowdsec-down crowdsec-logs crowdsec-prod-up crowdsec-prod-down \
	clean clean-dev clean-staging clean-prod

COMPOSE := $(shell docker compose version >/dev/null 2>&1 && echo "docker compose" || echo "docker-compose")
BASE    := -f docker-compose.yml
DEV     := $(BASE) -f docker-compose.dev.yml
STAGING := $(BASE) -f docker-compose.staging.yml
PROD    := $(BASE) -f docker-compose.prod.yml
CROWDSEC := -f docker-compose.crowdsec.yml

DEV_APP_PORT ?= 3020
DEV_DB_PORT  ?= 5434
export DEV_APP_PORT DEV_DB_PORT

.DEFAULT_GOAL := help

help: ## Show available targets
	@echo "Usage: make <target>"
	@echo ""
	@grep -E '^[a-zA-Z0-9_.-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'

db-up: ## Start PostgreSQL for host pnpm (localhost:5434)
	$(COMPOSE) $(DEV) up db -d

db-down: ## Stop PostgreSQL
	$(COMPOSE) $(DEV) stop db

db-logs: ## Follow PostgreSQL logs
	$(COMPOSE) $(DEV) logs -f db

db-shell: ## Open psql in the database container
	$(COMPOSE) $(DEV) exec db psql -U $${POSTGRES_USER:-silvester} -d $${POSTGRES_DB:-silvester}

up: ## Start default stack in foreground
	$(COMPOSE) $(BASE) up

down: ## Stop default stack
	$(COMPOSE) $(BASE) down

build: ## Build default stack images
	$(COMPOSE) $(BASE) build

logs: ## Follow default stack logs
	$(COMPOSE) $(BASE) logs -f

ps: ## Show container status
	$(COMPOSE) $(BASE) ps -a

shell: ## Shell into default app container
	$(COMPOSE) $(BASE) exec app sh

migrate: ## Run database migrations (default stack)
	$(COMPOSE) $(BASE) --profile migrate up migrate

dev: ## Start dev stack in foreground (host 3020, db 5434)
	$(COMPOSE) $(DEV) up

dev-up: ## Start dev stack in background
	$(COMPOSE) $(DEV) up -d

dev-down: ## Stop dev stack
	$(COMPOSE) $(DEV) down

dev-build: ## Build dev images
	$(COMPOSE) $(DEV) build

dev-rebuild: dev-build ## Rebuild image and restart dev after package.json changes
	$(COMPOSE) $(DEV) up -d --force-recreate app

dev-logs: ## Follow dev stack logs
	$(COMPOSE) $(DEV) logs -f

dev-shell: ## Shell into dev app container
	@$(COMPOSE) $(DEV) ps --status running -q app | grep -q . \
		|| (echo "App is not running. Start it with: make dev-up" && exit 1)
	$(COMPOSE) $(DEV) exec app sh

dev-migrate: ## Run database migrations (dev stack)
	$(COMPOSE) $(DEV) --profile migrate up migrate

dev-invite: ## Create an invite. Example: make dev-invite ARGS="--admin --label Orga"
	$(COMPOSE) $(DEV) --profile migrate run --rm migrate pnpm exec tsx scripts/create-invite.ts $(ARGS)

staging-migrate: ## Run database migrations (staging)
	$(COMPOSE) $(STAGING) --profile migrate up migrate

staging-up: ## Start staging stack in background
	$(COMPOSE) $(STAGING) up -d

staging-down: ## Stop staging stack
	$(COMPOSE) $(STAGING) down

staging-build: ## Build staging images
	$(COMPOSE) $(STAGING) build

staging-logs: ## Follow staging stack logs
	$(COMPOSE) $(STAGING) logs -f

prod-migrate: ## Run database migrations (production)
	$(COMPOSE) $(PROD) --profile migrate up migrate

prod-up: ## Start production stack in background
	$(COMPOSE) $(PROD) up -d

prod-down: ## Stop production stack
	$(COMPOSE) $(PROD) down

prod-build: ## Build production images
	$(COMPOSE) $(PROD) build

prod-deploy: ## Pull, migrate, rebuild, and restart app (run on server)
	./scripts/deploy-prod.sh

prod-logs: ## Follow production stack logs
	$(COMPOSE) $(PROD) logs -f

prod-invite: ## Create an invite on the server. Example: make prod-invite ARGS="--admin --label Orga"
	$(COMPOSE) $(PROD) --profile migrate run --rm migrate pnpm exec tsx scripts/create-invite.ts $(ARGS)

prod-backup: ## Write a pg_dump into backups/
	mkdir -p backups
	$(COMPOSE) $(PROD) exec -T db pg_dump -U $${POSTGRES_USER:-silvester} $${POSTGRES_DB:-silvester} > backups/silvester-$$(date +%Y%m%d-%H%M%S).sql

prod-purge: ## Drop the production database volume. Requires PURGE=1
	@test "$(PURGE)" = "1" || { echo "Refusing to drop data. Re-run with PURGE=1 make prod-purge"; exit 1; }
	$(COMPOSE) $(PROD) down -v

crowdsec-env: ## Write a gitignored local bouncer key if missing
	@if [ ! -f .env.crowdsec ]; then \
		umask 077; \
		key=$$(openssl rand -hex 32 2>/dev/null || python3 -c 'import secrets; print(secrets.token_hex(32))'); \
		printf '%s\n' '# Local CrowdSec bouncer key. Gitignored. Do not commit.' "CROWDSEC_BOUNCER_KEY=$$key" > .env.crowdsec; \
		echo "Wrote .env.crowdsec (gitignored)."; \
	fi

crowdsec-up: crowdsec-env ## Start CrowdSec and the local Caddy bouncer
	$(COMPOSE) --env-file .env.crowdsec $(CROWDSEC) --profile local up -d --build

crowdsec-down: ## Stop the local CrowdSec stack
	$(COMPOSE) $(CROWDSEC) --profile local down

crowdsec-logs: ## Follow CrowdSec and local bouncer logs
	$(COMPOSE) $(CROWDSEC) --profile local logs -f

crowdsec-prod-up: ## Start the CrowdSec engine on the production stack
	@test -f .env || { echo "Missing .env — copy .env.production.example and set CROWDSEC_BOUNCER_KEY."; exit 1; }
	@if [ -z "$$CROWDSEC_BOUNCER_KEY" ]; then \
		grep -q '^CROWDSEC_BOUNCER_KEY=.\+' .env \
			|| { echo "Set CROWDSEC_BOUNCER_KEY in .env (openssl rand -hex 32). Do not commit it."; exit 1; }; \
	fi
	$(COMPOSE) --env-file .env $(PROD) $(CROWDSEC) up -d crowdsec

crowdsec-prod-down: ## Stop the production CrowdSec engine
	$(COMPOSE) $(PROD) $(CROWDSEC) stop crowdsec

clean: ## Stop default stack and remove volumes
	$(COMPOSE) $(BASE) down -v

clean-dev: ## Stop dev stack and remove volumes
	$(COMPOSE) $(DEV) down -v

clean-staging: ## Stop staging stack and remove volumes
	$(COMPOSE) $(STAGING) down -v

clean-prod: ## Stop production stack and remove volumes
	$(COMPOSE) $(PROD) down -v
