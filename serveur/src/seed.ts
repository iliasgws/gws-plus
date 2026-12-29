import bcrypt from 'bcryptjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getConfig } from './config.js';
import { closePool, query } from './db.js';
import { addDaysIso, mondayOfIso, todayIso } from './dates.js';
import {
  ensureStorage,
  makeDemoPdf,
  makeDemoPng,
  makeDemoSvg,
  makeDemoWav,
  upsertDemoMedia,
} from './media.js';

const BCRYPT_ROUNDS = 10;

async function upsertSchoolSettings(): Promise<void> {
  const config = getConfig();
  const contact = {
    inscription_site: config.schoolName,
    social_text: 'Suivez-nous sur :',
    title: 'Contact',
    text: "Établissement de démonstration : toutes les données sont fictives.",
    website: null,
    facebook: 'https://example.test/greenwood',
    tel: '+212 5 00 00 00 00',
    socials: [
      { link: 'https://example.test/facebook', icone: 'logo-facebook', color: '#4c6bac' },
    ],
    logo_media_id: 'media-logo',
    icone_media_id: 'media-icone-contact',
  };
  const translation = {
    versionAr: false,
    conf_terms_link: `${config.publicUrl}/mentions-legales`,
    menu: [
      { icon: 'home', label: 'Accueil', path: '/parent/accueil', visible: true },
      { icon: 'book', label: 'Devoirs', path: '/parent/devoirs', visible: true },
      { icon: 'calendar', label: 'Emploi du temps', path: '/parent/cours', visible: true },
      { icon: 'newspaper', label: 'Actualités', path: '/parent/nouveautes', visible: true },
      { icon: 'folder', label: 'Documents', path: '/parent/documents', visible: true },
      { icon: 'chatbubble', label: 'Messages', path: '/parent/messages', visible: true },
      { icon: 'document-text', label: 'Demandes', path: '/parent/demandes', visible: true },
      { icon: 'cart', label: 'Boutique', path: '/parent/shop', visible: true },
      { icon: 'shield', label: 'Discipline', path: '/parent/discipline', visible: true },
      { icon: 'search', label: 'Objets perdus', path: '/parent/objets-perdus', visible: null },
    ],
  };
  await query(
    `UPDATE school_settings SET
       slug = $1, name = $2, contact = $3::jsonb, translation = $4::jsonb,
       updated_at = now()
     WHERE id = 1`,
    [config.schoolSlug, config.schoolName, JSON.stringify(contact), JSON.stringify(translation)],
  );
}

async function seedMedia(): Promise<void> {
  ensureStorage();
  const mediaDefinitions: Array<{
    id: string;
    name: string;
    mime: string;
    buffer: Buffer;
    file?: string;
  }> = [
    { id: 'media-avatar-lina', name: 'avatar-lina.png', mime: 'image/png', buffer: makeDemoPng(128, 128, [27, 165, 138]) },
    { id: 'media-avatar-yassine', name: 'avatar-yassine.png', mime: 'image/png', buffer: makeDemoPng(128, 128, [255, 136, 45]) },
    { id: 'media-avatar-parent', name: 'avatar-parent.png', mime: 'image/png', buffer: makeDemoPng(128, 128, [76, 107, 172]) },
    { id: 'media-logo', name: 'logo-greenwood.png', mime: 'image/png', buffer: makeDemoPng(256, 128, [27, 165, 138]) },
    { id: 'media-icone-contact', name: 'icone-contact.svg', mime: 'image/svg+xml', buffer: makeDemoSvg('#1ba58a', 'Contact') },
    { id: 'media-post-1', name: 'rentree.png', mime: 'image/png', buffer: makeDemoPng(640, 360, [27, 165, 138]) },
    { id: 'media-post-1-gallery', name: 'galerie-rentree.png', mime: 'image/png', buffer: makeDemoPng(640, 360, [51, 166, 225]) },
    { id: 'media-post-2', name: 'sortie-musee.png', mime: 'image/png', buffer: makeDemoPng(640, 360, [155, 89, 182]) },
    { id: 'media-post-3', name: 'club-lecture.png', mime: 'image/png', buffer: makeDemoPng(640, 360, [255, 136, 45]) },
    { id: 'media-devoir-pdf', name: 'fiche-de-mathematiques.pdf', mime: 'application/pdf', buffer: makeDemoPdf('Fiche de mathématiques', ['Exercices sur les fractions', '1. Simplifier 12/18', '2. Additionner 1/3 + 1/6']) },
    { id: 'media-devoir-pdf-2', name: 'exercices-francais.pdf', mime: 'application/pdf', buffer: makeDemoPdf('Français', ['Rédaction : un souvenir de vacances', 'Consignes : 15 lignes minimum.']) },
    { id: 'media-devoir-copie', name: 'copie-lina.pdf', mime: 'application/pdf', buffer: makeDemoPdf('Copie de Lina', ['Exercices de mathématiques rendus.']) },
    { id: 'media-biblio-pdf-1', name: 'fiche-reperes.pdf', mime: 'application/pdf', buffer: makeDemoPdf('Repères : fractions', ['Un nombre fractionnaire se lit a/b.', 'Deux fractions sont égales si ad = bc.']) },
    { id: 'media-biblio-pdf-2', name: 'exercices-reperes.pdf', mime: 'application/pdf', buffer: makeDemoPdf('Exercices : fractions', ['Exercice 1 : comparer 2/3 et 5/8.', 'Exercice 2 : calculer 1/2 + 1/4.']) },
    { id: 'media-biblio-image', name: 'mathematiques.png', mime: 'image/png', buffer: makeDemoPng(480, 270, [51, 166, 225]) },
    { id: 'media-message-audio', name: 'message-vocal.wav', mime: 'audio/wav', buffer: makeDemoWav(0.8, 440) },
    { id: 'media-message-piece', name: 'autorisation-sortie.pdf', mime: 'application/pdf', buffer: makeDemoPdf('Autorisation de sortie', ['Sortie pédagogique au musée.', 'Signature du parent : Nadia Exemple']) },
    { id: 'media-demande-pdf', name: 'attestation-demo.pdf', mime: 'application/pdf', buffer: makeDemoPdf('Attestation de scolarité', ['Établissement de démonstration', 'Élève : Lina Exemple', 'Classe : 4e B']) },
    { id: 'media-shop-cahier', name: 'cahier.png', mime: 'image/png', buffer: makeDemoPng(480, 270, [27, 165, 138]) },
    { id: 'media-shop-repas', name: 'repas-invite.png', mime: 'image/png', buffer: makeDemoPng(480, 270, [255, 136, 45]) },
    { id: 'media-icone-fournitures', name: 'icone-fournitures.svg', mime: 'image/svg+xml', buffer: makeDemoSvg('#4c6bac', 'Fournitures') },
    { id: 'media-icone-repas', name: 'icone-repas.svg', mime: 'image/svg+xml', buffer: makeDemoSvg('#ff882d', 'Repas') },
  ];
  for (const m of mediaDefinitions) {
    await upsertDemoMedia(m.id, m.name, m.mime, m.buffer, m.file);
  }
}

