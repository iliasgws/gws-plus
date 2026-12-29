import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { getConfig } from '../config.js';
import { many, one, query } from '../db.js';
import {
  bodyField,
  botiAuth,
  botiError,
  botiOk,
  botiRoute,
  botiSend,
  eleveJson,
  fullStudentName,
  getCtx,
  insertAppSession,
  loadMediaMap,
  loadStudentsForParent,
  loadStudent,
  loadParent,
  normalizePhone,
  parentJson,
  queryField,
  sha256Hex,
  type AccountKind,
  type ParentRow,
  type StudentRow,
} from './common.js';

type SettingsRow = {
  slug: string;
  name: string;
  cycle: string;
  color_main: string;
  color_rgb: number[];
  lang: string;
  dir: string;
  translation: Record<string, unknown>;
};

async function loadSettings(): Promise<SettingsRow> {
  const row = await one<SettingsRow>('SELECT * FROM school_settings WHERE id = 1');
  if (row) return row;
  return {
    slug: getConfig().schoolSlug,
    name: getConfig().schoolName,
    cycle: 'lycee',
    color_main: '#1ba58a',
    color_rgb: [27, 165, 138],
    lang: 'fr',
    dir: 'ltr',
    translation: {},
  };
}

async function buildSessionPayload(options: {
  token: string;
  accountKind: AccountKind;
  parent: ParentRow | null;
  eleve: StudentRow | null;
  eleves: StudentRow[];
  message?: string;
}): Promise<Record<string, unknown>> {
  const settings = await loadSettings();
  const mediaMap = await loadMediaMap([
    options.parent?.image_media_id,
    ...options.eleves.map((e) => e.image_media_id),
  ]);
  const isStudent = options.accountKind === 'student';
  const elevesJson = options.eleves.map((e) => eleveJson(e, options.parent, mediaMap));
  const payload: Record<string, unknown> = {
    status: 200,
    msg: options.message ?? 'Bienvenue !',
    error: false,
    keyToken: options.token,
    userId: options.parent ? (isStudent ? options.eleve?.id ?? '' : options.parent.id) : options.eleve?.id ?? '',
    parentId: options.parent?.id ?? '',
    eleveId: options.eleve?.id ?? '',
    lang: settings.lang,
    dir: settings.dir,
    user_lang: settings.lang,
    role: isStudent ? 'eleve' : 'parent',
    _acces: isStudent ? 'eleve' : 'parent',
    cycle: settings.cycle,
    params: [null, false],
    color: { main: settings.color_main, rgb: settings.color_rgb },
    eleves: elevesJson,
    translation: settings.translation,
  };
  if (options.parent) {
    payload.parent = parentJson(options.parent, mediaMap);
  }
  return payload;
}

