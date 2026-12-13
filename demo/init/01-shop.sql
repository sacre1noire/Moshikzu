\set ON_ERROR_STOP on
\getenv reader_password DEMO_READER_PASSWORD

BEGIN;
CREATE EXTENSION pg_stat_statements;
CREATE ROLE demo_reader LOGIN PASSWORD :'reader_password';
GRANT pg_read_all_stats TO demo_reader;
ALTER ROLE demo_reader SET default_transaction_read_only = on;

-- pgbench запускается через локальный сокет внутри demo-db.
CREATE ROLE demo_load LOGIN;
CREATE SCHEMA shop;
CREATE SCHEMA audit;

CREATE TABLE shop.customers (
    id integer PRIMARY KEY,
    email text NOT NULL UNIQUE,
    city text NOT NULL
);

CREATE TABLE shop.products (
    sku integer NOT NULL,
    variant integer NOT NULL,
    title text NOT NULL,
    price numeric(10, 2) NOT NULL CHECK (price > 0),
    PRIMARY KEY (sku, variant)
);

CREATE TABLE shop.orders (
    id integer PRIMARY KEY,
    customer_id integer NOT NULL REFERENCES shop.customers(id),
    created_at timestamptz NOT NULL,
    status text NOT NULL CHECK (status IN ('new', 'paid', 'shipped'))
);
-- Индекс по customer_id добавляется между двумя запусками анализа.

CREATE TABLE shop.order_items (
    order_id integer NOT NULL REFERENCES shop.orders(id),
    line_no integer NOT NULL,
    sku integer NOT NULL,
    variant integer NOT NULL,
    quantity integer NOT NULL CHECK (quantity > 0),
    PRIMARY KEY (order_id, line_no),
    FOREIGN KEY (sku, variant) REFERENCES shop.products(sku, variant)
);
CREATE INDEX order_items_product_idx ON shop.order_items (variant, sku);

CREATE TABLE audit.orders (
    order_id integer PRIMARY KEY REFERENCES shop.orders(id),
    archived_at timestamptz NOT NULL
);

-- Вторая ожидаемая находка — отсутствие первичного ключа.
CREATE TABLE audit.events (
    occurred_at timestamptz NOT NULL,
    event_type text NOT NULL
);

INSERT INTO shop.customers
SELECT n, 'customer-' || n || '@example.test',
       (ARRAY['Амстердам', 'Утрехт', 'Роттердам', 'Делфт'])[1 + n % 4]
FROM generate_series(1, 1000) AS g(n);

INSERT INTO shop.products
SELECT sku, variant, 'Товар ' || sku, 10 + sku * 0.75 + variant
FROM generate_series(1, 200) AS p(sku)
CROSS JOIN generate_series(1, 3) AS v(variant);

INSERT INTO shop.orders
SELECT n, 1 + (n * 37) % 1000,
       timestamptz '2026-01-01 00:00:00+00' + n * interval '5 minutes',
       (ARRAY['new', 'paid', 'shipped'])[1 + n % 3]
FROM generate_series(1, 10000) AS g(n);

INSERT INTO shop.order_items
SELECT id, line_no, 1 + (id + line_no) % 200, 1 + (id + line_no) % 3, 1 + id % 4
FROM shop.orders CROSS JOIN generate_series(1, 3) AS lines(line_no);

INSERT INTO audit.orders
SELECT id, created_at + interval '1 day' FROM shop.orders WHERE status = 'shipped';

INSERT INTO audit.events
SELECT created_at, 'order_created' FROM shop.orders;

GRANT USAGE ON SCHEMA shop, audit TO demo_reader, demo_load;
GRANT SELECT ON ALL TABLES IN SCHEMA shop, audit TO demo_reader, demo_load;
GRANT UPDATE (status) ON shop.orders TO demo_load;
COMMIT;

ANALYZE;
SELECT pg_stat_statements_reset();
