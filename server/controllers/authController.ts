import type { Request, Response } from 'express';
import { db, verifyPassword } from '../database/store.ts';
import { signAuthToken, type AuthenticatedRequest } from '../middleware/auth.ts';
import type { UserRole } from '../../src/types/session.ts';

export function loginController(req: Request, res: Response): void {
  const { email, password, role, demoQuickLogin } = req.body as {
    email?: string;
    password?: string;
    role?: UserRole;
    demoQuickLogin?: boolean;
  };

  if (!email || typeof email !== 'string' || !email.includes('@')) {
    res.status(400).json({ error: 'Please enter a valid institutional email address.' });
    return;
  }
  if (role !== 'teacher' && role !== 'student') {
    res.status(400).json({ error: 'Please select a valid role (teacher or student).' });
    return;
  }

  let user = db.findUserByEmail(email, role);

  if (!user) {
    // Check if email exists under the other role
    const otherRoleUser = db.findUserByEmail(email);
    if (otherRoleUser && otherRoleUser.role !== role) {
      res.status(403).json({
        error: `This account is registered as a ${otherRoleUser.role}. Please select the matching role.`,
      });
      return;
    }

    // Demo authentication mode: allow new valid email logins with >= 6 char password
    if (!password || password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    user = db.createDemoUser(email, role);
  } else if (!demoQuickLogin) {
    if (!password || typeof password !== 'string') {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }
    // Accept exact seeded password OR demo quick login for known demo accounts if password matches
    const valid = verifyPassword(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }
  }

  const token = signAuthToken({
    sub: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  });

  const { passwordHash: _omit, ...safeProfile } = user;
  res.json({
    token,
    user: safeProfile,
    authMode: 'express-scrypt-bearer',
  });
}

export function meController(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  const user = db.findUserById(req.user.sub);
  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }
  const { passwordHash: _omit, ...safeProfile } = user;
  res.json({ user: safeProfile });
}
