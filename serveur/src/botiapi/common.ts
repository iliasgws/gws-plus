import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { getConfig } from '../config.js';
import { toIsoDateString } from '../dates.js';
import { many, one, query } from '../db.js';
import { signedMediaUrl, type MediaRow } from '../media.js';

export type AccountKind = 'parent' | 'student';

export type StudentRow = {
  id: string;
  nom: string;
  prenom: string;
  prenom_ar: string | null;
  nom_ar: string | null;
  date_naissance: string | null;
  sexe: string | null;
  niveau: string | null;
  classe_id: string | null;
  actif?: boolean;
  image_media_id: string | null;
  classe_nom?: string | null;
};

export type ParentRow = {
  id: string;
  nom: string;
  prenom: string;
  telephone: string;
  email: string | null;
  sexe: string | null;
  image_media_id: string | null;
};

export type BotiContext = {
  sessionId: string;
  accountKind: AccountKind;
  accountId: string;
  userId: string;
  parentId: string;
  eleveId: string;
  defaultEleveId: string;
  parent: ParentRow | null;
  eleve: StudentRow | null;
  eleves: StudentRow[];
};

export function botiSend(res: Response, payload: unknown): void {
  res.status(200).type('application/json').send(JSON.stringify(payload));
}

export function botiOk(payload: Record<string, unknown>): Record<string, unknown> {
  return { status: 200, error: false, ...payload };
}

export function botiError(msg: string): Record<string, unknown> {
  return { status: 200, error: true, msg };
}

export function botiDisconnect(): Record<string, unknown> {
  return { status: 200, error: true, disconnect: true, msg: 'Session expirée' };
}

export function listEnvelope(options: {
  data: unknown;
  translation?: Record<string, unknown>;
  extras?: Record<string, unknown>;
  emptyText?: string;
  emptyIcon?: string | null;
}): Record<string, unknown> {
  const config = getConfig();
  const isEmpty = Array.isArray(options.data)
    ? options.data.length === 0
    : options.data === null || options.data === undefined;
  return botiOk({
    data: options.data,
    empty: isEmpty,
    empty_icon: options.emptyIcon === undefined ? `${config.publicUrl}/assets/empty.svg` : options.emptyIcon,
    empty_text: options.emptyText ?? '',
    translation: options.translation ?? {},
    ...(options.extras ?? {}),
  });
}

export function bodyField(req: Request, name: string): string | undefined {
  const body = req.body as Record<string, unknown> | undefined;
  const value = body?.[name];
  if (typeof value === 'string') return value;
  if (Array.isArray(value)) {
    const last = value[value.length - 1];
    return typeof last === 'string' ? last : undefined;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return undefined;
}

export function queryField(req: Request, name: string): string | undefined {
  const value = req.query[name];
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  return undefined;
}

export function paramField(req: Request, name: string): string | undefined {
  const value = req.query[name] ?? (req.body as Record<string, unknown> | undefined)?.[name];
  if (typeof value === 'string') return value;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
  return undefined;
}

export function uploadedFiles(req: Request): Express.Multer.File[] {
  return Array.isArray(req.files) ? req.files : [];
}

export function filesWithFieldPrefix(req: Request, prefix: string): Express.Multer.File[] {
  return uploadedFiles(req).filter(
    (f) => f.fieldname === prefix || f.fieldname === `${prefix}[]` || f.fieldname.startsWith(`${prefix}[`),
  );
}

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function normalizePhone(raw: string | undefined | null): string {
  const cleaned = (raw ?? '').replace(/[^0-9+]/g, '');
  if (cleaned.startsWith('+212')) return '0' + cleaned.slice(4);
  if (cleaned.startsWith('00212')) return '0' + cleaned.slice(5);
  if (cleaned.startsWith('212') && cleaned.length > 3) return '0' + cleaned.slice(3);
  return cleaned;
}

export async function loadMediaMap(ids: Array<string | null | undefined>): Promise<Map<string, MediaRow>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const map = new Map<string, MediaRow>();
  if (unique.length === 0) return map;
  const rows = await many<MediaRow>('SELECT * FROM medias WHERE id = ANY($1::text[])', [unique]);
  for (const row of rows) map.set(row.id, row);
  return map;
}

