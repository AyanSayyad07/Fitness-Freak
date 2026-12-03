# Fitness Freak

Monorepo for the Fitness Freak studio platform.

## Structure

- `backend/` — Spring Boot 4 (Java 25, PostgreSQL, Flyway) backend API
- `admin-web/` — Admin dashboard (planned)
- `public-website/` — Public website (planned)
- `client-mobile/` — Client mobile app (planned)
- `infrastructure/` — Infrastructure configuration (planned)
- `docs/` — Project documentation
- `scripts/` — Local Git auto-sync / auto-push pipeline
- `.github/workflows/ci.yml` — GitHub Actions CI pipeline

## Local Backend Setup

`backend/src/main/resources/application.properties` reads the database password from `DB_PASSWORD` or an optional gitignored `application-local.properties` file.

1. Copy `backend/src/main/resources/application-local.properties.example` to `backend/src/main/resources/application-local.properties` (already ignored by Git).
2. Set `spring.datasource.password` inside `application-local.properties`, or set the `DB_PASSWORD` environment variable.
3. Run tests from `backend/`:
   ```powershell
   .\mvnw.cmd test
   ```

## Auto-Push Pipeline

- **One-shot commit & push now:** run `scripts\push-now.cmd` (or `powershell -ExecutionPolicy Bypass -File scripts\auto-push.ps1`).
- **Live file-watcher mode:** run `scripts\start-auto-push.cmd` to automatically commit & push ~10 seconds after edits settle.
- **Background Windows Scheduled Task:** run `powershell -ExecutionPolicy Bypass -File scripts\install-auto-push-task.ps1` to sync automatically every 2 minutes in the background (use `scripts\uninstall-auto-push-task.ps1` to remove).
- Sync logs are written to `logs\auto-push.log` (gitignored).
