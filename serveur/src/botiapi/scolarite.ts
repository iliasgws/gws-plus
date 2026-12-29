import crypto from 'node:crypto';
import { Router } from 'express';
import {
  addDaysIso,
  dayOfWeekIso,
  frDateCard,
  frDateEnglishShort,
  frDateLe,
  frDateNumeric,
  frDateFull,
  frDateTimeIso,
  frPublication,
  frDateLabelWeek,
  mondayOfIso,
  parseIsoDate,
  parseLooseDate,
  toIsoDateString,
  todayIso,
} from '../dates.js';
import { getConfig } from '../config.js';
import { many, one, query } from '../db.js';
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
  parseNumber,
  requireEleve,
  uploadedFiles,
  type StudentRow,
} from './common.js';

function mimeFromExtension(ext: string | undefined, fallback = 'application/octet-stream'): string {
  const value = (ext ?? '').toLowerCase().replace(/^\./, '');
  const map: Record<string, string> = {
    pdf: 'application/pdf',
    png: 'image/png',
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    gif: 'image/gif',
    webp: 'image/webp',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    m4a: 'audio/mp4',
    mp3: 'audio/mpeg',
    mp4: 'video/mp4',
    ogg: 'audio/ogg',
    wav: 'audio/wav',
    txt: 'text/plain',
  };
  return map[value] ?? fallback;
}

function teacherName(row: Record<string, unknown>): string {
  const pret = (row.enseignant_prenom ?? row.prenom) as string | undefined;
  const nom = (row.enseignant_nom ?? row.nom) as string | undefined;
  return [pret, nom].filter(Boolean).join(' ').trim();
}

function numericText(value: unknown, fallback = ''): string {
  if (value === null || value === undefined || value === '') return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  return String(Math.round(n * 100) / 100);
}

type DevoirMediaRow = MediaRow & { devoir_id: string; label: string | null; ordre: number };

async function loadDevoirMediaMap(devoirIds: string[]): Promise<Map<string, DevoirMediaRow[]>> {
  const map = new Map<string, DevoirMediaRow[]>();
  if (devoirIds.length === 0) return map;
  const rows = await many<DevoirMediaRow>(
    `SELECT m.*, dm.devoir_id, dm.label, dm.ordre
     FROM devoir_medias dm JOIN medias m ON m.id = dm.media_id
     WHERE dm.devoir_id = ANY($1::text[])
     ORDER BY dm.ordre, m.id`,
    [devoirIds],
  );
  for (const row of rows) {
    const list = map.get(row.devoir_id) ?? [];
    list.push(row);
    map.set(row.devoir_id, list);
  }
  return map;
}

async function loadSoumissions(
  studentId: string,
  devoirIds: string[],
): Promise<Map<string, { fait: boolean; file_sent: boolean; files: Array<Record<string, unknown>> }>> {
  const map = new Map<string, { fait: boolean; file_sent: boolean; files: Array<Record<string, unknown>> }>();
  if (devoirIds.length === 0) return map;
  const subs = await many<Record<string, unknown>>(
    `SELECT * FROM devoir_soumissions WHERE student_id = $1 AND devoir_id = ANY($2::text[])`,
    [studentId, devoirIds],
  );
  if (subs.length === 0) return map;
  const subIds = subs.map((s) => s.id as string);
  const copies = await many<Record<string, unknown>>(
    `SELECT dc.*, m.* , dc.filename AS copy_filename, dc.id AS copy_id
     FROM devoir_copies dc JOIN medias m ON m.id = dc.media_id
     WHERE dc.soumission_id = ANY($1::text[]) ORDER BY dc.ordre, dc.id`,
    [subIds],
  );
  const filesBySub = new Map<string, Array<Record<string, unknown>>>();
  for (const copy of copies) {
    const media: MediaRow = {
      id: copy.media_id as string,
      storage_key: copy.storage_key as string,
      original_name: (copy.filename as string) ?? (copy.original_name as string),
      mime_type: copy.mime_type as string,
      size_bytes: copy.size_bytes as number,
      sha256: (copy.sha256 as string) ?? null,
    };
    const url = signedMediaUrl(media);
    const list = filesBySub.get(copy.soumission_id as string) ?? [];
    list.push({
      name: copy.filename,
      filename: copy.filename,
      text: copy.filename,
      link: url,
      path: url,
    });
    filesBySub.set(copy.soumission_id as string, list);
  }
  for (const sub of subs) {
    map.set(sub.devoir_id as string, {
      fait: Boolean(sub.fait),
      file_sent: Boolean(sub.file_sent),
      files: filesBySub.get(sub.id as string) ?? [],
    });
  }
  return map;
}

