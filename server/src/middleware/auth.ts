import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { AuthUser } from '../types';
import { HttpError } from '../utils/http';

export const COOKIE_NAME = 'coda_token';

export function signToken(user: AuthUser) {
  return jwt.sign(user, process.env.JWT_SECRET!, { expiresIn: '7d' });
}

export function cookieOptions() {
  const prod = process.env.NODE_ENV === 'production';
  // Different domains in production (Vercel client + Render API) need sameSite "none" + secure.
  return { httpOnly: true, secure: prod, sameSite: prod ? ('none' as const) : ('lax' as const), maxAge: 7 * 24 * 60 * 60 * 1000 };
}

// Reads the cookie if present. Never blocks; guests stay anonymous.
export function readUser(req: Request, _res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE_NAME];
  if (token) {
    try {
      const { id, name, role, isDemo } = jwt.verify(token, process.env.JWT_SECRET!) as unknown as AuthUser;
      req.user = { id, name, role, isDemo };
    } catch {
      // Expired or tampered token: treat as signed out.
    }
  }
  next();
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(new HttpError(401, 'Please sign in first.'));
  next();
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.user) return next(new HttpError(401, 'Please sign in first.'));
  if (req.user.role !== 'admin') return next(new HttpError(403, 'Store owners only.'));
  next();
}

// Demo visitors can look around but not change shared data.
export function blockDemoWrites(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.isDemo && req.method !== 'GET') {
    return next(new HttpError(403, 'This is the demo account, so changes are turned off.'));
  }
  next();
}
