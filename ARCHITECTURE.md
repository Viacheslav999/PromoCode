# PromoCode Manager Architecture

## Goals

The project implements a CQRS-style fullstack PromoCode Manager where:

- MongoDB is the write model and source of truth for commands and business validation.
- ClickHouse is the read model for all analytics tables.
- Redis is used for distributed locking, analytics caching, refresh-token storage, and rate limiting.
- Frontend analytics tables use only server-side pagination, sorting, filtering, and date-range constraints.

## Repository Structure

```text
apps/
  backend/        NestJS API
  frontend/       React SPA
packages/
  shared/         Shared API types and utility contracts
docker/
  clickhouse/     Init SQL and bootstrap helpers
```

## Domain Model

### MongoDB Collections

#### users

- `_id`
- `email` (unique)
- `name`
- `phone`
- `passwordHash` (`select: false`)
- `isActive`
- `createdAt`
- `updatedAt`

#### promocodes

- `_id`
- `code` (unique, normalized uppercase)
- `discountPercent`
- `totalUsageLimit`
- `perUserUsageLimit`
- `validFrom` (nullable)
- `validTo` (nullable)
- `isActive`
- `createdAt`
- `updatedAt`

#### orders

- `_id`
- `userId`
- `amount`
- `promocodeId` (nullable)
- `promocodeCode` (nullable)
- `discountAmount`
- `finalAmount`
- `createdAt`
- `updatedAt`

#### promo_usages

- `_id`
- `promocodeId`
- `promocodeCode`
- `userId`
- `userEmail`
- `userName`
- `orderId`
- `orderAmount`
- `discountAmount`
- `usedAt`

#### refresh_tokens

- `_id`
- `userId`
- `tokenId`
- `expiresAt`
- `createdAt`

Mongo remains authoritative for writes, validation, and ownership checks.

## ClickHouse Read Model

ClickHouse stores denormalized tables for analytics and query-side reads.

### Table: `users`

- `user_id String`
- `email String`
- `name String`
- `phone String`
- `is_active UInt8`
- `created_at DateTime64(3, 'UTC')`
- `updated_at DateTime64(3, 'UTC')`
- `version UInt64`

### Table: `promocodes`

- `promocode_id String`
- `code String`
- `discount_percent UInt8`
- `total_usage_limit UInt32`
- `per_user_usage_limit UInt32`
- `valid_from Nullable(DateTime64(3, 'UTC'))`
- `valid_to Nullable(DateTime64(3, 'UTC'))`
- `is_active UInt8`
- `created_at DateTime64(3, 'UTC')`
- `updated_at DateTime64(3, 'UTC')`
- `version UInt64`

### Table: `orders`

- `order_id String`
- `user_id String`
- `user_email String`
- `user_name String`
- `amount Decimal(12, 2)`
- `promocode_id Nullable(String)`
- `promocode_code Nullable(String)`
- `discount_amount Decimal(12, 2)`
- `final_amount Decimal(12, 2)`
- `created_at DateTime64(3, 'UTC')`
- `updated_at DateTime64(3, 'UTC')`
- `version UInt64`

### Table: `promo_usages`

- `usage_id String`
- `promocode_id String`
- `promocode_code String`
- `user_id String`
- `user_email String`
- `user_name String`
- `order_id String`
- `order_amount Decimal(12, 2)`
- `discount_amount Decimal(12, 2)`
- `used_at DateTime64(3, 'UTC')`
- `version UInt64`

### Engine Strategy

- `ReplacingMergeTree(version)` is used for mutable tables: `users`, `promocodes`, `orders`.
- `ReplacingMergeTree(version)` is also acceptable for `promo_usages`, though inserts are append-only.
- Primary order keys:
  - `users`: `(user_id)`
  - `promocodes`: `(promocode_id)`
  - `orders`: `(order_id, created_at)`
  - `promo_usages`: `(used_at, usage_id)`

Analytics queries read from deduplicated subqueries using `FINAL` only where necessary, while keeping the date filter in the main scan path.

## CQRS Flow

### Command Side

1. Validate DTO and business rules in NestJS service.
2. Execute write in MongoDB.
3. Trigger sync-on-write replication to ClickHouse.
4. Invalidate analytics cache in Redis.
5. Return API response from command model DTO.

### Query Side

1. Frontend calls `/analytics/*` endpoints with pagination, sorting, date range, and column filters.
2. Backend resolves cached result if available.
3. On cache miss, backend queries only ClickHouse using parameterized SQL.
4. Backend returns paginated response `{ items, page, pageSize, total }`.

## Sync MongoDB -> ClickHouse

