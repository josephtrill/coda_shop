-- Running this wipes the database and rebuilds it (used by npm run db:reset).
DROP TABLE IF EXISTS order_items, orders, discounts, products, users, store_settings CASCADE;

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('customer', 'admin')),
  is_demo       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE products (
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  format      TEXT NOT NULL,
  kind        TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  stock       INTEGER CHECK (stock >= 0), -- NULL = digital
  image_url   TEXT,                       -- e.g. /api/uploads/ab12cd.jpg
  archived    BOOLEAN NOT NULL DEFAULT FALSE, -- removed from the store, kept so old orders still make sense
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE discounts (
  id               SERIAL PRIMARY KEY,
  code             TEXT NOT NULL UNIQUE,
  description      TEXT NOT NULL,
  percent_off      INTEGER CHECK (percent_off BETWEEN 1 AND 100),
  amount_off_cents INTEGER CHECK (amount_off_cents > 0),
  active           BOOLEAN NOT NULL DEFAULT TRUE,
  uses             INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE orders (
  id                 SERIAL PRIMARY KEY,
  customer_id        INTEGER REFERENCES users(id),
  customer_name      TEXT NOT NULL,
  customer_email     TEXT NOT NULL,
  channel            TEXT NOT NULL DEFAULT 'online_store' CHECK (channel IN ('online_store', 'instagram', 'other')),
  payment_status     TEXT NOT NULL DEFAULT 'paid' CHECK (payment_status IN ('paid', 'pending', 'refunded')),
  fulfillment_status TEXT NOT NULL DEFAULT 'unfulfilled' CHECK (fulfillment_status IN ('unfulfilled', 'fulfilled')),
  discount_code      TEXT,
  total_cents        INTEGER NOT NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
  order_id         INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id       INTEGER NOT NULL REFERENCES products(id),
  qty              INTEGER NOT NULL CHECK (qty > 0),
  unit_price_cents INTEGER NOT NULL,
  PRIMARY KEY (order_id, product_id)
);

-- Single store: exactly one row.
CREATE TABLE store_settings (
  id            INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name    TEXT NOT NULL,
  domain        TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  is_online     BOOLEAN NOT NULL DEFAULT TRUE,
  accent_color  TEXT NOT NULL DEFAULT '#E8A33D'
);

CREATE INDEX orders_created_at_idx ON orders (created_at);
CREATE INDEX orders_customer_idx ON orders (customer_id);