export function signedFor(mediaMap: Map<string, MediaRow>, mediaId: string | null | undefined): string | null {
  if (!mediaId) return null;
  const media = mediaMap.get(mediaId);
  return media ? signedMediaUrl(media) : null;
}

export function attachmentFromMedia(media: MediaRow, label?: string | null): Record<string, unknown> {
  const url = signedMediaUrl(media);
  return {
    text: label && label.trim() ? label : media.original_name,
    link: url,
    path: url,
    filename: media.original_name,
    name: media.original_name,
    type: 'file',
    mime: { type: media.mime_type, ext: 'file' },
  };
}

export function eleveJson(student: StudentRow, parent: ParentRow | null, mediaMap: Map<string, MediaRow>): Record<string, unknown> {
  const fullName = `${student.prenom} ${student.nom}`;
  const parentName = parent ? `${parent.prenom} ${parent.nom}` : null;
  return {
    id: student.id,
    niveau_id: student.niveau,
    classe_id: student.classe_id,
    site_id: 'school',
    cycle_id: 'college',
    nomcomplet: fullName,
    prenom: student.prenom,
    nom: student.nom,
    prenomar: student.prenom_ar ?? '',
    nomar: student.nom_ar ?? '',
    datenaissance: toIsoDateString(student.date_naissance),
    sexe: student.sexe ?? '',
    niveau: student.niveau ?? student.classe_nom ?? '',
    img: signedFor(mediaMap, student.image_media_id) ?? `${getConfig().publicUrl}/assets/empty.svg`,
    parent_nom: parentName ?? '',
    parent_image: parent ? signedFor(mediaMap, parent.image_media_id) ?? `${getConfig().publicUrl}/assets/empty.svg` : '',
  };
}

export function parentJson(parent: ParentRow, mediaMap: Map<string, MediaRow>): Record<string, unknown> {
  const fullName = `${parent.prenom} ${parent.nom}`;
  return {
    id: parent.id,
    nomcomplet: fullName,
    nomComplet: fullName,
    tel: parent.telephone,
    email: parent.email ?? '',
    sexe: parent.sexe ?? '',
    image: signedFor(mediaMap, parent.image_media_id) ?? `${getConfig().publicUrl}/assets/empty.svg`,
  };
}

export async function loadStudentsForParent(parentId: string): Promise<StudentRow[]> {
  return many<StudentRow>(
    `SELECT s.*, c.nom AS classe_nom
     FROM parent_students ps
     JOIN students s ON s.id = ps.student_id
     LEFT JOIN classes c ON c.id = s.classe_id
     WHERE ps.parent_id = $1 AND s.actif = true
     ORDER BY s.prenom, s.id`,
    [parentId],
  );
}

export async function loadStudent(id: string): Promise<StudentRow | null> {
  return one<StudentRow>(
    `SELECT s.*, c.nom AS classe_nom
     FROM students s LEFT JOIN classes c ON c.id = s.classe_id
     WHERE s.id = $1`,
    [id],
  );
}

export async function loadParent(id: string): Promise<ParentRow | null> {
  return one<ParentRow>('SELECT * FROM parents WHERE id = $1', [id]);
}

