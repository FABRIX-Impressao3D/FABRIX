# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

FABRIX is an academic, demonstrative marketplace for 3D-printable digital models: catalog and search, cart/checkout with Stripe (test mode), digital downloads, a print-on-demand service run by the platform (quote → payment → production → shipping), seller area (applications, model moderation, sales, Pix payouts), community features (posts, likes, favorites, comments, follows, notifications, reports, blocks, real-time chat), help center with support requests, and an admin back office (queues, moderation, users, payouts, coupons, shipping rates, audit activity, support inbox).

**All user-facing text — UI copy, API error messages, e-mails — is Brazilian Portuguese.** Code comments are also written in Portuguese; keep both conventions.

Monorepo with two independent packages (no root `package.json`):

- `backend/` — Express 5 + TypeScript + Sequelize (PostgreSQL), Socket.IO, Stripe, S3-compatible storage (MinIO locally), Nodemailer.
- `frontend/` — Vite + React 19 + TypeScript + Tailwind CSS v4 + react-router + Axios + socket.io-client + lucide-react.

The visual source of truth is the Figma file "Projeto-Final" (fileKey `uSF75XwVUVtPf5zLqTRHJv`, numbered 1440px desktop screens). When Figma and the backend disagree, **the backend's real behavior wins**; record the divergence as a pending item instead of faking it in the UI.

## Commands

Full stack from the repo root:

```bash
docker compose up --build
```

