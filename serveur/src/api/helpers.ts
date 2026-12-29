import type { NextFunction, Request, Response } from 'express';
import { getConfig } from '../config.js';
import { one, query } from '../db.js';
import { sha256Hex } from '../botiapi/common.js';

export type StaffRole = 'enseignant' | 'vie_scolaire' | 'administration';

export type StaffUser = {
  id: string;
  email: string;
  telephone: string | null;
  nom: string;
  prenom: string;
  role: StaffRole;
  matiere_id: string | null;
  actif: boolean;
  created_at?: Date | string;
  updated_at?: Date | string;
};

export const WRITE_ROLES: Record<string, StaffRole[]> = {
  classes: ['administration'],
  eleves: ['administration'],
  enseignants: ['administration'],
  utilisateurs: ['administration'],
  matieres: ['administration'],
  'emploi-du-temps': ['administration'],
  devoirs: ['enseignant', 'administration'],
  actualites: ['enseignant', 'administration'],
  messages: ['enseignant', 'vie_scolaire', 'administration'],
  notes: ['enseignant', 'administration'],
  examens: ['enseignant', 'administration'],
  absences: ['enseignant', 'vie_scolaire', 'administration'],
  discipline: ['vie_scolaire', 'administration'],
  documents: ['enseignant', 'administration'],
  bibliotheque: ['enseignant', 'administration'],
  quiz: ['enseignant', 'administration'],
  demandes: ['vie_scolaire', 'administration'],
  boutique: ['administration'],
};

export function staffPublic(user: StaffUser): Record<string, unknown> {
  return {
    id: user.id,
    email: user.email,
    telephone: user.telephone,
    nom: user.nom,
    prenom: user.prenom,
    role: user.role,
    matiere_id: user.matiere_id,
    actif: user.actif,
  };
}

export function permissionsFor(role: StaffRole): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const resource of Object.keys(WRITE_ROLES)) {
    const canWrite = WRITE_ROLES[resource].includes(role);
    result[resource] = canWrite ? ['read', 'write'] : ['read'];
  }
  return result;
}

export function staffFromRes(res: Response): StaffUser {
  return res.locals.staff as StaffUser;
}

export async function authStaff(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const cookieToken = req.cookies?.gws_session as string | undefined;
    const authHeader = req.header('authorization') ?? '';
    const bearer = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : undefined;
    const token = bearer || cookieToken;
    if (!token) {
      res.status(401).json({ error: 'unauthorized', message: 'Authentification requise' });
      return;
    }
    const session = await one<{ id: string; staff_user_id: string; expires_at: Date; revoked_at: Date | null }>(
      'SELECT * FROM staff_sessions WHERE token_hash = $1',
      [sha256Hex(token)],
    );
    if (!session || session.revoked_at || new Date(session.expires_at).getTime() <= Date.now()) {
      res.status(401).json({ error: 'unauthorized', message: 'Session expirée ou invalide' });
      return;
    }
    const user = await one<StaffUser>('SELECT * FROM staff_users WHERE id = $1 AND actif = true', [
      session.staff_user_id,
    ]);
    if (!user) {
      res.status(401).json({ error: 'unauthorized', message: 'Compte inactif ou introuvable' });
      return;
    }
    res.locals.staff = user;
    res.locals.staffSessionId = session.id;
    next();
  } catch (error) {
    console.error('api auth:', (error as Error).message);
    res.status(500).json({ error: 'server_error', message: 'Erreur serveur' });
  }
}

export function requireRole(...roles: StaffRole[]) {
  return (_req: Request, res: Response, next: NextFunction): void => {
    const user = staffFromRes(res);
    if (!user || !roles.includes(user.role)) {
      res.status(403).json({ error: 'forbidden', message: 'Accès refusé pour ce rôle' });
      return;
    }
    next();
  };
}

export function requireWrite(resource: string) {
  const roles = WRITE_ROLES[resource] ?? ['administration'];
  return requireRole(...roles);
}

