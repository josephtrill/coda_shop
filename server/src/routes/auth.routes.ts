import { Router, type Response } from 'express';
import { asyncHandler } from '../utils/http';
import { COOKIE_NAME, cookieOptions, readUser, signToken } from '../middleware/auth';
import { demoSchema, loginSchema, registerSchema } from '../validators/schemas';
import * as auth from '../services/auth.service';
import type { AuthUser } from '../types';

const router = Router();

const signIn = (res: Response, user: AuthUser) => {
  res.cookie(COOKIE_NAME, signToken(user), cookieOptions());
  res.json({ user });
};

// Shop: create a listener account
router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password } = registerSchema.parse(req.body);
  signIn(res, await auth.registerCustomer(name, email, password));
}));

// Shop sign in
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  signIn(res, await auth.login(email, password, 'customer'));
}));

// Admin sign in
router.post('/admin/login', asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  signIn(res, await auth.login(email, password, 'admin'));
}));

// "Try the demo" buttons — no password needed
router.post('/demo', asyncHandler(async (req, res) => {
  const { role } = demoSchema.parse(req.body);
  signIn(res, await auth.demoUser(role));
}));

router.post('/logout', (_req, res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie(COOKIE_NAME, opts);
  res.json({ ok: true });
});

// Who is signed in? Returns { user: null } for guests.
router.get('/me', readUser, (req, res) => res.json({ user: req.user ?? null }));

export default router;
