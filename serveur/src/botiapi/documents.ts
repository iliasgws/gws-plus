import crypto from 'node:crypto';
import { Router } from 'express';
import { getConfig } from '../config.js';
import { many, one, query } from '../db.js';
import { frDateFull, frDateTimeIso } from '../dates.js';
import { signedMediaUrl, type MediaRow } from '../media.js';
import {
  attachmentFromMedia,
  bodyField,
  botiAuth,
  botiError,
  botiOk,
  botiRoute,
  botiSend,
  getCtx,
  listEnvelope,
  loadMediaMap,
  paramField,
  queryField,
  requireEleve,
} from './common.js';

function fullName(row: Record<string, any> | null | undefined): string {
  if (!row) return '';
  return [row.prenom, row.nom].filter(Boolean).join(' ').trim();
}

export function buildDocumentsRouter(): Router {
  const router = Router();
  const config = getConfig();

  router.get(
    '/bibliotheque',
    botiAuth,
    botiRoute(async (req, res) => {
      const unite = paramField(req, 'unite');
      if (unite && unite.trim()) {
        const rows = await many<Record<string, any>>(
          `SELECT r.*, s.prenom AS auteur_prenom, s.nom AS auteur_nom,
                  m.nom AS matiere_nom
           FROM bibliotheque_ressources r
           LEFT JOIN staff_users s ON s.id = r.auteur_id
           LEFT JOIN matieres m ON m.id = r.matiere_id
           WHERE r.matiere_id = $1 AND r.visible = true
           ORDER BY r.ordre, r.id`,
          [unite.trim()],
        );
        const ids = rows.map((r) => r.id as string);
        const files = ids.length
          ? await many<Record<string, any>>(
              `SELECT bf.ressource_id, bf.filename, bf.ordre, m.*
               FROM bibliotheque_fichiers bf JOIN medias m ON m.id = bf.media_id
               WHERE bf.ressource_id = ANY($1::text[]) ORDER BY bf.ordre, m.id`,
              [ids],
            )
          : [];
        const mediaMap = await loadMediaMap([
          ...rows.map((r) => r.image_media_id as string | null),
          ...files.map((f) => f.id as string),
        ]);
        const firstFileByRes = new Map<string, Record<string, any>>();
        for (const f of files) {
          if (!firstFileByRes.has(f.ressource_id as string)) firstFileByRes.set(f.ressource_id as string, f);
        }
        const data = rows.map((r) => {
          const first = firstFileByRes.get(r.id as string);
          const imageMedia = r.image_media_id ? mediaMap.get(r.image_media_id as string) : null;
          return {
            id: r.id,
            color: String(r.couleur ?? '558c4c').replace(/^#/, ''),
            title: r.titre,
            categorie: r.categorie,
            date: frDateFull(r.date_publication),
            file: first
              ? {
                  text: 'Télécharger',
                  link: first.filename,
                  path: first.filename,
                  mime: { type: first.mime_type, ext: 'link' },
                  filename: first.filename,
                }
              : null,
            image: imageMedia ? signedMediaUrl(imageMedia) : null,
            intro: null,
            description: r.description || null,
            image_color: '',
            by: [r.auteur_prenom, r.auteur_nom].filter(Boolean).join(' ').trim(),
          };
        });
        botiSend(
          res,
          listEnvelope({
            data,
            translation: {
              by: 'Par',
              vue_btn: 'Visualiser',
              no_data: { img: `${config.publicUrl}/assets/empty.svg`, label: 'Aucune donnée pour le moment.' },
            },
            emptyText: 'Aucune ressource dans cette matière',
          }),
        );
        return;
      }

      const units = await many<Record<string, any>>(
        `SELECT m.id, m.nom, m.couleur, m.icone_media_id,
                COUNT(r.id) FILTER (WHERE r.visible = true)::int AS count_resources
         FROM matieres m
         LEFT JOIN bibliotheque_ressources r ON r.matiere_id = m.id
         GROUP BY m.id
         HAVING COUNT(r.id) FILTER (WHERE r.visible = true) > 0
         ORDER BY m.ordre, m.id`,
      );
      const mediaMap = await loadMediaMap(units.map((u) => u.icone_media_id as string | null));
      const unites = units.map((u) => ({
        id: u.id,
        label: u.nom,
        icon: u.icone_media_id && mediaMap.get(u.icone_media_id)
          ? signedMediaUrl(mediaMap.get(u.icone_media_id) as MediaRow)
          : '',
        color: u.couleur ?? '#33a6e1',
        count_resources: String(u.count_resources),
        has_new: false,
      }));
      botiSend(
        res,
        botiOk({
          empty: unites.length === 0,
          empty_icon: `${config.publicUrl}/assets/empty.svg`,
          empty_text: 'Aucune ressource disponible',
          data: [],
          '0': { label_new_ressource: 'Nouvelles ressources en lignes !!' },
          unites,
          translation: {
            ressources: 'Ressources',
            no_data: { img: `${config.publicUrl}/assets/empty.svg`, label: 'Aucune donnée pour le moment.' },
          },
        }),
      );
    }),
  );

  router.get(
    '/ressource_details',
    botiAuth,
    botiRoute(async (req, res) => {
      const ressourceId = paramField(req, 'ressource');
      if (!ressourceId) {
        botiSend(res, botiError('Ressource introuvable'));
        return;
      }
      const resource = await one<Record<string, any>>(
        `SELECT r.*, m.nom AS matiere_nom, m.couleur AS matiere_couleur
         FROM bibliotheque_ressources r
         LEFT JOIN matieres m ON m.id = r.matiere_id
         WHERE r.id = $1 AND r.visible = true`,
        [ressourceId],
      );
      if (!resource) {
        botiSend(res, botiError('Ressource introuvable'));
        return;
      }
      const files = await many<Record<string, any>>(
        `SELECT bf.filename, bf.ordre, m.*
         FROM bibliotheque_fichiers bf JOIN medias m ON m.id = bf.media_id
         WHERE bf.ressource_id = $1 ORDER BY bf.ordre, m.id`,
        [ressourceId],
      );
      const mediaMap = await loadMediaMap([
        resource.image_media_id as string | null,
        ...files.map((f) => f.id as string),
      ]);
      const imageMedia = resource.image_media_id ? mediaMap.get(resource.image_media_id as string) : null;
      const filesJson = files.map((f) => {
        const media: MediaRow = {
          id: f.id as string,
          storage_key: f.storage_key as string,
          original_name: (f.filename as string) || (f.original_name as string),
          mime_type: f.mime_type as string,
          size_bytes: f.size_bytes as number,
          sha256: (f.sha256 as string) ?? null,
        };
        const url = signedMediaUrl(media);
        return {
          text: `Télécharger la pièce jointe ${media.original_name}`,
          link: url,
          path: url,
          type: 'file',
          mime: { type: media.mime_type, ext: 'file' },
          filename: media.original_name,
        };
      });
      botiSend(
        res,
        botiOk({
          empty_date: { img: `${config.publicUrl}/assets/empty.svg`, label: 'Aucune donnée pour le moment.' },
          groupe: 'Toutes les Classes',
          title: 'ressources',
          translation: [],
          data: {
            id: resource.id,
            title: resource.titre,
            categorie: resource.categorie,
            date: null,
            description: resource.description ?? '',
            files: filesJson,
            matiere: resource.matiere_nom ?? '',
            matiereId: resource.matiere_id,
            image: imageMedia ? signedMediaUrl(imageMedia) : null,
          },
        }),
      );
    }),
  );

  router.get(
    '/ressources_v2',
    botiAuth,
    botiRoute(async (req, res) => {
      const search = (queryField(req, 'search') ?? '').trim();
      const rows = await many<Record<string, any>>(
        `SELECT q.*, m.nom AS matiere_nom
         FROM quiz q LEFT JOIN matieres m ON m.id = q.matiere_id
         WHERE q.visible = true
           AND ($1 = '' OR q.label ILIKE '%' || $1 || '%' OR COALESCE(m.nom, '') ILIKE '%' || $1 || '%')
         ORDER BY q.id`,
        [search],
      );
      const mediaMap = await loadMediaMap(rows.map((r) => r.image_media_id as string | null));
      const data = rows.map((q) => {
        const imageMedia = q.image_media_id ? mediaMap.get(q.image_media_id as string) : null;
        return {
          id: q.id,
          matiere_id: q.matiere_id ?? '',
          matiere: q.matiere_nom ?? '',
          label: q.label,
          presentation: q.presentation ?? null,
          type: 'quiz',
          color: q.couleur ?? '#33a6e1',
          icon: imageMedia ? signedMediaUrl(imageMedia) : `${config.publicUrl}/assets/empty.svg`,
        };
      });
      botiSend(
        res,
        listEnvelope({
          data,
          extras: { logo: '', no_play: 'Télécharger la pièce jointe' },
          translation: { title: 'Ressources', quiz: 'Quiz', _quiz: 'Quiz' },
          emptyText: 'Aucune ressource disponible',
        }),
      );
    }),
  );

  router.get(
    '/quiz',
    botiAuth,
    botiRoute(async (req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const quizId = paramField(req, 'quiz_id');
      const translation = {
        title: 'Ressources',
        quiz: 'Quiz',
        _quiz: 'Quiz',
        matiere_placeholder: 'filtrer par matiere',
      };

      if (quizId && quizId.trim()) {
        const quiz = await one<Record<string, any>>(
          `SELECT q.*, m.nom AS matiere_nom
           FROM quiz q LEFT JOIN matieres m ON m.id = q.matiere_id
           WHERE q.id = $1 AND q.visible = true`,
          [quizId.trim()],
        );
        if (!quiz) {
          botiSend(res, botiError('Quiz introuvable'));
          return;
        }
        const questions = await many<Record<string, any>>(
          'SELECT * FROM quiz_questions WHERE quiz_id = $1 ORDER BY ordre, id',
          [quiz.id],
        );
        const qIds = questions.map((q) => q.id as string);
        const reponses = qIds.length
          ? await many<Record<string, any>>(
              'SELECT * FROM quiz_reponses WHERE question_id = ANY($1::text[]) ORDER BY ordre, id',
              [qIds],
            )
          : [];
        const mediaMap = await loadMediaMap([
          quiz.image_media_id as string | null,
          ...questions.map((q) => q.image_media_id as string | null),
        ]);
        const repByQuestion = new Map<string, Array<Record<string, any>>>();
        for (const r of reponses) {
          const list = repByQuestion.get(r.question_id as string) ?? [];
          list.push(r);
          repByQuestion.set(r.question_id as string, list);
        }
        const imageMedia = quiz.image_media_id ? mediaMap.get(quiz.image_media_id as string) : null;
        const lastPlay = await one<Record<string, any>>(
          `SELECT * FROM quiz_tentatives WHERE quiz_id = $1 AND student_id = $2
           ORDER BY created_at DESC LIMIT 1`,
          [quiz.id, student.id],
        );
        const data = {
          quiz_id: quiz.id,
          label: quiz.label,
          matiere: quiz.matiere_nom ?? '',
          color: quiz.couleur ?? '#33a6e1',
          niveau: quiz.niveau ?? '',
          image: imageMedia ? signedMediaUrl(imageMedia) : null,
          questions: questions.map((q) => {
            const qImage = q.image_media_id ? mediaMap.get(q.image_media_id as string) : null;
            return {
              question: q.question,
              alias: q.alias ?? '',
              answer: { answer: '', correct: q.bonne_reponse, answered: null },
              image: qImage ? signedMediaUrl(qImage) : null,
              temps_reponse: Number(q.temps_reponse ?? 60),
              reponses: (repByQuestion.get(q.id as string) ?? []).map((r) => ({
                reponse: r.reponse,
                correct: Boolean(r.correct),
              })),
            };
          }),
          minutes: quiz.minutes ?? '05:00',
          can_play: Boolean(quiz.can_play),
          can_replay: Boolean(quiz.can_replay),
        };
        const payload: Record<string, unknown> = {
          data,
          empty: false,
          no_play: 'Télécharger la pièce jointe',
          translation,
        };
        if (lastPlay) {
          payload.lastPlay = {
            id: lastPlay.id,
            date: frDateTimeIso(lastPlay.created_at),
            percent: `${lastPlay.percent} %`,
          };
        }
        botiSend(res, botiOk(payload));
        return;
      }

      const matieres = await many<{ id: string; nom: string }>('SELECT id, nom FROM matieres ORDER BY ordre, id');
      const startRaw = Number(queryField(req, 'start') ?? '0');
      const limitRaw = Number(queryField(req, 'limit') ?? '10');
      const limit = Number.isFinite(limitRaw) ? Math.min(50, Math.max(1, Math.trunc(limitRaw))) : 10;
      const start = Number.isFinite(startRaw) && startRaw > 0 ? Math.trunc(startRaw) : 0;
      const offset = start === 0 ? 0 : Math.max(0, start - 1);
      const rows = await many<Record<string, any>>(
        `SELECT q.*, m.nom AS matiere_nom
         FROM quiz q LEFT JOIN matieres m ON m.id = q.matiere_id
         WHERE q.visible = true ORDER BY q.id LIMIT $1 OFFSET $2`,
        [limit, offset],
      );
      const mediaMap = await loadMediaMap(rows.map((r) => r.image_media_id as string | null));
      const data = rows.map((q) => {
        const imageMedia = q.image_media_id ? mediaMap.get(q.image_media_id as string) : null;
        const url = imageMedia ? signedMediaUrl(imageMedia) : '';
        return {
          id: q.id,
          matieres: q.matiere_id ? [{ id: q.matiere_id, label: q.matiere_nom ?? '' }] : [],
          label: q.label,
          presentation: q.presentation ?? null,
          type: 'quiz',
          color: q.couleur ?? '#33a6e1',
          icon: url,
          images: url ? [url] : [],
          matiere_id: q.matiere_id ?? '',
        };
      });
      botiSend(
        res,
        listEnvelope({
          data,
          extras: {
            logo: '',
            no_play: 'Télécharger la pièce jointe',
            matieres: matieres.map((m) => ({ id: m.id, label: m.nom })),
          },
          translation,
          emptyText: 'Aucun quiz disponible',
        }),
      );
    }),
  );

  router.post(
    '/quiz',
    botiAuth,
    botiRoute(async (req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const ctx = getCtx(res);
      const quizId = bodyField(req, 'quiz_id');
      if (!quizId) {
        botiSend(res, botiError('Quiz introuvable'));
        return;
      }
      const quiz = await one<Record<string, any>>('SELECT * FROM quiz WHERE id = $1 AND visible = true', [quizId]);
      if (!quiz) {
        botiSend(res, botiError('Quiz introuvable'));
        return;
      }
      const storedQuestions = await many<Record<string, any>>(
        'SELECT * FROM quiz_questions WHERE quiz_id = $1 ORDER BY ordre, id',
        [quizId],
      );
      if (storedQuestions.length === 0) {
        botiSend(res, botiError('Quiz sans questions'));
        return;
      }
      let submitted: Array<Record<string, any>> = [];
      const rawQuestions = bodyField(req, 'questions');
      if (rawQuestions) {
        try {
          const parsed = JSON.parse(rawQuestions);
          if (Array.isArray(parsed)) submitted = parsed;
        } catch {
          submitted = [];
        }
      }
      let score = 0;
      let timeSeconds = 0;
      const answersSummary: Array<Record<string, unknown>> = [];
      for (let i = 0; i < storedQuestions.length; i++) {
        const q = storedQuestions[i];
        const answer = (submitted[i]?.answer ?? {}) as Record<string, any>;
        const chosen = typeof answer.answer === 'string' ? answer.answer : '';
        const correct = chosen.trim().toLocaleLowerCase('fr') === String(q.bonne_reponse ?? '').trim().toLocaleLowerCase('fr') && chosen.trim() !== '';
        if (correct) score++;
        const spent = Number(answer.answered);
        const spentSeconds = Number.isFinite(spent) ? Math.max(0, Math.min(Number(q.temps_reponse ?? 60), Math.round(spent))) : 0;
        timeSeconds += spentSeconds;
        answersSummary.push({ question_id: q.id, answer: chosen, correct, seconds: spentSeconds });
      }
      const total = storedQuestions.length;
      const percent = total > 0 ? Math.round((score / total) * 100) : 0;
      const attemptId = crypto.randomUUID();
      await query(
        `INSERT INTO quiz_tentatives (id, quiz_id, student_id, score, total, percent, time_seconds, answers)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb)`,
        [attemptId, quizId, student.id, score, total, percent, timeSeconds, JSON.stringify(answersSummary)],
      );
      const minutes = Math.floor(timeSeconds / 60);
      const seconds = timeSeconds % 60;
      const time = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
      botiSend(
        res,
        botiOk({
          score: `${score}/${total}`,
          time,
          can_replay: Boolean(quiz.can_replay),
          data: [],
          eleve_id: student.id,
          user_id: ctx.userId,
          parent_id: ctx.parentId,
        }),
      );
    }),
  );

  return router;
}
