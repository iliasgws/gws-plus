import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { Router } from 'express';
import multer from 'multer';
import { one, query, withTransaction } from '../db.js';
import { parseLooseDate } from '../dates.js';
import { createMedia, signedMediaUrl, storagePath, type MediaRow } from '../media.js';
import {
  apiRoute,
  badRequest,
  body,
  boolValue,
  has,
  intValue,
  mediaContentUrl,
  notFound,
  queryStr,
  requireWrite,
  sendData,
  sendList,
  stringArray,
  textOrNull,
  updateRow,
  type StaffUser,
} from './helpers.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 5, fields: 50 },
});

function mediaJson(row: MediaRow & { created_at?: unknown }): Record<string, unknown> {
  return {
    id: row.id,
    original_name: row.original_name,
    mime_type: row.mime_type,
    size_bytes: Number(row.size_bytes),
    sha256: row.sha256,
    created_at: row.created_at,
    url: signedMediaUrl(row),
    content_url: mediaContentUrl(row.id),
  };
}

async function loadParentsByStudent(studentIds: string[]): Promise<Map<string, Array<Record<string, unknown>>>> {
  const map = new Map<string, Array<Record<string, unknown>>>();
  if (studentIds.length === 0) return map;
  const rows = await query<Record<string, any>>(
    `SELECT ps.student_id, p.id, p.nom, p.prenom, p.telephone, p.email
     FROM parent_students ps JOIN parents p ON p.id = ps.parent_id
     WHERE ps.student_id = ANY($1::text[]) ORDER BY p.nom, p.prenom`,
    [studentIds],
  );
  for (const row of rows.rows) {
    const list = map.get(row.student_id as string) ?? [];
    list.push({
      id: row.id,
      nom: row.nom,
      prenom: row.prenom,
      nom_complet: `${row.prenom} ${row.nom}`.trim(),
      telephone: row.telephone,
      email: row.email,
    });
    map.set(row.student_id as string, list);
  }
  return map;
}

async function serializeStudents(rows: Array<Record<string, any>>): Promise<Array<Record<string, unknown>>> {
  const parents = await loadParentsByStudent(rows.map((r) => r.id as string));
  const mediaIds = rows.map((r) => r.photo_media_id as string | null);
  const mediaMap = new Map<string, MediaRow>();
  if (mediaIds.some(Boolean)) {
    const mediaRows = await query<MediaRow>('SELECT * FROM medias WHERE id = ANY($1::text[])', [
      mediaIds.filter(Boolean),
    ]);
    for (const m of mediaRows.rows) mediaMap.set(m.id, m);
  }
  return rows.map((r) => ({
    id: r.id,
    nom: r.nom,
    prenom: r.prenom,
    nom_complet: `${r.prenom} ${r.nom}`.trim(),
    prenom_ar: r.prenom_ar,
    nom_ar: r.nom_ar,
    date_naissance: r.date_naissance ?? null,
    sexe: r.sexe,
    niveau: r.niveau,
    classe_id: r.classe_id,
    classe_nom: r.classe_nom ?? null,
    login: r.login ?? null,
    actif: Boolean(r.actif),
    photo_media_id: r.photo_media_id ?? null,
    photo_url: r.photo_media_id && mediaMap.get(r.photo_media_id) ? signedMediaUrl(mediaMap.get(r.photo_media_id) as MediaRow) : null,
    created_at: r.created_at,
    updated_at: r.updated_at,
    parents: parents.get(r.id as string) ?? [],
  }));
}

async function loadStudentRow(id: string): Promise<Record<string, any> | null> {
  const row = await one<Record<string, any>>(
    `SELECT s.*, to_char(s.date_naissance, 'YYYY-MM-DD') AS date_naissance, c.nom AS classe_nom
     FROM students s LEFT JOIN classes c ON c.id = s.classe_id WHERE s.id = $1`,
    [id],
  );
  return row;
}

async function replaceStudentParents(client: import('pg').PoolClient, studentId: string, parentIds: string[]): Promise<void> {
  await client.query('DELETE FROM parent_students WHERE student_id = $1', [studentId]);
  for (const parentId of [...new Set(parentIds)]) {
    await client.query('INSERT INTO parent_students (parent_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
      parentId,
      studentId,
    ]);
  }
}

