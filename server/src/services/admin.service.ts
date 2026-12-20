import { pool } from '../db/pool';
import { HttpError, toDollars } from '../utils/http';
import { removeUpload } from '../middleware/upload';

const DAYS = { '7d': 7, '30d': 30 } as const;
export type Range = keyof typeof DAYS;

// Overview + Analytics: totals, change vs. previous period, daily revenue, channels, best sellers.
export async function stats(range: Range) {
  const days = DAYS[range];
  const counted = `payment_status <> 'refunded'`;

  const period = (from: number, to: number) =>
    pool.query(
      `SELECT COALESCE(SUM(total_cents), 0)::int AS revenue, COUNT(*)::int AS orders
       FROM orders WHERE ${counted}
       AND created_at >= now() - make_interval(days => $1) AND created_at < now() - make_interval(days => $2)`,
      [from, to],
    );
  const [{ rows: [cur] }, { rows: [prev] }] = await Promise.all([period(days, 0), period(days * 2, days)]);
  const change = (a: number, b: number) => (b === 0 ? null : Math.round(((a - b) / b) * 1000) / 10);

  const [daily, channels, best, toFulfill] = await Promise.all([
    pool.query(
      `SELECT to_char(d, 'YYYY-MM-DD') AS day,
        (SELECT COALESCE(SUM(total_cents), 0) FROM orders WHERE created_at::date = d::date AND ${counted})::int AS revenue,
        (SELECT COALESCE(SUM(total_cents), 0) FROM orders WHERE created_at::date = d::date - $1::int AND ${counted})::int AS previous
       FROM generate_series(current_date - ($1::int - 1), current_date, '1 day') d
       ORDER BY d`,
      [days],
    ),
    pool.query(
      `SELECT channel, SUM(total_cents)::int AS revenue FROM orders
       WHERE ${counted} AND created_at >= now() - make_interval(days => $1) GROUP BY channel ORDER BY revenue DESC`,
      [days],
    ),
    pool.query(
      `SELECT p.name, p.format, SUM(oi.qty)::int AS sold, SUM(oi.qty * oi.unit_price_cents)::int AS revenue
       FROM order_items oi JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id
       WHERE o.${counted} AND o.created_at >= now() - make_interval(days => $1)
       GROUP BY p.id ORDER BY revenue DESC LIMIT 3`,
      [days],
    ),
    pool.query(`SELECT COUNT(*)::int AS n FROM orders WHERE fulfillment_status = 'unfulfilled' AND payment_status = 'paid'`),
  ]);

  return {
    range,
    revenue: toDollars(cur.revenue),
    revenueChange: change(cur.revenue, prev.revenue),
    orders: cur.orders,
    ordersChange: change(cur.orders, prev.orders),
    averageOrderValue: cur.orders ? toDollars(cur.revenue / cur.orders) : 0,
    toFulfill: toFulfill.rows[0].n,
    daily: daily.rows.map((r) => ({ day: r.day, revenue: toDollars(r.revenue), previous: toDollars(r.previous) })),
    channels: channels.rows.map((r) => ({ channel: r.channel, revenue: toDollars(r.revenue) })),
    bestSellers: best.rows.map((r) => ({ name: r.name, format: r.format, sold: r.sold, revenue: toDollars(r.revenue) })),
  };
}

const ORDER_FILTERS = {
  all: 'TRUE',
  to_fulfill: `o.fulfillment_status = 'unfulfilled'`,
  pending: `o.payment_status = 'pending'`,
  fulfilled: `o.fulfillment_status = 'fulfilled'`,
} as const;
export type OrderFilter = keyof typeof ORDER_FILTERS;

export async function listOrders(filter: OrderFilter) {
  const { rows } = await pool.query(
    `SELECT o.*, COALESCE(json_agg(json_build_object('name', p.name, 'format', p.format, 'qty', oi.qty)) FILTER (WHERE p.id IS NOT NULL), '[]') AS items
     FROM orders o LEFT JOIN order_items oi ON oi.order_id = o.id LEFT JOIN products p ON p.id = oi.product_id
     WHERE ${ORDER_FILTERS[filter]} GROUP BY o.id ORDER BY o.created_at DESC LIMIT 100`,
  );
  return rows.map((o) => ({
    id: o.id, number: `#CD-${o.id}`, customer: o.customer_name, email: o.customer_email, channel: o.channel,
    payment: o.payment_status, fulfillment: o.fulfillment_status, total: toDollars(o.total_cents), date: o.created_at, items: o.items,
  }));
}

export async function fulfillOrder(id: number) {
  const { rows: [o] } = await pool.query('SELECT payment_status, fulfillment_status FROM orders WHERE id = $1', [id]);
  if (!o) throw new HttpError(404, 'Order not found.');
  if (o.payment_status !== 'paid') throw new HttpError(409, 'Only paid orders can be fulfilled.');
  if (o.fulfillment_status === 'fulfilled') throw new HttpError(409, 'This order is already fulfilled.');
  await pool.query(`UPDATE orders SET fulfillment_status = 'fulfilled' WHERE id = $1`, [id]);
  return { id, fulfillment: 'fulfilled' };
}

export async function listAdminProducts() {
  const { rows } = await pool.query(
    `SELECT p.*, COALESCE(SUM(oi.qty) FILTER (WHERE o.created_at >= now() - interval '7 days'), 0)::int AS sold_this_week
     FROM products p LEFT JOIN order_items oi ON oi.product_id = p.id LEFT JOIN orders o ON o.id = oi.order_id
     WHERE NOT p.archived GROUP BY p.id ORDER BY p.id`,
  );
  return rows.map((p) => ({
    id: p.id, name: p.name, format: p.format, kind: p.kind, price: toDollars(p.price_cents), stock: p.stock, imageUrl: p.image_url as string | null,
    lowStock: p.stock !== null && p.stock < 10, soldThisWeek: p.sold_this_week,
  }));
}

