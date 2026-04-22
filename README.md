# PromoCode Manager

Fullstack CQRS application for promo code management and analytics.

## Stack

- Backend: NestJS, TypeScript, Mongoose, `@clickhouse/client`
- Frontend: React, TypeScript, Vite, MUI, TanStack Query
- Databases: MongoDB, ClickHouse, Redis
- Infra: Docker Compose

## Repository Structure

```text
apps/
  backend/
  frontend/
packages/
  shared/
docker/
  clickhouse/init/
```

## Services and Ports

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`
- MongoDB: `localhost:27017`
- ClickHouse HTTP: `localhost:8123`
- ClickHouse Native: `localhost:9000`
- Redis: `localhost:6379`

## Environment Variables

Copy `.env.example` into `.env` if you want to override defaults.

Compose-facing variables:

- `MONGO_ROOT_USERNAME`
- `MONGO_ROOT_PASSWORD`
- `MONGO_DB`
- `CLICKHOUSE_DB`
- `CLICKHOUSE_USER`
- `CLICKHOUSE_PASSWORD`
- `REDIS_PASSWORD`
- `BACKEND_PORT`
- `FRONTEND_PORT`
- `JWT_ACCESS_SECRET`
- `JWT_REFRESH_SECRET`
- `JWT_ACCESS_EXPIRES_IN`
- `JWT_REFRESH_EXPIRES_IN`
- `CORS_ORIGIN`
- `ANALYTICS_CACHE_TTL_SECONDS`
- `SYNC_RETRY_ATTEMPTS`
- `SYNC_RETRY_BASE_DELAY_MS`
- `APPLY_PROMOCODE_LOCK_TTL_MS`
- `LOGIN_RATE_LIMIT_TTL_SECONDS`
- `LOGIN_RATE_LIMIT_LIMIT`
- `APPLY_PROMOCODE_RATE_LIMIT_TTL_SECONDS`
- `APPLY_PROMOCODE_RATE_LIMIT_LIMIT`

The backend container derives `MONGODB_URI`, `CLICKHOUSE_URL`, and `REDIS_URL` from these compose variables automatically.

## Run Locally

1. Install dependencies:

```bash
npm install
```

2. Start infrastructure and apps:

```bash
docker compose up --build
```

If you prefer local app processes:

```bash
npm run dev:backend
npm run dev:frontend
```

## Build and Test

```bash
npm run build
npm run test --workspace @promocode-manager/backend
```

Verified in this workspace:

- `npm run build`
- `npm run build --workspace @promocode-manager/backend`
- `npm run build --workspace @promocode-manager/frontend`
- `npm run build --workspace @promocode-manager/shared`
- `npm run test --workspace @promocode-manager/backend`
- `docker compose up --build -d`
- `docker compose ps`
- backend test suite: `19/19` passing
- frontend production build passes
- backend health endpoints return `200`
- frontend routes `/`, `/login`, `/register`, `/analytics/users`, `/analytics/promocodes`, `/analytics/promo-usages`, `/promocodes`, `/orders` return `200`

## CQRS Architecture

- Command side:
  - all writes go through NestJS services into MongoDB
  - business validation is executed before MongoDB writes
  - successful mutations trigger sync-on-write projections into ClickHouse
- Query side:
  - analytics endpoints read only from ClickHouse
  - frontend analytics tables consume `/analytics/users`, `/analytics/promocodes`, `/analytics/promo-usages`

Detailed design lives in [ARCHITECTURE.md](./ARCHITECTURE.md).

## ClickHouse Tables

The read model contains four denormalized tables:

- `users`
  - stores readable user data for analytics dimensions
- `promocodes`
  - stores promo metadata and status for analytics dimensions
- `orders`
  - stores denormalized order facts with user info and promo linkage
- `promo_usages`
  - stores readable promo usage history with user and promo fields

Mutable tables use `ReplacingMergeTree(version)` so updates and deactivations can be projected safely.

## MongoDB -> ClickHouse Sync

- Sync happens after successful MongoDB mutations.
- A dedicated `ClickhouseSyncService` wraps projection writes.
- Errors are logged and retried with bounded retry logic.
- Sync failure does not abort the primary MongoDB mutation.

## Redis Use-Cases

- Distributed lock for `POST /orders/:id/apply-promocode`
- Analytics query cache with TTL
- Refresh token storage
- Redis-backed rate limiting for `POST /auth/login`
- Redis-backed rate limiting for `POST /orders/:id/apply-promocode`

Analytics cache is invalidated after command-side mutations.

## Health and Readiness

- Liveness: `GET /api/health`
- Liveness alias: `GET /api/health/live`
- Readiness: `GET /api/health/ready`

`/api/health/ready` checks MongoDB, ClickHouse, and Redis connectivity and is used by the backend container healthcheck.

## Server-Side Table Operations

Analytics endpoints support:

- server-side pagination
- server-side sorting
- date range filtering
- endpoint-level filtering parameters

Response contract:

```json
{
  "items": [],
  "page": 1,
  "pageSize": 10,
  "total": 0
}
```

## Implemented Backend Endpoints

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /users`
- `GET /users/:id`
- `PATCH /users/:id`
- `PATCH /users/:id/deactivate`
- `POST /promocodes`
- `GET /promocodes/:id`
- `PATCH /promocodes/:id`
- `PATCH /promocodes/:id/deactivate`
- `POST /orders`
- `GET /orders/my`
- `POST /orders/:id/apply-promocode`
- `GET /analytics/users`
- `GET /analytics/promocodes`
- `GET /analytics/promo-usages`

