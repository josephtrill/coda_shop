// npm run db:reset — rebuilds the tables and fills them with demo data:
// 60 days of orders so the charts have something to show. Safe to run nightly to reset the demo.
import 'dotenv/config';
import { readFileSync } from 'fs';
import path from 'path';
import { randomBytes } from 'crypto';
import bcrypt from 'bcryptjs';
import { pool } from './pool';

// Same "random" data on every reset.
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(42);
const pick = <T>(items: [T, number][]) => {
  let r = rand() * items.reduce((s, [, w]) => s + w, 0);
  for (const [item, w] of items) if ((r -= w) <= 0) return item;
  return items[0][0];
};

const CUSTOMERS = [
  'Sofia Martinez', 'Oliver James', 'Emma Wilson', 'Noah Anderson', 'Isabella Rossi', 'Liam Chen',
  'Mia Santos', 'Ethan Brooks', 'Ava Reyes', 'Lucas Garcia', 'Chloe Tan', 'Mateo Cruz',
  'Hannah Kim', 'Diego Ramos', 'Grace Lee', 'Samuel Ortiz', 'Zoe Mendoza', 'Leo Navarro',
];
const emailOf = (name: string) => name.toLowerCase().replace(' ', '.') + '@example.com';

async function main() {
  const db = await pool.connect();
  try {
    await db.query(readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
    await db.query('BEGIN');
    await db.query('ALTER SEQUENCE orders_id_seq RESTART WITH 1000');

    // Demo accounts get a random password; people use them through the "Try the demo" buttons.
    const lockedHash = await bcrypt.hash(randomBytes(24).toString('hex'), 10);
    await db.query(
      `INSERT INTO users (name, email, password_hash, role, is_demo) VALUES
        ('Alex Morgan', 'demo-admin@codarecords.shop', $1, 'admin', TRUE),
        ('Demo Listener', 'demo-listener@codarecords.shop', $1, 'customer', TRUE)`,
      [lockedHash],
    );
    // Sample listeners can sign in with the password "listener123".
    const listenerHash = await bcrypt.hash('listener123', 10);
    const customerIds = new Map<string, number>();
    for (const name of CUSTOMERS) {
      const { rows: [u] } = await db.query(
        `INSERT INTO users (name, email, password_hash, role, created_at)
         VALUES ($1, $2, $3, 'customer', now() - interval '90 days') RETURNING id`,
        [name, emailOf(name), listenerHash],
      );
      customerIds.set(name, u.id);
    }

    const { rows: products } = await db.query<{ id: number; price_cents: number }>(
      `INSERT INTO products (name, format, kind, price_cents, stock) VALUES
        ('Queridos todos', 'Signed vinyl, album', 'vinyl', 2400, 6),
        ('The quiet hours', 'CD, limited edition', 'cd', 1500, 4),
        ('Piano notes', 'Digital album', 'digital', 1000, NULL),
        ('Late summer', 'Vinyl EP', 'vinyl', 2200, 3),
        ('Coda sessions vol. 1', 'Cassette', 'cassette', 1200, 40)
       RETURNING id, price_cents`,
    );

    await db.query(
      `INSERT INTO discounts (code, description, percent_off, amount_off_cents, active, uses) VALUES
        ('LISTEN10', '10% off any order', 10, NULL, TRUE, 42),
        ('VINYLDAY', '$5 off any order', NULL, 500, TRUE, 18),
        ('HOLIDAY26', '15% off holiday orders', 15, NULL, FALSE, 0)`,
    );
    await db.query(
      `INSERT INTO store_settings (store_name, domain, contact_email)
       VALUES ('Coda Records', 'codarecords.shop', 'hello@codarecords.shop')`,
    );

    const insertOrder = async (
      name: string, channel: string, pay: string, ful: string, createdAt: Date, items: [number, number][],
    ) => {
      const lines = items.map(([idx, qty]) => ({ p: products[idx], qty }));
      const total = lines.reduce((s, l) => s + l.p.price_cents * l.qty, 0);
      const { rows: [o] } = await db.query(
        `INSERT INTO orders (customer_id, customer_name, customer_email, channel, payment_status, fulfillment_status, total_cents, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
        [customerIds.get(name), name, emailOf(name), channel, pay, ful, total, createdAt],
      );
      for (const l of lines) {
        await db.query('INSERT INTO order_items VALUES ($1, $2, $3, $4)', [o.id, l.p.id, l.qty, l.p.price_cents]);
      }
    };

    // 60 days of history, a little busier each week.
    const now = Date.now();
    for (let day = 60; day >= 1; day--) {
      const count = 3 + Math.floor(rand() * 5) + Math.floor((60 - day) / 12);
      for (let i = 0; i < count; i++) {
        const createdAt = new Date(now - day * 86400000 + Math.floor(rand() * 20) * 3600000);
        const items: [number, number][] = [[pick([[0, 5], [1, 3], [2, 3], [3, 2], [4, 1]]), rand() < 0.2 ? 2 : 1]];
        if (rand() < 0.25) {
          const extra = pick([[1, 2], [2, 3], [4, 1]]);
          if (extra !== items[0][0]) items.push([extra, 1]);
        }
        const pay = pick([['paid', 95], ['refunded', 3], ['pending', 2]]);
        const ful = day <= 2 && pay === 'paid' && rand() < 0.6 ? 'unfulfilled' : 'fulfilled';
        await insertOrder(
          CUSTOMERS[Math.floor(rand() * CUSTOMERS.length)],
          pick([['online_store', 64], ['instagram', 24], ['other', 12]]),
          pay, ful, createdAt, items,
        );
      }
    }

    // The most recent orders, matching the dashboard mockup.
    const minutesAgo = (m: number) => new Date(now - m * 60000);
    await insertOrder('Isabella Rossi', 'instagram', 'paid', 'unfulfilled', minutesAgo(600), [[2, 2]]);
    await insertOrder('Noah Anderson', 'online_store', 'paid', 'unfulfilled', minutesAgo(480), [[0, 2], [1, 1]]);
    await insertOrder('Emma Wilson', 'online_store', 'pending', 'unfulfilled', minutesAgo(180), [[0, 1], [2, 1]]);
    await insertOrder('Oliver James', 'instagram', 'paid', 'unfulfilled', minutesAgo(90), [[0, 1]]);
    await insertOrder('Sofia Martinez', 'online_store', 'paid', 'unfulfilled', minutesAgo(20), [[0, 2]]);

    await db.query('COMMIT');
    const { rows: [c] } = await db.query('SELECT COUNT(*)::int AS n FROM orders');
    console.log(`Database reset: ${c.n} orders, ${products.length} products, ${CUSTOMERS.length} listeners.`);
  } catch (err) {
    await db.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    db.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
