import type { Request, Response, NextFunction, RequestHandler } from 'express';

// Throw this anywhere to send a clean error response.
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Lets route handlers be async without try/catch in every one.
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res, next).catch(next);
  };

export const toDollars = (cents: number) => Math.round(cents) / 100;
