import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { store, StoredUser } from './db/store.js';
import { UserRole, User } from '../src/types/index.js';

const JWT_SECRET = process.env.JWT_SECRET || 'c8f8b8e0d5a34e7f91a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

export function generateToken(user: StoredUser): { token: string; expiresAt: string } {
  const expiresIn = '7d';
  const token = jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn }
  );

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  return { token, expiresAt };
}

export function sanitizeUser(user: StoredUser): User {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    permissions: user.permissions || [],
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt
  };
}

export function authenticateToken(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return;
  }

  jwt.verify(token, JWT_SECRET, (err, decoded: any) => {
    if (err || !decoded) {
      res.status(403).json({ error: 'Invalid or expired session token.' });
      return;
    }

    const user = store.users.get(decoded.id);
    if (!user || !user.isActive) {
      res.status(403).json({ error: 'User account not found or deactivated.' });
      return;
    }

    req.user = sanitizeUser(user);
    const pathParts = req.originalUrl.split('?')[0].split('/').filter(Boolean);
    const section = pathParts[0] === 'api' ? pathParts[1] : pathParts[0];
    const sectionKeys: Record<string, string> = {
      dashboard: 'dashboard', infrastructure: 'infrastructure', esxi: 'esxi', casaos: 'casaos',
      docker: 'docker', monitoring: 'monitoring', alerts: 'alerts', notifications: 'alerts',
      logs: 'logs', users: 'users', settings: 'settings'
    };
    const sectionKey = sectionKeys[section];
    if (sectionKey && section !== 'auth' && req.user.role !== 'SUPERADMIN' && req.user.role !== 'ADMIN' && !(req.user.permissions || []).includes('*')) {
      let action = req.method === 'GET' || req.method === 'HEAD' ? 'view' : 'manage';
      if (sectionKey === 'alerts' && req.originalUrl.includes('/rules')) action = 'configure';
      const required = `${sectionKey}.${action}`;
      if (!(req.user.permissions || []).includes('*') && !(req.user.permissions || []).includes(required)) {
        res.status(403).json({ error: `Missing permission: ${required}`, requiredPermission: required });
        return;
      }
    }
    next();
  });
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    // Full administrator roles and wildcard grants cover every action.
    if (req.user.role === 'SUPERADMIN' || req.user.role === 'ADMIN' || (req.user.permissions || []).includes('*')) {
      next();
      return;
    }

    const pathParts = req.originalUrl.split('?')[0].split('/').filter(Boolean);
    const area = pathParts[0] === 'api' ? pathParts[1] : pathParts[0];
    const permissionArea = area === 'notifications' ? 'alerts' : area;
    const needed = permissionArea === 'alerts' && req.originalUrl.includes('/rules') ? 'alerts.configure' : `${permissionArea}.manage`;
    if ((req.user.permissions || []).includes('*') || (req.user.permissions || []).includes(needed)) {
      next();
      return;
    }

    res.status(403).json({ 
      error: `Forbidden. Role '${req.user.role}' lacks required permissions. Required: [${allowedRoles.join(', ')}]` 
    });
  };
}
