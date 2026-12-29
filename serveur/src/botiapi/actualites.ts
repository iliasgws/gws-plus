import crypto from 'node:crypto';
import { Router } from 'express';
import { getConfig } from '../config.js';
import { many, one, query } from '../db.js';
import { frDateTimeDisplay, frDateTimeIso, frDateTimeShort } from '../dates.js';
import { signedMediaUrl as signedUrl, type MediaRow } from '../media.js';
import {
  attachmentFromMedia,
  bodyField,
  botiAuth,
  botiError,
  botiOk,
  botiRoute,
  botiSend,
  fullStudentName,
  getCtx,
  listEnvelope,
  loadMediaMap,
  paramField,
  queryField,
  type StudentRow,
} from './common.js';

function teacherName(row: Record<string, any> | undefined | null): string {
  if (!row) return '';
  return [row.auteur_prenom, row.auteur_nom].filter(Boolean).join(' ').trim();
}

async function loadPostsWithRelations(whereClause = 'a.visible = true', params: unknown[] = []) {
  const posts = await many<Record<string, any>>(
    `SELECT a.*, s.prenom AS auteur_prenom, s.nom AS auteur_nom
     FROM actualites a LEFT JOIN staff_users s ON s.id = a.auteur_id
     WHERE ${whereClause}
       AND (a.date_expiration IS NULL OR a.date_expiration > now())
     ORDER BY a.date_publication DESC, a.id DESC`,
    params,
  );
  const ids = posts.map((p) => p.id as string);
  const [mediasRows, imagesRows, commentsRows, questionsRows] = await Promise.all([
    ids.length
      ? many<Record<string, any>>(
          `SELECT am.actualite_id, am.label, am.ordre, m.*
           FROM actualite_medias am JOIN medias m ON m.id = am.media_id
           WHERE am.actualite_id = ANY($1::text[]) ORDER BY am.ordre, m.id`,
          [ids],
        )
      : Promise.resolve([]),
    ids.length
      ? many<Record<string, any>>(
          `SELECT ai.actualite_id, ai.ordre, m.*
           FROM actualite_images ai JOIN medias m ON m.id = ai.media_id
           WHERE ai.actualite_id = ANY($1::text[]) ORDER BY ai.ordre, m.id`,
          [ids],
        )
      : Promise.resolve([]),
    ids.length
      ? many<Record<string, any>>(
          `SELECT * FROM actualite_commentaires WHERE actualite_id = ANY($1::text[]) AND visible = true ORDER BY date ASC`,
          [ids],
        )
      : Promise.resolve([]),
    ids.length
      ? many<Record<string, any>>(
          `SELECT * FROM actualite_questions WHERE actualite_id = ANY($1::text[]) ORDER BY ordre, id`,
          [ids],
        )
      : Promise.resolve([]),
  ]);

  const mediaIds = [
    ...posts.map((p) => p.image_media_id as string | null),
    ...mediasRows.filter((r) => (r as any).id).map((r) => (r as any).id as string),
    ...imagesRows.filter((r) => (r as any).id).map((r) => (r as any).id as string),
  ];
  const mediaMap = await loadMediaMap(mediaIds);

  const filesByPost = new Map<string, MediaRow[]>();
  for (const row of mediasRows) {
    const media: MediaRow = {
      id: row.id as string,
      storage_key: row.storage_key as string,
      original_name: row.original_name as string,
      mime_type: row.mime_type as string,
      size_bytes: row.size_bytes as number,
      sha256: (row.sha256 as string) ?? null,
    };
    const list = filesByPost.get(row.actualite_id as string) ?? [];
    list.push(media);
    filesByPost.set(row.actualite_id as string, list);
  }
  const imagesByPost = new Map<string, MediaRow[]>();
  for (const row of imagesRows) {
    const media: MediaRow = {
      id: row.id as string,
      storage_key: row.storage_key as string,
      original_name: row.original_name as string,
      mime_type: row.mime_type as string,
      size_bytes: row.size_bytes as number,
      sha256: (row.sha256 as string) ?? null,
    };
    const list = imagesByPost.get(row.actualite_id as string) ?? [];
    list.push(media);
    imagesByPost.set(row.actualite_id as string, list);
  }
  const commentsByPost = new Map<string, Array<Record<string, any>>>();
  for (const c of commentsRows) {
    const list = commentsByPost.get(c.actualite_id as string) ?? [];
    list.push(c);
    commentsByPost.set(c.actualite_id as string, list);
  }
  const questionsByPost = new Map<string, Array<Record<string, any>>>();
  for (const q of questionsRows) {
    const list = questionsByPost.get(q.actualite_id as string) ?? [];
    list.push(q);
    questionsByPost.set(q.actualite_id as string, list);
  }
  return { posts, mediaMap, filesByPost, imagesByPost, commentsByPost, questionsByPost };
}

