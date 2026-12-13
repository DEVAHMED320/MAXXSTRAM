import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import type { IClientAccount, IAdminAccount } from './models';

// ==================== CLIENT AUTHENTICATION UTILITIES ====================

export interface ClientTokenPayload {
  clientId: string;
  type: 'client';
  exp: number;
}

export interface AdminTokenPayload {
  adminId: string;
  type: 'admin';
  exp: number;
}

export type TokenPayload = ClientTokenPayload | AdminTokenPayload;

// Get auth secret from environment or generate one
let cachedSecret: string | null = null;

const getAuthSecret = (): string => {
  if (cachedSecret) return cachedSecret;
  
  if (!process.env.AUTH_SECRET) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('AUTH_SECRET environment variable must be set in production.');
    }
    console.warn('⚠️  AUTH_SECRET not set in environment, using development fallback secret');
    cachedSecret = 'maxxstram_default_secret_key_2026';
  } else {
    cachedSecret = process.env.AUTH_SECRET;
  }
  
  return cachedSecret;
};

// Hash password with salt
export function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash, salt };
}

// Verify password
export function verifyPassword(password: string, hash: string, salt: string): boolean {
  const computed = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(computed, 'hex'), Buffer.from(hash, 'hex'));
}

// Sign JWT token for client
export function signClientToken(clientId: string, expiresInMs = 14 * 24 * 60 * 60 * 1000): string {
  const payload: ClientTokenPayload = {
    clientId,
    type: 'client',
    exp: Date.now() + expiresInMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

// Sign JWT token for admin
export function signAdminToken(adminId: string, expiresInMs = 7 * 24 * 60 * 60 * 1000): string {
  const payload: AdminTokenPayload = {
    adminId,
    type: 'admin',
    exp: Date.now() + expiresInMs,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

// Verify token (works for both client and admin)
export function verifyToken(token: string | undefined): TokenPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  
  if (sig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

// Extract bearer token from request
export function extractBearer(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return undefined;
}

// ==================== MIDDLEWARE ====================

// Extend Express Request to include authenticated account
declare global {
  namespace Express {
    interface Request {
      clientAccount?: IClientAccount;
      adminAccount?: IAdminAccount;
    }
  }
}

// Middleware: Require client authentication
export function requireClientAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const payload = verifyToken(token);
  
  if (!payload || payload.type !== 'client') {
    res.status(401).json({ error: 'Client authentication required. Please log in.' });
    return;
  }
  
  // Store clientId in request for later use
  (req as any).clientId = payload.clientId;
  next();
}

// Middleware: Require admin authentication
export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const payload = verifyToken(token);
  
  if (!payload || payload.type !== 'admin') {
    res.status(401).json({ error: 'Admin authentication required. Access denied.' });
    return;
  }
  
  // Store adminId in request for later use
  (req as any).adminId = payload.adminId;
  next();
}

// Sanitize client account (remove sensitive data)
export function sanitizeClientAccount(account: IClientAccount): any {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    phone: account.phone,
    accountStatus: account.accountStatus,
    hasActiveSubscription: account.hasActiveSubscription,
    createdAt: account.createdAt,
    activatedAt: account.activatedAt,
  };
}

// Sanitize admin account (remove sensitive data)
export function sanitizeAdminAccount(admin: IAdminAccount): any {
  return {
    id: admin.id,
    name: admin.name,
    email: admin.email,
    role: 'admin', // إضافة role للتوافق مع UserProfile
    permissions: admin.permissions,
    createdAt: admin.createdAt,
    lastLoginAt: admin.lastLoginAt,
  };
}

// Generate unique order number
export function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SH-${timestamp}${random}`;
}

// Validate email format
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate data URL (for image uploads)
export function isValidDataUrl(dataUrl: string): boolean {
  return /^data:image\/(png|jpeg|jpg|gif|webp);base64,/.test(dataUrl);
}
