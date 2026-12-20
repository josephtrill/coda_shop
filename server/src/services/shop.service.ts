import { pool } from '../db/pool';
import type { AuthUser } from '../types';
import { HttpError, toDollars } from '../utils/http';

export async function listProducts() {
  const { rows } = await pool.query(
    'SELECT id, name, format, kind, price_cents, stock, image_url FROM products WHERE NOT archived ORDER BY id',
  );
  return rows.map((p) => ({
    id: p.id, name: p.name, format: p.format, kind: p.kind,
    price: toDollars(p.price_cents), inStock: p.stock === null || p.stock > 0, imageUrl: p.image_url as string | null,
  }));
}

export async function listTopProducts() {
  const { rows } = await pool.query(
    `SELECT p.id, p.name, p.format, p.kind, p.price_cents, p.stock, p.image_url,
            COALESCE(SUM(oi.qty), 0)::int AS sold
     FROM products p
     LEFT JOIN order_items oi ON oi.product_id = p.id
     LEFT JOIN orders o ON o.id = oi.order_id AND o.payment_status <> 'refunded'
     WHERE NOT p.archived
     GROUP BY p.id
     ORDER BY sold DESC, p.id ASC`,
  );
  return rows.map((p) => ({
    id: p.id, name: p.name, format: p.format, kind: p.kind,
    price: toDollars(p.price_cents), inStock: p.stock === null || p.stock > 0, imageUrl: p.image_url as string | null,
    sold: p.sold as number,
  }));
}

export async function listDiscounts() {
  const { rows } = await pool.query(
    'SELECT id, code, description, percent_off, amount_off_cents FROM discounts WHERE active ORDER BY id',
  );
  return rows.map((d) => ({
    id: d.id,
    code: d.code as string,
    description: d.description as string,
    percentOff: d.percent_off as number | null,
    amountOff: d.amount_off_cents ? toDollars(d.amount_off_cents) : null,
  }));
}

export async function publicStore() {
  const { rows: [s] } = await pool.query('SELECT store_name, domain, contact_email, is_online, accent_color FROM store_settings');
  return { storeName: s.store_name, domain: s.domain, contactEmail: s.contact_email, isOnline: s.is_online, accentColor: s.accent_color };
}

interface CheckoutInput {
  items: { productId: number; qty: number }[];
  discountCode?: string;
  guest?: { name: string; email: string };
}

export async function createOrder(input: CheckoutInput, user?: AuthUser) {
  // Merge duplicate lines, e.g. two separate "add to cart" clicks for the same record.
  const qtyById = new Map<number, number>();
  for (const i of input.items) qtyById.set(i.productId, (qtyById.get(i.productId) ?? 0) + i.qty);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: [store] } = await client.query('SELECT is_online FROM store_settings');
    if (!store.is_online) throw new HttpError(503, 'The store is offline right now.');

    // FOR UPDATE locks these rows so two shoppers can't buy the last copy at once.
    const { rows: products } = await client.query(
      'SELECT id, name, price_cents, stock FROM products WHERE id = ANY($1) AND NOT archived FOR UPDATE',
      [[...qtyById.keys()]],
    );

    let subtotal = 0;
    for (const [id, qty] of qtyById) {
      const p = products.find((x) => x.id === id);
      if (!p) throw new HttpError(400, 'One of the items in your cart is no longer available. Remove it and try again.');
      if (p.stock !== null && p.stock < qty) throw new HttpError(409, `Only ${p.stock} left of ${p.name}.`);
      subtotal += p.price_cents * qty; // prices always come from the database, never the browser
    }

    let discountCents = 0;
    if (input.discountCode) {
      const { rows: [d] } = await client.query(
        'SELECT id, percent_off, amount_off_cents FROM discounts WHERE code = $1 AND active',
        [input.discountCode],
      );
      if (!d) throw new HttpError(400, 'That discount code is not valid.');
      discountCents = d.percent_off ? Math.round((subtotal * d.percent_off) / 100) : Math.min(d.amount_off_cents, subtotal);
      await client.query('UPDATE discounts SET uses = uses + 1 WHERE id = $1', [d.id]);
    }

    let name: string, email: string;
    if (user) {
      const { rows: [u] } = await client.query('SELECT name, email FROM users WHERE id = $1', [user.id]);
      ({ name, email } = u);
    } else if (input.guest) {
      ({ name, email } = input.guest);
    } else {
      throw new HttpError(400, 'Sign in or enter your name and email to check out.');
    }

    const total = subtotal - discountCents;
    const { rows: [order] } = await client.query(
      `INSERT INTO orders (customer_id, customer_name, customer_email, discount_code, total_cents)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at`,
      [user?.id ?? null, name, email, input.discountCode ?? null, total],
    );

    for (const [id, qty] of qtyById) {
      const p = products.find((x) => x.id === id)!;
      await client.query('INSERT INTO order_items VALUES ($1, $2, $3, $4)', [order.id, id, qty, p.price_cents]);
      if (p.stock !== null) await client.query('UPDATE products SET stock = stock - $1 WHERE id = $2', [qty, id]);
    }

    await client.query('COMMIT');
    return { orderId: order.id, number: `#CD-${order.id}`, subtotal: toDollars(subtotal), discount: toDollars(discountCents), total: toDollars(total) };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function myOrders(userId: number) {
  const { rows } = await pool.query(
    `SELECT id, payment_status, fulfillment_status, total_cents, created_at
     FROM orders WHERE customer_id = $1 ORDER BY created_at DESC`,
    [userId],
  );
  return rows.map((o) => ({
    id: o.id, number: `#CD-${o.id}`, payment: o.payment_status, fulfillment: o.fulfillment_status,
    total: toDollars(o.total_cents), date: o.created_at,
  }));
}