## Tests

Implemented backend coverage includes:

- integration/e2e-style route tests with `supertest` for:
  - register -> login -> refresh
  - create order -> apply promocode success
  - expired/inactive/repeated apply-promocode failures
  - analytics paginated response smoke
  - login/apply rate limit smoke
- apply promocode:
  - inactive code
  - expired code
  - total limit exceeded
  - per-user limit exceeded
  - order already has promocode
  - lock conflict
  - success path
  - missing order
  - чужой order
- DTO validation:
  - invalid register payload
  - invalid order amount

## Manual Verification Checklist

- Health endpoints:
  - `GET /api/health`
  - `GET /api/health/ready`
- Auth:
  - register
  - login
  - refresh
  - protected route access
- Promocodes:
  - create
  - edit
  - deactivate
- Orders:
  - create order
  - apply promocode to existing order
- Analytics:
  - server-side page changes
  - server-side page size changes
  - server-side sorting from header clicks
  - server-side column filtering
  - date presets and custom range
- Rate limit:
  - repeated login returns `429`
  - repeated apply-promocode returns `429`

Detailed operator steps are in [RUNBOOK.md](./RUNBOOK.md).

## Manual Verification Notes

Prepared scenario checklist is tracked in `FINAL_CHECKLIST.md`.

What was actually verified in this environment:

- monorepo build passes
- backend unit + integration/e2e-style tests pass
- docker compose stack starts successfully with `mongodb`, `clickhouse`, `redis`, `backend`, and `frontend` healthy
- `GET /api/health`, `GET /api/health/live`, and `GET /api/health/ready` return `200`
- live auth flow verified: register -> login -> refresh
- live business flow verified: create/edit/deactivate promocode, create order, apply promocode, repeat apply conflict, inactive promocode conflict
- live analytics flow verified: `/analytics/users`, `/analytics/promocodes`, `/analytics/promo-usages`
- live frontend route availability verified for auth, analytics, promocodes, and orders routes

What remains only partially verified here:

- full browser-interaction walkthrough with DOM assertions and console capture

Reason: no local browser binary or browser automation tool was available in this environment, so browser-level verification was limited to live route availability plus API/runtime smoke.

## Data Flow Sketch

```text
Frontend command -> NestJS -> MongoDB
                          -> ClickHouse sync projection
                          -> Redis cache invalidation

Frontend analytics -> NestJS analytics service -> Redis cache -> ClickHouse
```