function staffJson(row: Record<string, any>): Record<string, unknown> {
  return {
    id: row.id,
    email: row.email,
    telephone: row.telephone,
    nom: row.nom,
    prenom: row.prenom,
    role: row.role,
    matiere_id: row.matiere_id,
    matiere_nom: row.matiere_nom ?? null,
    actif: Boolean(row.actif),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function buildCoreResourcesRouter(): Router {
  const router = Router();

  // --- Médias ---
  router.get(
    '/medias',
    apiRoute(async (req, res) => {
      const mime = queryStr(req, 'mime');
      const rows = await query<MediaRow & { created_at?: unknown }>(
        `SELECT * FROM medias ${mime ? 'WHERE mime_type LIKE $1' : ''} ORDER BY created_at DESC`,
        mime ? [`${mime}%`] : [],
      );
      sendList(res, req, rows.rows.map(mediaJson));
    }),
  );

  router.post(
    '/medias',
    upload.any(),
    apiRoute(async (req, res) => {
      const files = Array.isArray(req.files) ? req.files : [];
      const file = files.find((f) => f.fieldname === 'file') ?? files[0];
      if (!file) {
        badRequest(res, 'Fichier requis (champ multipart « file »)');
        return;
      }
      const originalName = file.originalname || String(body(req).original_name ?? 'fichier');
      const media = await createMedia({
        buffer: file.buffer,
        originalName,
        mimeType: file.mimetype || 'application/octet-stream',
      });
      sendData(res, mediaJson(media), 201);
    }),
  );

  router.get(
    '/medias/:id/content',
    apiRoute(async (req, res) => {
      const row = await one<MediaRow>('SELECT * FROM medias WHERE id = $1', [req.params.id]);
      if (!row) {
        notFound(res, 'Média introuvable');
        return;
      }
      const filePath = storagePath(row.storage_key);
      if (!fs.existsSync(filePath)) {
        notFound(res, 'Fichier introuvable sur le volume');
        return;
      }
      res.setHeader('Content-Type', row.mime_type || 'application/octet-stream');
      res.setHeader('Content-Length', String(row.size_bytes));
      res.setHeader('Cache-Control', 'private, max-age=0, must-revalidate');
      const disposition = req.query.download === '1' ? 'attachment' : 'inline';
      res.setHeader('Content-Disposition', `${disposition}; filename="${row.original_name.replace(/"/g, '')}"`);
      fs.createReadStream(filePath).pipe(res);
    }),
  );

  router.get(
    '/medias/:id',
    apiRoute(async (req, res) => {
      const row = await one<MediaRow & { created_at?: unknown }>('SELECT * FROM medias WHERE id = $1', [
        req.params.id,
      ]);
      if (!row) {
        notFound(res, 'Média introuvable');
        return;
      }
      sendData(res, mediaJson(row));
    }),
  );

  // --- Classes ---
  router.get(
    '/classes',
    apiRoute(async (req, res) => {
      const rows = await query<Record<string, any>>(
        `SELECT c.*, COUNT(s.id) FILTER (WHERE s.actif = true)::int AS effectif
         FROM classes c LEFT JOIN students s ON s.classe_id = c.id
         GROUP BY c.id ORDER BY c.nom, c.id`,
      );
      sendList(
        res,
        req,
        rows.rows.map((r) => ({
          id: r.id,
          nom: r.nom,
          niveau: r.niveau,
          cycle: r.cycle,
          annee_scolaire: r.annee_scolaire,
          effectif: r.effectif,
          created_at: r.created_at,
          updated_at: r.updated_at,
        })),
      );
    }),
  );

  router.get(
    '/classes/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(
        `SELECT c.*, COUNT(s.id) FILTER (WHERE s.actif = true)::int AS effectif
         FROM classes c LEFT JOIN students s ON s.classe_id = c.id
         WHERE c.id = $1 GROUP BY c.id`,
        [req.params.id],
      );
      if (!row) return notFound(res);
      sendData(res, {
        id: row.id,
        nom: row.nom,
        niveau: row.niveau,
        cycle: row.cycle,
        annee_scolaire: row.annee_scolaire,
        effectif: row.effectif,
        created_at: row.created_at,
        updated_at: row.updated_at,
      });
    }),
  );

  router.post(
    '/classes',
    requireWrite('classes'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const nom = textOrNull(b.nom);
      if (!nom) return badRequest(res, 'Le nom de la classe est requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const result = await query<Record<string, any>>(
        `INSERT INTO classes (id, nom, niveau, cycle, annee_scolaire)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [id, nom, textOrNull(b.niveau), textOrNull(b.cycle), textOrNull(b.annee_scolaire)],
      );
      sendData(res, result.rows[0], 201);
    }),
  );

  router.patch(
    '/classes/:id',
    requireWrite('classes'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['nom', 'niveau', 'cycle', 'annee_scolaire'] as const) {
        if (has(b, key)) fields[key] = key === 'nom' ? textOrNull(b[key]) : textOrNull(b[key]);
      }
      if (fields.nom === null) return badRequest(res, 'Le nom de la classe est requis');
      const updated = await updateRow('classes', String(req.params.id), fields);
      if (!updated) return notFound(res);
      sendData(res, updated);
    }),
  );

  router.delete(
    '/classes/:id',
    requireWrite('classes'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM classes WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Élèves ---
  router.get(
    '/eleves',
    apiRoute(async (req, res) => {
      const classeId = queryStr(req, 'classe_id');
      const rows = await query<Record<string, any>>(
        `SELECT s.*, to_char(s.date_naissance, 'YYYY-MM-DD') AS date_naissance, c.nom AS classe_nom
         FROM students s LEFT JOIN classes c ON c.id = s.classe_id
         ${classeId ? 'WHERE s.classe_id = $1' : ''}
         ORDER BY s.nom, s.prenom, s.id`,
        classeId ? [classeId] : [],
      );
      const data = await serializeStudents(rows.rows);
      sendList(res, req, data);
    }),
  );

  router.get(
    '/eleves/:id',
    apiRoute(async (req, res) => {
      const row = await loadStudentRow(String(req.params.id));
      if (!row) return notFound(res);
      const data = await serializeStudents([row]);
      sendData(res, data[0]);
    }),
  );

  router.post(
    '/eleves',
    requireWrite('eleves'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const nom = textOrNull(b.nom);
      const prenom = textOrNull(b.prenom);
      if (!nom || !prenom) return badRequest(res, 'Le nom et le prénom sont requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const dateNaissance = b.date_naissance ? parseLooseDate(b.date_naissance) : null;
      if (b.date_naissance && !dateNaissance) return badRequest(res, 'Date de naissance invalide');
      const passwordHash = typeof b.password === 'string' && b.password.length > 0 ? await bcrypt.hash(b.password, 10) : null;
      const parentIds = stringArray(b.parent_ids) ?? (textOrNull(b.parent_id) ? [String(b.parent_id)] : []);
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO students (id, nom, prenom, prenom_ar, nom_ar, date_naissance, sexe, niveau, classe_id,
             login, password_hash, actif, photo_media_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
          [
            id,
            nom,
            prenom,
            textOrNull(b.prenom_ar),
            textOrNull(b.nom_ar),
            dateNaissance,
            textOrNull(b.sexe),
            textOrNull(b.niveau),
            textOrNull(b.classe_id),
            textOrNull(b.login),
            passwordHash,
            boolValue(b.actif, true),
            textOrNull(b.photo_media_id),
          ],
        );
        if (parentIds.length > 0) await replaceStudentParents(client, id, parentIds);
      });
      const row = await loadStudentRow(id);
      sendData(res, (await serializeStudents([row as Record<string, any>]))[0], 201);
    }),
  );

  router.patch(
    '/eleves/:id',
    requireWrite('eleves'),
    apiRoute(async (req, res) => {
      const existing = await loadStudentRow(String(req.params.id));
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      const textFields: Array<[string, string]> = [
        ['nom', 'nom'],
        ['prenom', 'prenom'],
        ['prenom_ar', 'prenom_ar'],
        ['nom_ar', 'nom_ar'],
        ['sexe', 'sexe'],
        ['niveau', 'niveau'],
        ['classe_id', 'classe_id'],
        ['login', 'login'],
        ['photo_media_id', 'photo_media_id'],
      ];
      for (const [apiName, column] of textFields) {
        if (has(b, apiName)) fields[column] = textOrNull(b[apiName]);
      }
      if (fields.nom === null || fields.prenom === null) return badRequest(res, 'Le nom et le prénom sont requis');
      if (has(b, 'date_naissance')) {
        const parsed = b.date_naissance ? parseLooseDate(b.date_naissance) : null;
        if (b.date_naissance && !parsed) return badRequest(res, 'Date de naissance invalide');
        fields.date_naissance = parsed;
      }
      if (has(b, 'actif')) fields.actif = boolValue(b.actif, true);
      if (typeof b.password === 'string' && b.password.length > 0) fields.password_hash = await bcrypt.hash(b.password, 10);
      const parentIds = stringArray(b.parent_ids) ?? (textOrNull(b.parent_id) ? [String(b.parent_id)] : null);
      await withTransaction(async (client) => {
        if (Object.keys(fields).length > 0) {
          const keys = Object.keys(fields);
          const sets = keys.map((k, i) => `${k} = $${i + 2}`);
          sets.push('updated_at = now()');
          await client.query(`UPDATE students SET ${sets.join(', ')} WHERE id = $1`, [req.params.id, ...keys.map((k) => fields[k])]);
        }
        if (parentIds) await replaceStudentParents(client, req.params.id as string, parentIds);
      });
      const row = await loadStudentRow(String(req.params.id));
      sendData(res, (await serializeStudents([row as Record<string, any>]))[0]);
    }),
  );

  router.delete(
    '/eleves/:id',
    requireWrite('eleves'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM students WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Enseignants & utilisateurs ---
  async function listStaff(whereRole?: string) {
    const rows = await query<Record<string, any>>(
      `SELECT u.*, m.nom AS matiere_nom FROM staff_users u
       LEFT JOIN matieres m ON m.id = u.matiere_id
       ${whereRole ? 'WHERE u.role = $1' : ''}
       ORDER BY u.nom, u.prenom, u.id`,
      whereRole ? [whereRole] : [],
    );
    return rows.rows.map(staffJson);
  }

  async function getStaff(id: string) {
    const row = await one<Record<string, any>>(
      `SELECT u.*, m.nom AS matiere_nom FROM staff_users u
       LEFT JOIN matieres m ON m.id = u.matiere_id WHERE u.id = $1`,
      [id],
    );
    return row ? staffJson(row) : null;
  }

  async function createStaff(req: import('express').Request, res: import('express').Response, forcedRole?: string) {
    const b = body(req);
    const email = textOrNull(b.email);
    const nom = textOrNull(b.nom);
    const prenom = textOrNull(b.prenom);
    const password = typeof b.password === 'string' ? b.password : '';
    const role = forcedRole ?? textOrNull(b.role);
    if (!email || !nom || !prenom || !password) {
      return badRequest(res, 'email, nom, prenom et password sont requis');
    }
    if (!['enseignant', 'vie_scolaire', 'administration'].includes(role ?? '')) {
      return badRequest(res, 'Rôle invalide');
    }
    const id = textOrNull(b.id) ?? crypto.randomUUID();
    const passwordHash = await bcrypt.hash(password, 10);
    await query(
      `INSERT INTO staff_users (id, email, telephone, nom, prenom, role, password_hash, matiere_id, actif)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        id,
        email.toLowerCase(),
        textOrNull(b.telephone),
        nom,
        prenom,
        role,
        passwordHash,
        textOrNull(b.matiere_id),
        boolValue(b.actif, true),
      ],
    );
    sendData(res, await getStaff(id), 201);
  }

  async function patchStaff(
    req: import('express').Request,
    res: import('express').Response,
    forcedRole?: string,
  ) {
    const existing = await one<StaffUser>('SELECT * FROM staff_users WHERE id = $1', [req.params.id]);
    if (!existing || (forcedRole && existing.role !== forcedRole)) return notFound(res);
    const b = body(req);
    const fields: Record<string, unknown> = {};
    for (const key of ['email', 'telephone', 'nom', 'prenom', 'matiere_id'] as const) {
      if (has(b, key)) fields[key] = textOrNull(b[key]);
    }
    if (typeof fields.email === 'string') fields.email = fields.email.toLowerCase();
    if (has(b, 'actif')) fields.actif = boolValue(b.actif, existing.actif);
    if (!forcedRole && has(b, 'role')) {
      const role = textOrNull(b.role);
      if (!role || !['enseignant', 'vie_scolaire', 'administration'].includes(role)) {
        return badRequest(res, 'Rôle invalide');
      }
      fields.role = role;
    }
    if (typeof b.password === 'string' && b.password.length > 0) {
      fields.password_hash = await bcrypt.hash(b.password, 10);
    }
    await updateRow('staff_users', String(req.params.id), fields);
    sendData(res, await getStaff(String(req.params.id)));
  }

  router.get(
    '/enseignants',
    apiRoute(async (req, res) => {
      sendList(res, req, await listStaff('enseignant'));
    }),
  );
  router.get(
    '/enseignants/:id',
    apiRoute(async (req, res) => {
      const row = await one<StaffUser>('SELECT * FROM staff_users WHERE id = $1 AND role = $2', [
        req.params.id,
        'enseignant',
      ]);
      if (!row) return notFound(res);
      sendData(res, await getStaff(String(req.params.id)));
    }),
  );
  router.post(
    '/enseignants',
    requireWrite('enseignants'),
    apiRoute(async (req, res) => {
      await createStaff(req, res, 'enseignant');
    }),
  );
  router.patch(
    '/enseignants/:id',
    requireWrite('enseignants'),
    apiRoute(async (req, res) => {
      await patchStaff(req, res, 'enseignant');
    }),
  );
  router.delete(
    '/enseignants/:id',
    requireWrite('enseignants'),
    apiRoute(async (req, res) => {
      const deleted = await query("DELETE FROM staff_users WHERE id = $1 AND role = 'enseignant' RETURNING id", [
        req.params.id,
      ]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  router.get(
    '/utilisateurs',
    requireWrite('utilisateurs'),
    apiRoute(async (req, res) => {
      sendList(res, req, await listStaff());
    }),
  );
  router.post(
    '/utilisateurs',
    requireWrite('utilisateurs'),
    apiRoute(async (req, res) => {
      await createStaff(req, res);
    }),
  );
  router.patch(
    '/utilisateurs/:id',
    requireWrite('utilisateurs'),
    apiRoute(async (req, res) => {
      await patchStaff(req, res);
    }),
  );
  router.delete(
    '/utilisateurs/:id',
    requireWrite('utilisateurs'),
    apiRoute(async (req, res) => {
      if (String(req.params.id) === (res.locals.staff as StaffUser).id) {
        return badRequest(res, 'Impossible de supprimer son propre compte');
      }
      const deleted = await query('DELETE FROM staff_users WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Matières ---
  async function serializeMatieres(rows: Array<Record<string, any>>) {
    const mediaIds = rows.map((r) => r.icone_media_id as string | null).filter(Boolean) as string[];
    const icons = new Map<string, MediaRow>();
    if (mediaIds.length) {
      const mediaRows = await query<MediaRow>('SELECT * FROM medias WHERE id = ANY($1::text[])', [mediaIds]);
      for (const m of mediaRows.rows) icons.set(m.id, m);
    }
    return rows.map((r) => ({
      id: r.id,
      nom: r.nom,
      couleur: r.couleur,
      icone_media_id: r.icone_media_id,
      icone_url: r.icone_media_id && icons.get(r.icone_media_id) ? signedMediaUrl(icons.get(r.icone_media_id) as MediaRow) : null,
      ordre: r.ordre,
      created_at: r.created_at,
      updated_at: r.updated_at,
    }));
  }

  router.get(
    '/matieres',
    apiRoute(async (req, res) => {
      const rows = await query<Record<string, any>>('SELECT * FROM matieres ORDER BY ordre, nom, id');
      sendList(res, req, await serializeMatieres(rows.rows));
    }),
  );
  router.get(
    '/matieres/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>('SELECT * FROM matieres WHERE id = $1', [req.params.id]);
      if (!row) return notFound(res);
      sendData(res, (await serializeMatieres([row]))[0]);
    }),
  );
  router.post(
    '/matieres',
    requireWrite('matieres'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const nom = textOrNull(b.nom);
      if (!nom) return badRequest(res, 'Le nom de la matière est requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const result = await query<Record<string, any>>(
        `INSERT INTO matieres (id, nom, couleur, icone_media_id, ordre)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [id, nom, textOrNull(b.couleur), textOrNull(b.icone_media_id), intValue(b.ordre, 0)],
      );
      sendData(res, (await serializeMatieres([result.rows[0]]))[0], 201);
    }),
  );
  router.patch(
    '/matieres/:id',
    requireWrite('matieres'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['nom', 'couleur', 'icone_media_id'] as const) {
        if (has(b, key)) fields[key] = textOrNull(b[key]);
      }
      if (fields.nom === null) return badRequest(res, 'Le nom de la matière est requis');
      if (has(b, 'ordre')) fields.ordre = intValue(b.ordre, 0);
      const updated = await updateRow('matieres', String(req.params.id), fields);
      if (!updated) return notFound(res);
      sendData(res, (await serializeMatieres([updated]))[0]);
    }),
  );
  router.delete(
    '/matieres/:id',
    requireWrite('matieres'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM matieres WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Emploi du temps ---
  async function serializeSlots(rows: Array<Record<string, any>>) {
    return rows.map((r) => ({
      id: r.id,
      classe_id: r.classe_id,
      classe_nom: r.classe_nom ?? null,
      matiere_id: r.matiere_id,
      matiere_nom: r.matiere_nom ?? null,
      enseignant_id: r.enseignant_id,
      enseignant_nom: r.enseignant_nom ?? null,
      jour: r.jour,
      heure_debut: r.heure_debut,
      heure_fin: r.heure_fin,
      salle: r.salle,
      created_at: r.created_at,
      updated_at: r.updated_at,
    }));
  }

  const SLOT_SELECT = `SELECT e.*, c.nom AS classe_nom, m.nom AS matiere_nom,
      CASE WHEN e.enseignant_id IS NULL THEN NULL ELSE TRIM(COALESCE(s.prenom, '') || ' ' || COALESCE(s.nom, '')) END AS enseignant_nom
    FROM emploi_du_temps e
    LEFT JOIN classes c ON c.id = e.classe_id
    LEFT JOIN matieres m ON m.id = e.matiere_id
    LEFT JOIN staff_users s ON s.id = e.enseignant_id`;

  router.get(
    '/emploi-du-temps/cahier-texte',
    apiRoute(async (req, res) => {
      const creneauId = queryStr(req, 'creneau_id');
      const date = queryStr(req, 'date');
      const rows = await query<Record<string, any>>(
        `SELECT ct.*, to_char(ct.date, 'YYYY-MM-DD') AS date, m.storage_key, m.original_name, m.mime_type, m.size_bytes, m.sha256
         FROM cahier_texte ct LEFT JOIN medias m ON m.id = ct.media_id
         WHERE ($1::text IS NULL OR ct.creneau_id = $1) AND ($2::date IS NULL OR ct.date = $2::date)
         ORDER BY ct.date, ct.creneau_id`,
        [creneauId ?? null, date ?? null],
      );
      const data = rows.rows.map((r) => ({
        id: r.id,
        creneau_id: r.creneau_id,
        date: r.date,
        html: r.html,
        media_id: r.media_id,
        media_url: r.storage_key ? signedMediaUrl({ storage_key: r.storage_key }) : null,
        created_at: r.created_at,
        updated_at: r.updated_at,
      }));
      sendList(res, req, data);
    }),
  );

  router.post(
    '/emploi-du-temps/cahier-texte',
    requireWrite('emploi-du-temps'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const creneauId = textOrNull(b.creneau_id);
      const date = parseLooseDate(b.date);
      if (!creneauId || !date) return badRequest(res, 'creneau_id et date sont requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const result = await query<Record<string, any>>(
        `INSERT INTO cahier_texte (id, creneau_id, date, html, media_id)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (creneau_id, date) DO UPDATE SET html = EXCLUDED.html, media_id = EXCLUDED.media_id, updated_at = now()
         RETURNING *, to_char(date, 'YYYY-MM-DD') AS date_text`,
        [id, creneauId, date, String(b.html ?? ''), textOrNull(b.media_id)],
      );
      const row = result.rows[0];
      sendData(
        res,
        {
          id: row.id,
          creneau_id: row.creneau_id,
          date: row.date_text,
          html: row.html,
          media_id: row.media_id,
          created_at: row.created_at,
          updated_at: row.updated_at,
        },
        201,
      );
    }),
  );

  router.patch(
    '/emploi-du-temps/cahier-texte/:id',
    requireWrite('emploi-du-temps'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const fields: Record<string, unknown> = {};
      if (has(b, 'html')) fields.html = String(b.html ?? '');
      if (has(b, 'media_id')) fields.media_id = textOrNull(b.media_id);
      if (has(b, 'date')) {
        const date = parseLooseDate(b.date);
        if (!date) return badRequest(res, 'Date invalide');
        fields.date = date;
      }
      const updated = await updateRow('cahier_texte', String(req.params.id), fields);
      if (!updated) return notFound(res);
      const row = await one<Record<string, any>>(
        `SELECT ct.*, to_char(ct.date, 'YYYY-MM-DD') AS date FROM cahier_texte ct WHERE ct.id = $1`,
        [req.params.id],
      );
      sendData(res, {
        id: row?.id,
        creneau_id: row?.creneau_id,
        date: row?.date,
        html: row?.html,
        media_id: row?.media_id,
        created_at: row?.created_at,
        updated_at: row?.updated_at,
      });
    }),
  );

  router.delete(
    '/emploi-du-temps/cahier-texte/:id',
    requireWrite('emploi-du-temps'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM cahier_texte WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  router.get(
    '/emploi-du-temps',
    apiRoute(async (req, res) => {
      const classeId = queryStr(req, 'classe_id');
      const enseignantId = queryStr(req, 'enseignant_id');
      const jour = queryStr(req, 'jour');
      const rows = await query<Record<string, any>>(
        `${SLOT_SELECT}
         WHERE ($1::text IS NULL OR e.classe_id = $1)
           AND ($2::text IS NULL OR e.enseignant_id = $2)
           AND ($3::int IS NULL OR e.jour = $3)
         ORDER BY e.jour, e.heure_debut, e.id`,
        [classeId ?? null, enseignantId ?? null, jour ? intValue(jour, 0) : null],
      );
      sendList(res, req, await serializeSlots(rows.rows));
    }),
  );

  router.get(
    '/emploi-du-temps/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${SLOT_SELECT} WHERE e.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      sendData(res, (await serializeSlots([row]))[0]);
    }),
  );

  function slotFields(b: Record<string, unknown>, partial: boolean) {
    const fields: Record<string, unknown> = {};
    if (!partial || has(b, 'classe_id')) fields.classe_id = textOrNull(b.classe_id);
    if (!partial || has(b, 'matiere_id')) fields.matiere_id = textOrNull(b.matiere_id);
    if (!partial || has(b, 'enseignant_id')) fields.enseignant_id = textOrNull(b.enseignant_id);
    if (!partial || has(b, 'jour')) fields.jour = intValue(b.jour, 1);
    if (!partial || has(b, 'heure_debut')) fields.heure_debut = textOrNull(b.heure_debut);
    if (!partial || has(b, 'heure_fin')) fields.heure_fin = textOrNull(b.heure_fin);
    if (has(b, 'salle')) fields.salle = textOrNull(b.salle);
    return fields;
  }

  router.post(
    '/emploi-du-temps',
    requireWrite('emploi-du-temps'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const fields = slotFields(b, false);
      if (!fields.classe_id || !fields.matiere_id || !fields.heure_debut || !fields.heure_fin) {
        return badRequest(res, 'classe_id, matiere_id, heure_debut et heure_fin sont requis');
      }
      if (Number(fields.jour) < 1 || Number(fields.jour) > 6) return badRequest(res, 'jour doit être entre 1 et 6');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      await query(
        `INSERT INTO emploi_du_temps (id, classe_id, matiere_id, enseignant_id, jour, heure_debut, heure_fin, salle)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          id,
          fields.classe_id,
          fields.matiere_id,
          fields.enseignant_id,
          fields.jour,
          fields.heure_debut,
          fields.heure_fin,
          fields.salle ?? null,
        ],
      );
      const row = await one<Record<string, any>>(`${SLOT_SELECT} WHERE e.id = $1`, [id]);
      sendData(res, (await serializeSlots([row as Record<string, any>]))[0], 201);
    }),
  );

  router.patch(
    '/emploi-du-temps/:id',
    requireWrite('emploi-du-temps'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const fields = slotFields(b, true);
      if (has(fields, 'jour') && (Number(fields.jour) < 1 || Number(fields.jour) > 6)) {
        return badRequest(res, 'jour doit être entre 1 et 6');
      }
      const updated = await updateRow('emploi_du_temps', String(req.params.id), fields);
      if (!updated) return notFound(res);
      const row = await one<Record<string, any>>(`${SLOT_SELECT} WHERE e.id = $1`, [req.params.id]);
      sendData(res, (await serializeSlots([row as Record<string, any>]))[0]);
    }),
  );

  router.delete(
    '/emploi-du-temps/:id',
    requireWrite('emploi-du-temps'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM emploi_du_temps WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  return router;
}
