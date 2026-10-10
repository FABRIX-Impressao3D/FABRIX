# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

FABRIX is a marketplace for 3D-printable digital models (catalog, cart/orders/payments, creator area, social features, print requests, chat). The product copy and all user-facing strings/error messages are in Brazilian Portuguese — keep new messages in Portuguese.

Monorepo with two independent packages (no root `package.json`):
- `backend/` — Express 5 + TypeScript + Sequelize (PostgreSQL), Socket.IO, S3-compatible storage (MinIO locally).
- `frontend/` — Vite + React 19 + TypeScript. Currently still the Vite scaffold (`App.tsx` only); the real work is in the backend.

## Commands

Full stack (API + Postgres + MinIO) via Docker from the repo root:
```bash
docker compose up --build
```
The API runs `npm run dev:docker` (nodemon + tsx) with `./backend` bind-mounted. Postgres is on `POSTGRES_PORT`, MinIO on 9000 (console 9001), API on `API_PORT` (default 3333).

Backend (run from `backend/`):
```bash
npm run dev               # tsx watch src/server.ts (needs DB reachable at DB_HOST:DB_PORT)
npm run build             # tsc -> dist/
npm start                 # node dist/server.js
npm run typecheck         # tsc --noEmit
npm run lint              # oxlint src (ESLint não é usado no backend: typescript-eslint ainda não suporta TS 7)
npm run db:migrate        # also: db:migrate:status, db:migrate:undo, db:seed, db:seed:undo
```

Frontend (run from `frontend/`): `npm run dev`, `npm run build` (`tsc -b && vite build`), `npm run lint`.

Production: `docker compose -f compose.prod.yml up -d --build` builds the `production` stage of `backend/Dockerfile` (compiled, non-root, healthcheck); run migrations with `docker compose -f compose.prod.yml --profile tools run --rm migrate`. CI (`.github/workflows/ci.yml`) runs typecheck, lint and build for backend and frontend plus the production image build.

There is no test runner configured yet. `compose.test.yml` only provides a throwaway Postgres (port 55432, db/user/password `fabrix_integration`/`fabrix_test`/`fabrix_test`) intended for integration tests.

API docs are served at `/docs` (Swagger UI) and `/openapi.json`; the spec is hand-written in `backend/src/config/openapi.ts` (auth, users, social) and `backend/src/config/openapiMarketplace.ts` (catalog, cart, orders, payments, print, seller, admin; merged into the first) — update them when changing routes.

## Configuration

- A single `.env` at the **repo root** is used (copy `.env.example`). Both `backend/src/config/env.ts` and `backend/config/config.js` (sequelize-cli) load `../.env` relative to `backend/`, so run backend commands from `backend/`.
- `env.ts` is the typed, validated config entry point (required/optional/port/boolean/TTL helpers that throw on bad values). Add new env vars there rather than reading `process.env` elsewhere.
- Outside Docker the example `.env` points at `DB_HOST=localhost`, `DB_PORT=5433`; inside Compose the API overrides `DB_HOST=db` and `S3_ENDPOINT=http://minio:9000`. `S3_PUBLIC_ENDPOINT` is the host embedded in URLs returned to clients outside the Compose network (see the `getPublicUrl` refactor in the storage provider).
- `STORAGE_DRIVER` selects the storage provider (`providers/StorageProvider/IStorageProvider.ts`; only `S3StorageProvider` implemented).
- `TRUST_PROXY_HOPS` must be set to the number of reverse proxies in front of the API, otherwise rate limiting keys on the wrong IP.

## Backend architecture

Layering: `routes/` → `controllers/` → `services/` → `models/` (Sequelize), with `serializers/` shaping outbound JSON.

- `app.ts` wires middleware order (requestId → requestLogger → helmet → CORS allowlist from `CORS_ORIGINS` → JSON body 1mb → rate limiters) and mounts every `*Routes` module under `/api/...`. Note that several modules (`favoriteRoutes`, `followRoutes`, `userBlockRoutes`) mount at bare `/api` and define their own sub-paths, so check the route file rather than assuming a prefix. Login (10 failed attempts/15min) and refresh have dedicated limiters on top of the global `/api` one.
- `server.ts` creates the HTTP server explicitly so Socket.IO (`realtime/socketServer.ts`, used for conversations/notifications) can share it with Express.
- `BaseService<TModel>` / `BaseController<TModel>` provide generic `getAll`/`getById` (404 via `AppError`); feature services/controllers extend or sit beside them. Controllers use arrow-function properties and throw `AppError(message, status)`; `middlewares/errorHandler.ts` turns those into responses (async errors propagate natively under Express 5).
- **Models are registered by side-effect imports** in `models/index.ts`: first all model files, then all `*Associations.ts` files. A new model needs both a model file import and an associations file (if it has relations) added there, and `server.ts` imports `./models` to trigger this.
- **Schema is owned by migrations**, not `sequelize.sync()`. Any model change needs a new timestamped migration in `backend/migrations/` (CommonJS, sequelize-cli). Seeders live in `backend/seeders/` (categories).
- Auth: JWT access tokens (`JWT_ACCESS_TOKEN_TTL`) plus DB-backed refresh tokens (`AuthRefreshToken` model, `JWT_REFRESH_TOKEN_TTL_DAYS`); `middlewares/authMiddleware.ts` guards routes. Users carry seller-authorization and `is_admin` flags (added by later migrations); sellers are approved via `SellerApplication`.
- Uploads go through `multer` (`uploadMiddleware.ts`) and `uploadController` into the storage provider; input validation helpers are in `validation/input.ts`.

Naming quirk: the order-items model/file is spelled `OrdemItem` (`models/OrdemItem.ts`).
