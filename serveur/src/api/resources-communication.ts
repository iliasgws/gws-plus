import crypto from 'node:crypto';
import { Router } from 'express';
import { many, one, query, withTransaction } from '../db.js';
import { signedMediaUrl, type MediaRow } from '../media.js';
import {
  apiRoute,
  badRequest,
  body,
  boolValue,
  has,
  intValue,
  notFound,
  queryStr,
  requireRole,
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

function parseTimestamp(value: unknown, fallback: Date | null): Date | null {
  if (value === null || value === undefined || value === '') return fallback;
  if (value instanceof Date) return value;
  const d = new Date(String(value));
  return Number.isNaN(d.getTime()) ? fallback : d;
}

async function mediaMap(ids: Array<string | null | undefined>): Promise<Map<string, MediaRow>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const map = new Map<string, MediaRow>();
  if (unique.length === 0) return map;
  const rows = await query<MediaRow>('SELECT * FROM medias WHERE id = ANY($1::text[])', [unique]);
  for (const m of rows.rows) map.set(m.id, m);
  return map;
}

export function buildCommunicationResourcesRouter(): Router {
  const router = Router();

  // --- Actualités ---
  async function loadActualiteRelations(postIds: string[]) {
    if (postIds.length === 0) {
      return {
        files: new Map<string, Array<Record<string, unknown>>>(),
        images: new Map<string, Array<Record<string, unknown>>>(),
      };
    }
    const [fileRows, imageRows] = await Promise.all([
      query<Record<string, any>>(
        `SELECT am.actualite_id, am.label, am.ordre, m.*
         FROM actualite_medias am JOIN medias m ON m.id = am.media_id
         WHERE am.actualite_id = ANY($1::text[]) ORDER BY am.ordre, m.id`,
        [postIds],
      ),
      query<Record<string, any>>(
        `SELECT ai.actualite_id, ai.ordre, m.*
         FROM actualite_images ai JOIN medias m ON m.id = ai.media_id
         WHERE ai.actualite_id = ANY($1::text[]) ORDER BY ai.ordre, m.id`,
        [postIds],
      ),
    ]);
    const files = new Map<string, Array<Record<string, unknown>>>();
    for (const r of fileRows.rows) {
      const list = files.get(r.actualite_id as string) ?? [];
      list.push({
        media_id: r.id,
        filename: r.original_name,
        label: r.label,
        ordre: r.ordre,
        url: signedMediaUrl({ storage_key: r.storage_key }),
        mime_type: r.mime_type,
        size_bytes: Number(r.size_bytes),
      });
      files.set(r.actualite_id as string, list);
    }
    const images = new Map<string, Array<Record<string, unknown>>>();
    for (const r of imageRows.rows) {
      const list = images.get(r.actualite_id as string) ?? [];
      list.push({
        media_id: r.id,
        filename: r.original_name,
        ordre: r.ordre,
        url: signedMediaUrl({ storage_key: r.storage_key }),
      });
      images.set(r.actualite_id as string, list);
    }
    return { files, images };
  }

  function actualiteJson(
    row: Record<string, any>,
    fichiers: Array<Record<string, unknown>>,
    images: Array<Record<string, unknown>>,
    coverUrl: string | null,
  ) {
    return {
      id: row.id,
      titre: row.titre,
      categorie: row.categorie,
      description: row.description,
      intro: row.intro,
      image_media_id: row.image_media_id,
      image_url: coverUrl,
      epingle: Boolean(row.epingle),
      permit_comments: Boolean(row.permit_comments),
      permit_new_comments: Boolean(row.permit_new_comments),
      permit_quiz: Boolean(row.permit_quiz),
      date_publication: isoTimestamp(row.date_publication),
      date_expiration: isoTimestamp(row.date_expiration),
      visible: Boolean(row.visible),
      auteur_id: row.auteur_id,
      auteur_nom: `${row.auteur_prenom ?? ''} ${row.auteur_nom ?? ''}`.trim() || null,
      fichiers,
      images,
      created_at: isoTimestamp(row.created_at),
      updated_at: isoTimestamp(row.updated_at),
    };
  }

  async function getActualite(id: string, withComments = true) {
    const row = await one<Record<string, any>>(
      `SELECT a.*, s.prenom AS auteur_prenom, s.nom AS auteur_nom
       FROM actualites a LEFT JOIN staff_users s ON s.id = a.auteur_id WHERE a.id = $1`,
      [id],
    );
    if (!row) return null;
    const rel = await loadActualiteRelations([id]);
    const covers = await mediaMap([row.image_media_id as string | null]);
    const cover = row.image_media_id && covers.get(row.image_media_id)
      ? signedMediaUrl(covers.get(row.image_media_id) as MediaRow)
      : null;
    const json = actualiteJson(row, rel.files.get(id) ?? [], rel.images.get(id) ?? [], cover);
    if (withComments) {
      const comments = await query<Record<string, any>>(
        `SELECT c.*, s.prenom AS eleve_prenom, s.nom AS eleve_nom
         FROM actualite_commentaires c LEFT JOIN students s ON s.id = c.eleve_id
         WHERE c.actualite_id = $1 ORDER BY c.date ASC, c.id`,
        [id],
      );
      return {
        ...json,
        commentaires: comments.rows.map((c) => ({
          id: c.id,
          actualite_id: c.actualite_id,
          parent_comment_id: c.parent_comment_id,
          auteur: c.auteur,
          eleve_id: c.eleve_id,
          eleve_nom: c.eleve_id ? `${c.eleve_prenom ?? ''} ${c.eleve_nom ?? ''}`.trim() : null,
          texte: c.texte,
          date: isoTimestamp(c.date),
          visible: Boolean(c.visible),
        })),
      };
    }
    return json;
  }

  router.get(
    '/actualites',
    apiRoute(async (req, res) => {
      const epingle = queryStr(req, 'epingle');
      const categorie = queryStr(req, 'categorie');
      const visible = queryStr(req, 'visible');
      const rows = await query<Record<string, any>>(
        `SELECT a.*, s.prenom AS auteur_prenom, s.nom AS auteur_nom
         FROM actualites a LEFT JOIN staff_users s ON s.id = a.auteur_id
         WHERE ($1::text IS NULL OR a.epingle = $1::boolean)
           AND ($2::text IS NULL OR a.categorie = $2)
           AND ($3::text IS NULL OR a.visible = $3::boolean)
         ORDER BY a.epingle DESC, a.date_publication DESC, a.id DESC`,
        [
          epingle === undefined ? null : boolValue(epingle, false),
          categorie ?? null,
          visible === undefined ? null : boolValue(visible, true),
        ],
      );
      const rel = await loadActualiteRelations(rows.rows.map((r) => r.id as string));
      const covers = await mediaMap(rows.rows.map((r) => r.image_media_id as string | null));
      const data = rows.rows.map((r) => {
        const cover = r.image_media_id && covers.get(r.image_media_id)
          ? signedMediaUrl(covers.get(r.image_media_id) as MediaRow)
          : null;
        return actualiteJson(r, rel.files.get(r.id as string) ?? [], rel.images.get(r.id as string) ?? [], cover);
      });
      sendList(res, req, data);
    }),
  );

  router.get(
    '/actualites/:id',
    apiRoute(async (req, res) => {
      const data = await getActualite(String(req.params.id));
      if (!data) return notFound(res);
      sendData(res, data);
    }),
  );

  router.post(
    '/actualites',
    requireWrite('actualites'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const titre = textOrNull(b.titre);
      if (!titre) return badRequest(res, 'Le titre est requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const staff = staffFromRes(res);
      const mediaIds = stringArray(b.media_ids) ?? [];
      const imageMediaIds = stringArray(b.images_media_ids) ?? [];
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO actualites (id, titre, categorie, description, intro, image_media_id, epingle,
             permit_comments, permit_new_comments, permit_quiz, date_publication, date_expiration, visible, auteur_id)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
          [
            id,
            titre,
            textOrNull(b.categorie) ?? '',
            String(b.description ?? ''),
            textOrNull(b.intro),
            textOrNull(b.image_media_id),
            boolValue(b.epingle, false),
            boolValue(b.permit_comments, false),
            boolValue(b.permit_new_comments, false),
            boolValue(b.permit_quiz, false),
            parseTimestamp(b.date_publication, new Date()) as Date,
            parseTimestamp(b.date_expiration, null),
            boolValue(b.visible, true),
            textOrNull(b.auteur_id) ?? staff.id,
          ],
        );
        for (const [index, mediaId] of [...new Set(mediaIds)].entries()) {
          const media = await client.query<MediaRow>('SELECT * FROM medias WHERE id = $1', [mediaId]);
          if (media.rowCount === 0) continue;
          await client.query(
            `INSERT INTO actualite_medias (actualite_id, media_id, label, ordre) VALUES ($1,$2,$3,$4)
             ON CONFLICT DO NOTHING`,
            [id, mediaId, media.rows[0].original_name, index],
          );
        }
        for (const [index, mediaId] of [...new Set(imageMediaIds)].entries()) {
          const media = await client.query<MediaRow>('SELECT * FROM medias WHERE id = $1', [mediaId]);
          if (media.rowCount === 0) continue;
          await client.query(
            `INSERT INTO actualite_images (actualite_id, media_id, ordre) VALUES ($1,$2,$3)
             ON CONFLICT DO NOTHING`,
            [id, mediaId, index],
          );
        }
      });
      sendData(res, await getActualite(id), 201);
    }),
  );

  router.patch(
    '/actualites/:id',
    requireWrite('actualites'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM actualites WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['titre', 'categorie', 'description', 'intro', 'image_media_id', 'auteur_id'] as const) {
        if (has(b, key)) fields[key] = key === 'description' ? String(b[key] ?? '') : key === 'categorie' ? (textOrNull(b[key]) ?? '') : textOrNull(b[key]);
      }
      if (fields.titre === null) return badRequest(res, 'Le titre est requis');
      for (const key of ['epingle', 'permit_comments', 'permit_new_comments', 'permit_quiz', 'visible'] as const) {
        if (has(b, key)) fields[key] = boolValue(b[key], false);
      }
      for (const key of ['date_publication', 'date_expiration'] as const) {
        if (has(b, key)) fields[key] = parseTimestamp(b[key], key === 'date_publication' ? existing.date_publication : null);
      }
      const mediaIds = stringArray(b.media_ids);
      const imageMediaIds = stringArray(b.images_media_ids);
      await withTransaction(async (client) => {
        if (Object.keys(fields).length > 0) {
          const keys = Object.keys(fields);
          const sets = keys.map((k, i) => `${k} = $${i + 2}`);
          sets.push('updated_at = now()');
          await client.query(`UPDATE actualites SET ${sets.join(', ')} WHERE id = $1`, [
            req.params.id,
            ...keys.map((k) => fields[k]),
          ]);
        }
        if (mediaIds !== null) {
          await client.query('DELETE FROM actualite_medias WHERE actualite_id = $1', [req.params.id]);
          for (const [index, mediaId] of [...new Set(mediaIds)].entries()) {
            const media = await client.query<MediaRow>('SELECT * FROM medias WHERE id = $1', [mediaId]);
            if (media.rowCount === 0) continue;
            await client.query(
              `INSERT INTO actualite_medias (actualite_id, media_id, label, ordre) VALUES ($1,$2,$3,$4)
               ON CONFLICT DO NOTHING`,
              [req.params.id, mediaId, media.rows[0].original_name, index],
            );
          }
        }
        if (imageMediaIds !== null) {
          await client.query('DELETE FROM actualite_images WHERE actualite_id = $1', [req.params.id]);
          for (const [index, mediaId] of [...new Set(imageMediaIds)].entries()) {
            const media = await client.query<MediaRow>('SELECT * FROM medias WHERE id = $1', [mediaId]);
            if (media.rowCount === 0) continue;
            await client.query(
              `INSERT INTO actualite_images (actualite_id, media_id, ordre) VALUES ($1,$2,$3)
               ON CONFLICT DO NOTHING`,
              [req.params.id, mediaId, index],
            );
          }
        }
      });
      sendData(res, await getActualite(String(req.params.id)));
    }),
  );

  router.delete(
    '/actualites/:id',
    requireWrite('actualites'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM actualites WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  router.get(
    '/actualites/:id/commentaires',
    apiRoute(async (req, res) => {
      const details = await getActualite(String(req.params.id));
      if (!details) return notFound(res);
      sendList(res, req, (details as any).commentaires ?? []);
    }),
  );

  router.patch(
    '/actualites/:id/commentaires/:cid',
    requireWrite('actualites'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const updated = await updateRow(
        'actualite_commentaires',
        String(req.params.cid),
        has(b, 'visible') ? { visible: boolValue(b.visible, true) } : {},
        false,
      );
      if (!updated || updated.actualite_id !== req.params.id) return notFound(res);
      sendData(res, updated);
    }),
  );

  router.delete(
    '/actualites/:id/commentaires/:cid',
    requireWrite('actualites'),
    apiRoute(async (req, res) => {
      const deleted = await query(
        'DELETE FROM actualite_commentaires WHERE id = $1 AND actualite_id = $2 RETURNING id',
        [req.params.cid, req.params.id],
      );
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Messages ---
  function themeJson(row: Record<string, any>) {
    return {
      id: row.id,
      label: row.label,
      description: row.description,
      ordre: row.ordre,
      created_at: isoTimestamp(row.created_at),
      updated_at: isoTimestamp(row.updated_at),
    };
  }

  router.get(
    '/messages/themes',
    apiRoute(async (req, res) => {
      const rows = await query<Record<string, any>>('SELECT * FROM message_themes ORDER BY ordre, id');
      sendList(res, req, rows.rows.map(themeJson));
    }),
  );

  router.post(
    '/messages/themes',
    requireWrite('messages'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const label = textOrNull(b.label);
      if (!label) return badRequest(res, 'Le libellé est requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const result = await query<Record<string, any>>(
        `INSERT INTO message_themes (id, label, description, ordre) VALUES ($1,$2,$3,$4) RETURNING *`,
        [id, label, textOrNull(b.description), intValue(b.ordre, 0)],
      );
      sendData(res, themeJson(result.rows[0]), 201);
    }),
  );

  router.patch(
    '/messages/themes/:id',
    requireWrite('messages'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const fields: Record<string, unknown> = {};
      if (has(b, 'label')) fields.label = textOrNull(b.label);
      if (has(b, 'description')) fields.description = textOrNull(b.description);
      if (has(b, 'ordre')) fields.ordre = intValue(b.ordre, 0);
      if (fields.label === null) return badRequest(res, 'Le libellé est requis');
      const updated = await updateRow('message_themes', String(req.params.id), fields);
      if (!updated) return notFound(res);
      sendData(res, themeJson(updated));
    }),
  );

  router.delete(
    '/messages/themes/:id',
    requireWrite('messages'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM message_themes WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  async function serializeConversation(row: Record<string, any>) {
    const messages = await query<Record<string, any>>(
      `SELECT m.* FROM messages m WHERE m.conversation_id = $1 ORDER BY m.datetime ASC, m.id`,
      [row.id],
    );
    const messageIds = messages.rows.map((m) => m.id as string);
    const files = messageIds.length
      ? await query<Record<string, any>>(
          `SELECT mm.message_id, mm.filename, mm.ordre, m.*
           FROM message_medias mm JOIN medias m ON m.id = mm.media_id
           WHERE mm.message_id = ANY($1::text[]) ORDER BY mm.ordre, m.id`,
          [messageIds],
        )
      : { rows: [] as Record<string, any>[] };
    const staffIds = [...new Set(messages.rows.map((m) => m.auteur_id as string).filter(Boolean))];
    const staffRows = staffIds.length
      ? await query<Record<string, any>>(
          'SELECT id, prenom, nom FROM staff_users WHERE id = ANY($1::text[])',
          [staffIds],
        )
      : { rows: [] as Record<string, any>[] };
    const staffMap = new Map(staffRows.rows.map((s) => [s.id as string, `${s.prenom} ${s.nom}`.trim()]));
    const parentMap = new Map<string, string>();
    if (row.parent_id) {
      const parent = await one<Record<string, any>>('SELECT prenom, nom FROM parents WHERE id = $1', [row.parent_id]);
      if (parent) parentMap.set(row.parent_id as string, `${parent.prenom} ${parent.nom}`.trim());
    }
    const student = await one<Record<string, any>>('SELECT prenom, nom FROM students WHERE id = $1', [row.student_id]);
    const studentName = student ? `${student.prenom} ${student.nom}`.trim() : '';
    const mediaIds = [...messages.rows.map((m) => m.audio_media_id as string | null), ...files.rows.map((f) => f.id as string)];
    const medias = await mediaMap(mediaIds);
    const filesByMessage = new Map<string, Array<Record<string, unknown>>>();
    for (const f of files.rows) {
      const list = filesByMessage.get(f.message_id as string) ?? [];
      list.push({ media_id: f.id, filename: f.filename ?? f.original_name, url: signedMediaUrl({ storage_key: f.storage_key }) });
      filesByMessage.set(f.message_id as string, list);
    }
    return {
      id: row.id,
      sujet: row.sujet,
      theme_id: row.theme_id,
      theme_label: row.theme_label ?? null,
      parent_id: row.parent_id,
      parent_nom: parentMap.get(row.parent_id as string) ?? null,
      eleve_id: row.student_id,
      eleve_nom: studentName || null,
      created_at: isoTimestamp(row.created_at),
      updated_at: isoTimestamp(row.updated_at),
      messages: messages.rows.map((m) => {
        const authorName =
          m.auteur_type === 'staff'
            ? staffMap.get(m.auteur_id as string) ?? 'Administration'
            : m.auteur_type === 'eleve'
              ? studentName
              : parentMap.get(m.auteur_id as string) ?? null;
        const audioMedia = m.audio_media_id ? medias.get(m.audio_media_id as string) : null;
        return {
          id: m.id,
          conversation_id: m.conversation_id,
          auteur_type: m.auteur_type,
          auteur_id: m.auteur_id,
          auteur_nom: authorName,
          texte: m.texte,
          datetime: isoTimestamp(m.datetime),
          vu_le: isoTimestamp(m.vu_le),
          medias: filesByMessage.get(m.id as string) ?? [],
          audio_media_id: m.audio_media_id,
          audio_url: audioMedia ? signedMediaUrl(audioMedia) : null,
        };
      }),
    };
  }

  const CONVERSATION_SELECT = `SELECT c.*, t.label AS theme_label
    FROM conversations c LEFT JOIN message_themes t ON t.id = c.theme_id`;

  router.get(
    '/messages',
    apiRoute(async (req, res) => {
      const eleveId = queryStr(req, 'eleve_id');
      const parentId = queryStr(req, 'parent_id');
      const themeId = queryStr(req, 'theme_id');
      const rows = await query<Record<string, any>>(
        `${CONVERSATION_SELECT}
         WHERE ($1::text IS NULL OR c.student_id = $1)
           AND ($2::text IS NULL OR c.parent_id = $2)
           AND ($3::text IS NULL OR c.theme_id = $3)
         ORDER BY c.updated_at DESC, c.id DESC`,
        [eleveId ?? null, parentId ?? null, themeId ?? null],
      );
      const data = [];
      for (const row of rows.rows) data.push(await serializeConversation(row));
      sendList(res, req, data);
    }),
  );

  router.get(
    '/messages/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${CONVERSATION_SELECT} WHERE c.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      sendData(res, await serializeConversation(row));
    }),
  );

  router.post(
    '/messages',
    requireWrite('messages'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const sujet = textOrNull(b.sujet);
      const parentId = textOrNull(b.parent_id);
      const eleveId = textOrNull(b.eleve_id ?? b.student_id);
      const themeId = textOrNull(b.theme_id);
      const texte = textOrNull(b.texte);
      if (!sujet || !parentId || !eleveId) return badRequest(res, 'sujet, parent_id et eleve_id sont requis');
      const link = await one<Record<string, any>>(
        'SELECT 1 FROM parent_students WHERE parent_id = $1 AND student_id = $2',
        [parentId, eleveId],
      );
      if (!link) return badRequest(res, 'Cet élève n’est pas rattaché à ce parent');
      const staff = staffFromRes(res);
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const messageId = crypto.randomUUID();
      const now = new Date();
      const mediaIds = stringArray(b.media_ids) ?? [];
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO conversations (id, sujet, theme_id, parent_id, student_id, created_at, updated_at)
           VALUES ($1,$2,$3,$4,$5,$6,$6)`,
          [id, sujet, themeId, parentId, eleveId, now],
        );
        await client.query(
          `INSERT INTO messages (id, conversation_id, auteur_type, auteur_id, texte, datetime, audio_media_id)
           VALUES ($1,$2,'staff',$3,$4,$5,$6)`,
          [messageId, id, staff.id, texte ?? '', now, textOrNull(b.audio_media_id)],
        );
        for (const [index, mediaId] of [...new Set(mediaIds)].entries()) {
          const media = await client.query<MediaRow>('SELECT * FROM medias WHERE id = $1', [mediaId]);
          if (media.rowCount === 0) continue;
          await client.query(
            `INSERT INTO message_medias (message_id, media_id, filename, ordre) VALUES ($1,$2,$3,$4)`,
            [messageId, mediaId, media.rows[0].original_name, index],
          );
        }
      });
      const row = await one<Record<string, any>>(`${CONVERSATION_SELECT} WHERE c.id = $1`, [id]);
      sendData(res, await serializeConversation(row as Record<string, any>), 201);
    }),
  );

  router.patch(
    '/messages/:id',
    requireWrite('messages'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM conversations WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      if (has(b, 'sujet')) fields.sujet = textOrNull(b.sujet);
      if (has(b, 'theme_id')) fields.theme_id = textOrNull(b.theme_id);
      if (fields.sujet === null) return badRequest(res, 'Le sujet est requis');
      const updated = await updateRow('conversations', String(req.params.id), fields);
      if (!updated) return notFound(res);
      const row = await one<Record<string, any>>(`${CONVERSATION_SELECT} WHERE c.id = $1`, [req.params.id]);
      sendData(res, await serializeConversation(row as Record<string, any>));
    }),
  );

  router.post(
    '/messages/:id/reponses',
    requireWrite('messages'),
    apiRoute(async (req, res) => {
      const conversation = await one<Record<string, any>>('SELECT * FROM conversations WHERE id = $1', [
        req.params.id,
      ]);
      if (!conversation) return notFound(res);
      const b = body(req);
      const texte = textOrNull(b.texte ?? b.message) ?? '';
      const mediaIds = stringArray(b.media_ids) ?? [];
      const audioId = textOrNull(b.audio_media_id);
      if (!texte && mediaIds.length === 0 && !audioId) return badRequest(res, 'Le message est vide');
      const staff = staffFromRes(res);
      const messageId = crypto.randomUUID();
      const now = new Date();
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO messages (id, conversation_id, auteur_type, auteur_id, texte, datetime, audio_media_id)
           VALUES ($1,$2,'staff',$3,$4,$5,$6)`,
          [messageId, conversation.id, staff.id, texte, now, audioId],
        );
        for (const [index, mediaId] of [...new Set(mediaIds)].entries()) {
          const media = await client.query<MediaRow>('SELECT * FROM medias WHERE id = $1', [mediaId]);
          if (media.rowCount === 0) continue;
          await client.query(
            `INSERT INTO message_medias (message_id, media_id, filename, ordre) VALUES ($1,$2,$3,$4)`,
            [messageId, mediaId, media.rows[0].original_name, index],
          );
        }
        await client.query('UPDATE conversations SET updated_at = $1 WHERE id = $2', [now, conversation.id]);
      });
      const row = await one<Record<string, any>>(`${CONVERSATION_SELECT} WHERE c.id = $1`, [conversation.id]);
      const conversationJson = await serializeConversation(row as Record<string, any>);
      const created = conversationJson.messages.find((m: any) => m.id === messageId);
      sendData(res, created, 201);
    }),
  );

  router.delete(
    '/messages/:id',
    requireRole('administration'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM conversations WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  // --- Demandes ---
  function typeJson(row: Record<string, any>) {
    return {
      id: row.id,
      label: row.label,
      icon: row.icon,
      questions: Array.isArray(row.questions) ? row.questions : [],
      ordre: row.ordre,
      created_at: isoTimestamp(row.created_at),
      updated_at: isoTimestamp(row.updated_at),
    };
  }

  router.get(
    '/demandes/types',
    apiRoute(async (req, res) => {
      const rows = await query<Record<string, any>>('SELECT * FROM demande_types ORDER BY ordre, id');
      sendList(res, req, rows.rows.map(typeJson));
    }),
  );

  router.post(
    '/demandes/types',
    requireWrite('demandes'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const label = textOrNull(b.label);
      if (!label) return badRequest(res, 'Le libellé est requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const result = await query<Record<string, any>>(
        `INSERT INTO demande_types (id, label, icon, questions, ordre)
         VALUES ($1,$2,$3,$4::jsonb,$5) RETURNING *`,
        [
          id,
          label,
          textOrNull(b.icon),
          JSON.stringify(Array.isArray(b.questions) ? b.questions : []),
          intValue(b.ordre, 0),
        ],
      );
      sendData(res, typeJson(result.rows[0]), 201);
    }),
  );

  router.patch(
    '/demandes/types/:id',
    requireWrite('demandes'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const fields: Record<string, unknown> = {};
      if (has(b, 'label')) fields.label = textOrNull(b.label);
      if (has(b, 'icon')) fields.icon = textOrNull(b.icon);
      if (has(b, 'questions')) fields.questions = JSON.stringify(Array.isArray(b.questions) ? b.questions : []);
      if (has(b, 'ordre')) fields.ordre = intValue(b.ordre, 0);
      if (fields.label === null) return badRequest(res, 'Le libellé est requis');
      const updated = await updateRow('demande_types', String(req.params.id), fields);
      if (!updated) return notFound(res);
      sendData(res, typeJson(updated));
    }),
  );

  router.delete(
    '/demandes/types/:id',
    requireWrite('demandes'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM demande_types WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  async function serializeDemande(row: Record<string, any>) {
    const reps = await query<Record<string, any>>(
      'SELECT * FROM demande_reponses WHERE demande_id = $1 ORDER BY ordre, created_at, id',
      [row.id],
    );
    const medias = await mediaMap(reps.rows.map((r) => r.media_id as string | null));
    return {
      id: row.id,
      type_id: row.type_id,
      type_label: row.type_label ?? null,
      parent_id: row.parent_id,
      parent_nom: `${row.parent_prenom ?? ''} ${row.parent_nom ?? ''}`.trim() || null,
      eleve_id: row.student_id,
      eleve_nom: `${row.eleve_prenom ?? ''} ${row.eleve_nom ?? ''}`.trim() || null,
      statut: row.statut,
      cree: row.cree,
      created_at: isoTimestamp(row.created_at),
      updated_at: isoTimestamp(row.updated_at),
      reponses: reps.rows.map((r) => ({
        id: r.id,
        label: r.label,
        reponse: r.reponse,
        media_id: r.media_id,
        media_url: r.media_id && medias.get(r.media_id) ? signedMediaUrl(medias.get(r.media_id) as MediaRow) : null,
        ordre: r.ordre,
        created_at: isoTimestamp(r.created_at),
      })),
    };
  }

  const DEMANDE_SELECT = `SELECT d.*, dt.label AS type_label,
      p.prenom AS parent_prenom, p.nom AS parent_nom,
      s.prenom AS eleve_prenom, s.nom AS eleve_nom
    FROM demandes d
    LEFT JOIN demande_types dt ON dt.id = d.type_id
    LEFT JOIN parents p ON p.id = d.parent_id
    LEFT JOIN students s ON s.id = d.student_id`;

  router.get(
    '/demandes',
    apiRoute(async (req, res) => {
      const statut = queryStr(req, 'statut');
      const eleveId = queryStr(req, 'eleve_id');
      const parentId = queryStr(req, 'parent_id');
      const typeId = queryStr(req, 'type_id');
      const rows = await query<Record<string, any>>(
        `${DEMANDE_SELECT}
         WHERE ($1::text IS NULL OR d.statut = $1)
           AND ($2::text IS NULL OR d.student_id = $2)
           AND ($3::text IS NULL OR d.parent_id = $3)
           AND ($4::text IS NULL OR d.type_id = $4)
         ORDER BY d.created_at DESC, d.id DESC`,
        [statut ?? null, eleveId ?? null, parentId ?? null, typeId ?? null],
      );
      const data = [];
      for (const row of rows.rows) data.push(await serializeDemande(row));
      sendList(res, req, data);
    }),
  );

  router.get(
    '/demandes/:id',
    apiRoute(async (req, res) => {
      const row = await one<Record<string, any>>(`${DEMANDE_SELECT} WHERE d.id = $1`, [req.params.id]);
      if (!row) return notFound(res);
      sendData(res, await serializeDemande(row));
    }),
  );

  router.post(
    '/demandes',
    requireWrite('demandes'),
    apiRoute(async (req, res) => {
      const b = body(req);
      const typeId = textOrNull(b.type_id);
      const parentId = textOrNull(b.parent_id);
      const eleveId = textOrNull(b.eleve_id ?? b.student_id);
      if (!typeId || !parentId || !eleveId) return badRequest(res, 'type_id, parent_id et eleve_id sont requis');
      const id = textOrNull(b.id) ?? crypto.randomUUID();
      const replies = Array.isArray(b.reponses) ? (b.reponses as Array<Record<string, unknown>>) : [];
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO demandes (id, type_id, parent_id, student_id, statut, cree)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [id, typeId, parentId, eleveId, textOrNull(b.statut) ?? 'En Cours', textOrNull(b.cree) ?? 'Demande'],
        );
        for (const [index, r] of replies.entries()) {
          await client.query(
            `INSERT INTO demande_reponses (id, demande_id, label, reponse, media_id, ordre)
             VALUES ($1,$2,$3,$4,$5,$6)`,
            [
              crypto.randomUUID(),
              id,
              textOrNull(r.label) ?? 'Réponse',
              String(r.reponse ?? ''),
              textOrNull(r.media_id),
              index,
            ],
          );
        }
      });
      const row = await one<Record<string, any>>(`${DEMANDE_SELECT} WHERE d.id = $1`, [id]);
      sendData(res, await serializeDemande(row as Record<string, any>), 201);
    }),
  );

  router.patch(
    '/demandes/:id',
    requireWrite('demandes'),
    apiRoute(async (req, res) => {
      const existing = await one<Record<string, any>>('SELECT * FROM demandes WHERE id = $1', [req.params.id]);
      if (!existing) return notFound(res);
      const b = body(req);
      const fields: Record<string, unknown> = {};
      for (const key of ['type_id', 'parent_id', 'eleve_id', 'statut', 'cree'] as const) {
        if (has(b, key)) fields[key === 'eleve_id' ? 'student_id' : key] = textOrNull(b[key]);
      }
      const updated = await updateRow('demandes', String(req.params.id), fields);
      if (!updated) return notFound(res);
      const row = await one<Record<string, any>>(`${DEMANDE_SELECT} WHERE d.id = $1`, [req.params.id]);
      sendData(res, await serializeDemande(row as Record<string, any>));
    }),
  );

  router.delete(
    '/demandes/:id',
    requireWrite('demandes'),
    apiRoute(async (req, res) => {
      const deleted = await query('DELETE FROM demandes WHERE id = $1 RETURNING id', [req.params.id]);
      if (deleted.rowCount === 0) return notFound(res);
      res.status(204).end();
    }),
  );

  router.post(
    '/demandes/:id/reponses',
    requireWrite('demandes'),
    apiRoute(async (req, res) => {
      const demande = await one<Record<string, any>>('SELECT * FROM demandes WHERE id = $1', [req.params.id]);
      if (!demande) return notFound(res);
      const b = body(req);
      const label = textOrNull(b.label) ?? 'Réponse';
      const reponse = String(b.reponse ?? '');
      const id = crypto.randomUUID();
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO demande_reponses (id, demande_id, label, reponse, media_id, ordre)
           VALUES ($1,$2,$3,$4,$5,$6)`,
          [
            id,
            demande.id,
            label,
            reponse,
            textOrNull(b.media_id),
            intValue(b.ordre, 0),
          ],
        );
        const statut = textOrNull(b.statut);
        if (statut) {
          await client.query('UPDATE demandes SET statut = $1, updated_at = now() WHERE id = $2', [statut, demande.id]);
        } else {
          await client.query('UPDATE demandes SET updated_at = now() WHERE id = $1', [demande.id]);
        }
      });
      const row = await one<Record<string, any>>('SELECT * FROM demande_reponses WHERE id = $1', [id]);
      sendData(
        res,
        {
          id: row?.id,
          demande_id: row?.demande_id,
          label: row?.label,
          reponse: row?.reponse,
          media_id: row?.media_id,
          ordre: row?.ordre,
          created_at: isoTimestamp(row?.created_at),
        },
        201,
      );
    }),
  );

  return router;
}
