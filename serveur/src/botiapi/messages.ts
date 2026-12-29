import crypto from 'node:crypto';
import { Router } from 'express';
import { getConfig } from '../config.js';
import { many, one, query } from '../db.js';
import {
  frDateFull,
  frDateTimeIso,
  frDateTimeShort,
  frSentFragment,
  todayIso,
} from '../dates.js';
import { createMedia, signedMediaUrl, type MediaRow } from '../media.js';
import {
  attachmentFromMedia,
  bodyField,
  botiAuth,
  botiError,
  botiOk,
  botiRoute,
  botiSend,
  filesWithFieldPrefix,
  fullStudentName,
  getCtx,
  listEnvelope,
  loadMediaMap,
  paramField,
  queryField,
  requireEleve,
  uploadedFiles,
  type StudentRow,
} from './common.js';

type ThemeRow = { id: string; label: string; description: string | null };

function staffFullName(row: { prenom?: string | null; nom?: string | null } | null | undefined): string {
  if (!row) return 'Administration';
  return [row.prenom, row.nom].filter(Boolean).join(' ').trim() || 'Administration';
}

function messageJson(options: {
  message: Record<string, any>;
  conversation: Record<string, any>;
  files: MediaRow[];
  audio: MediaRow | null;
  authorName: string;
  parentId: string;
  schoolImage: string;
}): Record<string, unknown> {
  const { message, conversation, files, audio, authorName, parentId, schoolImage } = options;
  const isSelf = message.auteur_type === 'parent' || message.auteur_type === 'eleve';
  const texts = files.map((m) => attachmentFromMedia(m));
  const audioAttachment = audio
    ? {
        text: 'Message vocal',
        link: signedMediaUrl(audio),
        path: signedMediaUrl(audio),
        filename: audio.original_name,
        name: audio.original_name,
        type: 'file',
        mime: { type: audio.mime_type, ext: 'file' },
      }
    : null;
  const texte = (message.texte as string)?.trim() ? (message.texte as string) : audioAttachment ? 'Message vocal' : '';
  return {
    user: message.auteur_id ?? '',
    parent: parentId,
    is_self: isSelf,
    id: message.id,
    message_id: message.id,
    to: 'Administration',
    at: 'Administration',
    img: schoolImage,
    sujet: conversation.sujet,
    files: texts,
    message: texte,
    datetime: frDateTimeIso(message.datetime),
    audio: audioAttachment,
    envoye_le: frSentFragment(message.datetime, authorName),
    vu_le: message.vu_le ? frDateTimeIso(message.vu_le) : '',
  };
}

