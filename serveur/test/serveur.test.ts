import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import request from 'supertest';
import type { Express } from 'express';
import { configureTestEnv, mediaPathFromUrl, prepareTestDatabase, teardownTestDatabase } from './helpers.js';

configureTestEnv();

const { createApp } = await import('../src/app.js');
const { getPool, one } = await import('../src/db.js');
const { signedMediaUrl } = await import('../src/media.js');

const app: Express = createApp();
const BASE = '/p/greenwood/botiapi';

type Session = {
  keyToken: string;
  userId: string;
  parentId: string;
  eleveId: string;
};

let session: Session;

function stdParams(s: Session = session): Record<string, string> {
  return {
    key: s.keyToken,
    user_id: s.userId,
    parent_id: s.parentId,
    eleve_id: s.eleveId,
    versionCode: '24140',
    versionNumber: '2.4.14',
    paltform: 'android',
    lang: 'fr',
  };
}

function botiGet(endpoint: string, extra: Record<string, string> = {}, s: Session = session) {
  return request(app).get(`${BASE}/${endpoint}`).query({ ...stdParams(s), ...extra });
}

type FieldMap = Record<string, string | number | boolean>;

function botiPost(
  endpoint: string,
  fields: FieldMap = {},
  files: Array<{ field: string; buffer: Buffer; filename: string; contentType: string }> = [],
  s: Session | null = session,
) {
  let req = request(app).post(`${BASE}/${endpoint}`);
  const merged: FieldMap = s ? { ...stdParams(s), ...fields } : fields;
  for (const [k, v] of Object.entries(merged)) req = req.field(k, String(v));
  for (const f of files) req = req.attach(f.field, f.buffer, { filename: f.filename, contentType: f.contentType });
  return req;
}

function binaryParser(res: request.Response, callback: (err: Error | null, body?: Buffer) => void) {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(Buffer.from(chunk)));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
}

async function fetchSigned(url: string) {
  return request(app).get(mediaPathFromUrl(url)).buffer(true).parse(binaryParser as never);
}