export interface ProductInput { name: string; format: string; kind: string; priceCents: number; stock: number | null }

export async function createProduct(p: ProductInput, imageUrl: string | null) {
  const { rows: [row] } = await pool.query(
    'INSERT INTO products (name, format, kind, price_cents, stock, image_url) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
    [p.name, p.format, p.kind, p.priceCents, p.kind === 'digital' ? null : p.stock, imageUrl],
  );
  return { id: row.id };
}

// Edit any field. A new photo replaces the old one; removeImage clears it.
export async function updateProduct(id: number, p: ProductInput, newImageUrl: string | null, removeImage: boolean) {
  const { rows: [old] } = await pool.query('SELECT image_url FROM products WHERE id = $1 AND NOT archived', [id]);
  if (!old) throw new HttpError(404, 'Product not found.');

  const imageUrl = newImageUrl ?? (removeImage ? null : (old.image_url as string | null));
  await pool.query(
    'UPDATE products SET name = $1, format = $2, kind = $3, price_cents = $4, stock = $5, image_url = $6 WHERE id = $7',
    [p.name, p.format, p.kind, p.priceCents, p.kind === 'digital' ? null : p.stock, imageUrl, id],
  );
  if (old.image_url && old.image_url !== imageUrl) removeUpload(old.image_url);
  return { id };
}

// "Remove" hides the product from the store and the catalog but keeps it in the database,
// so past orders still show what was bought.
export async function removeProduct(id: number) {
  const { rowCount } = await pool.query('UPDATE products SET archived = TRUE WHERE id = $1 AND NOT archived', [id]);
  if (!rowCount) throw new HttpError(404, 'Product not found.');
  return { id };
}

export async function restock(id: number, amount: number) {
  const { rows: [p] } = await pool.query(
    'UPDATE products SET stock = stock + $1 WHERE id = $2 AND stock IS NOT NULL RETURNING id, stock',
    [amount, id],
  );
  if (!p) throw new HttpError(404, 'Product not found, or it is digital and has no stock.');
  return p;
}

export async function listCustomers(q: string) {
  const { rows } = await pool.query(
    `SELECT u.id, u.name, u.email, COUNT(o.id)::int AS orders, COALESCE(SUM(o.total_cents), 0)::int AS spent, MAX(o.created_at) AS last_order
     FROM users u LEFT JOIN orders o ON o.customer_id = u.id
     WHERE u.role = 'customer' AND NOT u.is_demo AND (u.name ILIKE $1 OR u.email ILIKE $1)
     GROUP BY u.id ORDER BY spent DESC`,
    [`%${q}%`],
  );
  return rows.map((c) => ({ id: c.id, name: c.name, email: c.email, orders: c.orders, spent: toDollars(c.spent), lastOrder: c.last_order }));
}

export async function listDiscounts() {
  const { rows } = await pool.query('SELECT * FROM discounts ORDER BY id');
  return rows.map((d) => ({
    id: d.id, code: d.code, description: d.description, percentOff: d.percent_off,
    amountOff: d.amount_off_cents ? toDollars(d.amount_off_cents) : null, active: d.active, uses: d.uses,
  }));
}

export async function createDiscount(d: { code: string; description: string; percentOff?: number; amountOffCents?: number }) {
  const exists = await pool.query('SELECT 1 FROM discounts WHERE code = $1', [d.code]);
  if (exists.rowCount) throw new HttpError(409, 'A discount with this code already exists.');
  const { rows: [row] } = await pool.query(
    'INSERT INTO discounts (code, description, percent_off, amount_off_cents) VALUES ($1, $2, $3, $4) RETURNING id',
    [d.code, d.description, d.percentOff ?? null, d.amountOffCents ?? null],
  );
  return { id: row.id };
}

export async function updateDiscount(id: number, d: { code: string; description: string; percentOff?: number; amountOffCents?: number }) {
  const exists = await pool.query('SELECT 1 FROM discounts WHERE code = $1 AND id <> $2', [d.code, id]);
  if (exists.rowCount) throw new HttpError(409, 'A discount with this code already exists.');
  const { rowCount } = await pool.query(
    'UPDATE discounts SET code = $1, description = $2, percent_off = $3, amount_off_cents = $4 WHERE id = $5',
    [d.code, d.description, d.percentOff ?? null, d.amountOffCents ?? null, id],
  );
  if (!rowCount) throw new HttpError(404, 'Discount not found.');
  return { id };
}

export async function removeDiscount(id: number) {
  const { rowCount } = await pool.query('DELETE FROM discounts WHERE id = $1', [id]);
  if (!rowCount) throw new HttpError(404, 'Discount not found.');
  return { id };
}

export async function setDiscountActive(id: number, active: boolean) {
  const { rows: [d] } = await pool.query('UPDATE discounts SET active = $1 WHERE id = $2 RETURNING id, active', [active, id]);
  if (!d) throw new HttpError(404, 'Discount not found.');
  return d;
}

const STORE_COLUMNS: Record<string, string> = {
  storeName: 'store_name', domain: 'domain', contactEmail: 'contact_email', isOnline: 'is_online', accentColor: 'accent_color',
};

export async function updateStore(changes: Record<string, unknown>) {
  const keys = Object.keys(changes).filter((k) => k in STORE_COLUMNS);
  if (keys.length) {
    const sets = keys.map((k, i) => `${STORE_COLUMNS[k]} = $${i + 1}`).join(', ');
    await pool.query(`UPDATE store_settings SET ${sets} WHERE id = 1`, keys.map((k) => changes[k]));
  }
}
