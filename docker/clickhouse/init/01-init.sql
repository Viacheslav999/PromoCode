CREATE DATABASE IF NOT EXISTS promocode_manager;

CREATE TABLE IF NOT EXISTS promocode_manager.users
(
    user_id String,
    email String,
    name String,
    phone String,
    is_active UInt8,
    created_at DateTime64(3, 'UTC'),
    updated_at DateTime64(3, 'UTC'),
    version UInt64
)
ENGINE = ReplacingMergeTree(version)
ORDER BY (user_id);

CREATE TABLE IF NOT EXISTS promocode_manager.promocodes
(
    promocode_id String,
    code String,
    discount_percent UInt8,
    total_usage_limit UInt32,
    per_user_usage_limit UInt32,
    valid_from Nullable(DateTime64(3, 'UTC')),
    valid_to Nullable(DateTime64(3, 'UTC')),
    is_active UInt8,
    created_at DateTime64(3, 'UTC'),
    updated_at DateTime64(3, 'UTC'),
    version UInt64
)
ENGINE = ReplacingMergeTree(version)
ORDER BY (promocode_id);

CREATE TABLE IF NOT EXISTS promocode_manager.orders
(
    order_id String,
    user_id String,
    user_email String,
    user_name String,
    amount Decimal(12, 2),
    promocode_id Nullable(String),
    promocode_code Nullable(String),
    discount_amount Decimal(12, 2),
    final_amount Decimal(12, 2),
    created_at DateTime64(3, 'UTC'),
    updated_at DateTime64(3, 'UTC'),
    version UInt64
)
ENGINE = ReplacingMergeTree(version)
ORDER BY (order_id, created_at);

CREATE TABLE IF NOT EXISTS promocode_manager.promo_usages
(
    usage_id String,
    promocode_id String,
    promocode_code String,
    user_id String,
    user_email String,
    user_name String,
    order_id String,
    order_amount Decimal(12, 2),
    discount_amount Decimal(12, 2),
    used_at DateTime64(3, 'UTC'),
    version UInt64
)
ENGINE = ReplacingMergeTree(version)
ORDER BY (used_at, usage_id);
