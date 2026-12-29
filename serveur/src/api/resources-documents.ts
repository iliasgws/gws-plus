import crypto from 'node:crypto';
import { Router } from 'express';
import { one, query, withTransaction } from '../db.js';
import { parseLooseDate } from '../dates.js';
import { signedMediaUrl, type MediaRow } from '../media.js';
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
  staffFromRes,
  stringArray,
  textOrNull,
  updateRow,
} from './helpers.js';

function isoTimestamp(value: unknown): string | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

async function mediaMap(ids: Array<string | null | undefined>): Promise<Map<string, MediaRow>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const map = new Map<string, MediaRow>();
  if (unique.length === 0) return map;
  const rows = await query<MediaRow>('SELECT * FROM medias WHERE id = ANY($1::text[])', [unique]);
  for (const m of rows.rows) map.set(m.id, m);
  return map;
}

export function buildDocumentsResourcesRouter(): Router {
  const router = Router();

  // --- Documents (fichiers pédagogiques) ---
  const DOCUMENT_SELECT = `SELECT d.*, to_char(d.created_at, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS created_iso,
      m.nom AS matiere_nom, c.nom AS classe_nom,
      md.original_name AS media_name, md.mime_type AS media_mime, md.size_bytes AS media_size,
      md.storage_key AS media_storage_key, md.id AS media_row_id
    FROM documents d
    LEFT JOIN matieres m ON m.id = d.matiere_id
    LEFT JOIN classes c ON c.id = d.classe_id
    LEFT JOIN medias md ON md.id = d.media_id`;

  function documentJson(row: Record<string, any>) {
    return {
      id: row.id,
      titre: row.titre,
      description: row.description,
      matiere_id: row.matiere_id,
      matiere_nom: row.matiere_nom ?? null,
      classe_id: row.classe_id,
      classe_nom: row.classe_nom ?? null,
      media_id: row.media_id,
      filename: row.media_name ?? null,
      mime_type: row.media_mime ?? null,
      taille: row.media_size === undefined || row.media_size === null ? null : Number(row.media_size),
      url: row.media_storage_key ? signedMediaUrl({ storage_key: row.media_storage_key }) : null,
      content_url: mediaContentUrl(row.media_id),
      visible: Boolean(row.visible),
      created_at: isoTimestamp(row.created_at),
      updated_at: isoTimestamp(row.updated_at),
    };
  }

  router.get(
    '/documents',
    apiRoute(async (req, res) => {
      const matiereId = queryStr(req, 'matiere_id');
      const classeId = queryStr(req, 'classe_id');
      const rows = await query<Record<string, any>>(
        `${DOCUMENT_SELECT}
         WHERE ($1::text IS NULL OR d.matiere_id = $1)
           AND ($2::text IS NULL OR d.classe_id = $2)
         ORDER BY d.created_at DESC, d.id DESC`,
        [matiereId ?? null, classeId ?? null],
      );
      sendList(res, req, rows.rows.map(documentJson));
    }),
  );

  router.get(
    '/documents/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${DOCUMENT_SELECT} WHERE d.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      sendData(res, documentJson(row));
    }),
  );

  router.post(
    '/documents',
    requireWrite('documents'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const titre = textOrNull(b.titre);
      const mediaId = textOrNull(b.media_id);
      if (!titre || !mediaId) return badRequest(res, 'titre et media_id sont requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      await query(
        `INSERT INTO documents (id, titre, description, matiere_id, classe_id, media_id, visible)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [
          id,
          titre,
          String(b.description ?? ''),
          textOrNull(b.matiere_id),
          textOrNull(b.classe_id),
          mediaId,
          boolValue(b.visible, true),
        ],
      );
      const row = await one<Record<string, any>>(`${DOCUMENT_SELECT} WHERE d.id = $1`, [id]);
      sendData(res, documentJson(row as Record<string, any>), 201);
    }),
  );

  router.patch(
    '/documents/:id',
    requireWrite('documents'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM documents WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['titre', 'description', 'matiere_id', 'classe_id', 'media_id'] as const) {
        if (has(b, key)) fields[key] = key === 'description' ? String(b[key] ?? '') : textOrNull(b[key]);
      }
      if (fields.titre === null) return badRequest(res, 'Le titre est requis');
      if (fields.media_id === null) return badRequest(res, 'Le média est requis');
      if (has(b, 'visible')) fields.visible = boolValue(b.visible, true);
      const updated = await updateRow('documents', String(req.params.id), fields);
      if (!updated) return notFound(res);
      const row = await one<Record<string, any>>(`${DOCUMENT_SELECT} WHERE d.id = $1`, [req.params.id]);
      sendData(res, documentJson(row as Record<string, any>));
    }),
  );

  router.delete(
    '/documents/:id',
    requireWrite('documents'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM documents WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Bibliothèque ---
  async function serializeRessources(rows: Array<Record<string, any>>) {
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id as string);
    const files = await query<Record<string, any>>(
      `SELECT bf.ressource_id, bf.filename, bf.ordre, m.*
       FROM bibliotheque_fichiers bf JOIN medias m ON m.id = bf.media_id
       WHERE bf.ressource_id = ANY($1::text[]) ORDER BY bf.ordre, m.id`,
      [ids],
    );
    const images = await mediaMap(rows.map((r) => r.image_media_id as string | null));
    const filesByRes = new Map<string, Array<Record<string, unknown>>>();
    for (const f of files.rows) {
      const list = filesByRes.get(f.ressource_id as string) ?? [];
      list.push({
        media_id: f.id,
        filename: f.filename ?? f.original_name,
        url: signedMediaUrl({ storage_key: f.storage_key }),
        mime_type: f.mime_type,
        size_bytes: Number(f.size_bytes),
        ordre: f.ordre,
      });
      filesByRes.set(f.ressource_id as string, list);
    }
    return rows.map((r) => ({
      id: r.id,
      matiere_id: r.matiere_id,
      matiere_nom: r.matiere_nom ?? null,
      titre: r.titre,
      categorie: r.categorie,
      description: r.description,
      date_publication: r.date_publication ?? null,
      auteur_id: r.auteur_id,
      auteur_nom: `${r.auteur_prenom ?? ''} ${r.auteur_nom ?? ''}`.trim() || null,
      couleur: r.couleur,
      image_media_id: r.image_media_id,
      image_url:
        r.image_media_id && images.get(r.image_media_id)
          ? signedMediaUrl(images.get(r.image_media_id) as MediaRow)
          : null,
      visible: Boolean(r.visible),
      ordre: r.ordre,
      fichiers: filesByRes.get(r.id as string) ?? [],
      created_at: isoTimestamp(r.created_at),
      updated_at: isoTimestamp(r.updated_at),
    }));
  }

  const BIBLIO_SELECT = `SELECT r.*, to_char(r.date_publication, 'YYYY-MM-DD') AS date_publication_text,
      m.nom AS matiere_nom, s.prenom AS auteur_prenom, s.nom AS auteur_nom
    FROM bibliotheque_ressources r
    LEFT JOIN matieres m ON m.id = r.matiere_id
    LEFT JOIN staff_users s ON s.id = r.auteur_id`;

  async function replaceFichiers(
    client: import('pg').PoolClient,
    ressourceId: string,
    fichiers: Array<Record<string, unknown>>,
  ) {
    await client.query('DELETE FROM bibliotheque_fichiers WHERE ressource_id = $1', [ressourceId]);
    const seen = new Set<string>();
    for (const [index, f] of fichiers.entries()) {
      const mediaId = textOrNull(f.media_id);
      if (!mediaId || seen.has(mediaId)) continue;
      seen.add(mediaId);
      const media = await client.query<MediaRow>('SELECT * FROM medias WHERE id = $1', [mediaId]);
      if (media.rowCount === 0) continue;
      await client.query(
        `INSERT INTO bibliotheque_fichiers (ressource_id, media_id, filename, ordre)
         VALUES ($1,$2,$3,$4)`,
        [ressourceId, mediaId, textOrNull(f.filename) ?? media.rows[0].original_name, index],
      );
    }
  }

  function fichiersFromBody(b: Record<string, unknown>): Array<Record<string, unknown>> | null {
    if (Array.isArray(b.fichiers)) return b.fichiers as Array<Record<string, unknown>>;
    const ids = stringArray(b.media_ids);
    if (ids) return ids.map((media_id) => ({ media_id }));
    return null;
  }

  router.get(
    '/bibliotheque',
    apiRoute(async (req, res) => {
      const matiereId = queryStr(req, 'matiere_id');
      const rows = await query<Record<string, any>>(
        `${BIBLIO_SELECT}
         WHERE ($1::text IS NULL OR r.matiere_id = $1)
         ORDER BY r.ordre, r.date_publication DESC NULLS LAST, r.id`,
        [matiereId ?? null],
      );
      const mapped = rows.rows.map((r) => ({ ...r, date_publication: r.date_publication_text }));
      sendList(res, req, await serializeRessources(mapped));
    }),
  );

  router.get(
    '/bibliotheque/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${BIBLIO_SELECT} WHERE r.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      const mapped = { ...row, date_publication: row.date_publication_text };
      sendData(res, (await serializeRessources([mapped]))[0]);
    }),
  );

  router.post(
    '/bibliotheque',
    requireWrite('bibliotheque'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const titre = textOrNull(b.titre);
      const matiereId = textOrNull(b.matiere_id);
      if (!titre || !matiereId) return badRequest(res, 'titre et matiere_id sont requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const staff = staffFromRes(res);
      let datePublication: string | null = null;
      if (b.date_publication) {
        datePublication = parseLooseDate(b.date_publication);
        if (!datePublication) return badRequest(res, 'Date de publication invalide');
      }
      const fichiers = fichiersFromBody(b) ?? [];
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO bibliotheque_ressources (id, matiere_id, titre, categorie, description, date_publication,
             auteur_id, couleur, image_media_id, visible, ordre)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [
            id,
            matiereId,
            titre,
            textOrNull(b.categorie) ?? 'Ressource',
            String(b.description ?? ''),
            datePublication,
            textOrNull(b.auteur_id) ?? staff.id,
            textOrNull(b.couleur),
            textOrNull(b.image_media_id),
            boolValue(b.visible, true),
            intValue(b.ordre, 0),
          ],
        );
        await replaceFichiers(client, id, fichiers);
      });
      const row = await one<Record<string, any>>(`${BIBLIO_SELECT} WHERE r.id = $1`, [id]);
      const mapped = { ...row, date_publication: row?.date_publication_text };
      sendData(res, (await serializeRessources([mapped]))[0], 201);
    }),
  );

  router.patch(
    '/bibliotheque/:id',
    requireWrite('bibliotheque'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM bibliotheque_ressources WHERE id = $1', [
        req.params.id,
      ]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['matiere_id', 'titre', 'categorie', 'description', 'auteur_id', 'couleur', 'image_media_id'] as const) {
        if (has(b, key)) fields[key] = key === 'description' ? String(b[key] ?? '') : textOrNull(b[key]);
      }
      if (fields.titre === null) return badRequest(res, 'Le titre est requis');
      if (fields.matiere_id === null) return badRequest(res, 'La matière est requise');
      if (has(b, 'date_publication')) {
        const parsed = b.date_publication ? parseLooseDate(b.date_publication) : null;
        if (b.date_publication && !parsed) return badRequest(res, 'Date de publication invalide');
        fields.date_publication = parsed;
      }
      if (has(b, 'visible')) fields.visible = boolValue(b.visible, true);
      if (has(b, 'ordre')) fields.ordre = intValue(b.ordre, 0);
      const fichiers = fichiersFromBody(b);
      await withTransaction(async (client) => {
        if (Object.keys(fields).length > 0) {
          const keys = Object.keys(fields);
          const sets = keys.map((k, i) => `${k} = $${i + 2}`);
          sets.push('updated_at = now()');
          await client.query(`UPDATE bibliotheque_ressources SET ${sets.join(', ')} WHERE id = $1`, [
            req.params.id,
            ...keys.map((k) => fields[k]),
          ]);
        }
        if (fichiers !== null) await replaceFichiers(client, String(req.params.id), fichiers);
      });
      const row = await one<Record<string, any>>(`${BIBLIO_SELECT} WHERE r.id = $1`, [req.params.id]);
      const mapped = { ...row, date_publication: row?.date_publication_text };
      sendData(res, (await serializeRessources([mapped]))[0]);
    }),
  );

  router.delete(
    '/bibliotheque/:id',
    requireWrite('bibliotheque'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM bibliotheque_ressources WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Quiz ---
  async function serializeQuizzes(rows: Array<Record<string, any>>) {
    if (rows.length === 0) return [];
    const ids = rows.map((r) => r.id as string);
    const questions = await query<Record<string, any>>(
      'SELECT * FROM quiz_questions WHERE quiz_id = ANY($1::text[]) ORDER BY ordre, id',
      [ids],
    );
    const qIds = questions.rows.map((q) => q.id as string);
    const reponses = qIds.length
      ? await query<Record<string, any>>(
          'SELECT * FROM quiz_reponses WHERE question_id = ANY($1::text[]) ORDER BY ordre, id',
          [qIds],
        )
      : { rows: [] as Record<string, any>[] };
    const images = await mediaMap([
      ...rows.map((r) => r.image_media_id as string | null),
      ...questions.rows.map((q) => q.image_media_id as string | null),
    ]);
    const repByQuestion = new Map<string, Array<Record<string, unknown>>>();
    for (const r of reponses.rows) {
      const list = repByQuestion.get(r.question_id as string) ?? [];
      list.push({ id: r.id, ordre: r.ordre, reponse: r.reponse, correct: Boolean(r.correct) });
      repByQuestion.set(r.question_id as string, list);
    }
    const qByQuiz = new Map<string, Array<Record<string, unknown>>>();
    for (const q of questions.rows) {
      const list = qByQuiz.get(q.quiz_id as string) ?? [];
      list.push({
        id: q.id,
        ordre: q.ordre,
        question: q.question,
        alias: q.alias,
        image_media_id: q.image_media_id,
        image_url: q.image_media_id && images.get(q.image_media_id) ? signedMediaUrl(images.get(q.image_media_id) as MediaRow) : null,
        temps_reponse: q.temps_reponse,
        bonne_reponse: q.bonne_reponse,
        reponses: repByQuestion.get(q.id as string) ?? [],
      });
      qByQuiz.set(q.quiz_id as string, list);
    }
    return rows.map((r) => ({
      id: r.id,
      label: r.label,
      presentation: r.presentation,
      matiere_id: r.matiere_id,
      matiere_nom: r.matiere_nom ?? null,
      niveau: r.niveau,
      couleur: r.couleur,
      image_media_id: r.image_media_id,
      image_url:
        r.image_media_id && images.get(r.image_media_id)
          ? signedMediaUrl(images.get(r.image_media_id) as MediaRow)
          : null,
      minutes: r.minutes,
      can_play: Boolean(r.can_play),
      can_replay: Boolean(r.can_replay),
      visible: Boolean(r.visible),
      questions: qByQuiz.get(r.id as string) ?? [],
      created_at: isoTimestamp(r.created_at),
      updated_at: isoTimestamp(r.updated_at),
    }));
  }

  const QUIZ_SELECT = `SELECT q.*, m.nom AS matiere_nom
    FROM quiz q LEFT JOIN matieres m ON m.id = q.matiere_id`;

  async function replaceQuestions(
    client: import('pg').PoolClient,
    quizId: string,
    questions: Array<Record<string, unknown>>,
  ) {
    await client.query('DELETE FROM quiz_questions WHERE quiz_id = $1', [quizId]);
    for (const [qIndex, q] of questions.entries()) {
      const questionText = textOrNull(q.question);
      const bonneReponse = textOrNull(q.bonne_reponse);
      if (!questionText || !bonneReponse) {
        throw Object.assign(new Error('Question ou bonne_reponse manquante'), { code: '23514', detail: 'question et bonne_reponse requises' });
      }
      const questionId = textOrNull(q.id) ?? crypto.randomUUID();
      await client.query(
        `INSERT INTO quiz_questions (id, quiz_id, ordre, question, alias, image_media_id, temps_reponse, bonne_reponse)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [
          questionId,
          quizId,
          qIndex,
          questionText,
          String(q.alias ?? ''),
          textOrNull(q.image_media_id),
          intValue(q.temps_reponse, 60),
          bonneReponse,
        ],
      );
      const choices = Array.isArray(q.reponses) ? (q.reponses as Array<Record<string, unknown>>) : [];
      for (const [rIndex, choice] of choices.entries()) {
        const reponse = textOrNull(choice.reponse);
        if (!reponse) continue;
        await client.query(
          `INSERT INTO quiz_reponses (id, question_id, ordre, reponse, correct)
           VALUES ($1,$2,$3,$4,$5)`,
          [crypto.randomUUID(), questionId, rIndex, reponse, boolValue(choice.correct, reponse === bonneReponse)],
        );
      }
    }
  }

  router.get(
    '/quiz',
    apiRoute(async (req, res) => {
      const matiereId = queryStr(req, 'matiere_id');
      const rows = await query<Record<string, any>>(
        `${QUIZ_SELECT} WHERE ($1::text IS NULL OR q.matiere_id = $1) ORDER BY q.created_at DESC, q.id`,
        [matiereId ?? null],
      );
      sendList(res, req, await serializeQuizzes(rows.rows));
    }),
  );

  router.get(
    '/quiz/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${QUIZ_SELECT} WHERE q.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      sendData(res, (await serializeQuizzes([row]))[0]);
    }),
  );

  router.post(
    '/quiz',
    requireWrite('quiz'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const label = textOrNull(b.label);
      if (!label) return badRequest(res, 'Le libellé est requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const questions = Array.isArray(b.questions) ? (b.questions as Array<Record<string, unknown>>) : [];
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO quiz (id, label, presentation, matiere_id, niveau, couleur, image_media_id, minutes,
             can_play, can_replay, visible)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [
            id,
            label,
            textOrNull(b.presentation),
            textOrNull(b.matiere_id),
            textOrNull(b.niveau),
            textOrNull(b.couleur),
            textOrNull(b.image_media_id),
            textOrNull(b.minutes) ?? '05:00',
            boolValue(b.can_play, true),
            boolValue(b.can_replay, true),
            boolValue(b.visible, true),
          ],
        );
        if (questions.length > 0) await replaceQuestions(client, id, questions);
      });
      const row = await one<Record<string, any>>(`${QUIZ_SELECT} WHERE q.id = $1`, [id]);
      sendData(res, (await serializeQuizzes([row as Record<string, any>]))[0], 201);
    }),
  );

  router.patch(
    '/quiz/:id',
    requireWrite('quiz'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM quiz WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['label', 'presentation', 'matiere_id', 'niveau', 'couleur', 'image_media_id', 'minutes'] as const) {
        if (has(b, key)) fields[key] = textOrNull(b[key]);
      }
      if (fields.label === null) return badRequest(res, 'Le libellé est requis');
      for (const key of ['can_play', 'can_replay', 'visible'] as const) {
        if (has(b, key)) fields[key] = boolValue(b[key], true);
      }
      const questions = Array.isArray(b.questions) ? (b.questions as Array<Record<string, unknown>>) : null;
      await withTransaction(async (client) => {
        if (Object.keys(fields).length > 0) {
          const keys = Object.keys(fields);
          const sets = keys.map((k, i) => `${k} = $${i + 2}`);
          sets.push('updated_at = now()');
          await client.query(`UPDATE quiz SET ${sets.join(', ')} WHERE id = $1`, [
            req.params.id,
            ...keys.map((k) => fields[k]),
          ]);
        }
        if (questions !== null) await replaceQuestions(client, String(req.params.id), questions);
      });
      const row = await one<Record<string, any>>(`${QUIZ_SELECT} WHERE q.id = $1`, [req.params.id]);
      sendData(res, (await serializeQuizzes([row as Record<string, any>]))[0]);
    }),
  );

  router.delete(
    '/quiz/:id',
    requireWrite('quiz'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM quiz WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  router.get(
    '/quiz/:id/tentatives',
    apiRoute(async (req, res) => {
      const quiz = await one<Record<string, any>>('SELECT id FROM quiz WHERE id = $1', [req.params.id]);
      if (!quiz) return notFound(res);
      const rows = await query<Record<string, any>>(
        `SELECT t.*, s.prenom AS eleve_prenom, s.nom AS eleve_nom
         FROM quiz_tentatives t LEFT JOIN students s ON s.id = t.student_id
         WHERE t.quiz_id = $1 ORDER BY t.created_at DESC, t.id`,
        [req.params.id],
      );
      sendList(
        res,
        req,
        rows.rows.map((r) => ({
          id: r.id,
          quiz_id: r.quiz_id,
          eleve_id: r.student_id,
          eleve_nom: `${r.eleve_prenom ?? ''} ${r.eleve_nom ?? ''}`.trim(),
          score: r.score,
          total: r.total,
          percent: r.percent,
          time_seconds: r.time_seconds,
          answers: r.answers ?? [],
          created_at: isoTimestamp(r.created_at),
        })),
      );
    }),
  );

  return router;
}