export function apiRoute(
  handler: (req: Request, res: Response) => Promise<void> | void,
): (req: Request, res: Response) => void {
  return (req, res) => {
    Promise.resolve(handler(req, res)).catch((error) => {
      const err = error as { code?: string; message?: string; detail?: string };
      console.error(`api ${req.method} ${req.path}:`, err.message ?? 'erreur');
      if (res.headersSent) return;
      if (err.code === '23505') {
        res.status(409).json({ error: 'conflict', message: 'Cette valeur existe déjà.', detail: err.detail });
        return;
      }
      if (err.code === '23503') {
        res.status(409).json({ error: 'conflict', message: 'Référence liée introuvable ou encore utilisée.', detail: err.detail });
        return;
      }
      if (err.code === '23514' || err.code === '23502' || err.code === '22P02') {
        res.status(400).json({ error: 'validation_error', message: 'Données invalides.', detail: err.detail });
        return;
      }
      res.status(500).json({ error: 'server_error', message: 'Erreur serveur' });
    });
  };
}

export function sendData(res: Response, data: unknown, status = 200): void {
  res.status(status).json({ data });
}

export function sendList(res: Response, req: Request, rows: unknown[]): void {
  const total = rows.length;
  let data = rows;
  const limitRaw = req.query.limit;
  const offsetRaw = req.query.offset;
  if (limitRaw !== undefined) {
    const limit = Math.min(500, Math.max(0, Math.trunc(Number(limitRaw))));
    const offset = offsetRaw !== undefined ? Math.max(0, Math.trunc(Number(offsetRaw))) : 0;
    if (Number.isFinite(limit)) data = rows.slice(offset, offset + limit);
  }
  res.status(200).json({ data, total });
}

export function badRequest(res: Response, message: string, error = 'validation_error'): void {
  res.status(400).json({ error, message });
}

export function notFound(res: Response, message = 'Ressource introuvable'): void {
  res.status(404).json({ error: 'not_found', message });
}

export function body(req: Request): Record<string, unknown> {
  const value = req.body;
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, unknown>;
  return {};
}

export function queryStr(req: Request, name: string): string | undefined {
  const value = req.query[name];
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) return value[0].trim();
  return undefined;
}

export function has(bodyObj: Record<string, unknown>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(bodyObj, key) && bodyObj[key] !== undefined;
}

export function textOrNull(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  return s === '' ? null : s;
}

export function boolValue(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 1 || value === '1') return true;
  if (value === 'false' || value === 0 || value === '0') return false;
  return fallback;
}

export function intValue(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

export function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(String(value).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

export function stringArray(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  return value.map((v) => String(v)).filter(Boolean);
}

export async function updateRow(
  table: string,
  id: string,
  fields: Record<string, unknown>,
  hasUpdatedAt = true,
): Promise<Record<string, any> | null> {
  const keys = Object.keys(fields).filter((k) => fields[k] !== undefined);
  if (keys.length === 0) {
    return one<Record<string, any>>(`SELECT * FROM ${table} WHERE id = $1`, [id]);
  }
  const sets = keys.map((k, index) => `${k} = $${index + 2}`);
  if (hasUpdatedAt) sets.push('updated_at = now()');
  const result = await query<Record<string, any>>(
    `UPDATE ${table} SET ${sets.join(', ')} WHERE id = $1 RETURNING *`,
    [id, ...keys.map((k) => fields[k])],
  );
  return result.rows[0] ?? null;
}

export function mediaContentUrl(mediaId: string | null | undefined): string | null {
  if (!mediaId) return null;
  return `${getConfig().publicUrl}/api/medias/${encodeURIComponent(mediaId)}/content`;
}

export async function mediaMapFromIds(ids: Array<string | null | undefined>) {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const map = new Map<string, any>();
  if (unique.length === 0) return map;
  const rows = await query<any>('SELECT * FROM medias WHERE id = ANY($1::text[])', [unique]);
  for (const row of rows.rows) map.set(row.id, row);
  return map;
}