Services: `api` (port `API_PORT`, default 3333; runs `npm run dev:docker` — nodemon + tsx — with `./backend` bind-mounted), `web` (Vite dev server on 5173, `./frontend` bind-mounted, proxies to `http://api:3333`), `db` (Postgres on `POSTGRES_PORT`), `minio` (9000, console 9001), `mailpit` (SMTP 1025, inbox UI at http://localhost:8025 — every e-mail sent in dev lands there). Nodemon does not watch the root `.env`: restart the container (`docker compose restart api`) after changing it.

Backend (run from `backend/`):

```bash
npm run dev               # tsx watch src/server.ts (needs DB reachable at DB_HOST:DB_PORT)
npm run build             # tsc -> dist/
npm start                 # node dist/server.js
npm run typecheck         # tsc --noEmit
npm run lint              # oxlint src (no ESLint in the backend: typescript-eslint does not support its TS version)
npm run db:migrate        # also: db:migrate:status, db:migrate:undo, db:seed, db:seed:undo
npm run seed:demo         # demo data (accounts, models, orders, community, back office); runs once
```

Frontend (run from `frontend/`): `npm run dev`, `npm run build` (`tsc -b && vite build` — also the frontend typecheck), `npm run lint` (ESLint).

Production / demo server: `compose.prod.yml` (Compose project `fabrix-prod`, so it never touches the dev containers) always runs with `--env-file .env.prod` (gitignored; variables listed in the README). It builds the `production` stages (backend compiled, non-root, with healthcheck; frontend built and served by unprivileged nginx on port 8080 with `frontend/nginx.conf`, which proxies `/api`, `/socket.io` with WebSocket upgrade, `/docs`, `/openapi.json` and `/health` to the API and serves `index.html` with `no-cache`). Only `web`, `minio` (browsers download files directly) and `mailpit` (UI behind `MAILPIT_UI_AUTH`) publish ports; API and Postgres stay on the internal network, so `TRUST_PROXY_HOPS` counts nginx plus any proxy in front of it. One-off tools: `--profile tools run --rm migrate` and `--profile tools run --rm seed`; they have their own images, so always build with `--profile tools build` (a plain `build` skips them and they keep stale code); the seed service extends `api` and sets `ALLOW_DEMO_SEED=true`, the only way the demo seed runs with `NODE_ENV=production`. The two demo admins use `DEMO_ADMIN_PASSWORD` (required in production; the README password is public), and `dist/scripts/setDemoAdminPassword.js` (`npm run demo:admin-password`) changes it on an already seeded server. On the demo VPS (Azure VM, https://fabrix-ifc.duckdns.org) `compose.vps.yml` is layered on top (`-f compose.prod.yml -f compose.vps.yml`): it adds Caddy (automatic HTTPS for `SITE_DOMAIN`, plus `arquivos.` → MinIO and `mail.` → Mailpit, see `Caddyfile`) and resets the host ports of web/minio/mailpit, so only 80/443 are public; it also pins `TRUST_PROXY_HOPS=2` and `S3_PUBLIC_ENDPOINT=https://arquivos.${SITE_DOMAIN}` for the API, and Caddy adds the security headers (HSTS, `nosniff`, `frame-ancestors 'none'`) for the site; nginx forwards the incoming `X-Forwarded-Proto`. Never run `down -v` on the server: it deletes `caddy_data` (certificates, rate-limited by Let's Encrypt); reset the demo by removing only the postgres and minio volumes (README).

**No CI and no automated tests, by decision of the project owner** — do not propose adding them. Verify changes with typecheck/lint/build plus manual checks in the browser, Swagger and Mailpit.

API docs: `/docs` (Swagger UI) and `/openapi.json`. The spec is hand-written in `backend/src/config/openapi.ts` (health, auth, users, newsletter, support, conversations, notifications, social) and `backend/src/config/openapiMarketplace.ts` (catalog, cart, orders, payments, print, seller, admin; merged into the first). **Update them whenever a route, body or response changes.**

## Configuration

- A single `.env` at the **repo root** (copy `.env.example`). Both `backend/src/config/env.ts` and `backend/config/config.js` (sequelize-cli) load `../.env` relative to `backend/`, so run backend commands from `backend/`.
- `env.ts` is the typed, validated config entry point (required/optional/port/boolean/positive-integer/range/TTL helpers that throw on bad values). Add new env vars there (and to `.env.example`, with a Portuguese comment) instead of reading `process.env` elsewhere. Business defaults live there too: `PLATFORM_COMMISSION_BPS` (1000 = 10%), `PAYOUT_HOLD_DAYS` (7), `ORDER_PENDING_TTL_MINUTES` (60), `PASSWORD_RESET_TTL_MINUTES` (30), queue SLAs, rate limits, printer bed size, `PREVIEW_MAX_MB` (50), `UPLOAD_DAILY_QUOTA_MB` (1024, checked by `UploadService.assertDailyQuota`), Stripe payment methods/installments. In production `env.ts` rejects the `.env.example` `JWT_SECRET` and the `minioadmin` storage credentials.
- Outside Docker the example `.env` uses `DB_HOST=localhost`, `DB_PORT=5433`; inside Compose the API overrides `DB_HOST=db`, `S3_ENDPOINT=http://minio:9000` and SMTP to Mailpit. `S3_PUBLIC_ENDPOINT` is the host embedded in URLs returned to clients outside the Compose network.
- Without `SMTP_HOST`, e-mails are only logged (dev); in production a missing SMTP is an error. `SUPPORT_EMAIL` receives the "Fale com a Fabrix" messages. `FRONTEND_URL` builds links in e-mails and Stripe redirects.
- `STORAGE_DRIVER` selects the storage provider (`providers/StorageProvider/IStorageProvider.ts`; only `S3StorageProvider`).
- `TRUST_PROXY_HOPS` must equal the number of reverse proxies in front of the API, otherwise rate limiting keys on the wrong IP.

## Backend architecture

Layering: `routes/` → `controllers/` → `services/` → `models/` (Sequelize); `serializers/` and private `serialize*` controller methods shape outbound JSON.

- **Response envelope**: success is `{ data }` (lists add `pagination: { page, limit, totalItems, totalPages }`, sometimes extra keys like `counts`); errors are `{ error, requestId }`. Controllers throw `AppError(message, status)` with a Portuguese message; `middlewares/errorHandler.ts` formats it (async errors propagate natively under Express 5).
- `app.ts` wires middleware order (requestId → requestLogger → helmet → CORS allowlist from `CORS_ORIGINS` → Stripe webhook with **raw body, before** `express.json` → JSON body 1mb → global `/api` limiter → per-path limiters) and mounts every `*Routes` module under `/api/...`. Several modules (`favoriteRoutes`, `followRoutes`, `userBlockRoutes`) mount at bare `/api` and define their own sub-paths; admin coupon, shipping and support endpoints live in `adminRoutes` but use their feature controllers. Check the route file rather than assuming a prefix.
- **Rate limiting**: auth/newsletter limiters are in `app.ts`; feature limiters are built with `createLimiter` in `middlewares/rateLimiters.ts`, which keys by user when logged in and by IP otherwise, so they must come **after** `authenticate`/`authenticateOptional` in the route chain. Limits are 10× looser outside production.
- **Auth**: JWT access tokens plus DB-backed refresh tokens (`AuthRefreshToken`, with a shorter TTL when "lembrar de mim" is off). `AuthMiddleware` provides `authenticate`, `authenticateOptional` (public routes that change when logged in), `requireSellerAuthorization` and `requireAdmin`. Users carry `sellerAuthorized` and `isAdmin`; sellers are approved through `SellerApplication`.
- **Validation**: use the helpers in `validation/input.ts` (`requireTrimmedString`, `requireEmail`, `requireEnumValue`, `requireUuid`, `requireIntegerInRange`, `optionalTrimmedString`, CPF/CNPJ/phone/CEP/UF, …). Query pagination uses `parsePositiveInt` (exported from `sellerDashboardController.ts`); LIKE searches escape input with `escapeLike` (`services/adminUserService.ts`).
- **Models are registered by side-effect imports** in `models/index.ts`: first all model files, then all `*Associations.ts` files. A new model needs its import there plus an associations file if it has relations; `server.ts` imports `./models`.
- **Schema is owned by migrations**, never `sequelize.sync()`. Any model change needs a new timestamped CommonJS migration in `backend/migrations/` (with a working `down`, dropping ENUM types it created). Enum values are exported as `const` arrays from the model file (e.g. `SUPPORT_SUBJECTS`) and reused in validation. Seeders live in `backend/seeders/`.
- **Admin audit log**: every admin decision calls `AuditLogService.record(entry, transaction)` **inside the same transaction** as the change. Actions and their Portuguese summaries are in `AUDIT_ACTIONS` (`services/auditLogService.ts`), mirrored on the frontend in `lib/auditActions.ts`. Metadata must never contain CPF, Pix keys or e-mails. Admin queues (applications, reports, prints) use `QueueService`/`QueueAssignment` with SLA-based priority.
- **Notifications and real time**: `NotificationService.create` stores the notification and emits `notification:created` through `emitToUser`. `realtime/socketServer.ts` authenticates sockets with the access token, joins `user:<id>` rooms and handles chat presence/typing (`conversation:watch`, `conversation:typing`, …); `applyBlockToSockets` must be called when users block each other. `server.ts` creates the HTTP server explicitly so Socket.IO shares it with Express, and runs the periodic expiration of pending orders.
- **Payments**: Stripe Checkout sessions plus the webhook (`stripeWebhookController`) are the source of truth for payment status; paid orders settle seller earnings (`earningsService`) that become available after the hold period and are paid out manually via Pix and recorded through `payoutService`.
- **E-mail**: `providers/MailProvider` (`mailProvider.send({ to, subject, text, html, replyTo? })`) with templates in `providers/MailProvider/templates/`. User-supplied text must be HTML-escaped in templates. A failed e-mail is logged and must not undo the operation that triggered it.
- **Files**: uploads go through `multer` (`uploadMiddleware.ts`) and `uploadController` into the storage provider; downloads use short-lived presigned URLs. `utils/mesh` + `meshAnalysisService` analyze STL/OBJ/3MF for print estimates.

Naming quirk: the order-items model/file is spelled `OrdemItem` (`models/OrdemItem.ts`).

## Frontend architecture

- `src/app/router.tsx` declares every route. Public pages hang off `MainLayout`; `RequireAuth`, `RequireSeller` and `RequireAdmin` guard the private branches; `AccountLayout`, `SellerLayout` and `AdminLayout` wrap `SidebarLayout`, which renders the breadcrumb from each route's `handle.crumbs`. Checkout uses `CheckoutLayout`.
- **Code splitting and errors**: every page except `HomePage`, `NotFoundPage` and `ErrorPage` is loaded with the `page(() => import("../pages/X"))` helper, which uses the **function form** of the route `lazy` (the object form `lazy: { Component }` does not route a failed download to `errorElement`). `hydrateFallbackElement: <MainLayout />` / `<CheckoutLayout />` keeps header and footer on screen during the first load. A pathless route inside each layout carries `errorElement: <ErrorPage />`, so a crash keeps the header; `ErrorPage` detects a stale build (failed dynamic import after a deploy) and offers a reload.
- **Page titles**: `useRouteTitle()` (called by `MainLayout` and `CheckoutLayout`) sets `document.title` from the matched route's `handle.title`, or the last breadcrumb label. Routes whose title depends on data set `handle: { dynamicTitle: true }` and the page calls `usePageTitle(...)` itself; exactly one of the two writes the title. A new route needs a `title` (or crumbs) in its `handle`.
- **Page roots**: pages inside a sidebar layout return a fragment (`<>`); every page **outside** it (public routes and direct children of `RequireAuth`) renders `<Container className="flex flex-col gap-7 pt-9 pb-16">` as root — including its loading and error returns — plus its own `<Breadcrumb>`.
- **Data access**: `src/services/*` wrap the Axios instance from `lib/api.ts` (base `/api`, unwraps `{ data }`, bearer token from `lib/tokenStorage.ts`, single-flight refresh on 401) and return types from `src/types/*`. Show errors with `getErrorMessage(err, fallback)`.
- **Loading data in components**: `hooks/useResource(loader, arg, errorMessage)` → `{ data, loading, error, refresh }` (loaders are module-level functions receiving `(arg, signal)`); `usePagedResource` for paged lists. Filters, tabs and page numbers live in the URL (`useSearchParams`, Portuguese param names like `pagina`, `status`, `q`). Keep render pure: no `Date.now()` in render — use `hooks/useNow` or a `now` loaded together with the data.
- **Real time**: `lib/realtime.ts` exposes the socket singleton and the `useRealtime`/`useSocketEvent`/`useReconnect` hooks; Vite proxies both `/api` and `/socket.io` (`ws: true`).
- **3D viewer**: `ProductPage` renders `components/catalog/ProductGallery` (image / "Ver em 3D" toggle, shown when the serializer's `previewAvailable` is true — formats come from `backend/src/utils/mesh/modelFormats.ts`). It loads `ModelViewer` with `React.lazy` only on click, so three.js stays in its own chunk (`chunkSizeWarningLimit` in `vite.config.ts` accounts for it); a failed chunk download resolves to an inline notice instead of the route `ErrorPage`. `ModelViewer` holds the state (result keyed by attempt, "Tentar novamente"); `viewerScene.ts` holds the three.js code (`hasWebGL2` — three r163+ needs WebGL 2 —, `parseModel`, `createViewer` with `show`/`reset`/`dispose`, which also calls `forceContextLoss`). It fetches `GET /api/digital-models/:id/preview` (public, published models only, `previewLimiter`, size from `Upload` or the bucket, capped by `PREVIEW_MAX_MB`) and then the presigned bucket URL (`fetchModelFile`). All formats are rotated Z-up → Y-up like the server analysis, and the dimensions label shows `dimensionsMm` from the upload analysis (same numbers as the print quote). Delivering the original file is a documented limitation (README).
- **Shared UI** in `src/components/ui` (Button, Badge, TextField, TextArea, Checkbox, FileField, SearchField, Notice, Pagination, Breadcrumb, Container, InfoField, Logo, Avatar, Dialog, ConfirmDialog, PageMessage, Skeleton, LoadingState, TableSkeleton, CardListSkeleton) and `components/admin/StatCard` — reuse them before writing new markup. Feature components live in `src/components/<feature>`.
- **Dialogs and confirmations**: use `ui/Dialog` (native `<dialog>`, controlled by an `open` prop, animated open/close) instead of hand-written modals, and `useConfirm()` from `contexts/ConfirmContext` (a Promise-based `ConfirmDialog`, provided in `main.tsx`) instead of `window.confirm`. Loading states use the skeleton components wrapped in `LoadingState` (`role="status"`), not plain "Carregando...".
- **Domain labels and pure helpers** live in `src/lib` (status labels/tones, formatters in `format.ts`, static content such as `helpContent.ts` and `legalContent.ts`). Lists that mirror backend enums (audit actions, statuses) must be kept in sync by hand.
- **Design tokens** are defined in `src/index.css` (`@theme`): `navy`, `action`, `blue-soft`, `ink`, `ink-muted`, `page`, `card`, `line`, `success(-soft)`, `warning(-soft)` and the `*-on-dark` variants. Errors and warnings use the yellow `warning` tokens, not red. Native `<dialog>` with `showModal()` needs `m-auto` because of the Tailwind preflight (except the left-anchored `MobileMenu`).
- **Motion** is CSS only, no library: `--ease-out-soft` and `animate-pop`/`animate-bump`/`animate-fade-up`/`animate-shimmer` in `@theme`; the `skeleton` and `reveal` (scroll-driven, inside `@supports`) utilities; base color transitions on interactive elements; `[role=status]`/`[role=alert]` fade in; animated `<details>`. Page changes use View Transitions (`viewTransition` on the main `Link`/`NavLink`/`navigate` calls); header and side menu have their own `view-transition-name` so they stay still. A global `prefers-reduced-motion` rule disables all of it; new animations must not bypass it.
- **Responsiveness**: the Figma layout (1440px frames) applies from `lg` (1024px) up; below that, layouts stack and grids drop to 2 or 1 columns. Fixed Figma widths for side-by-side blocks only apply at `xl`, with a fluid width at `lg`. `Container` gutters are `px-4 sm:px-8 lg:px-20`. Under `lg` the header collapses into `MobileMenu` (left drawer with the category and shortcut bars). Mobile is covered on the public/demo path (Home, catalog, product, cart, login/register, legal pages); account, seller, admin and checkout areas remain desktop-only. Check new public pages at 320/375/768/1024px for horizontal overflow.

## Code style

- Components, hooks and helpers are **arrow functions with `export default` at the end of the file** — never `export default function`. Backend controllers use arrow-function properties.
- Form handlers type the event as `SubmitEvent<HTMLFormElement>` (imported from `react`), not `FormEvent`.
- Follow the surrounding code's density of comments (short, in Portuguese, explaining _why_).
- Files use CRLF line endings (`core.autocrlf=true`); preserve them when editing.
