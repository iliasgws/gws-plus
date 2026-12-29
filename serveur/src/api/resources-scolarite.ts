import crypto from 'node:crypto';
import { Router } from 'express';
import { many, one, query, withTransaction } from '../db.js';
import { parseLooseDate } from '../dates.js';
import { signedMediaUrl, type MediaRow } from '../media.js';
import {
  apiRoute,
  badRequest,
  body,
  boolValue,
  has,
  intValue,
  notFound,
  numberOrNull,
  queryStr,
  requireWrite,
  sendData,
  sendList,
  staffFromRes,
  stringArray,
  textOrNull,
  updateRow,
} from './helpers.js';

function parseTimestamp(value: unknown, fallback: Date | null): Date | null {
  if (value === null || value === undefined || value === '') return fallback;
  if (value instanceof Date) return value;
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? fallback : d;
}

function isoTimestamp(value: unknown): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

async function loadDevoirMedias(devoirIds: string[]) {
  const map = new Map<string, Array<Record<string, unknown>>>();
  if (devoirIds.length === 0) return map;
  const rows = await query<Record<string, any>>(
    `SELECT dm.devoir_id, dm.label, dm.ordre, m.*
     FROM devoir_medias dm JOIN medias m ON m.id = dm.media_id
     WHERE dm.devoir_id = ANY($1::text[]) ORDER BY dm.ordre, m.id`,
    [devoirIds],
  );
  for (const row of rows.rows) {
    const list = map.get(row.devoir_id as string) ?? [];
    list.push({
      media_id: row.id,
      filename: row.original_name,
      label: row.label,
      ordre: row.ordre,
      url: signedMediaUrl({
        storage_key: row.storage_key,
      }),
      mime_type: row.mime_type,
      size_bytes: Number(row.size_bytes),
    });
    map.set(row.devoir_id as string, list);
  }
  return map;
}

function devoirJson(row: Record<string, any>, medias: Array<Record<string, unknown>>) {
  return {
    id: row.id,
    titre: row.titre,
    description: row.description,
    matiere_id: row.matiere_id,
    matiere_nom: row.matiere_nom ?? null,
    classe_id: row.classe_id,
    classe_nom: row.classe_nom ?? null,
    enseignant_id: row.enseignant_id,
    enseignant_nom: row.enseignant_nom ?? null,
    categorie: row.categorie,
    date_publication: isoTimestamp(row.date_publication),
    date_remise: row.date_remise ?? null,
    publie: Boolean(row.publie),
    medias,
    created_at: isoTimestamp(row.created_at),
    updated_at: isoTimestamp(row.updated_at),
  };
}

const DEVOIR_SELECT = `SELECT d.*, to_char(d.date_remise, 'YYYY-MM-DD') AS date_remise,
    m.nom AS matiere_nom, c.nom AS classe_nom,
    CASE WHEN d.enseignant_id IS NULL THEN NULL ELSE TRIM(COALESCE(e.prenom, '') || ' ' || COALESCE(e.nom, '')) END AS enseignant_nom
  FROM devoirs d
  LEFT JOIN matieres m ON m.id = d.matiere_id
  LEFT JOIN classes c ON c.id = d.classe_id
  LEFT JOIN staff_users e ON e.id = d.enseignant_id`;