async function loadConversationPage(ctx: ReturnType<typeof getCtx>, student: StudentRow) {
  const themes = await many<ThemeRow>('SELECT * FROM message_themes ORDER BY ordre, id');
  const conversations = ctx.parentId
    ? await many<Record<string, any>>(
        `SELECT * FROM conversations WHERE parent_id = $1 AND student_id = $2 ORDER BY updated_at DESC, id`,
        [ctx.parentId, student.id],
      )
    : await many<Record<string, any>>(
        'SELECT * FROM conversations WHERE student_id = $1 ORDER BY updated_at DESC, id',
        [student.id],
      );
  const convIds = conversations.map((c) => c.id as string);
  const messages = convIds.length
    ? await many<Record<string, any>>(
        'SELECT * FROM messages WHERE conversation_id = ANY($1::text[]) ORDER BY datetime ASC, id',
        [convIds],
      )
    : [];
  const messageIds = messages.map((m) => m.id as string);
  const fileRows = messageIds.length
    ? await many<Record<string, any>>(
        `SELECT mm.message_id, mm.filename, mm.ordre, m.*
         FROM message_medias mm JOIN medias m ON m.id = mm.media_id
         WHERE mm.message_id = ANY($1::text[]) ORDER BY mm.ordre, m.id`,
        [messageIds],
      )
    : [];
  const staffIds = [...new Set(messages.map((m) => m.auteur_id as string).filter((v) => v && v.startsWith('staff')))];
  const staffRows = staffIds.length
    ? await many<Record<string, any>>('SELECT id, prenom, nom FROM staff_users WHERE id = ANY($1::text[])', [staffIds])
    : [];
  const staffById = new Map(staffRows.map((s) => [s.id as string, s]));

  const filesByMessage = new Map<string, MediaRow[]>();
  for (const row of fileRows) {
    const media: MediaRow = {
      id: row.id as string,
      storage_key: row.storage_key as string,
      original_name: (row.filename as string) || (row.original_name as string),
      mime_type: row.mime_type as string,
      size_bytes: row.size_bytes as number,
      sha256: (row.sha256 as string) ?? null,
    };
    const list = filesByMessage.get(row.message_id as string) ?? [];
    list.push(media);
    filesByMessage.set(row.message_id as string, list);
  }
  const mediaMap = await loadMediaMap(messages.map((m) => m.audio_media_id as string | null));
  const settings = await one<Record<string, any>>('SELECT contact FROM school_settings WHERE id = 1');
  const logoId = settings?.contact?.logo_media_id as string | undefined;
  const logoMedia = logoId ? mediaMap.get(logoId) ?? (await loadMediaMap([logoId])).get(logoId) : undefined;
  const schoolImage = logoMedia ? signedMediaUrl(logoMedia) : `${getConfig().publicUrl}/assets/empty.svg`;

  const parentName = ctx.parent
    ? `${ctx.parent.prenom} ${ctx.parent.nom}`.trim()
    : '';
  const studentName = fullStudentName(student);

  const messagesByConv = new Map<string, Array<Record<string, unknown>>>();
  for (const m of messages) {
    const isStaff = m.auteur_type === 'staff';
    const authorName = isStaff
      ? staffFullName(staffById.get(m.auteur_id as string))
      : ctx.accountKind === 'student'
        ? studentName
        : parentName;
    const json = messageJson({
      message: m,
      conversation: { sujet: '' },
      files: filesByMessage.get(m.id as string) ?? [],
      audio: m.audio_media_id ? mediaMap.get(m.audio_media_id as string) ?? null : null,
      authorName,
      parentId: ctx.parentId,
      schoolImage,
    });
    const conv = conversations.find((c) => c.id === m.conversation_id);
    json.sujet = conv?.sujet ?? '';
    const list = messagesByConv.get(m.conversation_id as string) ?? [];
    list.push(json);
    messagesByConv.set(m.conversation_id as string, list);
  }

  const data = conversations.map((c) => ({
    user: c.parent_id,
    parent: c.parent_id,
    is_self: false,
    id: c.id,
    to: 'Administration',
    at: 'Administration',
    img: schoolImage,
    sujet: c.sujet,
    theme: c.theme_id ?? '',
    envoye_le: '',
    vu_le: '',
    conversation: messagesByConv.get(c.id as string) ?? [],
  }));
  return { themes, conversations, data, filesByMessage, mediaMap, schoolImage, studentName, parentName };
}

function serializeSingleMessage(
  message: Record<string, any>,
  conversation: Record<string, any>,
  files: MediaRow[],
  audio: MediaRow | null,
  authorName: string,
  parentId: string,
  schoolImage: string,
): Record<string, unknown> {
  return messageJson({ message, conversation, files, audio, authorName, parentId, schoolImage });
}