### Mechanism

- A dedicated `ClickhouseSyncService` handles projection writes.
- Sync is called explicitly after successful MongoDB mutations.
- Supported projections:
  - user create/update/deactivate
  - promocode create/update/deactivate
  - order create/update after promo application
  - promo usage create after promo application

### Reliability

- Main MongoDB write never rolls back because of ClickHouse sync failure.
- Sync calls use retry with exponential backoff and structured logging.
- Errors are logged with entity type, entity id, operation type, and attempt count.
- The service accepts a write payload and projection name to keep the pattern uniform.

## Redis Use-Cases

### 1. Distributed Lock for `apply-promocode`

- Lock key: `lock:apply-promocode:{orderId}:{promocodeCode}:{userId}`
- Acquire via `SET key value NX PX ttl`
- TTL protects against deadlocks.
- Release uses compare-and-delete Lua script semantics to avoid deleting someone else's lock.
- Failure to acquire returns `409 Conflict`.

### 2. Analytics Cache

- Cache `/analytics/users`, `/analytics/promocodes`, `/analytics/promo-usages`.
- Cache key includes endpoint plus serialized query contract.
- Short TTL, e.g. 30-60 seconds.
- Invalidated after command mutations affecting analytics.

### 3. Refresh Token Storage

- Refresh token ids are stored in Redis with TTL matching expiration.
- Logout removes the token id.
- Refresh flow validates the token id is still active.

### 4. Rate Limiting

- Login and apply-promocode endpoints use Redis-backed throttling.

## API Contracts

### Auth

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

### Users

- `POST /users`
- `GET /users/:id`
- `PATCH /users/:id`
- `PATCH /users/:id/deactivate`

### Promocodes

- `POST /promocodes`
- `GET /promocodes/:id`
- `PATCH /promocodes/:id`
- `PATCH /promocodes/:id/deactivate`

### Orders

- `POST /orders`
- `GET /orders/my`
- `POST /orders/:id/apply-promocode`

### Analytics

- `GET /analytics/users`
- `GET /analytics/promocodes`
- `GET /analytics/promo-usages`

### Query Contract

All analytics endpoints use:

- `page`
- `pageSize`
- `sortBy`
- `sortOrder`
- `dateFrom`
- `dateTo`
- `filters`

Response:

```json
{
  "items": [],
  "page": 1,
  "pageSize": 10,
  "total": 0
}
```

`filters` is transmitted as a JSON object in query params on the frontend and transformed into typed DTOs on the backend.

## Analytics Design

### `/analytics/users`

Source: ClickHouse `users`, left joined with aggregated `orders` and `promo_usages`.

Metrics:

- `ordersCount`
- `totalSpent`
- `promoUsageCount`
- `uniquePromocodesUsed`

The global date filter constrains `orders.created_at` and `promo_usages.used_at`.

### `/analytics/promocodes`

Source: ClickHouse `promocodes`, left joined with aggregated `promo_usages` and `orders`.

Metrics:

- `usageCount`
- `totalDiscountGiven`
- `totalRevenueAffected`
- `uniqueUsers`

The global date filter constrains `promo_usages.used_at` and related order activity.

### `/analytics/promo-usages`

Source: ClickHouse `promo_usages`.

Output is already human-readable because the table is denormalized with user and promo fields.

## Backend Module Plan

- `config`
- `common`
  - exception filter
  - response/error contracts
  - pagination/query utilities
- `database`
  - mongoose module
  - clickhouse module
  - redis module
- `auth`
- `users`
- `promocodes`
- `orders`
- `analytics`
- `sync`

## Frontend Plan

- React + TypeScript + Vite
- React Router
- TanStack Query
- MUI for UI
- TanStack Table for server-side tables
- React Hook Form + Zod
- Shared auth provider with token refresh
- Protected routes and redirect preservation
- Global date range filter component with presets:
  - today
  - last 7 days
  - last 30 days
  - custom

## Testing Plan

### Unit Tests

- auth DTO validation
- order amount validation
- apply-promocode business rules:
  - expired code
  - inactive code
  - total limit exceeded
  - per-user limit exceeded
  - order already has promo
  - success path
  - lock conflict

### Integration Tests

- auth register/login/refresh
- apply-promocode endpoint happy path

## Manual Verification Plan

Manual scenario results will be captured in `FINAL_CHECKLIST.md` and README:

- auth flows
- user CRUD and password secrecy
- promocode CRUD and validation
- order creation and ownership
- apply-promocode edge cases and concurrency
- analytics from ClickHouse
- Redis cache invalidation and lock behavior
