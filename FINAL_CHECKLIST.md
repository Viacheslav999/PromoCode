# FINAL_CHECKLIST

## Status Legend

- `done`
- `partial`
- `not done`

## 1. Infrastructure

- Project structure and architecture document: `done`
- `docker-compose.yml` for backend/frontend/mongodb/clickhouse/redis: `done`
- ClickHouse init SQL auto-creation: `done`
- `.env.example`: `done`
- Healthchecks and volumes: `done`
- Backend health endpoint: `done`
- Readiness endpoint with dependency checks (MongoDB/ClickHouse/Redis): `done`
- Verified `docker compose up` runtime in this environment: `done`

## 2. Backend

- NestJS bootstrap and config: `done`
- MongoDB connection: `done`
- ClickHouse wrapper: `done`
- Redis wrapper: `done`
- JWT auth with access + refresh: `done`
- Refresh token storage in Redis: `done`
- Password hashing and hidden `passwordHash`: `done`
- Users CRUD + deactivate: `done`
- Promocodes CRUD + deactivate: `done`
- Orders create + my orders: `done`
- Separate apply-promocode endpoint: `done`
- Apply-promocode business validations: `done`
- Distributed lock in Redis: `done`
- Sync MongoDB -> ClickHouse for create/update/deactivate flows: `done`
- Retry + logging for ClickHouse sync: `done`
- Unified API error formatting: `done`
- Swagger bootstrap: `done`
- Redis-backed rate limiting specifically on login/apply-promocode: `done`

## 3. CQRS / Analytics

- MongoDB used as command-side source of truth: `done`
- ClickHouse used for analytics reads: `done`
- Four denormalized ClickHouse tables: `done`
- Parameterized ClickHouse queries: `done`
- Cache analytics results in Redis: `done`
- Invalidate analytics cache after mutations: `done`
- `/analytics/users`: `done`
- `/analytics/promocodes`: `done`
- `/analytics/promo-usages`: `done`
- Server-side pagination in backend: `done`
- Server-side sorting in backend: `done`
- Date range filter in backend: `done`
- Full column-filter surface from frontend UI: `done`

## 4. Frontend

- SPA without SSR: `done`
- Login page: `done`
- Register page: `done`
- Protected routes: `done`
- Dashboard layout: `done`
- Users analytics table: `done`
- Promocodes analytics table: `done`
- Promo usages history table: `done`
- Date presets (today / 7d / 30d / custom): `done`
- Loading states: `done`
- Total count display: `done`
- Page size change: `done`
- Toast/snackbar error handling: `done`
- Orders page with create order and my orders: `done`
- Apply promocode flow: `done`
- Promocode management create/deactivate: `done`
- Promocode edit UI: `done`
- Interactive server-side sorting controls in table UI: `done`
- Interactive per-column filtering controls in table UI: `done`

## 5. TypeScript / Quality

- `strict: true`: `done`
- Shared DTO/types package: `done`
- Avoid `any` in business logic: `done`
- No `@ts-ignore` / `@ts-expect-error`: `done`
- ESLint + Prettier configs: `done`
- Monorepo build passes: `done`

## 6. Tests

- apply promocode expired code: `done`
- apply promocode inactive code: `done`
- apply promocode total limit exceeded: `done`
- apply promocode per-user limit exceeded: `done`
- apply promocode order already has promocode: `done`
- apply promocode success path: `done`
- create order invalid amount: `done`
- auth/register invalid email or short password: `done`
- lock behavior test: `done`
- integration tests: `done`

## 7. Manual Verification

- Auth live smoke in runtime: `done`
- Frontend route availability smoke: `done`
- Promocodes live smoke in runtime: `done`
- Orders live smoke in runtime: `done`
- Apply promocode live smoke in runtime: `done`
- Analytics live smoke in runtime: `done`
- Redis cache/manual invalidation walkthrough: `partial`
- Full browser interaction and console inspection in this environment: `partial`

## Implemented Fully

- Core monorepo structure
- CQRS split with MongoDB writes and ClickHouse analytics reads
- ClickHouse denormalized projections and sync layer
- Redis lock, cache, and refresh-token usage
- Main auth, users, promocodes, orders, and analytics backend flows
- React SPA with auth, analytics pages, promo management, and orders page
- Buildable codebase and passing backend unit + integration tests
- Reusable server-side table state and interactive sorting/filtering UI
- Redis-backed endpoint rate limiting and health endpoint
- Manual verification runbook

## Compromises

- Full browser automation and console inspection were limited by the absence of a local browser binary in the environment

## Remaining Risks / Limitations

- Browser-console issues cannot be ruled out completely from this environment alone
- Frontend bundle is large and should be code-split later
- Production hardening for Docker images and CI is not yet added