type IdRow = { id: string };

async function seedCore(): Promise<void> {
  const config = getConfig();
  const passwordHash = await bcrypt.hash(config.demoPassword, BCRYPT_ROUNDS);

  const classes = [
    ['classe-4b', '4e B', '4e', 'college', '2026-2027'],
    ['classe-6a', '6e A', '6e', 'college', '2026-2027'],
  ];
  for (const c of classes) {
    await query(
      `INSERT INTO classes (id, nom, niveau, cycle, annee_scolaire)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET nom = EXCLUDED.nom, niveau = EXCLUDED.niveau,
         cycle = EXCLUDED.cycle, annee_scolaire = EXCLUDED.annee_scolaire, updated_at = now()`,
      c,
    );
  }

  const matieres = [
    ['mat-math', 'Mathématiques', '#33a6e1', 'media-biblio-image', 1],
    ['mat-fr', 'Français', '#e15c5c', null, 2],
    ['mat-ang', 'Anglais', '#ff882d', null, 3],
    ['mat-hg', 'Histoire-Géographie', '#9b59b6', null, 4],
    ['mat-sci', 'Sciences', '#1ba58a', null, 5],
    ['mat-eps', 'Éducation physique', '#558c4c', null, 6],
  ];
  for (const m of matieres) {
    await query(
      `INSERT INTO matieres (id, nom, couleur, icone_media_id, ordre)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET nom = EXCLUDED.nom, couleur = EXCLUDED.couleur,
         icone_media_id = EXCLUDED.icone_media_id, ordre = EXCLUDED.ordre, updated_at = now()`,
      m,
    );
  }

  const staff = [
    ['staff-admin', 'admin@example.test', '0600000010', 'Exemple', 'Amal', 'administration', null],
    ['staff-vie', 'vie@example.test', '0600000011', 'Exemple', 'Samir', 'vie_scolaire', null],
    ['staff-prof-math', 'prof.maths@example.test', '0600000012', 'Exemple', 'Camille', 'enseignant', 'mat-math'],
    ['staff-prof-fr', 'prof.francais@example.test', '0600000013', 'Exemple', 'Jules', 'enseignant', 'mat-fr'],
    ['staff-prof-ang', 'prof.anglais@example.test', '0600000014', 'Exemple', 'Emma', 'enseignant', 'mat-ang'],
    ['staff-prof-hg', 'prof.histoire@example.test', '0600000015', 'Exemple', 'Louis', 'enseignant', 'mat-hg'],
  ];
  for (const s of staff) {
    await query(
      `INSERT INTO staff_users (id, email, telephone, nom, prenom, role, password_hash, matiere_id, actif)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true)
       ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, telephone = EXCLUDED.telephone,
         nom = EXCLUDED.nom, prenom = EXCLUDED.prenom, role = EXCLUDED.role,
         password_hash = EXCLUDED.password_hash, matiere_id = EXCLUDED.matiere_id,
         actif = true, updated_at = now()`,
      [s[0], s[1], s[2], s[3], s[4], s[5], passwordHash, s[6]],
    );
  }

  await query(
    `INSERT INTO parents (id, nom, prenom, telephone, email, sexe, password_hash, image_media_id)
     VALUES ('parent-demo', 'Exemple', 'Nadia', '0600000001', 'parent@example.test', 'Femme', $1, 'media-avatar-parent')
     ON CONFLICT (id) DO UPDATE SET nom = EXCLUDED.nom, prenom = EXCLUDED.prenom,
       telephone = EXCLUDED.telephone, email = EXCLUDED.email, sexe = EXCLUDED.sexe,
       password_hash = EXCLUDED.password_hash, image_media_id = EXCLUDED.image_media_id, updated_at = now()`,
    [passwordHash],
  );

  await query(
    `INSERT INTO students (id, nom, prenom, date_naissance, sexe, niveau, classe_id, login, password_hash, image_media_id)
     VALUES ('eleve-lina', 'Exemple', 'Lina', '2012-05-14', 'Fille', '4e', 'classe-4b', '0600000002', $1, 'media-avatar-lina')
     ON CONFLICT (id) DO UPDATE SET nom = EXCLUDED.nom, prenom = EXCLUDED.prenom,
       date_naissance = EXCLUDED.date_naissance, sexe = EXCLUDED.sexe, niveau = EXCLUDED.niveau,
       classe_id = EXCLUDED.classe_id, login = EXCLUDED.login, password_hash = EXCLUDED.password_hash,
       image_media_id = EXCLUDED.image_media_id, actif = true, updated_at = now()`,
    [passwordHash],
  );
  await query(
    `INSERT INTO students (id, nom, prenom, date_naissance, sexe, niveau, classe_id, image_media_id)
     VALUES ('eleve-yassine', 'Exemple', 'Yassine', '2014-09-03', 'Garçon', '6e', 'classe-6a', 'media-avatar-yassine')
     ON CONFLICT (id) DO UPDATE SET nom = EXCLUDED.nom, prenom = EXCLUDED.prenom,
       date_naissance = EXCLUDED.date_naissance, sexe = EXCLUDED.sexe, niveau = EXCLUDED.niveau,
       classe_id = EXCLUDED.classe_id, image_media_id = EXCLUDED.image_media_id,
       actif = true, updated_at = now()`,
  );

  await query(
    `INSERT INTO parent_students (parent_id, student_id) VALUES
       ('parent-demo', 'eleve-lina'), ('parent-demo', 'eleve-yassine')
     ON CONFLICT DO NOTHING`,
  );
}

