# =============================================================================
# Hell Let Logged — project commands
# Usage: make <command>     (make help for the full list)
# On Windows: run from Git Bash or WSL, or use the pnpm scripts.
# =============================================================================

SHELL := bash
.DEFAULT_GOAL := help
.PHONY: help local dev stop setup install env dev-api build preview \
        db-start db-stop db-status db-empty db-reset db-migrate db-migration db-types db-lint db-test db-studio \
        lint lint-fix typecheck test test-api test-e2e test-scripts check check-all audit ocr-measure \
        github-check merge clean clean-all

PNPM     := pnpm
SUPABASE := $(PNPM) exec supabase
FRONTEND := $(PNPM) --filter @hell-let-logged/frontend

# Asks before deleting; yes=1 skips the question.
confirm = $(if $(yes),true,read -r -p "$(1) [y/N] " answer; [[ "$$answer" == [yY] ]] || { echo "Nothing deleted."; exit 1; })

help: ## Show this list
	@echo "Hell Let Logged - available commands:"
	@grep -hE '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

# --- One-command start --------------------------------------------------------

local: ## Start everything: Supabase in Docker, then site and API with hot reload (http://localhost:3300)
	$(PNPM) dev

dev: local ## The same as make local

stop: db-stop ## Stop Supabase (data is kept); Ctrl+C stops the app

# --- Setup --------------------------------------------------------------------

setup: install db-start env ## First run: dependencies, local database, .env, commit identity check (.githooks)
	@git config core.hooksPath .githooks
	@echo ""
	@echo "Ready. Start the app with: make local"
	@echo "  Test users: admin@hellletlogged.local, player@hellletlogged.local, outsider@hellletlogged.local (not allowed in)"
	@echo "  Password: hellletlogged"

install: ## Install dependencies
	$(PNPM) install

env: ## Write .env from the local Supabase, unless it is already there
	$(PNPM) env:local

# --- Development --------------------------------------------------------------

dev-api: ## The backend on its own, without Next.js (http://localhost:3301, requires db-start)
	$(PNPM) dev:api

build: ## Production build
	$(PNPM) build

preview: build ## Run the production build locally (http://localhost:3302, requires db-start)
	$(FRONTEND) start

# --- Database (local Supabase, requires Docker) -------------------------------

db-start: ## Start the local Supabase
	$(PNPM) db:start

db-stop: ## Stop the local Supabase (data is kept)
	$(PNPM) db:stop

db-status: ## Show addresses and keys of the local Supabase
	$(SUPABASE) status

db-empty: ## Delete every match and the data beside them, keeping users, allowlist and lists (asks first, yes=1 skips the question)
	@$(call confirm,Delete the matches of every user in the local database?)
	$(PNPM) db:empty

db-reset: ## Recreate the local database with the test users only (deletes its data; asks first, yes=1 skips the question)
	@$(call confirm,Delete everything in the local database?)
	$(PNPM) db:reset

db-migrate: ## Apply new migrations to the local database, keeping its data
	$(SUPABASE) migration up

db-migration: ## New migration: make db-migration name=description
	@test -n "$(name)" || { echo "Usage: make db-migration name=description"; exit 1; }
	$(SUPABASE) migration new $(name)

db-types: ## Regenerate the backend's database types, after a migration
	$(PNPM) db:types

db-lint: ## Supabase's checks on the local database: SQL functions, security, performance (requires db-start)
	$(PNPM) db:lint

db-test: ## Permission tests, inside the local database (requires db-start)
	$(PNPM) test:db

db-studio: ## Supabase Studio address
	@echo "Supabase Studio: http://127.0.0.1:55323"

# --- Quality and tests --------------------------------------------------------

lint: ## ESLint
	$(PNPM) lint

lint-fix: ## ESLint with automatic fixes
	$(PNPM) lint:fix

typecheck: ## Type checking
	$(PNPM) typecheck

test: ## Tests that need no database
	$(PNPM) test

test-api: ## The API against the local Supabase (requires db-start)
	$(PNPM) test:api

test-e2e: ## Browser tests on the production build (requires db-start; installs their Chromium when missing)
	$(FRONTEND) exec playwright install chromium
	$(PNPM) test:e2e

test-scripts: ## The merge script and the commit hook, on throwaway repositories
	$(PNPM) test:scripts

check: ## Quick checks: types, lint, tests that need no database
	$(PNPM) check

check-all: check test-scripts db-lint db-test test-api test-e2e ## Every check, database and browser included (requires db-start)

audit: ## Known vulnerabilities in the dependencies
	$(PNPM) audit

# --- GitHub (requires gh, signed in) ------------------------------------------

merge: ## Merge the pushed branch into main through a pull request, once CI passes (yes=1 skips the question, checks=0 the local checks)
	$(PNPM) merge:main $(if $(yes),--yes) $(if $(filter 0,$(checks)),--no-checks)

github-check: ## The repository's settings on GitHub and its last runs, against the expected ones
	$(PNPM) github:check

# --- Screenshot reader --------------------------------------------------------

ocr-measure: ## Measure the reader on the screenshots in private/ (heights="1440 1080" tries lower resolutions)
	$(PNPM) ocr:measure $(heights)

# --- Cleanup ------------------------------------------------------------------

clean: ## Remove the build and the test reports
	rm -rf frontend/.next frontend/test-results frontend/playwright-report

clean-all: clean ## Also remove node_modules
	rm -rf node_modules shared/node_modules backend/node_modules frontend/node_modules