export function buildDevoirsList(rows: Record<string, any>[], mediaMap: Map<string, DevoirMediaRow[]>, soumissions: Map<string, any>, today: string) {
  const rawItems: Array<Record<string, unknown>> = [];
  const aRemettre: Array<Record<string, unknown>> = [];
  const anciens: Array<Record<string, unknown>> = [];

  for (const d of rows) {
    const medias = mediaMap.get(d.id) ?? [];
    const attachments = medias.map((m) => attachmentFromMedia(m, m.label));
    const first = attachments[0] ?? null;
    const soum = soumissions.get(d.id) ?? { fait: false, file_sent: false, files: [] };
    const devoirFait = { files: soum.files, file_sent: soum.file_sent, fait: soum.fait };
    const dueIso = toIsoDateString(d.date_remise) || null;
    const raw: Record<string, unknown> = {
      id: d.id,
      title: d.titre,
      categorie: d.categorie,
      date: frDateTimeIso(d.date_publication),
      description: d.description,
      file: first,
      files: attachments,
      intro: null,
      user: null,
      image: null,
      testar: 'ar',
      matiere: d.matiere_nom ?? '',
      enseignant: teacherName(d),
      'de ': dueIso,
    };
    rawItems.push(raw);

    const card: Record<string, unknown> = {
      id: d.id,
      promo: {},
      title: d.titre,
      categorie: d.categorie,
      date: frDateCard(dueIso ?? frDateTimeIso(d.date_publication).slice(0, 10)),
      publication: frPublication(d.date_publication),
      date_remise: dueIso,
      description: d.description,
      matiere: d.matiere_nom ?? '',
      enseignant: teacherName(d),
      intro: null,
      user: null,
      file: first,
      files: attachments,
      devoir_fait: devoirFait,
    };
    if (!dueIso || dueIso >= today) aRemettre.push(card);
    else anciens.push(card);
  }
  return { rawItems, aRemettre, anciens };
}

