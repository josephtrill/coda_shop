import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import multer from 'multer';
import { HttpError } from '../utils/http';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Some fields are missing or invalid.', fields: err.flatten().fieldErrors });
  }
  if (err instanceof multer.MulterError) {
    const text = err.code === 'LIMIT_FILE_SIZE' ? 'That image is too large. Keep it under 5 MB.' : 'The image could not be uploaded.';
    return res.status(400).json({ error: text });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side.' });
}