async function seedScolarite(): Promise<void> {
  const today = todayIso();
  const currentMonday = mondayOfIso(today);

  const slots: Array<[string, string, string, string, number, string, string, string]> = [
    ['edt-4b-lun-math', 'classe-4b', 'mat-math', 'staff-prof-math', 1, '08:00', '09:00', 'Salle 12'],
    ['edt-4b-lun-fr', 'classe-4b', 'mat-fr', 'staff-prof-fr', 1, '09:00', '10:00', 'Salle 12'],
    ['edt-4b-mar-ang', 'classe-4b', 'mat-ang', 'staff-prof-ang', 2, '10:00', '11:00', 'Salle 12'],
    ['edt-4b-mer-math', 'classe-4b', 'mat-math', 'staff-prof-math', 3, '08:00', '09:00', 'Salle 12'],
    ['edt-4b-mer-hg', 'classe-4b', 'mat-hg', 'staff-prof-hg', 3, '11:00', '12:00', 'Salle 12'],
    ['edt-4b-jeu-sci', 'classe-4b', 'mat-sci', 'staff-prof-math', 4, '09:00', '10:00', 'Labo 1'],
    ['edt-4b-ven-fr', 'classe-4b', 'mat-fr', 'staff-prof-fr', 5, '08:00', '09:00', 'Salle 12'],
    ['edt-4b-ven-eps', 'classe-4b', 'mat-eps', 'staff-prof-math', 5, '14:00', '15:00', 'Gymnase'],
    ['edt-6a-lun-math', 'classe-6a', 'mat-math', 'staff-prof-math', 1, '10:00', '11:00', 'Salle 8'],
    ['edt-6a-mar-fr', 'classe-6a', 'mat-fr', 'staff-prof-fr', 2, '08:00', '09:00', 'Salle 8'],
    ['edt-6a-mer-ang', 'classe-6a', 'mat-ang', 'staff-prof-ang', 3, '10:00', '11:00', 'Salle 8'],
    ['edt-6a-jeu-hg', 'classe-6a', 'mat-hg', 'staff-prof-hg', 4, '11:00', '12:00', 'Salle 8'],
  ];
  for (const s of slots) {
    await query(
      `INSERT INTO emploi_du_temps (id, classe_id, matiere_id, enseignant_id, jour, heure_debut, heure_fin, salle)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO UPDATE SET classe_id = EXCLUDED.classe_id, matiere_id = EXCLUDED.matiere_id,
         enseignant_id = EXCLUDED.enseignant_id, jour = EXCLUDED.jour, heure_debut = EXCLUDED.heure_debut,
         heure_fin = EXCLUDED.heure_fin, salle = EXCLUDED.salle, updated_at = now()`,
      s,
    );
  }

  // Cahier de texte pour la semaine en cours (deux créneaux de 4e B).
  await query(
    `INSERT INTO cahier_texte (id, creneau_id, date, html)
     VALUES ('cahier-1', 'edt-4b-lun-math', $1, '<p>Révision des fractions et exercices d''application.</p>')
     ON CONFLICT (id) DO UPDATE SET date = EXCLUDED.date, html = EXCLUDED.html, updated_at = now()`,
    [currentMonday],
  );
  await query(
    `INSERT INTO cahier_texte (id, creneau_id, date, html)
     VALUES ('cahier-2', 'edt-4b-mar-ang', $1, '<p>Vocabulaire de la famille : listening and pair work.</p>')
     ON CONFLICT (id) DO UPDATE SET date = EXCLUDED.date, html = EXCLUDED.html, updated_at = now()`,
    [addDaysIso(currentMonday, 1)],
  );

  const devoirs: Array<Record<string, unknown>> = [
    {
      id: 'devoir-math-1', titre: 'Exercices sur les fractions', description: 'Faire les exercices 1 à 4 page 42.',
      matiere_id: 'mat-math', classe_id: 'classe-4b', enseignant_id: 'staff-prof-math',
      categorie: 'Devoir individuel', date_remise: addDaysIso(today, 3),
      date_publication: new Date(Date.now() - 86_400_000),
    },
    {
      id: 'devoir-fr-1', titre: 'Rédaction : un souvenir de vacances', description: 'Rédiger un texte de 15 lignes minimum.',
      matiere_id: 'mat-fr', classe_id: 'classe-4b', enseignant_id: 'staff-prof-fr',
      categorie: 'Devoir individuel', date_remise: addDaysIso(today, 5),
      date_publication: new Date(Date.now() - 2 * 86_400_000),
    },
    {
      id: 'devoir-hg-past', titre: 'Fiche de révision histoire', description: 'Relire la fiche sur le Moyen Âge.',
      matiere_id: 'mat-hg', classe_id: 'classe-4b', enseignant_id: 'staff-prof-hg',
      categorie: 'Devoir individuel', date_remise: addDaysIso(today, -4),
      date_publication: new Date(Date.now() - 10 * 86_400_000),
    },
    {
      id: 'devoir-6a-math', titre: 'Nombres décimaux', description: 'Exercices 5 et 6 page 30.',
      matiere_id: 'mat-math', classe_id: 'classe-6a', enseignant_id: 'staff-prof-math',
      categorie: 'Devoir individuel', date_remise: addDaysIso(today, 2),
      date_publication: new Date(Date.now() - 86_400_000),
    },
  ];
  for (const d of devoirs) {
    await query(
      `INSERT INTO devoirs (id, titre, description, matiere_id, classe_id, enseignant_id, categorie, date_remise, date_publication, publie)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)
       ON CONFLICT (id) DO UPDATE SET titre = EXCLUDED.titre, description = EXCLUDED.description,
         matiere_id = EXCLUDED.matiere_id, classe_id = EXCLUDED.classe_id,
         enseignant_id = EXCLUDED.enseignant_id, categorie = EXCLUDED.categorie,
         date_remise = EXCLUDED.date_remise, date_publication = EXCLUDED.date_publication,
         publie = true, updated_at = now()`,
      [d.id, d.titre, d.description, d.matiere_id, d.classe_id, d.enseignant_id, d.categorie, d.date_remise, d.date_publication],
    );
  }
  await query(
    `INSERT INTO devoir_medias (devoir_id, media_id, label, ordre)
     VALUES ('devoir-math-1', 'media-devoir-pdf', 'Fiche de mathématiques', 0),
            ('devoir-fr-1', 'media-devoir-pdf-2', 'Exercices de français', 0)
     ON CONFLICT DO NOTHING`,
  );
  await query(
    `INSERT INTO devoir_soumissions (id, devoir_id, student_id, fait, file_sent, submitted_at)
     VALUES ('soumission-hg-lina', 'devoir-hg-past', 'eleve-lina', true, true, now() - interval '3 days')
     ON CONFLICT (devoir_id, student_id) DO UPDATE SET fait = true, file_sent = true`,
  );
  await query(
    `INSERT INTO devoir_copies (id, soumission_id, media_id, filename, ordre)
     VALUES ('copie-hg-lina', 'soumission-hg-lina', 'media-devoir-copie', 'copie-lina.pdf', 0)
     ON CONFLICT DO NOTHING`,
  );

  const notes: Array<[string, string, string, string, string, number, number, number, string, string]> = [
    ['note-math-1', 'eleve-lina', 'mat-math', 'staff-prof-math', 'Évaluation fractions', 16, 20, 4, 'Très bon travail.', addDaysIso(today, -6)],
    ['note-fr-1', 'eleve-lina', 'mat-fr', 'staff-prof-fr', 'Rédaction', 14, 20, 3, 'Bon style, attention à l’orthographe.', addDaysIso(today, -5)],
    ['note-ang-1', 'eleve-lina', 'mat-ang', 'staff-prof-ang', 'Compréhension orale', 17, 20, 2, 'Excellent.', addDaysIso(today, -4)],
    ['note-hg-1', 'eleve-lina', 'mat-hg', 'staff-prof-hg', 'Contrôle Moyen Âge', 13, 20, 2, 'Leçon à revoir.', addDaysIso(today, -3)],
    ['note-sci-1', 'eleve-lina', 'mat-sci', 'staff-prof-math', 'Expérience', 15, 20, 2, 'Bonne démarche.', addDaysIso(today, -2)],
    ['note-6a-math-1', 'eleve-yassine', 'mat-math', 'staff-prof-math', 'Calcul mental', 18, 20, 1, 'Très bien.', addDaysIso(today, -1)],
  ];
  for (const n of notes) {
    await query(
      `INSERT INTO notes (id, student_id, matiere_id, enseignant_id, titre, note, bareme, coefficient, appreciation, date, visible)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true)
       ON CONFLICT (id) DO UPDATE SET titre = EXCLUDED.titre, note = EXCLUDED.note, bareme = EXCLUDED.bareme,
         coefficient = EXCLUDED.coefficient, appreciation = EXCLUDED.appreciation, date = EXCLUDED.date, updated_at = now()`,
      n,
    );
  }

  const examens: Array<[string, string, string, string, string, string, string, string, number, string]> = [
    ['examen-math-1', 'classe-4b', 'mat-math', 'staff-prof-math', 'Contrôle de mathématiques', 'Chapitres 1 à 3 : fractions et nombres décimaux.', addDaysIso(today, 7), '08:00', 60, 'Salle 12'],
    ['examen-fr-1', 'classe-4b', 'mat-fr', 'staff-prof-fr', 'Contrôle de français', 'Grammaire et rédaction.', addDaysIso(today, 10), '10:00', 90, 'Salle 12'],
    ['examen-6a-ang', 'classe-6a', 'mat-ang', 'staff-prof-ang', 'Contrôle d’anglais', 'Unités 1 et 2.', addDaysIso(today, 5), '09:00', 45, 'Salle 8'],
  ];
  for (const e of examens) {
    await query(
      `INSERT INTO examens (id, classe_id, matiere_id, enseignant_id, titre, description, date, heure_debut, duree_minutes, salle)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO UPDATE SET titre = EXCLUDED.titre, description = EXCLUDED.description,
         date = EXCLUDED.date, heure_debut = EXCLUDED.heure_debut, duree_minutes = EXCLUDED.duree_minutes,
         salle = EXCLUDED.salle, updated_at = now()`,
      e,
    );
  }

  const absences: Array<[string, string, string, string, boolean, string | null]> = [
    ['absence-1', 'eleve-lina', addDaysIso(today, -2), 'absence', true, 'Rendez-vous médical'],
    ['absence-2', 'eleve-lina', addDaysIso(today, -1), 'absence', false, null],
    ['absence-3', 'eleve-lina', today, 'retard', false, null],
    ['absence-4', 'eleve-yassine', addDaysIso(today, -1), 'absence', true, 'Maladie'],
  ];
  for (const a of absences) {
    await query(
      `INSERT INTO absences (id, student_id, date, type, justifie, justification_motif)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO UPDATE SET date = EXCLUDED.date, type = EXCLUDED.type,
         justifie = EXCLUDED.justifie, justification_motif = EXCLUDED.justification_motif, updated_at = now()`,
      a,
    );
  }
  const seances: Array<[string, string, string, string, string, string]> = [
    ['abs-seance-1', 'absence-1', 'mat-math', 'staff-prof-math', '08:00', '09:00'],
    ['abs-seance-2', 'absence-1', 'mat-fr', 'staff-prof-fr', '09:00', '10:00'],
    ['abs-seance-3', 'absence-2', 'mat-ang', 'staff-prof-ang', '10:00', '11:00'],
    ['abs-seance-4', 'absence-3', 'mat-eps', 'staff-prof-math', '14:00', '15:00'],
    ['abs-seance-5', 'absence-4', 'mat-math', 'staff-prof-math', '10:00', '11:00'],
  ];
  for (const s of seances) {
    await query(
      `INSERT INTO absence_seances (id, absence_id, matiere_id, enseignant_id, heure_debut, heure_fin)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO UPDATE SET matiere_id = EXCLUDED.matiere_id, enseignant_id = EXCLUDED.enseignant_id,
         heure_debut = EXCLUDED.heure_debut, heure_fin = EXCLUDED.heure_fin`,
      s,
    );
  }

  await query(
    `INSERT INTO discipline_entrees (id, student_id, label, description, score, icone, color, compensation,
       discipline_nbr, real_score, title, label_score_discipline, details_dis, details_comp)
     VALUES ('discipline-lina-1', 'eleve-lina', 'Discipline', 'Aucun incident signalé.', null, null, '#1ba58a',
       null, 0, 0, 'Discipline', 'Score de discipline', '[]'::jsonb, '[]'::jsonb)
     ON CONFLICT (id) DO NOTHING`,
  );
}