export function buildScolariteRouter(): Router {
  const router = Router();
  const config = getConfig();

  router.get(
    '/devoirs',
    botiAuth,
    botiRoute(async (req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const detailId = paramField(req, 'devoir');
      if (detailId && detailId.trim()) {
        const rows = await many<Record<string, any>>(
          `SELECT d.*, m.nom AS matiere_nom, c.nom AS classe_nom,
                  e.prenom AS enseignant_prenom, e.nom AS enseignant_nom
           FROM devoirs d
           LEFT JOIN matieres m ON m.id = d.matiere_id
           LEFT JOIN classes c ON c.id = d.classe_id
           LEFT JOIN staff_users e ON e.id = d.enseignant_id
           WHERE d.id = $1 AND d.publie = true`,
          [detailId.trim()],
        );
        const d = rows[0];
        if (!d || (student.classe_id && d.classe_id !== student.classe_id)) {
          botiSend(res, botiError('Devoir introuvable'));
          return;
        }
        const mediaMap = await loadDevoirMediaMap([d.id]);
        const soumissions = await loadSoumissions(student.id, [d.id]);
        const built = buildDevoirsList([d], mediaMap, soumissions, todayIso());
        const card = built.aRemettre[0] ?? built.anciens[0] ?? {};
        const fait = Boolean((card.devoir_fait as Record<string, unknown>).fait);
        botiSend(
          res,
          botiOk({
            ...card,
            id: d.id,
            can_set_done: !fait,
            can_add_files: !Boolean((card.devoir_fait as Record<string, unknown>).file_sent),
            show_files: true,
          }),
        );
        return;
      }

      if (!student.classe_id) {
        botiSend(
          res,
          listEnvelope({
            data: [],
            extras: { devoirs_remettre: [], devoirs_ancien: [], restricted: { restricted: false, label: '', contact: '' } },
            translation: { title: 'Devoirs', label_devoir_td: 'Devoirs à remettre', label_old_devoir: 'Devoirs passés' },
            emptyText: 'Vous n’avez aucun devoir <br> pour le moment',
          }),
        );
        return;
      }
      const rows = await many<Record<string, any>>(
        `SELECT d.*, m.nom AS matiere_nom, c.nom AS classe_nom,
                e.prenom AS enseignant_prenom, e.nom AS enseignant_nom
         FROM devoirs d
         LEFT JOIN matieres m ON m.id = d.matiere_id
         LEFT JOIN classes c ON c.id = d.classe_id
         LEFT JOIN staff_users e ON e.id = d.enseignant_id
         WHERE d.publie = true AND d.classe_id = $1
         ORDER BY d.date_remise ASC NULLS LAST, d.date_publication DESC`,
        [student.classe_id],
      );
      const mediaMap = await loadDevoirMediaMap(rows.map((r) => r.id as string));
      const soumissions = await loadSoumissions(student.id, rows.map((r) => r.id as string));
      const { rawItems, aRemettre, anciens } = buildDevoirsList(rows, mediaMap, soumissions, todayIso());
      botiSend(
        res,
        listEnvelope({
          data: rawItems,
          extras: {
            devoirs_remettre: aRemettre,
            devoirs_ancien: anciens,
            restricted: { restricted: false, label: '', contact: '' },
          },
          translation: { title: 'Devoirs', label_devoir_td: 'Devoirs à remettre', label_old_devoir: 'Devoirs passés' },
          emptyText: 'Vous n’avez aucun devoir <br> pour le moment',
        }),
      );
    }),
  );

  router.post(
    '/devoirs_date_v2',
    botiAuth,
    botiRoute(async (req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const rawDevoir = bodyField(req, 'devoir');
      let devoirId = bodyField(req, 'devoir_id') ?? bodyField(req, 'id') ?? '';
      let encodedFiles: Array<{ name?: string; extention?: string; base64File?: string }> = [];
      if (rawDevoir) {
        try {
          const parsed = JSON.parse(rawDevoir) as { id?: string; files?: typeof encodedFiles };
          if (parsed.id) devoirId = String(parsed.id);
          if (Array.isArray(parsed.files)) encodedFiles = parsed.files;
        } catch {
          botiSend(res, botiError('Devoir illisible'));
          return;
        }
      }
      if (!devoirId) {
        botiSend(res, botiError('Devoir introuvable'));
        return;
      }
      const devoir = await one<Record<string, any>>('SELECT * FROM devoirs WHERE id = $1 AND publie = true', [devoirId]);
      if (!devoir || (student.classe_id && devoir.classe_id !== student.classe_id)) {
        botiSend(res, botiError('Devoir introuvable'));
        return;
      }

      const createdMediaIds: string[] = [];
      for (const item of encodedFiles) {
        const dataUrl = item.base64File ?? '';
        if (!dataUrl) continue;
        const match = /^data:([^;,]+)?(?:;base64)?,(.*)$/s.exec(dataUrl);
        const mime = match?.[1] ?? mimeFromExtension(item.extention);
        const base64 = match ? match[2] : dataUrl.replace(/^data:[^,]*,/, '');
        const buffer = Buffer.from(base64, 'base64');
        if (buffer.length === 0 || buffer.length > 15 * 1024 * 1024) {
          botiSend(res, botiError('Fichier trop volumineux ou vide'));
          return;
        }
        const name = item.name || `copie.${item.extention || 'bin'}`;
        const media = await createMedia({ buffer, originalName: name, mimeType: mime });
        createdMediaIds.push(media.id);
      }
      for (const upload of filesWithFieldPrefix(req, 'files')) {
        if (upload.size > 15 * 1024 * 1024) {
          botiSend(res, botiError('Fichier trop volumineux'));
          return;
        }
        const media = await createMedia({
          buffer: upload.buffer,
          originalName: upload.originalname,
          mimeType: upload.mimetype || mimeFromExtension(upload.originalname.split('.').pop()),
        });
        createdMediaIds.push(media.id);
      }

      const existing = await one<Record<string, any>>(
        'SELECT * FROM devoir_soumissions WHERE devoir_id = $1 AND student_id = $2',
        [devoirId, student.id],
      );
      let soumissionId = existing?.id as string | undefined;
      const fileSent = createdMediaIds.length > 0 ? true : Boolean(existing?.file_sent);
      if (!soumissionId) {
        soumissionId = crypto.randomUUID();
        await query(
          `INSERT INTO devoir_soumissions (id, devoir_id, student_id, fait, file_sent, submitted_at)
           VALUES ($1, $2, $3, true, $4, now())`,
          [soumissionId, devoirId, student.id, createdMediaIds.length > 0],
        );
      } else {
        await query(
          `UPDATE devoir_soumissions SET fait = true,
             file_sent = CASE WHEN $3 THEN true ELSE file_sent END,
             submitted_at = now()
           WHERE id = $1`,
          [soumissionId, devoirId, createdMediaIds.length > 0],
        );
      }
      if (createdMediaIds.length > 0) {
        await query('DELETE FROM devoir_copies WHERE soumission_id = $1', [soumissionId]);
        for (const [index, mediaId] of createdMediaIds.entries()) {
          const media = await one<MediaRow>('SELECT * FROM medias WHERE id = $1', [mediaId]);
          await query(
            `INSERT INTO devoir_copies (id, soumission_id, media_id, filename, ordre)
             VALUES ($1, $2, $3, $4, $5)`,
            [crypto.randomUUID(), soumissionId, mediaId, media?.original_name ?? 'copie', index],
          );
        }
      }
      const soumissions = await loadSoumissions(student.id, [devoirId]);
      const état = soumissions.get(devoirId) ?? { fait: true, file_sent: fileSent, files: [] };
      botiSend(
        res,
        botiOk({
          status: 202,
          message: 'Travail envoyé',
          fait: état.fait,
          file_sent: état.file_sent,
          files: état.files,
        }),
      );
    }),
  );

  router.get(
    '/cours_v2',
    botiAuth,
    botiRoute(async (req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const today = todayIso();
      const requested =
        parseLooseDate(req.query.next_week) ?? parseLooseDate(req.query.last_week) ?? null;
      const weekStart = mondayOfIso(requested ?? today);
      const weekEnd = addDaysIso(weekStart, 6);
      const nextWeek = addDaysIso(weekStart, 7);
      const lastWeek = addDaysIso(weekStart, -7);
      const settings = await one<{ show_cahier_text: boolean }>('SELECT show_cahier_text FROM school_settings WHERE id = 1');
      const days = Array.from({ length: 6 }, (_, i) => addDaysIso(weekStart, i));

      const slots = student.classe_id
        ? await many<Record<string, any>>(
            `SELECT e.*, m.nom AS matiere_nom, m.couleur AS matiere_couleur,
                    s.prenom AS enseignant_prenom, s.nom AS enseignant_nom
             FROM emploi_du_temps e
             LEFT JOIN matieres m ON m.id = e.matiere_id
             LEFT JOIN staff_users s ON s.id = e.enseignant_id
             WHERE e.classe_id = $1
             ORDER BY e.jour, e.heure_debut, e.id`,
            [student.classe_id],
          )
        : [];

      const cahiers = student.classe_id
        ? await many<Record<string, any>>(
            `SELECT ct.*, to_char(ct.date, 'YYYY-MM-DD') AS date_iso,
                    m.storage_key, m.original_name, m.mime_type, m.size_bytes, m.sha256
             FROM cahier_texte ct
             JOIN emploi_du_temps e ON e.id = ct.creneau_id
             LEFT JOIN medias m ON m.id = ct.media_id
             WHERE e.classe_id = $1 AND ct.date >= $2 AND ct.date <= $3`,
            [student.classe_id, weekStart, weekEnd],
          )
        : [];
      const cahierByKey = new Map<string, Record<string, any>>();
      for (const c of cahiers) {
        cahierByKey.set(`${c.creneau_id}|${c.date_iso}`, c);
      }

      const seances = days.map((date, index) => {
        const day = index + 1;
        const daySlots = slots
          .filter((s) => Number(s.jour) === day)
          .map((s) => {
            const cahier = cahierByKey.get(`${s.id}|${date}`);
            const hasFile = cahier && cahier.storage_key;
            const file = hasFile
              ? {
                  name: cahier.original_name,
                  link: signedMediaUrl({
                    storage_key: cahier.storage_key,
                  }),
                }
              : null;
            return {
              matiere: s.matiere_nom ?? '',
              matiere_intro: '',
              enseignant: teacherName(s),
              salle: s.salle ?? '',
              start: s.heure_debut,
              end: s.heure_fin,
              retard: false,
              absent: false,
              holiday: false,
              examen: false,
              links: [],
              files: file ? [file] : [],
              cahier_text: cahier?.html ?? '',
              cahier_text_file: file,
              html: cahier?.html ?? '',
            };
          });
        return {
          label: ['L', 'M', 'M', 'J', 'V', 'S'][index],
          day,
          date: frDateLe(date),
          seances: daySlots,
        };
      });

      const dow = dayOfWeekIso(today);
      const selectedDay = today >= weekStart && today <= addDaysIso(weekStart, 5) ? dow : 1;
      botiSend(
        res,
        botiOk({
          translation: {
            title: 'Emploi du temps',
            aucun_cours: 'Aucun cours cette semaine',
            cahie_de_texte: 'Cahier texte',
          },
          next_week: nextWeek,
          last_week: lastWeek,
          selected_day: selectedDay,
          label: frDateLabelWeek(weekStart, weekEnd),
          label_du: frDateLe(weekStart).replace(/^Le /, 'Du  '),
          label_au: frDateLe(weekEnd).replace(/^Le /, 'Au  '),
          seances,
          show_cahier_text: Boolean(settings?.show_cahier_text ?? true),
          restricted: { restricted: false, label: '', contact: '' },
        }),
      );
    }),
  );

  router.get(
    '/absences',
    botiAuth,
    botiRoute(async (_req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const absences = await many<Record<string, any>>(
        `SELECT * FROM absences WHERE student_id = $1 ORDER BY date DESC, id`,
        [student.id],
      );
      const ids = absences.map((a) => a.id as string);
      const seances = ids.length
        ? await many<Record<string, any>>(
            `SELECT s.*, m.nom AS matiere_nom, e.prenom AS enseignant_prenom, e.nom AS enseignant_nom
             FROM absence_seances s
             LEFT JOIN matieres m ON m.id = s.matiere_id
             LEFT JOIN staff_users e ON e.id = s.enseignant_id
             WHERE s.absence_id = ANY($1::text[]) ORDER BY s.ordre, s.id`,
            [ids],
          )
        : [];
      const seancesByAbsence = new Map<string, Array<Record<string, unknown>>>();
      for (const s of seances) {
        const interval = [s.heure_debut, s.heure_fin].filter(Boolean).join(' - ');
        const list = seancesByAbsence.get(s.absence_id as string) ?? [];
        list.push({
          matiere: s.matiere_nom ?? '',
          enseignant: teacherName(s),
          seance: interval,
        });
        seancesByAbsence.set(s.absence_id as string, list);
      }
      const mediaMap = await loadMediaMap(absences.map((a) => a.justification_media_id as string | null));

      const buildItem = (a: Record<string, any>, withActionFields: boolean): Record<string, unknown> => {
        const dateStr = toIsoDateString(a.date);
        const parsed = parseIsoDate(dateStr);
        const base: Record<string, unknown> = {
          date: frDateNumeric(dateStr),
          nombreseances: seancesByAbsence.get(a.id)?.length ?? 0,
          justifie: Boolean(a.justifie),
          id: a.id,
          justificationmotif: a.justification_motif ?? null,
          button: !a.justifie && a.type === 'absence',
          image: null,
          seances: seancesByAbsence.get(a.id) ?? [],
        };
        if (withActionFields) {
          return {
            ...base,
            year: String(parsed?.year ?? ''),
            month: parsed?.month ?? 0,
            day: String(parsed?.day ?? '').padStart(2, '0'),
            retard: a.type === 'retard',
            justificationfile: a.justification_media_id
              ? mediaMap.get(a.justification_media_id)
                ? signedMediaUrl(mediaMap.get(a.justification_media_id) as MediaRow)
                : null
              : null,
            button: false,
          };
        }
        return base;
      };

      const justifiees = absences.filter((a) => a.type === 'absence' && a.justifie).map((a) => buildItem(a, false));
      const nonJustifiees = absences.filter((a) => a.type === 'absence' && !a.justifie).map((a) => buildItem(a, false));
      const actions = absences.map((a) => buildItem(a, true));
      const absTotal = justifiees.length + nonJustifiees.length;
      const retards = absences.filter((a) => a.type === 'retard');
      const retardsJustifies = retards.filter((a) => a.justifie).length;
      const data = {
        justifiees,
        non_justifiees: nonJustifiees,
        actions,
        stats_absences: {
          total: String(absTotal),
          justifie: String(justifiees.length),
          nonjustifie: String(nonJustifiees.length),
        },
        stats_retards: {
          total: String(retards.length),
          justifie: retardsJustifies,
          nonjustifie: retards.length - retardsJustifies,
        },
        empty: absTotal + retards.length === 0,
        empty_icon: null,
        certif_icon: `${config.publicUrl}/assets/empty.svg`,
        empty_text: 'Aucune absence enregistrée',
        translation: {
          title: 'Absences et retards',
          ajout_file: 'Ajouter un fichier',
          motif_absence: 'Motif de l’absence',
          btn_envoyer: 'Envoyer',
          envoyer_justif: 'Envoyer la justification',
          calendar_title: 'Calendrier',
          sceance_justifier: 'Séances à justifier',
        },
        hide_tabs: true,
        can_justify: nonJustifiees.length > 0,
        number_absences: String(nonJustifiees.length),
        show_number_absences: true,
        color_number_absences: nonJustifiees.length > 0 ? 'red' : 'green',
        show_number_retards: true,
      };
      botiSend(
        res,
        botiOk({
          data,
          justifiees: { empty: justifiees.length === 0 },
          non_justifiees: { empty: nonJustifiees.length === 0 },
        }),
      );
    }),
  );

  router.post(
    '/absences-justification',
    botiAuth,
    botiRoute(async (req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const absenceId = bodyField(req, 'absence_id') ?? bodyField(req, 'id') ?? bodyField(req, 'absence');
      const motif = bodyField(req, 'motif') ?? bodyField(req, 'justificationmotif') ?? null;
      if (!absenceId) {
        botiSend(res, botiError('Absence introuvable'));
        return;
      }
      const absence = await one<Record<string, any>>('SELECT * FROM absences WHERE id = $1 AND student_id = $2', [
        absenceId,
        student.id,
      ]);
      if (!absence) {
        botiSend(res, botiError('Absence introuvable'));
        return;
      }
      let mediaId: string | null = absence.justification_media_id ?? null;
      const uploads = uploadedFiles(req);
      if (uploads.length > 0) {
        const f = uploads[0];
        const media = await createMedia({ buffer: f.buffer, originalName: f.originalname, mimeType: f.mimetype });
        mediaId = media.id;
      }
      await query(
        `UPDATE absences SET justifie = true, justification_motif = $1, justification_media_id = $2, updated_at = now()
         WHERE id = $3`,
        [motif, mediaId, absenceId],
      );
      botiSend(res, botiOk({ msg: 'Absence justifiée' }));
    }),
  );

  router.get(
    '/discipline',
    botiAuth,
    botiRoute(async (_req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const rows = await many<Record<string, any>>(
        'SELECT * FROM discipline_entrees WHERE student_id = $1 ORDER BY ordre, id',
        [student.id],
      );
      const payload = rows.map((row) => ({
        label: row.label,
        description: row.description,
        score: row.score,
        icone: row.icone,
        color: row.color,
        actions: {
          data: [],
          empty: true,
          empty_icon: `${config.publicUrl}/assets/empty.svg`,
          empty_text: 'Aucune action enregistrée',
          title: row.label,
        },
        details: { dis: row.details_dis ?? [], comp: row.details_comp ?? [] },
        compensation: row.compensation,
        disciplineNbr: Number(row.discipline_nbr ?? 0),
        real_score: Number(row.real_score ?? 0),
        translation: {
          title: row.title ?? row.label,
          label_score_discipline: row.label_score_discipline ?? 'Score de discipline',
        },
        initVAL: [],
        KSORTVAL: [],
      }));
      botiSend(res, payload);
    }),
  );

  router.get(
    '/examens_dynamic',
    botiAuth,
    botiRoute(async (_req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const notes = await many<Record<string, any>>(
        `SELECT n.*, m.nom AS matiere_nom, e.prenom AS enseignant_prenom, e.nom AS enseignant_nom
         FROM notes n
         LEFT JOIN matieres m ON m.id = n.matiere_id
         LEFT JOIN staff_users e ON e.id = n.enseignant_id
         WHERE n.student_id = $1 AND n.visible = true
         ORDER BY n.date DESC NULLS LAST, n.id`,
        [student.id],
      );
      const items = notes.map((n) => {
        const date = n.date ? parseIsoDate(String(n.date)) : null;
        return {
          id: n.id,
          label: n.titre,
          titre: n.titre,
          subcontent: n.matiere_nom ?? 'Divers',
          matiere: n.matiere_nom ?? 'Divers',
          enseignant: teacherName(n),
          coefficient: numericText(n.coefficient, '1'),
          bareme: numericText(n.bareme, '20'),
          date: date
            ? { annee: String(date.year), mois: String(date.month), jour: String(date.day) }
            : undefined,
          note: {
            id: n.id,
            note: n.note === null || n.note === undefined ? null : numericText(n.note),
            per: numericText(n.bareme, '20'),
            appreciation: n.appreciation ?? null,
            stats: [],
          },
          appreciation: n.appreciation ?? null,
        };
      });
      botiSend(
        res,
        listEnvelope({
          data: [{ type: 'list_examens', value: items }],
          translation: { title: 'Notes' },
          emptyText: 'Aucune note pour le moment',
        }),
      );
    }),
  );

  router.get(
    '/examens_v2',
    botiAuth,
    botiRoute(async (_req, res) => {
      const student = await requireEleve(res);
      if (!student) return;
      const rows = student.classe_id
        ? await many<Record<string, any>>(
            `SELECT ex.*, m.nom AS matiere_nom, e.prenom AS enseignant_prenom, e.nom AS enseignant_nom
             FROM examens ex
             LEFT JOIN matieres m ON m.id = ex.matiere_id
             LEFT JOIN staff_users e ON e.id = ex.enseignant_id
             WHERE ex.classe_id = $1 ORDER BY ex.date ASC NULLS LAST, ex.id`,
            [student.classe_id],
          )
        : [];
      const data = rows.map((ex) => ({
        id: ex.id,
        matiere: ex.matiere_nom ?? 'Divers',
        matiere_id: ex.matiere_id,
        titre: ex.titre,
        title: ex.titre,
        description: ex.description ?? '',
        date: toIsoDateString(ex.date) || null,
        date_examen: toIsoDateString(ex.date) || null,
        heure_debut: ex.heure_debut ?? '',
        duree: ex.duree_minutes ? `${ex.duree_minutes} min` : null,
        duree_minutes: ex.duree_minutes ?? null,
        salle: ex.salle ?? '',
        enseignant: teacherName(ex),
      }));
      botiSend(
        res,
        listEnvelope({
          data,
          translation: { title: 'Examens' },
          emptyText: 'Aucun examen planifié',
        }),
      );
    }),
  );

  return router;
}