async function resolveContext(req: Request, res: Response): Promise<BotiContext | null> {
  const key = bodyField(req, 'key') ?? queryField(req, 'key') ?? req.header('x-session-key') ?? '';
  if (!key) {
    botiSend(res, botiDisconnect());
    return null;
  }
  const tokenHash = sha256Hex(key);
  const session = await one<{
    id: string;
    account_kind: AccountKind;
    account_id: string;
    default_eleve_id: string | null;
    expires_at: Date;
    revoked_at: Date | null;
  }>('SELECT * FROM account_sessions WHERE token_hash = $1', [tokenHash]);
  if (!session || session.revoked_at || new Date(session.expires_at).getTime() <= Date.now()) {
    botiSend(res, botiDisconnect());
    return null;
  }

  let parent: ParentRow | null = null;
  let eleves: StudentRow[] = [];
  let userId: string;
  let accountKind = session.account_kind;
  let accountId = session.account_id;

  if (accountKind === 'parent') {
    parent = await loadParent(accountId);
    if (!parent) {
      botiSend(res, botiDisconnect());
      return null;
    }
    userId = parent.id;
    eleves = await loadStudentsForParent(parent.id);
  } else {
    const student = await loadStudent(accountId);
    if (!student || !student.actif) {
      botiSend(res, botiDisconnect());
      return null;
    }
    const linkedParent = await one<ParentRow>(
      `SELECT p.* FROM parent_students ps JOIN parents p ON p.id = ps.parent_id
       WHERE ps.student_id = $1 ORDER BY p.id LIMIT 1`,
      [student.id],
    );
    parent = linkedParent;
    eleves = [student];
    userId = student.id;
  }

  const requested = paramField(req, 'eleve_id') ?? paramField(req, 'eleveId');
  let selected: StudentRow | null = null;
  if (requested && requested.trim()) {
    selected = eleves.find((e) => e.id === requested.trim()) ?? null;
    if (!selected) {
      botiSend(res, botiError('Élève introuvable'));
      return null;
    }
  } else {
    const wanted = session.default_eleve_id;
    selected =
      (wanted ? eleves.find((e) => e.id === wanted) : null) ??
      eleves[0] ??
      null;
  }

  const parentId = accountKind === 'parent' ? (parent?.id ?? accountId) : (parent?.id ?? '');
  const ctx: BotiContext = {
    sessionId: session.id,
    accountKind,
    accountId,
    userId,
    parentId,
    eleveId: selected?.id ?? '',
    defaultEleveId: selected?.id ?? '',
    parent,
    eleve: selected,
    eleves,
  };
  return ctx;
}

export function botiAuth(req: Request, res: Response, next: NextFunction): void {
  resolveContext(req, res)
    .then((ctx) => {
      if (!ctx) return;
      res.locals.boti = ctx;
      next();
    })
    .catch((error) => {
      console.error('boti auth:', (error as Error).message);
      botiSend(res, botiError('Erreur serveur'));
    });
}

export function getCtx(res: Response): BotiContext {
  return res.locals.boti as BotiContext;
}

export function botiRoute(
  handler: (req: Request, res: Response) => Promise<void> | void,
): (req: Request, res: Response) => void {
  return (req, res) => {
    Promise.resolve(handler(req, res)).catch((error) => {
      console.error(`boti ${req.path}:`, (error as Error).message);
      if (!res.headersSent) botiSend(res, botiError('Erreur serveur'));
    });
  };
}

export async function requireEleve(res: Response): Promise<StudentRow | null> {
  const ctx = getCtx(res);
  if (!ctx.eleve) {
    botiSend(res, botiError('Aucun élève associé à ce compte'));
    return null;
  }
  return ctx.eleve;
}

export async function insertAppSession(options: {
  accountKind: AccountKind;
  accountId: string;
  defaultEleveId: string | null;
}): Promise<{ token: string; sessionId: string; expiresAt: Date }> {
  const config = getConfig();
  const token = crypto.randomBytes(20).toString('hex'); // 40 caractères hex, format Boti
  const tokenHash = sha256Hex(token);
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + config.appSessionTtlDays * 24 * 3600 * 1000);
  await query(
    `INSERT INTO account_sessions (id, token_hash, account_kind, account_id, default_eleve_id, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [sessionId, tokenHash, options.accountKind, options.accountId, options.defaultEleveId, expiresAt],
  );
  return { token, sessionId, expiresAt };
}

export function fullStudentName(row: { prenom?: string | null; nom?: string | null } | null | undefined): string {
  if (!row) return '';
  return [row.prenom, row.nom].filter(Boolean).join(' ').trim();
}

export function parseNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value.replace(',', '.'));
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}