export function buildMessagesRouter(): Router {
  const router = Router();
  const config = getConfig();

  router.get(
    '/messages',
    botiAuth,
    botiRoute(async (_req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const ctx = getCtx(res);
      const page = await loadConversationPage(ctx, student);
      botiSend(
        res,
        listEnvelope({
          data: page.data,
          extras: {
            hidesend: false,
            can_send_newmessage: true,
            teachers: [],
            themes: page.themes.map((t) => ({ id: t.id, label: t.label, description: t.description ?? '' })),
            eleve: page.studentName,
          },
          translation: {
            title: 'Messages',
            new_message: 'Nouveau message',
            send: 'Envoyer',
            subject: 'Sujet',
            message: 'Message',
            category: 'Catégorie',
            choose_category: 'Choisir une catégorie',
            reply: 'Répondre',
            empty: 'Aucune conversation',
            attachment: 'Pièce jointe',
            audio: 'Message vocal',
          },
          emptyText: 'Vous n’avez aucune conversation <br> pour le moment',
        }),
      );
    }),
  );

  router.post(
    '/nouveau-message',
    botiAuth,
    botiRoute(async (req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const ctx = getCtx(res);
      const ref = bodyField(req, 'ref');
      const sujet = (bodyField(req, 'sujet') ?? '').trim();
      const texte = bodyField(req, 'message') ?? '';
      const themeRaw = (bodyField(req, 'theme') ?? '').trim();
      const themes = await many<ThemeRow>('SELECT * FROM message_themes ORDER BY ordre, id');

      let conversation: Record<string, any> | null = null;
      if (ref) {
        conversation = ctx.parentId
          ? await one<Record<string, any>>(
              'SELECT * FROM conversations WHERE id = $1 AND parent_id = $2 AND student_id = $3',
              [ref, ctx.parentId, student.id],
            )
          : await one<Record<string, any>>('SELECT * FROM conversations WHERE id = $1 AND student_id = $2', [
              ref,
              student.id,
            ]);
        if (!conversation) {
          botiSend(res, botiError('Conversation introuvable'));
          return;
        }
      }

      let themeId: string | null = conversation?.theme_id ?? null;
      if (themeRaw) {
        const found = themes.find((t) => t.id === themeRaw);
        if (!found) {
          botiSend(res, botiError('Catégorie invalide'));
          return;
        }
        themeId = found.id;
      } else if (!conversation) {
        botiSend(res, botiError('Choisissez une catégorie'));
        return;
      }

      const uploadsFiles = filesWithFieldPrefix(req, 'files');
      const uploadsAudio = uploadedFiles(req).filter((f) => f.fieldname === 'audio');
      if (!texte.trim() && uploadsFiles.length === 0 && uploadsAudio.length === 0) {
        botiSend(res, botiError('Message vide'));
        return;
      }

      const createdFiles: MediaRow[] = [];
      for (const upload of uploadsFiles) {
        if (upload.size > 10 * 1024 * 1024) {
          botiSend(res, botiError('Fichier trop volumineux'));
          return;
        }
        const media = await createMedia({
          buffer: upload.buffer,
          originalName: upload.originalname || 'piece-jointe',
          mimeType: upload.mimetype || 'application/octet-stream',
        });
        createdFiles.push(media);
      }
      let createdAudio: MediaRow | null = null;
      if (uploadsAudio.length > 0) {
        const upload = uploadsAudio[0];
        const mime = upload.mimetype || 'audio/mp4';
        const ext = mime.includes('/') ? mime.split('/')[1].split(';')[0] : 'm4a';
        const media = await createMedia({
          buffer: upload.buffer,
          originalName: upload.originalname || `audio_${Math.floor(Date.now() / 1000)}.${ext}`,
          mimeType: mime,
        });
        createdAudio = media;
      }

      const now = new Date();
      if (!conversation) {
        const convId = crypto.randomUUID();
        await query(
          `INSERT INTO conversations (id, sujet, theme_id, parent_id, student_id, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $6)`,
          [convId, sujet || 'Message', themeId, ctx.parentId, student.id, now],
        );
        conversation = {
          id: convId,
          sujet: sujet || 'Message',
          theme_id: themeId,
          parent_id: ctx.parentId,
          student_id: student.id,
        };
      } else {
        await query(
          'UPDATE conversations SET theme_id = $1, updated_at = $2 WHERE id = $3',
          [themeId, now, conversation.id],
        );
        conversation.theme_id = themeId;
      }

      const messageId = crypto.randomUUID();
      const auteurType = ctx.accountKind === 'student' ? 'eleve' : 'parent';
      await query(
        `INSERT INTO messages (id, conversation_id, auteur_type, auteur_id, texte, datetime, audio_media_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [messageId, conversation.id, auteurType, ctx.userId, texte, now, createdAudio?.id ?? null],
      );
      for (const [index, media] of createdFiles.entries()) {
        await query(
          `INSERT INTO message_medias (message_id, media_id, filename, ordre)
           VALUES ($1, $2, $3, $4)`,
          [messageId, media.id, media.original_name, index],
        );
      }
      const authorName =
        ctx.accountKind === 'student'
          ? fullStudentName(student)
          : `${ctx.parent?.prenom ?? ''} ${ctx.parent?.nom ?? ''}`.trim();
      const settings = await one<Record<string, any>>('SELECT contact FROM school_settings WHERE id = 1');
      const logoId = settings?.contact?.logo_media_id as string | undefined;
      const logoMedia = logoId ? await loadMediaMap([logoId]) : new Map<string, MediaRow>();
      const schoolImage = logoId && logoMedia.get(logoId)
        ? signedMediaUrl(logoMedia.get(logoId) as MediaRow)
        : `${config.publicUrl}/assets/empty.svg`;
      const json = serializeSingleMessage(
        { id: messageId, auteur_type: auteurType, auteur_id: ctx.userId, texte, datetime: now, vu_le: null },
        conversation,
        createdFiles,
        createdAudio,
        authorName,
        ctx.parentId,
        schoolImage,
      );
      botiSend(res, botiOk({ message: json, ref: conversation.id }));
    }),
  );

  router.get(
    '/contact',
    botiAuth,
    botiRoute(async (_req, res) => {
      const settings = await one<Record<string, any>>('SELECT contact FROM school_settings WHERE id = 1');
      const contact = (settings?.contact ?? {}) as Record<string, any>;
      const mediaMap = await loadMediaMap([
        contact.logo_media_id as string | undefined,
        contact.icone_media_id as string | undefined,
      ]);
      const logoId = contact.logo_media_id as string | undefined;
      const iconeId = contact.icone_media_id as string | undefined;
      const data = {
        inscription_site: contact.inscription_site ?? config.schoolName,
        social_text: contact.social_text ?? 'Suivez-nous sur :',
        icone: iconeId && mediaMap.get(iconeId) ? signedMediaUrl(mediaMap.get(iconeId) as MediaRow) : `${config.publicUrl}/assets/empty.svg`,
        logo: logoId && mediaMap.get(logoId) ? signedMediaUrl(mediaMap.get(logoId) as MediaRow) : `${config.publicUrl}/assets/empty.svg`,
        title: contact.title ?? 'Contact',
        text: contact.text ?? '',
        website: contact.website ?? null,
        facebook: contact.facebook ?? null,
        tel: contact.tel ?? '',
        socials: Array.isArray(contact.socials) ? contact.socials : [],
      };
      botiSend(
        res,
        botiOk({
          ...data,
          data,
          empty: false,
          empty_icon: `${config.publicUrl}/assets/empty.svg`,
          empty_text: '',
          translation: {
            title: 'Contact',
            contact: 'Contactez-nous !',
            tel: 'Téléphone',
            website: 'Site web',
            follow: 'Suivez-nous sur',
          },
        }),
      );
    }),
  );

  router.get(
    '/demandes',
    botiAuth,
    botiRoute(async (_req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const ctx = getCtx(res);
      const rows = ctx.parentId
        ? await many<Record<string, any>>(
            `SELECT d.*, dt.label AS type_label, dt.icon AS type_icon
             FROM demandes d LEFT JOIN demande_types dt ON dt.id = d.type_id
             WHERE d.parent_id = $1 AND d.student_id = $2
             ORDER BY d.created_at DESC, d.id DESC`,
            [ctx.parentId, student.id],
          )
        : await many<Record<string, any>>(
            `SELECT d.*, dt.label AS type_label, dt.icon AS type_icon
             FROM demandes d LEFT JOIN demande_types dt ON dt.id = d.type_id
             WHERE d.student_id = $1 ORDER BY d.created_at DESC, d.id DESC`,
            [student.id],
          );
      const ids = rows.map((r) => r.id as string);
      const reponses = ids.length
        ? await many<Record<string, any>>(
            'SELECT * FROM demande_reponses WHERE demande_id = ANY($1::text[]) ORDER BY ordre, created_at, id',
            [ids],
          )
        : [];
      const mediaMap = await loadMediaMap(reponses.map((r) => r.media_id as string | null));
      const byDemande = new Map<string, Array<Record<string, any>>>();
      for (const r of reponses) {
        const list = byDemande.get(r.demande_id as string) ?? [];
        list.push(r);
        byDemande.set(r.demande_id as string, list);
      }
      const data = rows.map((d) => {
        const reps = byDemande.get(d.id as string) ?? [];
        const fileMedia = reps.map((r) => r.media_id).find(Boolean) as string | undefined;
        return {
          cree: d.cree,
          id: d.id,
          type: d.type_label ?? 'Demande',
          created_at: frDateTimeShort(d.created_at),
          updated_at: frDateTimeShort(d.updated_at),
          statut: d.statut,
          icone: d.type_icon ?? `${config.publicUrl}/assets/empty.svg`,
          date: frDateFull(todayIso(new Date(d.created_at))),
          file: fileMedia && mediaMap.get(fileMedia) ? signedMediaUrl(mediaMap.get(fileMedia) as MediaRow) : null,
          reponses: reps.map((r) => ({
            label: r.label,
            reponse: r.reponse,
            file: r.media_id && mediaMap.get(r.media_id) ? signedMediaUrl(mediaMap.get(r.media_id) as MediaRow) : null,
          })),
        };
      });
      botiSend(
        res,
        listEnvelope({
          data,
          translation: { title: 'Demandes', download: 'Télécharger' },
          emptyText: 'Aucune demande pour le moment',
        }),
      );
    }),
  );

  router.get(
    '/nouvelle-demande',
    botiAuth,
    botiRoute(async (req, res) => {
      const id = queryField(req, 'id') ?? paramField(req, 'id');
      const types = id
        ? await many<Record<string, any>>('SELECT * FROM demande_types WHERE id = $1 ORDER BY ordre, id', [id])
        : await many<Record<string, any>>('SELECT * FROM demande_types ORDER BY ordre, id');
      const data = types.map((t) => ({
        id: t.id,
        label: t.label,
        icon: t.icon,
        questions: Array.isArray(t.questions) ? t.questions : [],
      }));
      botiSend(
        res,
        listEnvelope({
          data,
          translation: {
            title: 'Nouvelle demande',
            terminer: 'Terminer',
            slectOkText: 'OK',
            slectFermerText: 'Fermer',
          },
          emptyText: 'Aucun type de demande disponible',
        }),
      );
    }),
  );

  router.post(
    '/nouvelle-demande',
    botiAuth,
    botiRoute(async (req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const ctx = getCtx(res);
      const typeId = bodyField(req, 'type_id') ?? bodyField(req, 'type') ?? bodyField(req, 'id');
      const type = typeId
        ? await one<Record<string, any>>('SELECT * FROM demande_types WHERE id = $1', [typeId])
        : null;
      if (!type) {
        botiSend(res, botiError('Type de demande introuvable'));
        return;
      }
      const id = crypto.randomUUID();
      const now = new Date();
      await query(
        `INSERT INTO demandes (id, type_id, parent_id, student_id, statut, cree, created_at, updated_at)
         VALUES ($1, $2, $3, $4, 'En Cours', 'Demande', $5, $5)`,
        [id, type.id, ctx.parentId, student.id, now],
      );
      const rawReponses = bodyField(req, 'reponses');
      if (rawReponses) {
        try {
          const parsed = JSON.parse(rawReponses) as Array<{ label?: string; reponse?: string }>;
          if (Array.isArray(parsed)) {
            for (const [index, item] of parsed.entries()) {
              await query(
                `INSERT INTO demande_reponses (id, demande_id, label, reponse, ordre)
                 VALUES ($1, $2, $3, $4, $5)`,
                [crypto.randomUUID(), id, item.label ?? 'Autres détails', item.reponse ?? '', index],
              );
            }
          }
        } catch {
          // ignore invalid optional reponses payload
        }
      }
      botiSend(res, botiOk({ id, msg: 'Demande envoyée' }));
    }),
  );

  return router;
}