describe('Serveur scolaire auto-hébergé', () => {
  before(async () => {
    await prepareTestDatabase();
  });

  after(async () => {
    await teardownTestDatabase();
  });

  test('health endpoint', async () => {
    const res = await request(app).get('/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.db, 'ok');
  });

  test('login et enveloppe Boti (HTTP 200 même en erreur)', async () => {
    const bad = await botiPost(
      'login',
      { login: '0600000001', password: 'mauvais', privacy: 'true', remembreMe: 'false' },
      [],
      null,
    );
    assert.equal(bad.status, 200);
    assert.equal(bad.headers['content-type']?.includes('application/json'), true);
    assert.equal(bad.body.error, true);
    assert.equal(typeof bad.body.msg, 'string');

    const wrongSchool = await request(app)
      .post('/p/autre-ecole/botiapi/login')
      .field('login', '0600000001')
      .field('password', 'Demo1234!');
    assert.equal(wrongSchool.status, 200);
    assert.equal(wrongSchool.body.error, true);

    const res = await botiPost(
      'login',
      { login: '0600000001', password: 'Demo1234!', privacy: 'true', remembreMe: 'false' },
      [],
      null,
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.error, false);
    assert.equal(res.body.status, 200);
    assert.match(res.body.keyToken, /^[0-9a-f]{40}$/);
    assert.equal(res.body.userId, 'parent-demo');
    assert.equal(res.body.parentId, 'parent-demo');
    assert.equal(res.body.eleveId, 'eleve-lina');
    assert.equal(res.body.role, 'parent');
    assert.equal(res.body._acces, 'parent');
    assert.equal(res.body.eleves.length, 2);
    assert.equal(res.body.eleves[0].nomcomplet, 'Lina Exemple');
    assert.equal(res.body.eleves[0].img.startsWith('http'), true);
    assert.equal(res.body.parent.nomComplet, 'Nadia Exemple');
    assert.equal(res.body.parent.nomcomplet, 'Nadia Exemple');

    session = {
      keyToken: res.body.keyToken,
      userId: res.body.userId,
      parentId: res.body.parentId,
      eleveId: res.body.eleveId,
    };
  });

  test('acces_check renouvelle la clé, l’ancienne est révoquée, eleves liste les enfants', async () => {
    const oldKey = session.keyToken;
    const check = await botiGet('acces_check');
    assert.equal(check.status, 200);
    assert.equal(check.body.error, false);
    assert.match(check.body.keyToken, /^[0-9a-f]{40}$/);
    assert.notEqual(check.body.keyToken, oldKey);
    assert.equal(check.body.eleves.length, 2);
    assert.equal(check.body.translation.menu.length > 0, true);
    session = { ...session, keyToken: check.body.keyToken };

    const oldSession = { ...session, keyToken: oldKey };
    const revoked = await botiGet('devoirs', {}, oldSession);
    assert.equal(revoked.status, 200);
    assert.equal(revoked.body.disconnect, true);
    assert.equal(revoked.body.error, true);

    const missing = await request(app).get(`${BASE}/devoirs`);
    assert.equal(missing.status, 200);
    assert.equal(missing.body.disconnect, true);

    const eleves = await botiGet('eleves');
    assert.equal(eleves.status, 200);
    assert.equal(eleves.body.error, false);
    assert.equal(eleves.body.empty, false);
    assert.equal(eleves.body.data.length, 2);
    assert.equal(eleves.body.eleves.length, 2);
    assert.equal(eleves.body.data[1].nomcomplet, 'Yassine Exemple');

    const otherChild = await botiGet('devoirs', { eleve_id: 'eleve-inconnu' });
    assert.equal(otherChild.status, 200);
    assert.equal(otherChild.body.error, true);
    assert.equal(otherChild.body.disconnect, undefined);
  });

  test('devoirs: liste à trois seaux, détail, média signé et soumission', async () => {
    const list = await botiGet('devoirs', { start: '0', limit: '60' });
    assert.equal(list.status, 200);
    assert.equal(list.body.error, false);
    assert.equal(list.body.empty, false);
    assert.equal(list.body.data.length, 3);
    assert.equal(list.body.devoirs_remettre.length, 2);
    assert.equal(list.body.devoirs_ancien.length, 1);
    assert.equal(list.body.translation.label_devoir_td, 'Devoirs à remettre');
    const raw = list.body.data.find((d: any) => d.id === 'devoir-math-1');
    assert.ok(raw);
    assert.equal(raw['de '], raw['de ']);
    assert.match(raw.date, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    assert.ok(raw.file.link.includes('/view/'));
    const card = list.body.devoirs_remettre.find((d: any) => d.id === 'devoir-math-1');
    assert.ok(card.date_remise);
    assert.equal(card.matiere, 'Mathématiques');
    assert.equal(card.devoir_fait.fait, false);
    const past = list.body.devoirs_ancien[0];
    assert.equal(past.id, 'devoir-hg-past');
    assert.equal(past.devoir_fait.fait, true);
    assert.equal(past.devoir_fait.file_sent, true);
    assert.equal(past.devoir_fait.files.length, 1);

    const detail = await botiGet('devoirs', { devoir: 'devoir-math-1' });
    assert.equal(detail.status, 200);
    assert.equal(detail.body.id, 'devoir-math-1');
    assert.equal(detail.body.files.length, 1);
    assert.equal(detail.body.can_set_done, true);
    assert.equal(detail.body.show_files, true);
    const url1: string = detail.body.files[0].link;
    assert.match(url1, /\/view\/[^/]+\.\d+\/original\/media\//);
    const expiresMatch = /\/view\/[^/]+\.(\d+)\//.exec(url1);
    assert.ok(expiresMatch);
    const ttl = Number(expiresMatch[1]) - Math.floor(Date.now() / 1000);
    assert.ok(ttl >= 900 && ttl <= 1200, `TTL signé hors 15-20 min: ${ttl}`);

    const fetched = await fetchSigned(url1);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.headers['content-type']?.includes('application/pdf'), true);
    assert.equal((fetched.body as Buffer).subarray(0, 5).toString(), '%PDF-');

    // Identité stable pour IdentiteMedias : même resource après re-signature.
    const detail2 = await botiGet('devoirs', { devoir: 'devoir-math-1' });
    const url2: string = detail2.body.files[0].link;
    const identity = (u: string) => {
      const m = /^(https?:\/\/[^/]+\/view\/)(.+?)\.(\d+)\/(.*)$/.exec(u);
      return m ? m[1] + m[4] : u;
    };
    assert.equal(identity(url1), identity(url2));

    const tampered = url1.replace(/\/view\/[^/]+\//, '/view/invalide/');
    const rejected = await request(app).get(mediaPathFromUrl(tampered));
    assert.equal(rejected.status, 403);

    const mediaRow = await one<Record<string, any>>("SELECT * FROM medias WHERE id = 'media-devoir-pdf'");
    assert.ok(mediaRow);
    const expiredUrl = signedMediaUrl(mediaRow as any, Math.floor(Date.now() / 1000) - 2000);
    const expired = await request(app).get(mediaPathFromUrl(expiredUrl));
    assert.equal(expired.status, 403);
    assert.equal(expired.body.error, 'media_expired');

    const pdfBase64 = Buffer.from('%PDF-1.4\nCopie de test\n%%EOF\n').toString('base64');
    const submission = await botiPost('devoirs_date_v2', {
      eleve_id: session.eleveId,
      user_id: session.userId,
      parent_id: session.parentId,
      devoir: JSON.stringify({
        id: 'devoir-math-1',
        files: [{ name: 'copie-test.pdf', extention: 'pdf', base64File: `data:application/pdf;base64,${pdfBase64}` }],
      }),
    });
    assert.equal(submission.status, 200);
    assert.equal(submission.body.status, 202);
    assert.equal(submission.body.message, 'Travail envoyé');
    assert.equal(submission.body.error, false);
    assert.equal(submission.body.file_sent, true);
    assert.equal(submission.body.files.length, 1);
    assert.ok(submission.body.files[0].link.startsWith('http'));

    const detailAfter = await botiGet('devoirs', { devoir: 'devoir-math-1' });
    assert.equal(detailAfter.body.devoir_fait.fait, true);
    assert.equal(detailAfter.body.devoir_fait.file_sent, true);
    assert.equal(detailAfter.body.devoir_fait.files.length, 1);
  });

  test('cours_v2, absences, discipline, notes et examens', async () => {
    const cours = await botiGet('cours_v2');
    assert.equal(cours.status, 200);
    assert.equal(cours.body.error, false);
    assert.equal(cours.body.seances.length, 6);
    assert.match(cours.body.next_week, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(cours.body.translation.cahie_de_texte, 'Cahier texte');
    const mondayMath = cours.body.seances[0].seances.find((s: any) => s.matiere === 'Mathématiques');
    assert.ok(mondayMath);
    assert.equal(mondayMath.start, '08:00');
    assert.ok(mondayMath.cahier_text.includes('fractions'));
    const nextWeek = await botiGet('cours_v2', { next_week: cours.body.next_week });
    assert.ok(nextWeek.body.next_week > cours.body.next_week);
    assert.notEqual(nextWeek.body.label, cours.body.label);
    const previousWeek = await botiGet('cours_v2', { last_week: cours.body.last_week });
    assert.equal(previousWeek.body.next_week, cours.body.label.match(/\d{4}\/\d{2}\/\d{2}/)?.[0]?.replaceAll('/', '-'));

    const absences = await botiGet('absences', { page: '1' });
    assert.equal(absences.status, 200);
    assert.equal(absences.body.error, false);
    const data = absences.body.data;
    assert.equal(typeof data.stats_absences.total, 'string');
    assert.equal(typeof data.stats_retards.total, 'string');
    assert.equal(typeof data.stats_retards.justifie, 'number');
    assert.equal(data.justifiees.length, 1);
    assert.equal(data.justifiees[0].justifie, true);
    assert.equal(data.non_justifiees.length, 1);
    assert.equal(data.non_justifiees[0].button, true);
    const retard = data.actions.find((a: any) => a.retard === true);
    assert.ok(retard);
    assert.ok(data.justifiees[0].seances[0].seance.includes(' - '));
    assert.equal(absences.body.justifiees.empty, false);

    const discipline = await botiGet('discipline', { page: '1' });
    assert.equal(discipline.status, 200);
    assert.equal(Array.isArray(discipline.body), true);
    assert.equal(discipline.body.length, 1);
    assert.equal(discipline.body[0].label, 'Discipline');
    assert.equal(discipline.body[0].translation.title, 'Discipline');
    assert.deepEqual(discipline.body[0].details.dis, []);

    const notes = await botiGet('examens_dynamic');
    assert.equal(notes.status, 200);
    assert.equal(notes.body.error, false);
    const block = notes.body.data.find((b: any) => b.type === 'list_examens');
    assert.ok(block);
    assert.equal(block.value.length, 5);
    assert.equal(block.value[0].note.per, '20');
    assert.ok(block.value[0].matiere);
    assert.ok(block.value[0].date.annee);

    const examens = await botiGet('examens_v2');
    assert.equal(examens.status, 200);
    assert.equal(examens.body.data.length, 2);
    assert.ok(examens.body.data[0].matiere);
    assert.match(examens.body.data[0].date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(examens.body.data[0].titre);
  });

  test('actualités, contact, demandes, bibliothèque et ressources', async () => {
    const news = await botiGet('nouveautes', { start: '0', limit: '10' });
    assert.equal(news.status, 200);
    assert.equal(news.body.error, false);
    assert.equal(news.body.empty, false);
    assert.equal(news.body.data.length, 4);
    assert.equal(news.body.data[0].id, 'post-rentree');
    assert.equal(news.body.data[0].description, undefined);
    assert.equal(news.body.data[0].intro, null);
    assert.ok(news.body.data[0].image.includes('/view/'));
    assert.equal(news.body.data[0].permitComments, true);
    assert.equal(news.body.Questionnaires.length, 4);
    assert.equal(news.body.translation.title, 'Nouveautés');

    const pinned = await botiGet('pinned_posts');
    assert.equal(pinned.status, 200);
    assert.equal(pinned.body.data.length, 1);
    assert.equal(pinned.body.data[0].id, 'post-rentree');

    const adminNews = await botiGet('admin_nouveautes', { parent_id: session.parentId, eleve_id: session.eleveId });
    assert.equal(adminNews.status, 200);
    assert.equal(adminNews.body.data.length, 4);
    assert.ok(adminNews.body.data[0].description.includes('<p>'));

    const view = await botiGet('post_view', { post: 'post-rentree' });
    assert.equal(view.status, 200);
    assert.equal(view.body.error, false);
    assert.ok(view.body.data.post.description.includes('nouvelle année'));
    assert.equal(view.body.data.images.length, 1);
    assert.ok(view.body.data.images[0].includes('/view/'));
    assert.equal(view.body.data.commentaires.length, 1);
    assert.equal(view.body.data.commentaires[0].commentaire, 'Merci pour ces informations !');

    const newsAfter = await botiGet('nouveautes', { start: '0', limit: '10' });
    assert.ok(String(newsAfter.body.data.find((p: any) => p.id === 'post-rentree').intro).includes('Vu le'));

    const contact = await botiGet('contact');
    assert.equal(contact.status, 200);
    assert.equal(contact.body.title, 'Contact');
    assert.equal(contact.body.data.title, 'Contact');
    assert.equal(contact.body.tel, '+212 5 00 00 00 00');
    assert.equal(contact.body.socials.length, 1);
    assert.ok(contact.body.logo.includes('/view/'));

    const demandes = await botiGet('demandes', { page: '1' });
    assert.equal(demandes.status, 200);
    assert.equal(demandes.body.data.length, 1);
    assert.match(demandes.body.data[0].created_at, /^\d{2}\/\d{2}\/\d{2} \d{2}h\d{2}$/);
    assert.equal(typeof demandes.body.data[0].reponses, 'object');
    const traitee = demandes.body.data.find((d: any) => d.id === 'demande-1');
    assert.equal(traitee.statut, 'Traitée');
    assert.ok(traitee.reponses[0].file.includes('/view/'));

    const catalog = await botiGet('nouvelle-demande', { id: '' });
    assert.equal(catalog.status, 200);
    assert.equal(catalog.body.data.length, 2);
    assert.equal(catalog.body.data[0].label, 'Attestation de scolarité');

    const biblio = await botiGet('bibliotheque');
    assert.equal(biblio.status, 200);
    assert.equal(biblio.body.unites.length, 2);
    assert.equal(biblio.body.unites[0].count_resources, '1');
    assert.equal(biblio.body['0'].label_new_ressource, 'Nouvelles ressources en lignes !!');
    const unite = await botiGet('bibliotheque', { unite: 'mat-math' });
    assert.equal(unite.status, 200);
    assert.equal(unite.body.data.length, 1);
    assert.equal(unite.body.data[0].by, 'Camille Exemple');
    assert.equal(unite.body.data[0].date !== undefined, true);

    const details = await botiGet('ressource_details', { ressource: 'biblio-math-1' });
    assert.equal(details.status, 200);
    assert.equal(details.body.data.files.length, 2);
    assert.ok(details.body.data.description.includes('Relire la leçon'));
    assert.ok(details.body.data.files[0].link.includes('/view/'));
    const pdf = await fetchSigned(details.body.data.files[0].link);
    assert.equal(pdf.status, 200);
    assert.equal((pdf.body as Buffer).subarray(0, 5).toString(), '%PDF-');

    const ressources = await botiGet('ressources_v2', { search: '' });
    assert.equal(ressources.status, 200);
    assert.equal(ressources.body.data.length, 2);
    assert.equal(ressources.body.data[0].type, 'quiz');
    assert.equal(ressources.body.no_play, 'Télécharger la pièce jointe');

    const quizList = await botiGet('quiz', { start: '0', limit: '10' });
    assert.equal(quizList.status, 200);
    assert.equal(quizList.body.data.length, 2);
    assert.equal(quizList.body.data[0].type, 'quiz');
    assert.equal(quizList.body.matieres.length, 6);
  });

  test('flow parent: envoi de message, réponse, pièce jointe et audio signés', async () => {
    const initial = await botiGet('messages', { page: '1' });
    assert.equal(initial.status, 200);
    assert.equal(initial.body.error, false);
    assert.equal(initial.body.themes.length, 5);
    assert.equal(initial.body.data.length, 1);
    const firstConv = initial.body.data.find((c: any) => c.id === 'conv-demo-1');
    assert.ok(firstConv);
    assert.equal(firstConv.theme, '8');
    assert.equal(firstConv.conversation.length, 3);
    assert.equal(firstConv.conversation[0].is_self, true);
    assert.equal(firstConv.conversation[1].is_self, false);
    assert.ok(firstConv.conversation[0].files[0].link.includes('/view/'));
    const audioMsg = firstConv.conversation.find((m: any) => m.audio);
    assert.ok(audioMsg);
    assert.ok(audioMsg.audio.link.includes('/view/'));
    const audioFetch = await fetchSigned(audioMsg.audio.link);
    assert.equal(audioFetch.status, 200);
    assert.ok(audioFetch.headers['content-type'].includes('audio/wav'));

    const pdf = Buffer.from('%PDF-1.4\nJustificatif\n%%EOF\n');
    const created = await botiPost(
      'nouveau-message',
      {
        sujet: 'Question cantine',
        message: 'Bonjour, pouvez-vous confirmer le menu de demain ?',
        theme: '8',
        eleve_id: session.eleveId,
        user_id: session.userId,
        parent_id: session.parentId,
      },
      [{ field: 'files[]', buffer: pdf, filename: 'justificatif.pdf', contentType: 'application/pdf' }],
    );
    assert.equal(created.status, 200);
    assert.equal(created.body.error, false);
    assert.ok(created.body.message);
    assert.equal(created.body.message.is_self, true);
    assert.equal(created.body.message.message, 'Bonjour, pouvez-vous confirmer le menu de demain ?');
    assert.equal(created.body.message.files.length, 1);
    assert.ok(created.body.message.files[0].link.includes('/view/'));
    assert.match(created.body.message.datetime, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
    const convId = created.body.ref as string;
    assert.ok(convId);

    const fileFetch = await fetchSigned(created.body.message.files[0].link);
    assert.equal(fileFetch.status, 200);
    assert.equal((fileFetch.body as Buffer).subarray(0, 5).toString(), '%PDF-');

    const reply = await botiPost('nouveau-message', {
      ref: convId,
      sujet: 'Question cantine',
      message: 'Merci pour votre réponse.',
      theme: '9',
      index: '1',
      eleve_id: session.eleveId,
      user_id: session.userId,
      parent_id: session.parentId,
    });
    assert.equal(reply.status, 200);
    assert.equal(reply.body.error, false);
    assert.equal(reply.body.message.message, 'Merci pour votre réponse.');
    assert.equal(reply.body.message.is_self, true);

    const wav = Buffer.from('RIFF' + '0'.repeat(40), 'ascii');
    const audioReply = await botiPost(
      'nouveau-message',
      {
        ref: convId,
        sujet: 'Question cantine',
        message: '',
        theme: '9',
        index: '2',
        eleve_id: session.eleveId,
        user_id: session.userId,
        parent_id: session.parentId,
      },
      [{ field: 'audio', buffer: wav, filename: 'audio_1700000000.wav', contentType: 'audio/wav' }],
    );
    assert.equal(audioReply.status, 200);
    assert.equal(audioReply.body.error, false);
    assert.ok(audioReply.body.message.audio);
    assert.ok(audioReply.body.message.audio.link.includes('/view/'));
    assert.equal(audioReply.body.message.message, 'Message vocal');

    const after = await botiGet('messages', { page: '1' });
    const conv = after.body.data.find((c: any) => c.id === convId);
    assert.ok(conv);
    assert.equal(conv.sujet, 'Question cantine');
    assert.equal(conv.theme, '9');
    assert.equal(conv.conversation.length, 3);
    assert.equal(conv.conversation[1].message, 'Merci pour votre réponse.');

    const invalidTheme = await botiPost('nouveau-message', {
      sujet: 'Sans catégorie',
      message: 'Bonjour',
      theme: 'inexistant',
      eleve_id: session.eleveId,
      user_id: session.userId,
      parent_id: session.parentId,
    });
    assert.equal(invalidTheme.status, 200);
    assert.equal(invalidTheme.body.error, true);
  });

  test('quiz: lecture des questions et score serveur', async () => {
    const play = await botiGet('quiz', { quiz_id: 'quiz-math-1' });
    assert.equal(play.status, 200);
    assert.equal(play.body.error, false);
    assert.equal(play.body.data.quiz_id, 'quiz-math-1');
    assert.equal(play.body.data.questions.length, 5);
    assert.equal(play.body.data.can_play, true);
    assert.equal(play.body.data.lastPlay, undefined);
    const questions = play.body.data.questions;
    assert.equal(typeof questions[0].reponses[0].correct, 'boolean');
    assert.equal(typeof questions[0].answer.correct, 'string');

    const submitted = questions.map((q: any, i: number) => ({
      ...q,
      answer: {
        ...q.answer,
        answer: i < 3 ? q.answer.correct : 'Réponse volontairement fausse',
        answered: 10,
      },
    }));
    const result = await botiPost('quiz', {
      quiz_id: 'quiz-math-1',
      questions: JSON.stringify(submitted),
      eleve_id: session.eleveId,
      user_id: session.userId,
      parent_id: session.parentId,
    });
    assert.equal(result.status, 200);
    assert.equal(result.body.error, false);
    assert.equal(result.body.score, '3/5');
    assert.equal(result.body.time, '00:50');
    assert.equal(result.body.can_replay, true);
    assert.deepEqual(result.body.data, []);

    const replay = await botiGet('quiz', { quiz_id: 'quiz-math-1' });
    assert.ok(replay.body.lastPlay);
    assert.equal(replay.body.lastPlay.percent, '60 %');
    assert.match(replay.body.lastPlay.date, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);

    const attempts = await getPool().query("SELECT * FROM quiz_tentatives WHERE quiz_id = 'quiz-math-1'");
    assert.equal(attempts.rowCount, 1);
  });

  test('boutique: catalogue, détail, commande, historique et annulation', async () => {
    const catalogue = await botiGet('shop', { rubrique: '-1', search: '' });
    assert.equal(catalogue.status, 200);
    assert.equal(catalogue.body.error, false);
    assert.equal(catalogue.body.products.length, 3);
    assert.equal(catalogue.body.rubriques.length, 3);
    assert.equal(catalogue.body.rubriques[0].id, -1);
    assert.equal(catalogue.body.cart_count, 0);
    assert.deepEqual(catalogue.body.cantines, []);
    assert.equal(catalogue.body.products[0].price, '25 DH');

    const cantines = await botiGet('shop', { rubrique: '2', search: '' });
    assert.equal(cantines.status, 200);
    assert.equal(cantines.body.cantines.length, 3);
    assert.equal(cantines.body.cantines[0].can_reserve, true);
    assert.equal(cantines.body.cantines[0].reserved, 'Réserver');

    const detail = await botiGet('shop', { product: '7' });
    assert.equal(detail.status, 200);
    assert.equal(detail.body.product.id, '7');
    assert.equal(detail.body.product.price, '25');
    assert.equal(detail.body.product.can_add_to_cart, true);
    assert.equal(detail.body.variants.length, 1);
    assert.equal(detail.body.variants[0].amount, '25');

    const order = await botiPost('shop', {
      product: '7',
      variants: 'var-cahier-standard',
      size: 'Standard',
      quantity: '2',
      comment: 'Commande de test',
      price: '25',
      eleve_id: session.eleveId,
      user_id: session.userId,
      parent_id: session.parentId,
    });
    assert.equal(order.status, 200);
    assert.equal(order.body.error, false);
    assert.equal(order.body.alert_classe, 'success_alert_boti');
    assert.equal(order.body.header_msg, 'Commande passée avec succès');
    const orderId = order.body.commande.id as string;
    assert.ok(orderId);

    const history = await botiGet('shop', { new_history: 'true' });
    assert.equal(history.status, 200);
    const saved = history.body.products.find((o: any) => o.id === orderId);
    assert.ok(saved);
    assert.equal(saved.state.alias, 'en-cours');
    assert.equal(saved.can_delete, true);
    assert.equal(saved.price, '50');
    assert.equal(saved.articles[0].quantity, 'x2');
    assert.equal(saved.articles[0].product_id, '7');
    assert.equal(saved.articles[0].can_delete, true);

    const edit = await botiGet('shop', { product: '7', commande: orderId });
    assert.equal(edit.status, 200);
    assert.equal(edit.body.product.can_add_to_cart, false);
    assert.equal(edit.body.commande.qte, 2);
    assert.equal(edit.body.commande.size, 'Standard');
    assert.equal(edit.body.commande.comment, 'Commande de test');

    const cancel = await botiPost('shop', {
      commande: orderId,
      delete_history: 'true',
      eleve_id: session.eleveId,
      user_id: session.userId,
      parent_id: session.parentId,
    });
    assert.equal(cancel.status, 200);
    assert.equal(cancel.body.error, false);
    assert.equal(cancel.body.deleted, true);

    const historyAfter = await botiGet('shop', { new_history: 'true' });
    assert.equal(historyAfter.body.products.some((o: any) => o.id === orderId), false);
  });

  test('API REST: authentification, rôles et refus', async () => {
    const noAuth = await request(app).get('/api/classes');
    assert.equal(noAuth.status, 401);

    const parentTokenOnApi = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${session.keyToken}`);
    assert.equal(parentTokenOnApi.status, 401);

    const teacherLogin = await request(app)
      .post('/api/auth/login')
      .send({ login: 'prof.maths@example.test', password: 'Demo1234!' });
    assert.equal(teacherLogin.status, 200);
    assert.equal(teacherLogin.body.data.user.role, 'enseignant');
    assert.ok(teacherLogin.headers['set-cookie']?.[0]?.includes('gws_session='));
    assert.ok(teacherLogin.headers['set-cookie']?.[0]?.toLowerCase().includes('httponly'));
    const teacherToken = teacherLogin.body.data.token as string;

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.data.role, 'enseignant');
    assert.deepEqual(me.body.data.permissions.classes, ['read']);
    assert.deepEqual(me.body.data.permissions.devoirs, ['read', 'write']);

    const forbiddenClass = await request(app)
      .post('/api/classes')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ nom: 'Classe interdite' });
    assert.equal(forbiddenClass.status, 403);
    assert.equal(forbiddenClass.body.error, 'forbidden');

    const forbiddenBoutique = await request(app)
      .post('/api/boutique/produits')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ label: 'Produit interdit', price: 10 });
    assert.equal(forbiddenBoutique.status, 403);

    const forbiddenDemande = await request(app)
      .post('/api/demandes')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ type_id: 'type-carte', parent_id: 'parent-demo', eleve_id: 'eleve-lina' });
    assert.equal(forbiddenDemande.status, 403);

    const teacherAbsence = await request(app)
      .post('/api/absences')
      .set('Authorization', `Bearer ${teacherToken}`)
      .send({ eleve_id: 'eleve-lina', date: '2026-12-01', type: 'absence', justifie: false });
    assert.equal(teacherAbsence.status, 201);
    assert.equal(teacherAbsence.body.data.eleve_id, 'eleve-lina');
    const absenceId = teacherAbsence.body.data.id;
    const teacherDeleteAbsence = await request(app)
      .delete(`/api/absences/${absenceId}`)
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(teacherDeleteAbsence.status, 204);

    const logoutTeacher = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(logoutTeacher.status, 204);
    const afterLogout = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${teacherToken}`);
    assert.equal(afterLogout.status, 401);

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ login: 'admin@example.test', password: 'Demo1234!' });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.body.data.user.role, 'administration');
    const adminToken = adminLogin.body.data.token as string;
    const cookie = adminLogin.headers['set-cookie']?.[0]?.split(';')[0] as string;
    const meCookie = await request(app).get('/api/auth/me').set('Cookie', cookie);
    assert.equal(meCookie.status, 200);
    assert.equal(meCookie.body.data.role, 'administration');

    const created = await request(app)
      .post('/api/classes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nom: '5e C', niveau: '5e', cycle: 'college' });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.nom, '5e C');
    const classId = created.body.data.id;
    const patched = await request(app)
      .patch(`/api/classes/${classId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ annee_scolaire: '2026-2027' });
    assert.equal(patched.status, 200);
    assert.equal(patched.body.data.annee_scolaire, '2026-2027');
    const deleted = await request(app)
      .delete(`/api/classes/${classId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(deleted.status, 204);

    // Toutes les ressources minimales répondent à l'administration.
    const listEndpoints = [
      'classes',
      'eleves',
      'enseignants',
      'matieres',
      'emploi-du-temps',
      'devoirs',
      'actualites',
      'messages',
      'notes',
      'examens',
      'absences',
      'discipline',
      'documents',
      'bibliotheque',
      'quiz',
      'demandes',
      'boutique',
    ];
    for (const endpoint of listEndpoints) {
      const res = await request(app).get(`/api/${endpoint}`).set('Authorization', `Bearer ${adminToken}`);
      assert.equal(res.status, 200, `GET /api/${endpoint} -> ${res.status}`);
      if (endpoint === 'boutique') {
        assert.ok(Array.isArray(res.body.data.produits));
      } else {
        assert.ok(Array.isArray(res.body.data), `GET /api/${endpoint} doit renvoyer un tableau`);
      }
    }

    const filteredNews = await request(app)
      .get('/api/actualites?epingle=true&visible=true')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(filteredNews.status, 200);
    assert.ok(filteredNews.body.data.length >= 1);
    assert.equal(filteredNews.body.data.every((p: any) => p.epingle === true), true);

    const filteredProducts = await request(app)
      .get('/api/boutique/produits?rubrique_id=1')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(filteredProducts.status, 200);
    assert.ok(filteredProducts.body.data.every((p: any) => p.rubrique_id === '1'));

    const limitedEleves = await request(app)
      .get('/api/eleves?limit=1&offset=0')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(limitedEleves.status, 200);
    assert.equal(limitedEleves.body.data.length, 1);
    assert.equal(limitedEleves.body.total, 2);

    const eleves = await request(app).get('/api/eleves').set('Authorization', `Bearer ${adminToken}`);
    const lina = eleves.body.data.find((e: any) => e.id === 'eleve-lina');
    assert.ok(lina);
    assert.equal(lina.classe_nom, '4e B');
    assert.equal(lina.parents.length, 1);
    assert.equal(lina.password_hash, undefined);

    const devoirs = await request(app).get('/api/devoirs/devoir-math-1').set('Authorization', `Bearer ${adminToken}`);
    assert.equal(devoirs.status, 200);
    assert.equal(devoirs.body.data.medias.length, 1);
    assert.ok(devoirs.body.data.medias[0].url.includes('/view/'));
    assert.ok(devoirs.body.data.soumissions.length >= 1);

    const biblio = await request(app).get('/api/bibliotheque/biblio-math-1').set('Authorization', `Bearer ${adminToken}`);
    assert.equal(biblio.status, 200);
    assert.equal(biblio.body.data.fichiers.length, 2);

    const quiz = await request(app).get('/api/quiz/quiz-math-1').set('Authorization', `Bearer ${adminToken}`);
    assert.equal(quiz.status, 200);
    assert.equal(quiz.body.data.questions.length, 5);
    const tentatives = await request(app)
      .get('/api/quiz/quiz-math-1/tentatives')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(tentatives.status, 200);
    assert.ok(tentatives.body.data.length >= 1);

    // Upload média + téléchargement authentifié et signé + document.
    const uploaded = await request(app)
      .post('/api/medias')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from('%PDF-1.4\nUpload\n%%EOF\n'), {
        filename: 'upload.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(uploaded.status, 201);
    const mediaId = uploaded.body.data.id as string;
    assert.ok(uploaded.body.data.url.includes('/view/'));
    const signed = await fetchSigned(uploaded.body.data.url);
    assert.equal(signed.status, 200);
    const authenticated = await request(app)
      .get(`/api/medias/${mediaId}/content`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(authenticated.status, 200);
    const anonymousMedia = await request(app).get(`/api/medias/${mediaId}/content`);
    assert.equal(anonymousMedia.status, 401);

    const doc = await request(app)
      .post('/api/documents')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ titre: 'Document de test', description: 'Pièce jointe', media_id: mediaId });
    assert.equal(doc.status, 201);
    assert.ok(doc.body.data.url.includes('/view/'));
    const docId = doc.body.data.id;
    const docDelete = await request(app)
      .delete(`/api/documents/${docId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(docDelete.status, 204);

    // Réponse de l'administration dans un fil, réponse à une demande, actualité.
    const reply = await request(app)
      .post('/api/messages/conv-demo-1/reponses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ texte: 'Réponse de l’administration.' });
    assert.equal(reply.status, 201);
    assert.equal(reply.body.data.auteur_type, 'staff');
    const conversation = await request(app)
      .get('/api/messages/conv-demo-1')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(conversation.status, 200);
    assert.ok(conversation.body.data.messages.some((m: any) => m.texte === 'Réponse de l’administration.'));

    const demandeReply = await request(app)
      .post('/api/demandes/demande-2/reponses')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ label: 'Réponse', reponse: 'Votre carte est prête.', statut: 'Traitée' });
    assert.equal(demandeReply.status, 201);
    const demande = await request(app).get('/api/demandes/demande-2').set('Authorization', `Bearer ${adminToken}`);
    assert.equal(demande.body.data.statut, 'Traitée');
    assert.ok(demande.body.data.reponses.some((r: any) => r.reponse === 'Votre carte est prête.'));

    const post = await request(app)
      .post('/api/actualites')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        titre: 'Actualité de test',
        categorie: 'Tests',
        description: '<p>Contenu de test.</p>',
        media_ids: [mediaId],
      });
    assert.equal(post.status, 201);
    assert.equal(post.body.data.fichiers.length, 1);
    const postId = post.body.data.id;
    const postPatch = await request(app)
      .patch(`/api/actualites/${postId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ epingle: true });
    assert.equal(postPatch.status, 200);
    assert.equal(postPatch.body.data.epingle, true);
    const postDelete = await request(app)
      .delete(`/api/actualites/${postId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(postDelete.status, 204);

    // Changement de statut d'une commande via l'API.
    const orderCreate = await botiPost('shop', {
      product: '7',
      variants: 'var-cahier-standard',
      size: 'Standard',
      quantity: '1',
      comment: 'Commande API',
      price: '25',
      eleve_id: session.eleveId,
      user_id: session.userId,
      parent_id: session.parentId,
    });
    const orderId = orderCreate.body.commande.id as string;
    const orderPatch = await request(app)
      .patch(`/api/boutique/commandes/${orderId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ statut: 'validee' });
    assert.equal(orderPatch.status, 200);
    assert.equal(orderPatch.body.data.statut, 'validee');
    const orderCancel = await request(app)
      .post(`/api/boutique/commandes/${orderId}/annuler`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(orderCancel.status, 200);
    assert.equal(orderCancel.body.data.statut, 'annulee');
  });
});
