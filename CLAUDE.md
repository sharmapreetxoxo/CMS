# CLAUDE.md: project context for Claude Code

This file gives a new Claude Code session the context of how this repo was built.
README.md covers setup and architecture for people. This file covers the rules, decisions and
gotchas you need to change the code safely.

## What this is

**StandUp**, an internship selection task: build a scrum stand-up and task manager solo in
10 days. The brief is `business-docs/Internship selection task StandUp scrum task manager.pdf`.
The folder layouts come from `business-docs/ReactViteStructure.md` (CMS) and
`business-docs/FlutterMVCStructure.md` (mobile). An evaluator grades it.

**Instant reject if:** the project doesn't start from the README, a secret is committed to git,
or permissions are checked only in the UI. Keep all three in mind on every change.

Submission: GitHub repo (https://github.com/kunall-01/CMS), a demo video of 5 minutes or less,
and the README.

## Hard rules from the brief

- Stack:
  - Node 24, TypeScript strict
  - **Hono 4.13 (not 5)**, Zod + OpenAPI (`@hono/zod-openapi`)
  - PostgreSQL with **raw `pg`, no ORM**
  - Better Auth 1.x, pg-boss 12, React Email 6 + Resend, Vitest
  - React 19 + Vite + Tailwind 4 + shadcn/ui + **Redux Toolkit**
  - Flutter + **GetX + dio**
  - Docker Compose
- Not allowed: Express, NestJS, Firebase Auth, Supabase Auth, Clerk, any ORM, paid services.
- Layers:
  - Services: `routes → controllers → services → repositories`. SQL lives only in repositories.
  - CMS: `page → hook → repository`.
  - Mobile: `screen → controller → repository → service`.
- Only the gateway is public. Deny by default. A task from another team returns **404**, not 403.
- One error type (`AppError`), Zod-validated input and env, logs with a request id, no secrets in git.
- Required tests: roles, task status rules, email idempotency. CI must be green.
- Where the PDF and the structure docs disagree, **the PDF wins**:
  - Redux Toolkit (TanStack Query is added alongside it for server data).
  - dio instead of http.
  - Better Auth instead of Firebase.
  - No Hive or Firebase in Flutter.

## Owner's preferences

- Keep the code simple ("do not write very advanced code").
- The UI should be professional and interactive, not boring.
- Follow the structure docs exactly.

## Layout and ports

```
packages/shared            @standup/shared, exported as TS source. Contents:
                           AppError + errorHandler, pino logger, loadEnv (Zod),
                           createPool (search_path = service schema), withTransaction,
                           runMigrations, middleware (requestContext, requireInternalKey,
                           requireCaller, requirePlatformAdmin, getCaller, internalHeaders,
                           HEADERS), createRouter (OpenAPIHono, validation → AppError),
                           QUEUES + startBoss
services/api-gateway       :4000 (public)
services/auth-service      :4001, schema "auth": Better Auth + invites
services/scrum-service     :4002, schema "scrum": teams, members, tasks, meetings,
                           standups, activity, reports
services/notification-service :4003, schema "notify": pg-boss workers, email_log, preferences
apps/cms                   React CMS, Vite dev :5173, nginx :80 in Docker (published as 5173)
apps/mobile                Flutter app (lib/ only; platform folders come from `flutter create .`)
```

- npm workspaces (pnpm is not used).
- Services run TypeScript directly with `tsx`, also in Docker, so there is no build step.
- Postgres is not published to the host. Mailpit UI is on :8025.

## How requests flow (security model)

1. The client calls the gateway. The CMS uses a cookie; mobile sends `Authorization: Bearer <token>`.
2. `services/api-gateway/src/routes/route-table.ts` decides what happens. First match wins:
   - Public: `/api/auth/*`, `/api/auth-config`, `/api/invites/lookup`.
   - Everything else in the table needs a session.
   - Anything not in the table, and every `/internal/*` path, returns 404.
3. For session routes, the gateway asks auth-service `/internal/session` who the caller is,
   forwarding the cookie or `Authorization` header.
4. The gateway drops all client headers except a safe list, then sets the trusted headers
   `x-user-id`, `x-user-email`, `x-user-name` (URI-encoded), `x-user-role`,
   `x-internal-key` and `x-request-id`.
5. Services reject `/api/*` and `/internal/*` requests that lack the internal key. They trust
   only the `x-user-*` headers the gateway set.
6. Roles:
   - The platform role (`admin` or `user`) is a Better Auth `additionalFields` column on `user`.
   - Team roles (`admin`, `scrum_master`, `member`, `viewer`) live in `scrum.team_members`.
   - Platform admins act as team admin in every team (`effectiveRole`).
7. Permission checks:
   - `scrum-service/src/domain/permissions.ts` holds the `PERMISSIONS` matrix; `can()` denies by default.
   - `access.service.ts`: not a member → 404, a member without the permission → 403.
   - Members can move only their own tasks. Viewers can't be assigned tasks.
8. Task status rules, in `domain/task-status.ts`:
   - `todo → in_progress | blocked`
   - `in_progress → todo | blocked | done`
   - `blocked → todo | in_progress`
   - `done → in_progress`
   - `blocked` requires `blockedReason`.
   - The API returns `allowedStatuses` on each task, and the UIs only offer those moves.

OpenAPI specs are served read-only through the gateway at `/docs/{auth,scrum,notification}.json`.

## Better Auth details (learned the hard way)

- `basePath: "/api/auth"` with `database: pool`. The tables sit in the `auth` schema and use
  camelCase columns (the `"user"` table).
- Better Auth's migrations: `getMigrations` is imported from **`better-auth/db/migration`**
  (not `better-auth/db`). `src/scripts/migrate.ts` runs our SQL first, then Better Auth's.
- Invite-only sign-up uses `databaseHooks.user.create.before` (`requireInviteForSignup`) and
  `after` (`acceptInvite`, which also adds the user to the invite's team through scrum
  `/internal/members`).
- The `bearer()` plugin returns the session token in the **`set-auth-token`** response header.
  The gateway exposes that header through CORS.
- Sign-in checks the Origin header. Mobile sends `Origin: standup://app`, which is in
  `TRUSTED_ORIGINS` (env default and compose). Without it you get 403 `MISSING_OR_NULL_ORIGIN`.
- `rateLimit: { enabled: false }` is on purpose. Behind the gateway every request comes from
  one IP, so Better Auth's limiter would lock out everyone together. The gateway rate-limits
  `/api/auth/*` per client IP instead.
- Google sign-in:
  - Enabled only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set.
  - The CMS asks `/api/auth-config` whether to show the button.
  - Mobile posts the Google ID token to `/api/auth/sign-in/social` as
    `{provider:"google", idToken:{token}}`.

## Email (pg-boss + React Email)

- Jobs are enqueued inside the same DB transaction as the change, using pg-boss
  `send(name, data, { db: { executeSql } })` (transactional outbox).
- pg-boss 12 workers have the signature `work(name, async (jobs[]) => ...)`. Its schema is `pgboss`.
- Idempotency comes from the unique `idempotency_key` in `notify.email_log`:
  - Keys: `invite:<id>`, `task-assigned:<taskId>:<userId>`, `digest:<userId>:<date>`.
  - Flow: claim → markSent / markFailed.
  - The claim is `ON CONFLICT DO UPDATE … WHERE status='failed' OR the 'sending' claim is stale`.
- Templates import components and `render` from the **`react-email`** package. The
  `@react-email/components` packages are deprecated.
- Mail goes to SMTP/Mailpit when `RESEND_API_KEY` is empty, otherwise to Resend.
- The digest runs on `DIGEST_CRON` in `APP_TIMEZONE`. Admins can also trigger it from Email settings.

## Other backend gotchas

- pg type parsers: `date` (oid 1082) is returned as a string, `bigint` (oid 20) as a number.
- Hono typing: write `[requireCaller(), requirePlatformAdmin()] as const` inline in each
  `createRoute`. Sharing one array across routes breaks `RouteHandler` types.
  Controllers use `satisfies RouteHandler<typeof route, AppEnv>`.
- The standup upsert returns `(xmax = 0) AS created` to tell an insert from an update.
- Seeds:
  - The auth seed creates invites first, then users. All passwords are `Password123!`.
  - Users: admin@ (platform admin), sm@, dev1@, dev2@ and viewer@standup.dev.
  - The scrum seed waits for those users, then creates teams **Phoenix** (all 5 users) and
    **Atlas** (admin and dev2 only), plus tasks and one stand-up.

## CMS conventions (apps/cms)

- Folders:
  - `src/app/{providers,layouts,router,store}`
  - `src/features/<f>/{pages/<page>/components,components,hooks,store,schemas,index.ts}`
  - `src/data/{models,repositories,services}`
  - `src/components/{ui,shared}`
  - `src/lib`, `src/config`, `src/styles`
- File names are kebab-case with suffixes: `.page.tsx`, `.store.ts`, `.schema.ts`,
  `.model.ts`, `.repository.ts`.
- Pages are lazy-loaded in `app-router.tsx`. Route paths are constants in `router/routes.ts`.
  Every page has skeleton, empty and error states.
- `data/services/http-client.ts`: `request(path, zodSchema)` uses `credentials: "include"` and
  turns errors into `AppError`.
- Design tokens are in `src/styles/globals.css` (`@theme inline`):

  Theme: "instrument panel on paper" (warm neutrals, one brand colour, flat with hairline
  borders, no gradients or glass).

  | Token | Value / use |
  |---|---|
  | Sidebar (dark pine) | `#121A17` |
  | Background (paper) | `#F4F3EE` |
  | Text (ink) | `#191C1A`, muted `#5C5F58` |
  | Primary (pine) | `#1D5C4C` |
  | Sunrise | `#F4A53A`, used only for "live/now" states |
  | Status: todo | `#8C8F87` |
  | Status: in progress | `#3B6BD6` |
  | Status: blocked | `#D6453D` |
  | Status: done | `#2E9465` |
  | Status text | `text-status-*-ink` (darker, 4.5:1 safe). Use these for status-coloured text |
  | Radius | 8px base (`rounded-lg` cards, `rounded-md` controls, `rounded-sm` badges, `rounded-xl` dialogs) |
  | Elevation | `shadow-card` (in-flow cards) and `shadow-pop` (menus, dialogs) only |
  | Fonts | Schibsted Grotesk (display), IBM Plex Sans (body), IBM Plex Mono (timer, dates, counts) |
  | `eyebrow` | Utility for small uppercase mono labels |

  The signature element is the meeting-room "speaking ring" (a 15-minute dial with a tick per minute).
- Use explicit `grid-cols-1` on page grids below their breakpoint, otherwise wide content
  overflows on phones.
- The CMS ships English only (no i18n). This is a documented deviation.

## Mobile conventions (apps/mobile)

- Folders follow FlutterMVCStructure.md:
  - `lib/main.dart`
  - `lib/app/bindings` (`initial_binding.dart`, plus one `<domain>/<name>_binding.dart` per route)
  - `lib/app/routes/app_routes.dart`
  - `lib/app/data/{models,repositories,services/standup_api}`
  - `lib/app/services/google`
  - `lib/app/features/{auth,tasks,standup}/{controllers,screens/<name>/widgets}`
  - `lib/app/utils/{constants,exceptions,formatters,helper,localization,storage,theme,validators,widgets}`
- File names are snake_case with suffixes `_screen`, `_controller`, `_binding`, `_repository`,
  `_service`, `_model`, `_widget`, `_section`, `_bottom_sheet`.
- Controllers are registered only in bindings (`Get.lazyPut`). Use `Obx` around the smallest
  subtree that reads an `.obs` value.
- User-visible strings go in `utils/localization/strings_en.dart` (GetX `.tr`). Shared
  colors and sizes go in `utils/constants`.
- `StandupApiService` (dio):
  - Sends `Origin: standup://app` and the Bearer token.
  - Saves `set-auth-token` to secure storage.
  - On a 401, clears the session and goes back to login.
- Config comes from `.env` via flutter_dotenv: `API_BASE_URL` (default `http://10.0.2.2:4000`)
  and `GOOGLE_SERVER_CLIENT_ID`.
- google_sign_in v7 API: `GoogleSignIn.instance.initialize(serverClientId)`, then
  `authenticate()`, then `account.authentication.idToken`.
- **Analyzed, not run.** `flutter analyze` passes with no issues (Flutter 3.44, run in the
  `ghcr.io/cirruslabs/flutter:stable` Docker image). The app hasn't been run on a device or
  emulator yet. To run it: `flutter create . --platforms=android,ios --project-name standup_mobile`,
  then `cp .env.example .env`, `flutter pub get`, `flutter run`.
- `flutter analyze` fails on lint infos too, so CI goes red on any info. Keep it at zero issues.

## Running and checking

```bash
cp .env.example .env
docker compose up --build        # migrations + seed run automatically
npm install
npm run typecheck                # all workspaces (the CMS uses tsc -b)
npm test                         # vitest: 31 tests in 4 files
npm run build -w apps/cms
```

**Windows quirk:** if every Vitest suite fails with
`Cannot read properties of undefined (reading 'config')`, the shell's working directory starts
with a lowercase `c:\`. Vitest then loads itself twice. Run the tests from a `C:\…` working
directory, for example PowerShell after `Set-Location "C:\…\CMS"`. Nothing is wrong with
the code.

## What was verified (Dec 2026)

- `docker compose up --build`: all 7 containers healthy.
- End to end through the gateway:
  - All demo logins work.
  - Requests are denied without a session, with spoofed `x-user-*` headers, or with no internal key.
  - `/internal` returns 404 through the gateway.
  - Another team's task returns 404.
  - `todo → done` is rejected.
  - A member moving someone else's task gets 403.
  - Viewers can't post stand-ups.
  - The invite → sign-up flow works.
  - The assignment email arrives in Mailpit.
  - Running the digest twice still sends one digest per person.
  - The bearer flow works with the mobile Origin.
- Every CMS page was screenshotted at desktop and phone widths with Playwright: no runtime
  errors and no horizontal overflow.

## Still open

- Run the mobile app on a device or emulator (see above).
- Confirm the GitHub Actions CI run is green.
- Record the demo video (5 minutes or less).
- Optional: real Google OAuth credentials for a Google sign-in demo.

## Working rules for Claude in this repo

- Never commit `.env` files or real keys. `.env.example` holds placeholders only.
- Keep permission checks on the server. UI checks are cosmetic.
- Keep SQL in repositories and keep the layer order.
- Keep the code simple and readable. The owner has to explain it to evaluators.
- Commit or push only when asked.
