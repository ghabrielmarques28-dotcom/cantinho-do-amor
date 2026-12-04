import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  coupleId: string | null;
  partnerSlot: number | null;
  avatarUrl: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be defined in production');
    }
    return 'dev-only-nosso-cantinho-secret-key-change-me';
  }
  return secret;
}

export function signToken(payload: { userId: string; role: UserRole }): string {
  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'];
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

export function verifyToken(token: string): { userId: string; role: UserRole } {
  return jwt.verify(token, getJwtSecret()) as { userId: string; role: UserRole };
}

async function resolveUserFromHeader(req: Request): Promise<AuthUser | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const decoded = verifyToken(token);
  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      coupleId: true,
      partnerSlot: true,
      avatarUrl: true,
    },
  });
  return user;
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await resolveUserFromHeader(req);
    if (!user) {
      res.status(401).json({ error: 'Sessão inválida ou expirada. Faça login novamente.' });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido ou expirado.' });
  }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const user = await resolveUserFromHeader(req);
    if (user) {
      req.user = user;
    }
  } catch {
    // Ignora token inválido quando opcional
  }
  next();
}

export function requireCouple(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Autenticação necessária.' });
    return;
  }
  if (!req.user.coupleId) {
    res.status(403).json({ error: 'Você precisa estar vinculado a um espaço de casal.' });
    return;
  }
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    res.status(401).json({ error: 'Autenticação administrativa necessária.' });
    return;
  }
  if (req.user.role !== UserRole.ADMIN) {
    res.status(403).json({ error: 'Acesso restrito aos administradores da plataforma.' });
    return;
  }
  next();
}