async function seedCommunication(): Promise<void> {
  const posts = [
    {
      id: 'post-rentree', titre: 'Rentrée scolaire 2026-2027', categorie: 'Vie scolaire',
      description: '<p>Bienvenue pour cette nouvelle année scolaire !</p><p>Les cours commencent à 8h00. Merci de consulter le règlement intérieur en pièce jointe.</p>',
      image_media_id: 'media-post-1', epingle: true, permit_comments: true, permit_new_comments: true,
      permit_quiz: false, publishedDaysAgo: 1,
    },
    {
      id: 'post-sortie', titre: 'Sortie pédagogique au musée', categorie: 'Sorties',
      description: '<p>La classe de 4e B visitera le musée municipal le mois prochain.</p><p>Une autorisation signée est nécessaire.</p>',
      image_media_id: 'media-post-2', epingle: false, permit_comments: false, permit_new_comments: false,
      permit_quiz: false, publishedDaysAgo: 2,
    },
    {
      id: 'post-examens', titre: 'Calendrier des examens du premier trimestre', categorie: 'Examens',
      description: '<p>Le calendrier des contrôles est disponible.</p><p>Leçons concernées : fractions, grammaire et vocabulaire.</p>',
      image_media_id: null, epingle: false, permit_comments: false, permit_new_comments: false,
      permit_quiz: false, publishedDaysAgo: 3,
    },
    {
      id: 'post-club', titre: 'Club lecture : nouveaux livres', categorie: 'Vie scolaire',
      description: '<p>Le club lecture se réunit chaque jeudi à la bibliothèque.</p>',
      image_media_id: 'media-post-3', epingle: false, permit_comments: false, permit_new_comments: false,
      permit_quiz: false, publishedDaysAgo: 4,
    },
  ];
  for (const p of posts) {
    const datePublication = new Date(Date.now() - p.publishedDaysAgo * 86_400_000);
    await query(
      `INSERT INTO actualites (id, titre, categorie, description, image_media_id, epingle,
         permit_comments, permit_new_comments, permit_quiz, date_publication, visible, auteur_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, 'staff-admin')
       ON CONFLICT (id) DO UPDATE SET titre = EXCLUDED.titre, categorie = EXCLUDED.categorie,
         description = EXCLUDED.description, image_media_id = EXCLUDED.image_media_id,
         epingle = EXCLUDED.epingle, permit_comments = EXCLUDED.permit_comments,
         permit_new_comments = EXCLUDED.permit_new_comments, permit_quiz = EXCLUDED.permit_quiz,
         date_publication = EXCLUDED.date_publication, visible = true, updated_at = now()`,
      [p.id, p.titre, p.categorie, p.description, p.image_media_id, p.epingle, p.permit_comments, p.permit_new_comments, p.permit_quiz, datePublication],
    );
  }
  await query(
    `INSERT INTO actualite_medias (actualite_id, media_id, label, ordre)
     VALUES ('post-rentree', 'media-devoir-pdf', 'Note de rentrée', 0),
            ('post-sortie', 'media-message-piece', 'Autorisation de sortie', 0)
     ON CONFLICT DO NOTHING`,
  );
  await query(
    `INSERT INTO actualite_images (actualite_id, media_id, ordre)
     VALUES ('post-rentree', 'media-post-1-gallery', 0)
     ON CONFLICT DO NOTHING`,
  );
  await query(
    `INSERT INTO actualite_commentaires (id, actualite_id, auteur, eleve_id, texte, date, visible)
     VALUES ('comment-1', 'post-rentree', 'Nadia Exemple', 'eleve-lina', 'Merci pour ces informations !', now() - interval '20 hours', true)
     ON CONFLICT (id) DO NOTHING`,
  );

  const themes = [
    ['8', 'Scolarité', 'Questions sur la scolarité et les devoirs', 1],
    ['9', 'Suivi pédagogique', 'Suivi pédagogique et évaluations', 2],
    ['10', 'Vie Scolaire', 'Absences, retards et vie scolaire', 3],
    ['11', 'Administratif & financier', 'Démarches administratives et financières', 4],
    ['13', 'Service Transport', 'Questions sur le transport scolaire', 5],
  ];
  for (const t of themes) {
    await query(
      `INSERT INTO message_themes (id, label, description, ordre)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, description = EXCLUDED.description,
         ordre = EXCLUDED.ordre, updated_at = now()`,
      t,
    );
  }

  await query(
    `INSERT INTO conversations (id, sujet, theme_id, parent_id, student_id, created_at, updated_at)
     VALUES ('conv-demo-1', 'Question sur les devoirs de mathématiques', '8', 'parent-demo', 'eleve-lina',
             now() - interval '2 days', now() - interval '1 day')
     ON CONFLICT (id) DO UPDATE SET sujet = EXCLUDED.sujet, theme_id = EXCLUDED.theme_id,
       student_id = EXCLUDED.student_id, updated_at = EXCLUDED.updated_at`,
  );
  await query(
    `INSERT INTO conversations (id, sujet, theme_id, parent_id, student_id, created_at, updated_at)
     VALUES ('conv-demo-2', 'Carte de transport scolaire', '13', 'parent-demo', 'eleve-yassine',
             now() - interval '5 days', now() - interval '4 days')
     ON CONFLICT (id) DO UPDATE SET sujet = EXCLUDED.sujet, theme_id = EXCLUDED.theme_id,
       student_id = EXCLUDED.student_id, updated_at = EXCLUDED.updated_at`,
  );
  const messages: Array<[string, string, string, string, string, Date, Date | null, string | null]> = [
    ['msg-demo-1', 'conv-demo-1', 'parent', 'parent-demo', 'Bonjour, pouvez-vous confirmer la date de remise des exercices ?', new Date(Date.now() - 2 * 86_400_000), new Date(Date.now() - 2 * 86_400_000 + 3_600_000), null],
    ['msg-demo-2', 'conv-demo-1', 'staff', 'staff-vie', 'Bonjour, la remise est prévue dans trois jours. Bonne journée.', new Date(Date.now() - 86_400_000), null, null],
    ['msg-demo-3', 'conv-demo-1', 'parent', 'parent-demo', '', new Date(Date.now() - 86_400_000 + 7_200_000), null, 'media-message-audio'],
    ['msg-demo-4', 'conv-demo-2', 'parent', 'parent-demo', 'Bonjour, comment commander une nouvelle carte de transport ?', new Date(Date.now() - 5 * 86_400_000), new Date(Date.now() - 5 * 86_400_000 + 3_600_000), null],
    ['msg-demo-5', 'conv-demo-2', 'staff', 'staff-vie', 'Bonjour, la demande se fait depuis l’onglet Demandes.', new Date(Date.now() - 4 * 86_400_000), null, null],
  ];
  for (const m of messages) {
    await query(
      `INSERT INTO messages (id, conversation_id, auteur_type, auteur_id, texte, datetime, vu_le, audio_media_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO UPDATE SET texte = EXCLUDED.texte, datetime = EXCLUDED.datetime,
         vu_le = EXCLUDED.vu_le, audio_media_id = EXCLUDED.audio_media_id`,
      m,
    );
  }
  await query(
    `INSERT INTO message_medias (message_id, media_id, filename, ordre)
     VALUES ('msg-demo-1', 'media-message-piece', 'autorisation-sortie.pdf', 0)
     ON CONFLICT DO NOTHING`,
  );

  await query(
    `INSERT INTO demande_types (id, label, icon, questions, ordre)
     VALUES ('type-attestation', 'Attestation de scolarité', null,
       '[{"label":"Autres détails","type":"textarea","id":"q1","required":false,"reponse":null}]'::jsonb, 1)
     ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, questions = EXCLUDED.questions, updated_at = now()`,
  );
  await query(
    `INSERT INTO demande_types (id, label, icon, questions, ordre)
     VALUES ('type-carte', 'Carte de cantine', null, '[]'::jsonb, 2)
     ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, updated_at = now()`,
  );
  await query(
    `INSERT INTO demandes (id, type_id, parent_id, student_id, statut, cree, created_at, updated_at)
     VALUES ('demande-1', 'type-attestation', 'parent-demo', 'eleve-lina', 'Traitée', 'Réponse',
             now() - interval '10 days', now() - interval '7 days')
     ON CONFLICT (id) DO UPDATE SET statut = EXCLUDED.statut, cree = EXCLUDED.cree, updated_at = EXCLUDED.updated_at`,
  );
  await query(
    `INSERT INTO demandes (id, type_id, parent_id, student_id, statut, cree, created_at, updated_at)
     VALUES ('demande-2', 'type-carte', 'parent-demo', 'eleve-yassine', 'En Cours', 'Demande',
             now() - interval '3 days', now() - interval '3 days')
     ON CONFLICT (id) DO UPDATE SET statut = EXCLUDED.statut, cree = EXCLUDED.cree, updated_at = EXCLUDED.updated_at`,
  );
  await query(
    `INSERT INTO demande_reponses (id, demande_id, label, reponse, media_id, ordre)
     VALUES ('reponse-1', 'demande-1', 'Réponse', 'Votre attestation est disponible au secrétariat.', 'media-demande-pdf', 0)
     ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, reponse = EXCLUDED.reponse, media_id = EXCLUDED.media_id`,
  );
  await query(
    `INSERT INTO demande_reponses (id, demande_id, label, reponse, ordre)
     VALUES ('reponse-2', 'demande-2', 'Autres détails', 'Demande enregistrée, traitement en cours.', 0)
     ON CONFLICT (id) DO UPDATE SET reponse = EXCLUDED.reponse`,
  );
}

