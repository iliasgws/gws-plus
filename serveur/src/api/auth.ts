import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router } from 'express';
import { getConfig } from '../config.js';
import { one, query } from '../db.js';
import { normalizePhone, sha256Hex } from '../botiapi/common.js';
import {
  apiRoute,
  authStaff,
  body,
  permissionsFor,
  sendData,
  staffFromRes,
  staffPublic,
  type StaffUser,
} from './helpers.js';

const COOKIE_NAME = 'gws_session';

function cookieOptions() {
  const config = getConfig();
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: config.cookieSecure,
    path: '/',
  };
}

export function buildApiAuthRouter(): Router {
  const router = Router();

  router.post(
    '/login',
    apiRoute(async (req, res) => {
      const b = body(req);
      const rawLogin = String(b.login ?? b.email ?? b.identifiant ?? '').trim();
      const password = String(b.password ?? '');
      if (!rawLogin || !password) {
        res.status(400).json({ error: 'validation_error', message: 'Identifiant et mot de passe requis' });
        return;
      }
      const phone = normalizePhone(rawLogin);
      const user = await one<StaffUser & { password_hash: string }>(
        `SELECT * FROM staff_users
         WHERE lower(email) = lower($1) OR telephone = $2
         LIMIT 1`,
        [rawLogin, phone],
      );
      if (!user || !user.actif || !(await bcrypt.compare(password, user.password_hash))) {
        res.status(401).json({ error: 'invalid_credentials', message: 'Identifiants incorrects' });
        return;
      }
      const config = getConfig();
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + config.staffSessionTtlHours * 3600 * 1000);
      await query(
        `INSERT INTO staff_sessions (id, token_hash, staff_user_id, expires_at)
         VALUES ($1, $2, $3, $4)`,
        [crypto.randomUUID(), sha256Hex(token), user.id, expiresAt],
      );
      res.cookie(COOKIE_NAME, token, {
        ...cookieOptions(),
        maxAge: config.staffSessionTtlHours * 3600 * 1000,
      });
      sendData(res, {
        token,
        expires_at: expiresAt.toISOString(),
        user: staffPublic(user),
        permissions: permissionsFor(user.role),
      });
    }),
  );

  router.post(
    '/logout',
    apiRoute(async (req, res) => {
      const cookieToken = req.cookies?.[COOKIE_NAME] as string | undefined;
      const authHeader = req.header('authorization') ?? '';
      const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : undefined;
      const token = bearer || cookieToken;
      if (token) {
        await query('UPDATE staff_sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL', [
          sha256Hex(token),
        ]);
      }
      res.clearCookie(COOKIE_NAME, cookieOptions());
      res.status(204).end();
    }),
  );

  router.get(
    '/me',
    authStaff,
    apiRoute(async (_req, res) => {
      const user = staffFromRes(res);
      sendData(res, {
        user: staffPublic(user),
        role: user.role,
        permissions: permissionsFor(user.role),
      });
    }),
  );

  return router;
}