export function buildScolariteResourcesRouter(): Router {
  const router = Router();

  // --- Devoirs ---
  router.get(
    '/devoirs',
    apiRoute(async (req, res) => {
      const classeId = queryStr(req, 'classe_id');
      const matiereId = queryStr(req, 'matiere_id');
      const rows = await query<Record<string, any>>(
        `${DEVOIR_SELECT}
         WHERE ($1::text IS NULL OR d.classe_id = $1)
           AND ($2::text IS NULL OR d.matiere_id = $2)
         ORDER BY d.date_remise DESC NULLS LAST, d.date_publication DESC`,
        [classeId ?? null, matiereId ?? null],
      );
      const medias = await loadDevoirMedias(rows.rows.map((r) => r.id as string));
      sendList(
        res,
        req,
        rows.rows.map((r) => devoirJson(r, medias.get(r.id as string) ?? [])),
      );
    }),
  );

  router.get(
    '/devoirs/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${DEVOIR_SELECT} WHERE d.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      const medias = (await loadDevoirMedias([row.id])).get(row.id) ?? [];
      const subs = await many<Record<string, any>>(
        `SELECT ds.*, s.prenom, s.nom
         FROM devoir_soumissions ds JOIN students s ON s.id = ds.student_id
         WHERE ds.devoir_id = $1 ORDER BY s.nom, s.prenom`,
        [row.id],
      );
      const subIds = subs.map((s) => s.id as string);
      const copies = subIds.length
        ? await many<Record<string, any>>(
            `SELECT dc.soumission_id, dc.filename, m.*
             FROM devoir_copies dc JOIN medias m ON m.id = dc.media_id
             WHERE dc.soumission_id = ANY($1::text[]) ORDER BY dc.ordre, m.id`,
            [subIds],
          )
        : [];
      const copiesBySub = new Map<string, Array<Record<string, unknown>>>();
      for (const c of copies) {
        const list = copiesBySub.get(c.soumission_id as string) ?? [];
        list.push({
          media_id: c.id,
          filename: c.filename ?? c.original_name,
          url: signedMediaUrl({ storage_key: c.storage_key }),
        });
        copiesBySub.set(c.soumission_id as string, list);
      }
      const soumissions = subs.map((s) => ({
        id: s.id,
        eleve_id: s.student_id,
        eleve_nom: `${s.prenom} ${s.nom}`.trim(),
        fait: Boolean(s.fait),
        file_sent: Boolean(s.file_sent),
        submitted_at: isoTimestamp(s.submitted_at),
        fichiers: copiesBySub.get(s.id as string) ?? [],
      }));
      sendData(res, { ...devoirJson(row, medias), soumissions });
    }),
  );

  async function replaceDevoirMedias(
    client: import('pg').PoolClient,
    devoirId: string,
    mediaIds: string[],
  ): Promise<void> {
    await client.query('DELETE FROM devoir_medias WHERE devoir_id = $1', [devoirId]);
    for (const [index, mediaId] of [...new Set(mediaIds)].entries()) {
      const media = await client.query<MediaRow>('SELECT * FROM medias WHERE id = $1', [mediaId]);
      if (media.rowCount === 0) continue;
      await client.query(
        `INSERT INTO devoir_medias (devoir_id, media_id, label, ordre) VALUES ($1, $2, $3, $4)
         ON CONFLICT DO NOTHING`,
        [devoirId, mediaId, media.rows[0].original_name, index],
      );
    }
  }

  router.post(
    '/devoirs',
    requireWrite('devoirs'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const titre = textOrNull(b.titre);
      if (!titre) return badRequest(res, 'Le titre est requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const staff = staffFromRes(res);
      const enseignantId = textOrNull(b.enseignant_id) ?? (staff.role === 'enseignant' ? staff.id : null);
      let dateRemise: string | null = null;
      if (b.date_remise) {
        dateRemise = parseLooseDate(b.date_remise);
        if (!dateRemise) return badRequest(res, 'Date de remise invalide');
      }
      const datePublication = parseTimestamp(b.date_publication, new Date()) as Date;
      const mediaIds = stringArray(b.media_ids) ?? [];
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO devoirs (id, titre, description, matiere_id, classe_id, enseignant_id, categorie,
             date_publication, date_remise, publie)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
          [
            id,
            titre,
            String(b.description ?? ''),
            textOrNull(b.matiere_id),
            textOrNull(b.classe_id),
            enseignantId,
            textOrNull(b.categorie) ?? 'Devoir individuel',
            datePublication,
            dateRemise,
            boolValue(b.publie, true),
          ],
        );
        await replaceDevoirMedias(client, id, mediaIds);
      });
      const row = await one<Record<string, any>>(`${DEVOIR_SELECT} WHERE d.id = $1`, [id]);
      const medias = (await loadDevoirMedias([id])).get(id) ?? [];
      sendData(res, devoirJson(row as Record<string, any>, medias), 201);
    }),
  );

  router.patch(
    '/devoirs/:id',
    requireWrite('devoirs'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM devoirs WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['titre', 'description', 'matiere_id', 'classe_id', 'enseignant_id', 'categorie'] as const) {
        if (has(b, key)) fields[key] = key === 'description' ? String(b[key] ?? '') : textOrNull(b[key]);
      }
      if (fields.titre === null) return badRequest(res, 'Le titre est requis');
      if (has(b, 'date_remise')) {
        const parsed = b.date_remise ? parseLooseDate(b.date_remise) : null;
        if (b.date_remise && !parsed) return badRequest(res, 'Date de remise invalide');
        fields.date_remise = parsed;
      }
      if (has(b, 'date_publication')) {
        fields.date_publication = parseTimestamp(b.date_publication, existing.date_publication);
      }
      if (has(b, 'publie')) fields.publie = boolValue(b.publie, true);
      const mediaIds = stringArray(b.media_ids);
      await withTransaction(async (client) => {
        if (Object.keys(fields).length > 0) {
          const keys = Object.keys(fields);
          const sets = keys.map((k, i) => `${k} = $${i + 2}`);
          sets.push('updated_at = now()');
          await client.query(`UPDATE devoirs SET ${sets.join(', ')} WHERE id = $1`, [
            req.params.id,
            ...keys.map((k) => fields[k]),
          ]);
        }
        if (mediaIds !== null) await replaceDevoirMedias(client, String(req.params.id), mediaIds);
      });
      const row = await one<Record<string, any>>(`${DEVOIR_SELECT} WHERE d.id = $1`, [req.params.id]);
      const medias = (await loadDevoirMedias([String(req.params.id)])).get(String(req.params.id)) ?? [];
      sendData(res, devoirJson(row as Record<string, any>, medias));
    }),
  );

  router.delete(
    '/devoirs/:id',
    requireWrite('devoirs'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM devoirs WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Notes ---
  const NOTE_SELECT = `SELECT n.*, to_char(n.date, 'YYYY-MM-DD') AS date,
      s.prenom AS eleve_prenom, s.nom AS eleve_nom, m.nom AS matiere_nom,
      CASE WHEN n.enseignant_id IS NULL THEN NULL ELSE TRIM(COALESCE(e.prenom, '') || ' ' || COALESCE(e.nom, '')) END AS enseignant_nom
    FROM notes n
    LEFT JOIN students s ON s.id = n.student_id
    LEFT JOIN matieres m ON m.id = n.matiere_id
    LEFT JOIN staff_users e ON e.id = n.enseignant_id`;

  function noteJson(row: Record<string, any>) {
    return {
      id: row.id,
      eleve_id: row.student_id,
      eleve_nom: `${row.eleve_prenom ?? ''} ${row.eleve_nom ?? ''}`.trim(),
      matiere_id: row.matiere_id,
      matiere_nom: row.matiere_nom ?? null,
      enseignant_id: row.enseignant_id,
      enseignant_nom: row.enseignant_nom ?? null,
      titre: row.titre,
      note: numberOrNull(row.note),
      bareme: numberOrNull(row.bareme) ?? 20,
      coefficient: numberOrNull(row.coefficient) ?? 1,
      date: row.date ?? null,
      appreciation: row.appreciation,
      visible: Boolean(row.visible),
      created_at: isoTimestamp(row.created_at),
      updated_at: isoTimestamp(row.updated_at),
    };
  }

  router.get(
    '/notes',
    apiRoute(async (req, res) => {
      const eleveId = queryStr(req, 'eleve_id');
      const matiereId = queryStr(req, 'matiere_id');
      const rows = await query<Record<string, any>>(
        `${NOTE_SELECT}
         WHERE ($1::text IS NULL OR n.student_id = $1)
           AND ($2::text IS NULL OR n.matiere_id = $2)
         ORDER BY n.date DESC NULLS LAST, n.id`,
        [eleveId ?? null, matiereId ?? null],
      );
      sendList(res, req, rows.rows.map(noteJson));
    }),
  );

  router.get(
    '/notes/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${NOTE_SELECT} WHERE n.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      sendData(res, noteJson(row));
    }),
  );

  router.post(
    '/notes',
    requireWrite('notes'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const eleveId = textOrNull(b.eleve_id ?? b.student_id);
      const matiereId = textOrNull(b.matiere_id);
      const titre = textOrNull(b.titre);
      if (!eleveId || !matiereId || !titre) return badRequest(res, 'eleve_id, matiere_id et titre sont requis');
      const staff = staffFromRes(res);
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      let date: string | null = null;
      if (b.date) {
        date = parseLooseDate(b.date);
        if (!date) return badRequest(res, 'Date invalide');
      }
      await query(
        `INSERT INTO notes (id, student_id, matiere_id, enseignant_id, titre, note, bareme, coefficient, date,
           appreciation, visible)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          id,
          eleveId,
          matiereId,
          textOrNull(b.enseignant_id) ?? (staff.role === 'enseignant' ? staff.id : null),
          titre,
          numberOrNull(b.note),
          numberOrNull(b.bareme) ?? 20,
          numberOrNull(b.coefficient) ?? 1,
          date,
          textOrNull(b.appreciation),
          boolValue(b.visible, true),
        ],
      );
      const row = await one<Record<string, any>>(`${NOTE_SELECT} WHERE n.id = $1`, [id]);
      sendData(res, noteJson(row as Record<string, any>), 201);
    }),
  );

  router.patch(
    '/notes/:id',
    requireWrite('notes'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM notes WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const [apiName, column] of [
        ['eleve_id', 'student_id'],
        ['matiere_id', 'matiere_id'],
        ['enseignant_id', 'enseignant_id'],
        ['titre', 'titre'],
        ['appreciation', 'appreciation'],
      ] as const) {
        if (has(b, apiName)) fields[column] = textOrNull(b[apiName]);
      }
      if (fields.titre === null) return badRequest(res, 'Le titre est requis');
      if (has(b, 'note')) fields.note = numberOrNull(b.note);
      if (has(b, 'bareme')) fields.bareme = numberOrNull(b.bareme) ?? 20;
      if (has(b, 'coefficient')) fields.coefficient = numberOrNull(b.coefficient) ?? 1;
      if (has(b, 'date')) {
        const parsed = b.date ? parseLooseDate(b.date) : null;
        if (b.date && !parsed) return badRequest(res, 'Date invalide');
        fields.date = parsed;
      }
      if (has(b, 'visible')) fields.visible = boolValue(b.visible, true);
      const updated = await updateRow('notes', String(req.params.id), fields);
      if (!updated) return notFound(res);
      const row = await one<Record<string, any>>(`${NOTE_SELECT} WHERE n.id = $1`, [req.params.id]);
      sendData(res, noteJson(row as Record<string, any>));
    }),
  );

  router.delete(
    '/notes/:id',
    requireWrite('notes'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM notes WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Examens ---
  const EXAMEN_SELECT = `SELECT ex.*, to_char(ex.date, 'YYYY-MM-DD') AS date,
      c.nom AS classe_nom, m.nom AS matiere_nom,
      CASE WHEN ex.enseignant_id IS NULL THEN NULL ELSE TRIM(COALESCE(e.prenom, '') || ' ' || COALESCE(e.nom, '')) END AS enseignant_nom
    FROM examens ex
    LEFT JOIN classes c ON c.id = ex.classe_id
    LEFT JOIN matieres m ON m.id = ex.matiere_id
    LEFT JOIN staff_users e ON e.id = ex.enseignant_id`;

  function examenJson(row: Record<string, any>) {
    return {
      id: row.id,
      classe_id: row.classe_id,
      classe_nom: row.classe_nom ?? null,
      matiere_id: row.matiere_id,
      matiere_nom: row.matiere_nom ?? null,
      enseignant_id: row.enseignant_id,
      enseignant_nom: row.enseignant_nom ?? null,
      titre: row.titre,
      description: row.description,
      date: row.date ?? null,
      heure_debut: row.heure_debut,
      duree_minutes: row.duree_minutes,
      salle: row.salle,
      created_at: isoTimestamp(row.created_at),
      updated_at: isoTimestamp(row.updated_at),
    };
  }

  router.get(
    '/examens',
    apiRoute(async (req, res) => {
      const classeId = queryStr(req, 'classe_id');
      const matiereId = queryStr(req, 'matiere_id');
      const rows = await query<Record<string, any>>(
        `${EXAMEN_SELECT}
         WHERE ($1::text IS NULL OR ex.classe_id = $1)
           AND ($2::text IS NULL OR ex.matiere_id = $2)
         ORDER BY ex.date ASC NULLS LAST, ex.id`,
        [classeId ?? null, matiereId ?? null],
      );
      sendList(res, req, rows.rows.map(examenJson));
    }),
  );

  router.get(
    '/examens/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${EXAMEN_SELECT} WHERE ex.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      sendData(res, examenJson(row));
    }),
  );

  router.post(
    '/examens',
    requireWrite('examens'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const classeId = textOrNull(b.classe_id);
      const matiereId = textOrNull(b.matiere_id);
      const titre = textOrNull(b.titre);
      if (!classeId || !matiereId || !titre) return badRequest(res, 'classe_id, matiere_id et titre sont requis');
      let date: string | null = null;
      if (b.date) {
        date = parseLooseDate(b.date);
        if (!date) return badRequest(res, 'Date invalide');
      }
      const staff = staffFromRes(res);
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      await query(
        `INSERT INTO examens (id, classe_id, matiere_id, enseignant_id, titre, description, date, heure_debut, duree_minutes, salle)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          id,
          classeId,
          matiereId,
          textOrNull(b.enseignant_id) ?? (staff.role === 'enseignant' ? staff.id : null),
          titre,
          textOrNull(b.description),
          date,
          textOrNull(b.heure_debut),
          b.duree_minutes === undefined || b.duree_minutes === null ? null : intValue(b.duree_minutes, 0),
          textOrNull(b.salle),
        ],
      );
      const row = await one<Record<string, any>>(`${EXAMEN_SELECT} WHERE ex.id = $1`, [id]);
      sendData(res, examenJson(row as Record<string, any>), 201);
    }),
  );

  router.patch(
    '/examens/:id',
    requireWrite('examens'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM examens WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['classe_id', 'matiere_id', 'enseignant_id', 'titre', 'description', 'heure_debut', 'salle'] as const) {
        if (has(b, key)) fields[key] = textOrNull(b[key]);
      }
      if (fields.titre === null) return badRequest(res, 'Le titre est requis');
      if (has(b, 'date')) {
        const parsed = b.date ? parseLooseDate(b.date) : null;
        if (b.date && !parsed) return badRequest(res, 'Date invalide');
        fields.date = parsed;
      }
      if (has(b, 'duree_minutes')) {
        fields.duree_minutes = b.duree_minutes === null || b.duree_minutes === '' ? null : intValue(b.duree_minutes, 0);
      }
      const updated = await updateRow('examens', String(req.params.id), fields);
      if (!updated) return notFound(res);
      const row = await one<Record<string, any>>(`${EXAMEN_SELECT} WHERE ex.id = $1`, [req.params.id]);
      sendData(res, examenJson(row as Record<string, any>));
    }),
  );

  router.delete(
    '/examens/:id',
    requireWrite('examens'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM examens WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Absences ---
  async function serializeAbsences(rows: Array<Record<string, any>>) {
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id as string);
    const seances = await query<Record<string, any>>(
      `SELECT a.id AS absence_id, a.*, m.nom AS matiere_nom,
              CASE WHEN a.enseignant_id IS NULL THEN NULL ELSE TRIM(COALESCE(e.prenom, '') || ' ' || COALESCE(e.nom, '')) END AS enseignant_nom
       FROM absence_seances a
       LEFT JOIN matieres m ON m.id = a.matiere_id
       LEFT JOIN staff_users e ON e.id = a.enseignant_id
       WHERE a.absence_id = ANY($1::text[]) ORDER BY a.ordre, a.id`,
      [ids],
    );
    const byAbsence = new Map<string, Array<Record<string, unknown>>>();
    for (const s of seances.rows) {
      const list = byAbsence.get(s.absence_id as string) ?? [];
      list.push({
        id: s.id,
        matiere_id: s.matiere_id,
        matiere_nom: s.matiere_nom ?? null,
        enseignant_id: s.enseignant_id,
        enseignant_nom: s.enseignant_nom ?? null,
        heure_debut: s.heure_debut,
        heure_fin: s.heure_fin,
      });
      byAbsence.set(s.absence_id as string, list);
    }
    const mediaIds = rows.map((r) => r.justification_media_id as string | null).filter(Boolean) as string[];
    const mediaMap = new Map<string, MediaRow>();
    if (mediaIds.length) {
      const mediaRows = await query<MediaRow>('SELECT * FROM medias WHERE id = ANY($1::text[])', [mediaIds]);
      for (const m of mediaRows.rows) mediaMap.set(m.id, m);
    }
    return rows.map((r) => ({
      id: r.id,
      eleve_id: r.student_id,
      eleve_nom: `${r.eleve_prenom ?? ''} ${r.eleve_nom ?? ''}`.trim(),
      date: r.date,
      type: r.type,
      justifie: Boolean(r.justifie),
      justification_motif: r.justification_motif,
      justification_media_id: r.justification_media_id,
      justification_url:
        r.justification_media_id && mediaMap.get(r.justification_media_id)
          ? signedMediaUrl(mediaMap.get(r.justification_media_id) as MediaRow)
          : null,
      seances: byAbsence.get(r.id as string) ?? [],
      created_at: isoTimestamp(r.created_at),
      updated_at: isoTimestamp(r.updated_at),
    }));
  }

  const ABSENCE_SELECT = `SELECT a.*, to_char(a.date, 'YYYY-MM-DD') AS date,
      s.prenom AS eleve_prenom, s.nom AS eleve_nom
    FROM absences a LEFT JOIN students s ON s.id = a.student_id`;

  async function replaceSeances(
    client: import('pg').PoolClient,
    absenceId: string,
    seances: Array<Record<string, unknown>>,
  ) {
    await client.query('DELETE FROM absence_seances WHERE absence_id = $1', [absenceId]);
    for (const [index, s] of seances.entries()) {
      await client.query(
        `INSERT INTO absence_seances (id, absence_id, matiere_id, enseignant_id, heure_debut, heure_fin, ordre)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          crypto.randomUUID(),
          absenceId,
          textOrNull(s.matiere_id),
          textOrNull(s.enseignant_id),
          textOrNull(s.heure_debut),
          textOrNull(s.heure_fin),
          index,
        ],
      );
    }
  }

  router.get(
    '/absences',
    apiRoute(async (req, res) => {
      const eleveId = queryStr(req, 'eleve_id');
      const date = queryStr(req, 'date');
      const type = queryStr(req, 'type');
      const rows = await query<Record<string, any>>(
        `${ABSENCE_SELECT}
         WHERE ($1::text IS NULL OR a.student_id = $1)
           AND ($2::date IS NULL OR a.date = $2::date)
           AND ($3::text IS NULL OR a.type = $3)
         ORDER BY a.date DESC, a.id`,
        [eleveId ?? null, date ?? null, type ?? null],
      );
      const data = await serializeAbsences(rows.rows);
      sendList(res, req, data);
    }),
  );

  router.get(
    '/absences/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${ABSENCE_SELECT} WHERE a.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      const data = await serializeAbsences([row]);
      sendData(res, data[0]);
    }),
  );

  router.post(
    '/absences',
    requireWrite('absences'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const eleveId = textOrNull(b.eleve_id ?? b.student_id);
      const date = parseLooseDate(b.date);
      if (!eleveId || !date) return badRequest(res, 'eleve_id et date sont requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const type = textOrNull(b.type) ?? 'absence';
      if (!['absence', 'retard'].includes(type)) return badRequest(res, 'type doit être absence ou retard');
      const seances = Array.isArray(b.seances) ? (b.seances as Array<Record<string, unknown>>) : [];
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO absences (id, student_id, date, type, justifie, justification_motif, justification_media_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [
            id,
            eleveId,
            date,
            type,
            boolValue(b.justifie, false),
            textOrNull(b.justification_motif),
            textOrNull(b.justification_media_id),
          ],
        );
        await replaceSeances(client, id, seances);
      });
      const row = await one<Record<string, any>>(`${ABSENCE_SELECT} WHERE a.id = $1`, [id]);
      const data = await serializeAbsences([row as Record<string, any>]);
      sendData(res, data[0], 201);
    }),
  );

  router.patch(
    '/absences/:id',
    requireWrite('absences'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM absences WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      if (has(b, 'eleve_id')) fields.student_id = textOrNull(b.eleve_id);
      if (has(b, 'date')) {
        const parsed = parseLooseDate(b.date);
        if (!parsed) return badRequest(res, 'Date invalide');
        fields.date = parsed;
      }
      if (has(b, 'type')) {
        const type = textOrNull(b.type);
        if (!type || !['absence', 'retard'].includes(type)) return badRequest(res, 'type doit être absence ou retard');
        fields.type = type;
      }
      if (has(b, 'justifie')) fields.justifie = boolValue(b.justifie, false);
      for (const key of ['justification_motif', 'justification_media_id'] as const) {
        if (has(b, key)) fields[key] = textOrNull(b[key]);
      }
      const seances = Array.isArray(b.seances) ? (b.seances as Array<Record<string, unknown>>) : null;
      await withTransaction(async (client) => {
        if (Object.keys(fields).length > 0) {
          const keys = Object.keys(fields);
          const sets = keys.map((k, i) => `${k} = $${i + 2}`);
          sets.push('updated_at = now()');
          await client.query(`UPDATE absences SET ${sets.join(', ')} WHERE id = $1`, [
            req.params.id,
            ...keys.map((k) => fields[k]),
          ]);
        }
        if (seances) await replaceSeances(client, String(req.params.id), seances);
      });
      const row = await one<Record<string, any>>(`${ABSENCE_SELECT} WHERE a.id = $1`, [req.params.id]);
      const data = await serializeAbsences([row as Record<string, any>]);
      sendData(res, data[0]);
    }),
  );

  router.delete(
    '/absences/:id',
    requireWrite('absences'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM absences WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Discipline ---
  const DISCIPLINE_SELECT = `SELECT d.*, s.prenom AS eleve_prenom, s.nom AS eleve_nom
    FROM discipline_entrees d LEFT JOIN students s ON s.id = d.student_id`;

  function disciplineJson(row: Record<string, any>) {
    return {
      id: row.id,
      eleve_id: row.student_id,
      eleve_nom: `${row.eleve_prenom ?? ''} ${row.eleve_nom ?? ''}`.trim(),
      label: row.label,
      description: row.description,
      score: row.score,
      icone: row.icone,
      color: row.color,
      compensation: row.compensation,
      discipline_nbr: Number(row.discipline_nbr ?? 0),
      real_score: Number(row.real_score ?? 0),
      title: row.title,
      label_score_discipline: row.label_score_discipline,
      details_dis: row.details_dis ?? [],
      details_comp: row.details_comp ?? [],
      ordre: row.ordre,
      created_at: isoTimestamp(row.created_at),
      updated_at: isoTimestamp(row.updated_at),
    };
  }

  router.get(
    '/discipline',
    apiRoute(async (req, res) => {
      const eleveId = queryStr(req, 'eleve_id');
      const rows = await query<Record<string, any>>(
        `${DISCIPLINE_SELECT}
         WHERE ($1::text IS NULL OR d.student_id = $1)
         ORDER BY d.ordre, d.id`,
        [eleveId ?? null],
      );
      sendList(res, req, rows.rows.map(disciplineJson));
    }),
  );

  router.get(
    '/discipline/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${DISCIPLINE_SELECT} WHERE d.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      sendData(res, disciplineJson(row));
    }),
  );

  router.post(
    '/discipline',
    requireWrite('discipline'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const eleveId = textOrNull(b.eleve_id ?? b.student_id);
      if (!eleveId) return badRequest(res, 'eleve_id est requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      await query(
        `INSERT INTO discipline_entrees (id, student_id, label, description, score, icone, color, compensation,
           discipline_nbr, real_score, title, label_score_discipline, details_dis, details_comp, ordre)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb,$15)`,
        [
          id,
          eleveId,
          textOrNull(b.label) ?? 'Discipline',
          String(b.description ?? ''),
          textOrNull(b.score),
          textOrNull(b.icone),
          textOrNull(b.color),
          textOrNull(b.compensation),
          intValue(b.discipline_nbr, 0),
          intValue(b.real_score, 0),
          textOrNull(b.title) ?? textOrNull(b.label) ?? 'Discipline',
          textOrNull(b.label_score_discipline) ?? 'Score de discipline',
          JSON.stringify(Array.isArray(b.details_dis) ? b.details_dis : []),
          JSON.stringify(Array.isArray(b.details_comp) ? b.details_comp : []),
          intValue(b.ordre, 0),
        ],
      );
      const row = await one<Record<string, any>>(`${DISCIPLINE_SELECT} WHERE d.id = $1`, [id]);
      sendData(res, disciplineJson(row as Record<string, any>), 201);
    }),
  );

  router.patch(
    '/discipline/:id',
    requireWrite('discipline'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM discipline_entrees WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const [apiName, column] of [
        ['eleve_id', 'student_id'],
        ['label', 'label'],
        ['description', 'description'],
        ['score', 'score'],
        ['icone', 'icone'],
        ['color', 'color'],
        ['compensation', 'compensation'],
        ['title', 'title'],
        ['label_score_discipline', 'label_score_discipline'],
      ] as const) {
        if (has(b, apiName)) fields[column] = column === 'description' ? String(b[apiName] ?? '') : textOrNull(b[apiName]);
      }
      for (const [apiName, column] of [
        ['discipline_nbr', 'discipline_nbr'],
        ['real_score', 'real_score'],
        ['ordre', 'ordre'],
      ] as const) {
        if (has(b, apiName)) fields[column] = intValue(b[apiName], 0);
      }
      for (const key of ['details_dis', 'details_comp'] as const) {
        if (has(b, key)) fields[key] = JSON.stringify(Array.isArray(b[key]) ? b[key] : []);
      }
      const updated = await updateRow('discipline_entrees', String(req.params.id), fields);
      if (!updated) return notFound(res);
      const row = await one<Record<string, any>>(`${DISCIPLINE_SELECT} WHERE d.id = $1`, [req.params.id]);
      sendData(res, disciplineJson(row as Record<string, any>));
    }),
  );

  router.delete(
    '/discipline/:id',
    requireWrite('discipline'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM discipline_entrees WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  return router;
}