function listCard(
  post: Record<string, any>,
  mediaMap: Map<string, MediaRow>,
  files: MediaRow[],
  vuLe: Date | null,
): Record<string, unknown> {
  const attachments = files.map((m) => attachmentFromMedia(m, (m as any).label));
  const imageMedia = post.image_media_id ? mediaMap.get(post.image_media_id as string) : null;
  const image = imageMedia ? signedUrl(imageMedia) : null;
  const auteur = teacherName(post);
  return {
    id: post.id,
    title: post.titre,
    categorie: post.categorie,
    date: frDateTimeDisplay(post.date_publication),
    intro: vuLe
      ? `<span>👁 Vu le ${frDateTimeShort(vuLe)}</span>`
      : post.intro ?? null,
    bookmark: null,
    file: attachments[0] ?? null,
    file_test: null,
    files: attachments.length ? attachments : null,
    permitComments: Boolean(post.permit_comments),
    permitNewComments: Boolean(post.permit_new_comments),
    permitQuiz: Boolean(post.permit_quiz),
    reponses: null,
    quiz: [],
    user: auteur ? { nom: auteur, nomcomplet: auteur } : null,
    image,
  };
}

export function buildActualitesRouter(): Router {
  const router = Router();
  const config = getConfig();

  async function readLectures(studentId: string | undefined, postIds: string[]): Promise<Map<string, Date>> {
    const map = new Map<string, Date>();
    if (!studentId || postIds.length === 0) return map;
    const rows = await many<{ actualite_id: string; vu_le: Date }>(
      'SELECT actualite_id, vu_le FROM actualite_lectures WHERE student_id = $1 AND actualite_id = ANY($2::text[])',
      [studentId, postIds],
    );
    for (const row of rows) map.set(row.actualite_id, new Date(row.vu_le));
    return map;
  }

  async function listHandler(req: import('express').Request, res: import('express').Response) {
    const ctx = getCtx(res);
    const student = ctx.eleve as StudentRow | null;
    const { posts, mediaMap, filesByPost } = await loadPostsWithRelations();
    const lectures = await readLectures(student?.id, posts.map((p) => p.id as string));
    const startRaw = Number(queryField(req, 'start') ?? '0');
    const limitRaw = Number(queryField(req, 'limit') ?? '10');
    const limit = Number.isFinite(limitRaw) ? Math.min(50, Math.max(1, Math.trunc(limitRaw))) : 10;
    const start = Number.isFinite(startRaw) && startRaw > 0 ? Math.trunc(startRaw) : 0;
    // Quirk 1-based vérifié : start=0 -> page 1, start=10&limit=10 reprend le
    // dernier élément de la page 1 (index 9), start=11 est propre.
    const offset = start === 0 ? 0 : Math.max(0, start - 1);
    const page = posts.slice(offset, offset + limit);
    const data = page.map((p) =>
      listCard(p, mediaMap, filesByPost.get(p.id as string) ?? [], lectures.get(p.id as string) ?? null),
    );
    botiSend(
      res,
      listEnvelope({
        data,
        extras: {
          im_here: true,
          p_count: data.length,
          eleve: student ? fullStudentName(student) : '',
          Questionnaires: data.map(() => null),
          getQuestionnaires: data.map(() => []),
        },
        translation: { title: 'Nouveautés', label_author: 'Par' },
        emptyText: 'Vous n’avez aucune nouveauté <br> pour le moment',
      }),
    );
  }

  router.get('/nouveautes', botiAuth, botiRoute(listHandler));

  router.get(
    '/pinned_posts',
    botiAuth,
    botiRoute(async (_req, res) => {
      const ctx = getCtx(res);
      const student = ctx.eleve as StudentRow | null;
      const { posts, mediaMap, filesByPost } = await loadPostsWithRelations('a.visible = true AND a.epingle = true');
      const lectures = await readLectures(student?.id, posts.map((p) => p.id as string));
      const data = posts.map((p) =>
        listCard(p, mediaMap, filesByPost.get(p.id as string) ?? [], lectures.get(p.id as string) ?? null),
      );
      botiSend(
        res,
        listEnvelope({
          data,
          extras: {
            im_here: true,
            p_count: data.length,
            eleve: student ? fullStudentName(student) : '',
          },
          translation: { title: 'Nouveautés', label_author: 'Par' },
          emptyText: 'Vous n’avez aucune nouveauté <br> pour le moment',
        }),
      );
    }),
  );

  router.get(
    '/admin_nouveautes',
    botiAuth,
    botiRoute(async (_req, res) => {
      const { posts, mediaMap, filesByPost, imagesByPost } = await loadPostsWithRelations();
      const data = posts.map((p) => {
        const files = filesByPost.get(p.id as string) ?? [];
        const attachments = files.map((m) => attachmentFromMedia(m));
        const images = (imagesByPost.get(p.id as string) ?? []).map((m) => signedUrl(m));
        const image = p.image_media_id ? mediaMap.get(p.image_media_id as string) : null;
        return {
          ...listCard(p, mediaMap, files, null),
          description: p.description,
          date_publication: p.date_publication,
          images,
          file: attachments[0] ?? null,
          files: attachments,
          image: image ? signedUrl(image) : null,
        };
      });
      botiSend(
        res,
        listEnvelope({
          data,
          translation: { title: 'Nouveautés', label_author: 'Par' },
          emptyText: 'Aucune nouveauté',
        }),
      );
    }),
  );

  router.get(
    '/post_view',
    botiAuth,
    botiRoute(async (req, res) => {
      const ctx = getCtx(res);
      const student = ctx.eleve as StudentRow | null;
      const postId = paramField(req, 'post');
      if (!postId) {
        botiSend(res, botiError('Actualité introuvable'));
        return;
      }
      const { posts, mediaMap, filesByPost, imagesByPost, commentsByPost, questionsByPost } =
        await loadPostsWithRelations('a.visible = true AND a.id = $1', [postId]);
      const post = posts[0];
      if (!post) {
        botiSend(res, botiError('Actualité introuvable'));
        return;
      }
      if (student) {
        await query(
          `INSERT INTO actualite_lectures (actualite_id, student_id, vu_le)
           VALUES ($1, $2, now())
           ON CONFLICT (actualite_id, student_id) DO UPDATE SET vu_le = now()`,
          [postId, student.id],
        );
      }
      const files = (filesByPost.get(postId) ?? []).map((m) => attachmentFromMedia(m));
      const images = (imagesByPost.get(postId) ?? []).map((m) => signedUrl(m));
      const imageMedia = post.image_media_id ? mediaMap.get(post.image_media_id as string) : null;
      const comments = commentsByPost.get(postId) ?? [];
      const questions = questionsByPost.get(postId) ?? [];
      const answers = student && questions.length
        ? await many<Record<string, any>>(
            'SELECT * FROM actualite_reponses WHERE student_id = $1 AND question_id = ANY($2::text[])',
            [student.id, questions.map((q) => q.id as string)],
          )
        : [];
      const answerByQuestion = new Map(answers.map((a) => [a.question_id as string, a.res as string]));
      const auteur = teacherName(post);
      const postObj = {
        id: post.id,
        title: post.titre,
        categorie: post.categorie,
        date: frDateTimeIso(post.date_publication),
        description: post.description,
        intro: post.intro ?? null,
        image: imageMedia ? signedUrl(imageMedia) : null,
        bookmark: null,
        permitComments: Boolean(post.permit_comments),
        permitNewComments: Boolean(post.permit_new_comments),
        permitQuiz: Boolean(post.permit_quiz),
        quiz: questions.map((q) => ({
          label: q.label,
          alias: q.alias,
          reponses: q.reponses ?? [],
          res: answerByQuestion.get(q.id as string) ?? null,
        })),
        files: files.length ? files : null,
        file: files[0] ?? null,
        file_test: null,
        reponses: null,
        user: auteur ? { nom: auteur, nomcomplet: auteur } : null,
        DatePublication: post.date_publication,
        DateExpiration: post.date_expiration,
        Parents: null,
        cat: post.categorie,
        promo: {},
        visible: Boolean(post.visible),
      };
      const commentaires = comments
        .filter((c) => !c.parent_comment_id)
        .map((c) => {
          const replies = comments
            .filter((r) => r.parent_comment_id === c.id)
            .map((r) => ({
              id: r.id,
              nom: r.auteur,
              auteur: r.auteur,
              commentaire: r.texte,
              texte: r.texte,
              date: frDateTimeIso(r.date),
              img: null,
            }));
          return {
            id: c.id,
            nom: c.auteur,
            auteur: c.auteur,
            commentaire: c.texte,
            texte: c.texte,
            date: frDateTimeIso(c.date),
            img: null,
            sousComment: replies,
          };
        });
      botiSend(
        res,
        botiOk({
          data: {
            canSendComment: false,
            commentaires,
            images,
            post: postObj,
          },
          empty: false,
          empty_icon: `${config.publicUrl}/assets/empty.svg`,
          empty_text: 'Aucune actualité',
          quiz: questions.map((q) => ({
            label: q.label,
            alias: q.alias,
            reponses: q.reponses ?? [],
            res: answerByQuestion.get(q.id as string) ?? null,
          })),
          translation: {
            commentaires: 'Commentaires',
            download: 'Télécharger',
            hideMore: 'Réduire',
            label_author: 'Par',
            no_commentaires: 'Aucun commentaire',
            seeMore: 'Voir plus',
            sousCommentPlaceholder: 'Répondre…',
            votre_commentaire: 'Votre commentaire',
          },
          preventScreenshot: false,
        }),
      );
    }),
  );

  router.post(
    '/nouveautes',
    botiAuth,
    botiRoute(async (req, res) => {
      const ctx = getCtx(res);
      const student = ctx.eleve as StudentRow | null;
      const postId = bodyField(req, 'post') ?? '';
      const post = postId
        ? await one<Record<string, any>>('SELECT * FROM actualites WHERE id = $1 AND visible = true', [postId])
        : null;
      if (!post) {
        botiSend(res, botiError('Actualité introuvable'));
        return;
      }
      const alias = bodyField(req, 'alias_question');
      if (alias !== undefined) {
        const question = await one<Record<string, any>>(
          'SELECT * FROM actualite_questions WHERE actualite_id = $1 AND alias = $2',
          [postId, alias],
        );
        if (!question || !post.permit_quiz) {
          botiSend(res, botiError('Question introuvable'));
          return;
        }
        const resValue = bodyField(req, 'res') ?? '';
        if (!student) {
          botiSend(res, botiError('Aucun élève associé à ce compte'));
          return;
        }
        await query(
          `INSERT INTO actualite_reponses (id, question_id, student_id, res)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (question_id, student_id) DO UPDATE SET res = EXCLUDED.res, created_at = now()`,
          [crypto.randomUUID(), question.id, student.id, resValue],
        );
        botiSend(res, botiOk({ res: resValue }));
        return;
      }
      const texte = bodyField(req, 'commentaire') ?? '';
      if (!texte.trim()) {
        botiSend(res, botiError('Commentaire vide'));
        return;
      }
      if (!post.permit_comments || !post.permit_new_comments) {
        botiSend(res, botiError('Les commentaires sont désactivés pour cette actualité'));
        return;
      }
      const replyTo = bodyField(req, 'replyTo');
      let parentCommentId: string | null = null;
      if (replyTo) {
        const parentComment = await one<Record<string, any>>(
          'SELECT * FROM actualite_commentaires WHERE id = $1 AND actualite_id = $2 AND visible = true',
          [replyTo, postId],
        );
        if (parentComment) parentCommentId = parentComment.id as string;
      }
      const author =
        ctx.accountKind === 'parent'
          ? [ctx.parent?.prenom, ctx.parent?.nom].filter(Boolean).join(' ').trim() || 'Parent'
          : student
            ? fullStudentName(student)
            : 'Utilisateur';
      const id = crypto.randomUUID();
      const now = new Date();
      await query(
        `INSERT INTO actualite_commentaires (id, actualite_id, parent_comment_id, auteur, eleve_id, texte, date, visible)
         VALUES ($1, $2, $3, $4, $5, $6, $7, true)`,
        [id, postId, parentCommentId, author, student?.id ?? null, texte, now],
      );
      botiSend(
        res,
        botiOk({
          commentaire: {
            id,
            nom: author,
            auteur: author,
            commentaire: texte,
            texte,
            date: frDateTimeIso(now),
            img: null,
          },
        }),
      );
    }),
  );

  return router;
}