async function seedDocumentsAndShop(): Promise<void> {
  const today = todayIso();
  const docs: Array<[string, string, string, string, string, string]> = [
    ['doc-1', 'Règlement intérieur', 'Document de référence pour l’année scolaire.', 'mat-fr', 'classe-4b', 'media-devoir-pdf'],
    ['doc-2', 'Fiche de révision : fractions', 'Fiche distribuée en classe.', 'mat-math', 'classe-4b', 'media-biblio-pdf-1'],
  ];
  for (const d of docs) {
    await query(
      `INSERT INTO documents (id, titre, description, matiere_id, classe_id, media_id, visible)
       VALUES ($1, $2, $3, $4, $5, $6, true)
       ON CONFLICT (id) DO UPDATE SET titre = EXCLUDED.titre, description = EXCLUDED.description,
         matiere_id = EXCLUDED.matiere_id, classe_id = EXCLUDED.classe_id, media_id = EXCLUDED.media_id, updated_at = now()`,
      d,
    );
  }

  await query(
    `INSERT INTO bibliotheque_ressources (id, matiere_id, titre, categorie, description, date_publication,
       auteur_id, couleur, image_media_id, visible, ordre)
     VALUES ('biblio-math-1', 'mat-math', 'Fiche de révision : fractions - Mathématiques', 'Ressource',
       'Relire la leçon et faire les exercices d’application.', $1, 'staff-prof-math', '558c4c', 'media-biblio-image', true, 1)
     ON CONFLICT (id) DO UPDATE SET titre = EXCLUDED.titre, description = EXCLUDED.description,
       date_publication = EXCLUDED.date_publication, couleur = EXCLUDED.couleur, visible = true, updated_at = now()`,
    [addDaysIso(today, -5)],
  );
  await query(
    `INSERT INTO bibliotheque_ressources (id, matiere_id, titre, categorie, description, date_publication,
       auteur_id, couleur, visible, ordre)
     VALUES ('biblio-fr-1', 'mat-fr', 'Fiche de lecture - Français', 'Ressource',
       'Choisir un livre et préparer une présentation orale.', $1, 'staff-prof-fr', 'e15c5c', true, 2)
     ON CONFLICT (id) DO UPDATE SET titre = EXCLUDED.titre, description = EXCLUDED.description, visible = true, updated_at = now()`,
    [addDaysIso(today, -3)],
  );
  await query(
    `INSERT INTO bibliotheque_fichiers (ressource_id, media_id, filename, ordre)
     VALUES ('biblio-math-1', 'media-biblio-pdf-1', 'fiche-reperes.pdf', 0),
            ('biblio-math-1', 'media-biblio-pdf-2', 'exercices-reperes.pdf', 1),
            ('biblio-fr-1', 'media-devoir-pdf-2', 'exercices-francais.pdf', 0)
     ON CONFLICT DO NOTHING`,
  );

  await query(
    `INSERT INTO quiz (id, label, presentation, matiere_id, niveau, couleur, image_media_id, minutes, can_play, can_replay, visible)
     VALUES ('quiz-math-1', 'Quiz de mathématiques : fractions', 'Cinq questions pour vérifier les acquis.', 'mat-math', '4e', '#33a6e1', 'media-biblio-image', '05:00', true, true, true)
     ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, presentation = EXCLUDED.presentation,
       matiere_id = EXCLUDED.matiere_id, niveau = EXCLUDED.niveau, couleur = EXCLUDED.couleur,
       minutes = EXCLUDED.minutes, can_play = true, can_replay = true, visible = true, updated_at = now()`,
  );
  await query(
    `INSERT INTO quiz (id, label, presentation, matiere_id, niveau, couleur, minutes, can_play, can_replay, visible)
     VALUES ('quiz-ang-1', 'Quiz d’anglais : vocabulary', 'Vocabulaire de la famille.', 'mat-ang', '4e', '#ff882d', '05:00', true, true, true)
     ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, updated_at = now()`,
  );

  // Réécrit les questions du quiz de démonstration (idempotent).
  await query(`DELETE FROM quiz_questions WHERE quiz_id = 'quiz-math-1'`);
  await query(`DELETE FROM quiz_questions WHERE quiz_id = 'quiz-ang-1'`);
  const quizMathQuestions: Array<{ question: string; correct: string; reponses: string[] }> = [
    { question: 'Quelle fraction est égale à 1/2 ?', correct: '2/4', reponses: ['1/3', '2/4', '3/5', '4/6'] },
    { question: 'Combien vaut 1/4 + 2/4 ?', correct: '3/4', reponses: ['1/2', '2/4', '3/4', '3/8'] },
    { question: 'Quelle fraction est la plus grande ?', correct: '5/6', reponses: ['2/3', '3/4', '5/6', '1/2'] },
    { question: 'Simplifie 6/9.', correct: '2/3', reponses: ['3/4', '2/3', '1/2', '6/9'] },
    { question: 'Combien vaut 1 - 1/3 ?', correct: '2/3', reponses: ['1/3', '2/3', '1/2', '3/4'] },
  ];
  for (let i = 0; i < quizMathQuestions.length; i++) {
    const q = quizMathQuestions[i];
    const qid = `quiz-math-1-q${i + 1}`;
    await query(
      `INSERT INTO quiz_questions (id, quiz_id, ordre, question, alias, temps_reponse, bonne_reponse)
       VALUES ($1, 'quiz-math-1', $2, $3, '', 60, $4)`,
      [qid, i, q.question, q.correct],
    );
    for (let j = 0; j < q.reponses.length; j++) {
      await query(
        `INSERT INTO quiz_reponses (id, question_id, ordre, reponse, correct)
         VALUES ($1, $2, $3, $4, $5)`,
        [`${qid}-r${j + 1}`, qid, j, q.reponses[j], q.reponses[j] === q.correct],
      );
    }
  }
  const quizAngQuestions: Array<{ question: string; correct: string; reponses: string[] }> = [
    { question: 'Comment dit-on « mère » en anglais ?', correct: 'mother', reponses: ['brother', 'mother', 'sister', 'father'] },
    { question: 'Comment dit-on « frère » en anglais ?', correct: 'brother', reponses: ['brother', 'mother', 'sister', 'father'] },
  ];
  for (let i = 0; i < quizAngQuestions.length; i++) {
    const q = quizAngQuestions[i];
    const qid = `quiz-ang-1-q${i + 1}`;
    await query(
      `INSERT INTO quiz_questions (id, quiz_id, ordre, question, alias, temps_reponse, bonne_reponse)
       VALUES ($1, 'quiz-ang-1', $2, $3, '', 45, $4)`,
      [qid, i, q.question, q.correct],
    );
    for (let j = 0; j < q.reponses.length; j++) {
      await query(
        `INSERT INTO quiz_reponses (id, question_id, ordre, reponse, correct)
         VALUES ($1, $2, $3, $4, $5)`,
        [`${qid}-r${j + 1}`, qid, j, q.reponses[j], q.reponses[j] === q.correct],
      );
    }
  }

  const rubriques: Array<[string, string, string | null, string | null, number]> = [
    ['-1', 'Tout', null, '#F3F3F3', 0],
    ['1', 'Fournitures', 'media-icone-fournitures', '#F3F3F3', 1],
    ['2', 'Repas invité', 'media-icone-repas', '#FFF4EA', 2],
  ];
  for (const r of rubriques) {
    await query(
      `INSERT INTO shop_rubriques (id, label, icon_link, icon_bg, ordre)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, icon_link = EXCLUDED.icon_link,
         icon_bg = EXCLUDED.icon_bg, ordre = EXCLUDED.ordre, updated_at = now()`,
      r,
    );
  }
  const produits: Array<[string, string, string, string, number, string | null, boolean, boolean, number]> = [
    ['7', '1', 'Cahier 96 pages', 'Grands carreaux, couverture plastifiée.', 25, 'media-shop-cahier', true, false, 1],
    ['8', '1', 'Lot de 4 stylos', 'Stylos bille bleu, rouge, vert et noir.', 15, null, true, false, 2],
    ['25', '2', 'Repas invité', 'Repas au restaurant scolaire pour un jour choisi.', 50, 'media-shop-repas', true, true, 3],
  ];
  for (const p of produits) {
    await query(
      `INSERT INTO shop_produits (id, rubrique_id, label, description, price, image_media_id, can_add_to_cart, est_cantine, active, ordre)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9)
       ON CONFLICT (id) DO UPDATE SET rubrique_id = EXCLUDED.rubrique_id, label = EXCLUDED.label,
         description = EXCLUDED.description, price = EXCLUDED.price, image_media_id = EXCLUDED.image_media_id,
         can_add_to_cart = EXCLUDED.can_add_to_cart, est_cantine = EXCLUDED.est_cantine,
         active = true, ordre = EXCLUDED.ordre, updated_at = now()`,
      p,
    );
  }
  await query(
    `INSERT INTO shop_variantes (id, produit_id, label, color, amount, qte, ordre)
     VALUES ('var-cahier-standard', '7', 'Standard', '#000000', 25, 50, 0),
            ('var-stylos-standard', '8', 'Standard', '#4c6bac', 15, 100, 0),
            ('var-repas-1', '25', 'Commander', '#ff882d', 50, 100, 0)
     ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, amount = EXCLUDED.amount, qte = EXCLUDED.qte`,
  );
  await query(`DELETE FROM shop_cantines WHERE produit_id = '25'`);
  for (let i = 0; i < 3; i++) {
    const date = addDaysIso(today, i);
    await query(
      `INSERT INTO shop_cantines (id, produit_id, date, label, description, active, capacite)
       VALUES ($1, '25', $2, 'Repas invité', 'Menu du jour : plat, dessert et boisson.', true, 20)`,
      [`cantine-${i + 1}`, date],
    );
  }
}

export async function seedDemo(): Promise<void> {
  ensureStorage();
  await seedMedia();
  await upsertSchoolSettings();
  await seedCore();
  await seedScolarite();
  await seedCommunication();
  await seedDocumentsAndShop();
}

const direct = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (direct) {
  seedDemo()
    .then(async () => {
      console.log('Jeu de démonstration prêt (données fictives).');
      await closePool();
    })
    .catch(async (error) => {
      console.error(error);
      await closePool();
      process.exit(1);
    });
}
