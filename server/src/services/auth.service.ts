import bcrypt from 'bcryptjs';
import { pool } from '../db/pool';
import type { AuthUser, Role } from '../types';
import { HttpError } from '../utils/http';

const toAuthUser = (r: { id: number; name: string; role: Role; is_demo: boolean }): AuthUser => ({
  id: r.id, name: r.name, role: r.role, isDemo: r.is_demo,
});

// Shop sign-ups are always customers. Store owners are created in the database, not by public sign-up.
export async function registerCustomer(name: string, email: string, password: string) {
  const exists = await pool.query('SELECT 1 FROM users WHERE email = $1', [email]);
  if (exists.rowCount) throw new HttpError(409, 'An account with this email already exists.');
  const hash = await bcrypt.hash(password, 10);
  const { rows: [u] } = await pool.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'customer')
     RETURNING id, name, role, is_demo`,
    [name, email, hash],
  );
  return toAuthUser(u);
}

export async function login(email: string, password: string, role: Role) {
  const { rows: [u] } = await pool.query(
    'SELECT id, name, role, is_demo, password_hash FROM users WHERE email = $1 AND role = $2 AND NOT is_demo',
    [email, role],
  );
  // Same message either way so nobody can probe which emails exist.
  if (!u || !(await bcrypt.compare(password, u.password_hash))) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  return toAuthUser(u);
}

export async function demoUser(role: Role) {
  const { rows: [u] } = await pool.query(
    'SELECT id, name, role, is_demo FROM users WHERE is_demo AND role = $1 LIMIT 1',
    [role],
  );
  if (!u) throw new HttpError(503, 'Demo is not set up. Run npm run db:reset.');
  return toAuthUser(u);
}
