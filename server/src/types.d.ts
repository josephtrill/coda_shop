export type Role = 'customer' | 'admin';

export interface AuthUser {
  id: number;
  name: string;
  role: Role;
  isDemo: boolean;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
