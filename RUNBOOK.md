# PromoCode Manager Runbook

## 1. Prerequisites

- Docker Desktop or Docker Engine with Compose support
- Node.js 20+
- npm 10+

## 2. Start the Project

### Option A: Full Docker Compose

```bash
docker compose up --build
```

Expected endpoints:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3000/api`
- Swagger: `http://localhost:3000/api/docs`
- Health: `http://localhost:3000/api/health`
- Readiness: `http://localhost:3000/api/health/ready`

### Option B: Apps locally, infra in Docker

```bash
docker compose up -d mongodb clickhouse redis
npm install
npm run dev:backend
npm run dev:frontend
```

## 3. Quick Smoke Checks

### Infra and app health

```bash
docker compose ps
curl http://localhost:3000/api/health
curl http://localhost:3000/api/health/ready
```

Success criteria:

- `mongodb`, `clickhouse`, `redis`, `backend`, and `frontend` reach `healthy` state in `docker compose ps`
- `/api/health` returns `200`
- `/api/health/ready` returns `200` with all dependencies marked `up`

### Auth flow

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"tester@example.com\",\"name\":\"Tester\",\"phone\":\"+1234567890\",\"password\":\"password123\"}"
```

Then login:

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"tester@example.com\",\"password\":\"password123\"}"
```

Save `accessToken` and `refreshToken` from the response.

Refresh:

```bash
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d "{\"refreshToken\":\"<REFRESH_TOKEN>\"}"
```

## 4. Promo and Order Scenarios

### Create promocode

```bash
curl -X POST http://localhost:3000/api/promocodes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d "{\"code\":\"SPRING2026\",\"discountPercent\":20,\"totalUsageLimit\":100,\"perUserUsageLimit\":2}"
```

### Create order

```bash
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d "{\"amount\":150}"
```

### Apply promocode to existing order

```bash
curl -X POST http://localhost:3000/api/orders/<ORDER_ID>/apply-promocode \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -d "{\"promocodeCode\":\"SPRING2026\"}"
```

### Negative checks

- Use expired `validTo` to confirm `409`
- Use inactive promocode to confirm `409`
- Reapply to the same order to confirm `409`
- Spam login/apply requests to confirm `429`
- Trying parallel apply-promocode requests for the same order/code/user should yield one success and one lock/conflict-style failure

## 5. Analytics Smoke Checks

### Users analytics

```bash
curl "http://localhost:3000/api/analytics/users?dateFrom=2026-01-01T00:00:00.000Z&dateTo=2026-12-31T23:59:59.000Z&page=1&pageSize=10&sortBy=totalSpent&sortOrder=desc" \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

### Promocodes analytics

```bash
curl "http://localhost:3000/api/analytics/promocodes?dateFrom=2026-01-01T00:00:00.000Z&dateTo=2026-12-31T23:59:59.000Z&page=1&pageSize=10&sortBy=usageCount&sortOrder=desc" \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

### Promo usages analytics

```bash
curl "http://localhost:3000/api/analytics/promo-usages?dateFrom=2026-01-01T00:00:00.000Z&dateTo=2026-12-31T23:59:59.000Z&page=1&pageSize=10&sortBy=usedAt&sortOrder=desc" \
  -H "Authorization: Bearer <ACCESS_TOKEN>"
```

## 6. UI Manual Checklist

- Register a new user from `/register`
- Login and confirm redirect back to protected route
- Open each analytics table and verify:
  - page changes trigger new backend requests
  - page size changes trigger new backend requests
  - clicking sortable headers changes sort direction
  - column filters change backend query params
  - date presets update all analytics queries
- On `/promocodes`:
  - create promocode
  - edit promocode
  - deactivate promocode
  - verify toast messages
- On `/orders`:
  - create order
  - confirm `My Orders` list shows the new order
  - apply promocode to existing order
  - confirm applied promo and recalculated totals

Success criteria:

- analytics tables load without console/API errors
- sorting changes are visible from header direction and reflected in backend requests
- column filters narrow data through backend requests rather than client-only filtering
- edit promocode flow persists changes after refresh

## 7. Test Commands

```bash
npm run build
npm run test --workspace @promocode-manager/backend
docker compose config
```

## 8. Notes

- Analytics endpoints read only from ClickHouse.
- Command mutations write to MongoDB and then project into ClickHouse.
- Redis is used for refresh-token storage, analytics caching, distributed lock, and endpoint rate limiting.
- In Docker Compose, backend and frontend use `npm ci` plus dedicated `/workspace/node_modules` volumes to avoid host/container dependency conflicts.
- `npm run build` is expected to pass across backend, frontend, and shared workspaces.
- Frontend production build currently emits a Vite chunk-size warning, but the build succeeds.

## 9. Verified In This Workspace

Verified on April 22, 2026:

- `npm run build` passed
- `npm run test --workspace @promocode-manager/backend` passed (`19/19`)
- `docker compose up --build -d` completed successfully
- `docker compose ps` showed `mongodb`, `clickhouse`, `redis`, `backend`, and `frontend` healthy
- `GET /api/health`, `GET /api/health/live`, and `GET /api/health/ready` returned `200`
- live API smoke passed for register, login, create/edit/deactivate promocode, create order, apply promocode, repeat apply conflict, inactive promocode conflict, and analytics reads
- live frontend route availability passed for `/`, `/login`, `/register`, `/analytics/users`, `/analytics/promocodes`, `/analytics/promo-usages`, `/promocodes`, and `/orders`

Environment limitation:

- Full browser automation and browser-console inspection were not available because no local browser binary was present in this environment.