export function buildAuthRouter(): Router {
  const router = Router();

  router.post(
    '/login',
    botiRoute(async (req, res) => {
      const rawLogin = bodyField(req, 'login') ?? '';
      const password = bodyField(req, 'password') ?? '';
      if (!rawLogin.trim() || !password) {
        botiSend(res, botiError('Numéro et mot de passe requis'));
        return;
      }
      const loginTrim = rawLogin.trim();
      const isEmail = loginTrim.includes('@');

      if (!isEmail) {
        const phone = normalizePhone(loginTrim);
        const parent = await one<ParentRow & { password_hash: string }>(
          'SELECT * FROM parents WHERE telephone = $1',
          [phone],
        );
        if (parent && (await bcrypt.compare(password, parent.password_hash))) {
          const eleves = await loadStudentsForParent(parent.id);
          const session = await insertAppSession({
            accountKind: 'parent',
            accountId: parent.id,
            defaultEleveId: eleves[0]?.id ?? null,
          });
          const payload = await buildSessionPayload({
            token: session.token,
            accountKind: 'parent',
            parent,
            eleve: eleves[0] ?? null,
            eleves,
          });
          botiSend(res, payload);
          return;
        }
        const student = await one<StudentRow & { password_hash: string | null }>(
          `SELECT s.*, c.nom AS classe_nom FROM students s
           LEFT JOIN classes c ON c.id = s.classe_id
           WHERE s.login = $1 AND s.actif = true`,
          [phone],
        );
        if (student && student.password_hash && (await bcrypt.compare(password, student.password_hash))) {
          const linkedParent = await one<ParentRow>(
            `SELECT p.* FROM parent_students ps JOIN parents p ON p.id = ps.parent_id
             WHERE ps.student_id = $1 ORDER BY p.id LIMIT 1`,
            [student.id],
          );
          const session = await insertAppSession({
            accountKind: 'student',
            accountId: student.id,
            defaultEleveId: student.id,
          });
          const payload = await buildSessionPayload({
            token: session.token,
            accountKind: 'student',
            parent: linkedParent,
            eleve: student,
            eleves: [student],
          });
          botiSend(res, payload);
          return;
        }
      } else {
        const parent = await one<ParentRow & { password_hash: string }>(
          'SELECT * FROM parents WHERE lower(email) = lower($1)',
          [loginTrim],
        );
        if (parent && (await bcrypt.compare(password, parent.password_hash))) {
          const eleves = await loadStudentsForParent(parent.id);
          const session = await insertAppSession({
            accountKind: 'parent',
            accountId: parent.id,
            defaultEleveId: eleves[0]?.id ?? null,
          });
          const payload = await buildSessionPayload({
            token: session.token,
            accountKind: 'parent',
            parent,
            eleve: eleves[0] ?? null,
            eleves,
          });
          botiSend(res, payload);
          return;
        }
      }
      botiSend(res, botiError('Numéro ou mot de passe incorrect'));
    }),
  );

  router.post(
    '/forgot-password',
    botiRoute(async (_req, res) => {
      botiSend(res, botiOk({ msg: 'Si le compte existe, l’école vous recontactera.' }));
    }),
  );

  router.post(
    '/logout',
    botiRoute(async (req, res) => {
      const key = bodyField(req, 'key') ?? queryField(req, 'key') ?? req.header('x-session-key');
      if (key) {
        await query('UPDATE account_sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL', [
          sha256Hex(key),
        ]);
      }
      botiSend(res, botiOk({ msg: 'Déconnexion réussie' }));
    }),
  );

  router.get(
    '/acces_check',
    botiAuth,
    botiRoute(async (_req, res) => {
      const ctx = getCtx(res);
      await query('UPDATE account_sessions SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL', [
        ctx.sessionId,
      ]);
      const session = await insertAppSession({
        accountKind: ctx.accountKind,
        accountId: ctx.accountId,
        defaultEleveId: ctx.eleve?.id ?? null,
      });
      const payload = await buildSessionPayload({
        token: session.token,
        accountKind: ctx.accountKind,
        parent: ctx.parent,
        eleve: ctx.eleve,
        eleves: ctx.eleves,
        message: 'Session valide',
      });
      botiSend(res, payload);
    }),
  );

  router.get(
    '/eleves',
    botiAuth,
    botiRoute(async (_req, res) => {
      const ctx = getCtx(res);
      const mediaMap = await loadMediaMap([
        ctx.parent?.image_media_id,
        ...ctx.eleves.map((e) => e.image_media_id),
      ]);
      const elevesJson = ctx.eleves.map((e) => eleveJson(e, ctx.parent, mediaMap));
      const config = getConfig();
      botiSend(
        res,
        botiOk({
          data: elevesJson,
          eleves: elevesJson,
          empty: elevesJson.length === 0,
          empty_icon: `${config.publicUrl}/assets/empty.svg`,
          empty_text: 'Aucun élève associé à ce compte',
          eleve: ctx.eleve ? fullStudentName(ctx.eleve) : '',
          translation: { title: 'Élèves' },
        }),
      );
    }),
  );

  return router;
}

export { buildSessionPayload };
