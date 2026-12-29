/**
 * Mode démonstration : adaptateur en mémoire (persisté dans localStorage)
 * qui implémente la même interface `EcoleApi` que le client REST. Toutes
 * les données sont fictives et datées autour du jour courant. Aucun appel
 * réseau n'est effectué.
 */

import { ApiError, type EcoleApi } from './client';
import type {
  Absence,
  Actualite,
  Boutique,
  Classe,
  CommandeBoutique,
  Creneau,
  Demande,
  Devoir,
  Discipline,
  DocumentRessource,
  Eleve,
  Enseignant,
  Examen,
  FilMessage,
  Matiere,
  NomRessource,
  Note,
  PieceJointe,
  Quiz,
  RessourceBibliotheque,
  ResultatConnexion,
  Role,
  StatutDemande,
  Utilisateur,
} from './types';
import { dateRelativeIso } from '../logique/format';

export const CLE_STOCKAGE_DEMO = 'gws-web-ecole-demo-v1';

export const COMPTES_DEMO: Array<{ utilisateur: Utilisateur; motDePasse: string; libelle: string }> = [
  {
    utilisateur: {
      id: 'u-ens-1',
      prenom: 'Camille',
      nom: 'Moreau',
      email: 'enseignant@demo.example',
      role: 'enseignant',
    },
    motDePasse: 'demo',
    libelle: 'Enseignante de démonstration',
  },
  {
    utilisateur: {
      id: 'u-adm-1',
      prenom: 'Nadia',
      nom: 'Benali',
      email: 'administration@demo.example',
      role: 'administration',
    },
    motDePasse: 'demo',
    libelle: 'Administration de démonstration',
  },
];

interface EtatDemo {
  classes: Classe[];
  eleves: Eleve[];
  enseignants: Enseignant[];
  matieres: Matiere[];
  'emploi-du-temps': Creneau[];
  devoirs: Devoir[];
  actualites: Actualite[];
  messages: FilMessage[];
  notes: Note[];
  examens: Examen[];
  absences: Absence[];
  discipline: Discipline[];
  documents: DocumentRessource[];
  bibliotheque: RessourceBibliotheque[];
  quiz: Quiz[];
  demandes: Demande[];
  boutique: Boutique;
}

const PREFIXES: Record<NomRessource, string> = {
  classes: 'cl',
  eleves: 'el',
  enseignants: 'ens',
  matieres: 'mat',
  'emploi-du-temps': 'cr',
  devoirs: 'dev',
  actualites: 'act',
  messages: 'fil',
  notes: 'note',
  examens: 'exa',
  absences: 'abs',
  discipline: 'dis',
  documents: 'doc',
  bibliotheque: 'bib',
  quiz: 'quiz',
  demandes: 'dem',
};

function imageDemo(couleur: string, titre: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" role="img" aria-label="${titre}">
    <rect width="640" height="360" fill="${couleur}"/>
    <circle cx="530" cy="80" r="110" fill="#FFFFFF" fill-opacity="0.16"/>
    <circle cx="110" cy="310" r="150" fill="#FFFFFF" fill-opacity="0.12"/>
    <path d="M0 280 Q160 220 320 275 T640 245 V360 H0 Z" fill="#1F3324" fill-opacity="0.18"/>
    <rect x="48" y="44" width="280" height="24" rx="12" fill="#FFFFFF" fill-opacity="0.75"/>
    <text x="48" y="126" font-family="Georgia, serif" font-size="38" font-weight="700" fill="#1F3324">${titre}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function creerEtatDemo(): EtatDemo {
  const classes: Classe[] = [
    {
      id: 'cl-1',
      nom: '6e A',
      niveau: '6e',
      anneeScolaire: '2026-2027',
      salle: 'Salle 12',
      professeurPrincipalId: 'ens-1',
    },
    {
      id: 'cl-2',
      nom: '5e B',
      niveau: '5e',
      anneeScolaire: '2026-2027',
      salle: 'Salle 8',
      professeurPrincipalId: 'ens-2',
    },
    {
      id: 'cl-3',
      nom: '4e C',
      niveau: '4e',
      anneeScolaire: '2026-2027',
      salle: 'Salle 4',
      professeurPrincipalId: 'ens-3',
    },
  ];

  const eleves: Eleve[] = [
    {
      id: 'el-1',
      prenom: 'Lina',
      nom: 'Berrada',
      classeId: 'cl-1',
      dateNaissance: '2014-03-12',
      parentNom: 'Sofia Berrada',
      parentEmail: 'sofia.berrada@parent.demo.example',
      eleveEmail: 'lina.berrada@eleve.demo.example',
    },
    {
      id: 'el-2',
      prenom: 'Adam',
      nom: 'Chraibi',
      classeId: 'cl-1',
      dateNaissance: '2014-07-25',
      parentNom: 'Omar Chraibi',
      parentEmail: 'omar.chraibi@parent.demo.example',
      eleveEmail: 'adam.chraibi@eleve.demo.example',
    },
    {
      id: 'el-3',
      prenom: 'Salma',
      nom: 'Idrissi',
      classeId: 'cl-1',
      dateNaissance: '2014-01-08',
      parentNom: 'Karima Idrissi',
      parentEmail: 'karima.idrissi@parent.demo.example',
      eleveEmail: 'salma.idrissi@eleve.demo.example',
    },
    {
      id: 'el-4',
      prenom: 'Yassine',
      nom: 'Kettani',
      classeId: 'cl-1',
      dateNaissance: '2014-11-02',
      parentNom: 'Hicham Kettani',
      parentEmail: 'hicham.kettani@parent.demo.example',
      eleveEmail: 'yassine.kettani@eleve.demo.example',
    },
    {
      id: 'el-5',
      prenom: 'Inès',
      nom: 'Lahlou',
      classeId: 'cl-2',
      dateNaissance: '2013-05-19',
      parentNom: 'Nawal Lahlou',
      parentEmail: 'nawal.lahlou@parent.demo.example',
      eleveEmail: 'ines.lahlou@eleve.demo.example',
    },
    {
      id: 'el-6',
      prenom: 'Rayan',
      nom: 'Mansouri',
      classeId: 'cl-2',
      dateNaissance: '2013-09-30',
      parentNom: 'Rachid Mansouri',
      parentEmail: 'rachid.mansouri@parent.demo.example',
      eleveEmail: 'rayan.mansouri@eleve.demo.example',
    },
    {
      id: 'el-7',
      prenom: 'Myriam',
      nom: 'Naciri',
      classeId: 'cl-2',
      dateNaissance: '2013-02-14',
      parentNom: 'Salwa Naciri',
      parentEmail: 'salwa.naciri@parent.demo.example',
      eleveEmail: 'myriam.naciri@eleve.demo.example',
    },
    {
      id: 'el-8',
      prenom: 'Othmane',
      nom: 'Qadiri',
      classeId: 'cl-2',
      dateNaissance: '2013-12-05',
      parentNom: 'Fatima Qadiri',
      parentEmail: 'fatima.qadiri@parent.demo.example',
      eleveEmail: 'othmane.qadiri@eleve.demo.example',
    },
    {
      id: 'el-9',
      prenom: 'Sofia',
      nom: 'Rahmani',
      classeId: 'cl-3',
      dateNaissance: '2012-04-21',
      parentNom: 'Amine Rahmani',
      parentEmail: 'amine.rahmani@parent.demo.example',
      eleveEmail: 'sofia.rahmani@eleve.demo.example',
    },
    {
      id: 'el-10',
      prenom: 'Mehdi',
      nom: 'Saïdi',
      classeId: 'cl-3',
      dateNaissance: '2012-08-17',
      parentNom: 'Leila Saïdi',
      parentEmail: 'leila.saidi@parent.demo.example',
      eleveEmail: 'mehdi.saidi@eleve.demo.example',
    },
    {
      id: 'el-11',
      prenom: 'Yasmine',
      nom: 'Tazi',
      classeId: 'cl-3',
      dateNaissance: '2012-10-09',
      parentNom: 'Younes Tazi',
      parentEmail: 'younes.tazi@parent.demo.example',
      eleveEmail: 'yasmine.tazi@eleve.demo.example',
    },
    {
      id: 'el-12',
      prenom: 'Ayoub',
      nom: 'Ziani',
      classeId: 'cl-3',
      dateNaissance: '2012-06-28',
      parentNom: 'Meryem Ziani',
      parentEmail: 'meryem.ziani@parent.demo.example',
      eleveEmail: 'ayoub.ziani@eleve.demo.example',
    },
  ];

  const enseignants: Enseignant[] = [
    {
      id: 'ens-1',
      prenom: 'Camille',
      nom: 'Moreau',
      email: 'camille.moreau@demo.example',
      matiereIds: ['mat-1'],
      telephone: '0600000001',
    },
    {
      id: 'ens-2',
      prenom: 'Karim',
      nom: 'Haddad',
      email: 'karim.haddad@demo.example',
      matiereIds: ['mat-2'],
      telephone: '0600000002',
    },
    {
      id: 'ens-3',
      prenom: 'Claire',
      nom: 'Fontaine',
      email: 'claire.fontaine@demo.example',
      matiereIds: ['mat-3'],
      telephone: '0600000003',
    },
    {
      id: 'ens-4',
      prenom: 'Samir',
      nom: 'Alaoui',
      email: 'samir.alaoui@demo.example',
      matiereIds: ['mat-4'],
      telephone: '0600000004',
    },
    {
      id: 'ens-5',
      prenom: 'Leïla',
      nom: 'Bennis',
      email: 'leila.bennis@demo.example',
      matiereIds: ['mat-5'],
      telephone: '0600000005',
    },
    {
      id: 'ens-6',
      prenom: 'Youssef',
      nom: 'Amrani',
      email: 'youssef.amrani@demo.example',
      matiereIds: ['mat-6'],
      telephone: '0600000006',
    },
  ];

  const matieres: Matiere[] = [
    { id: 'mat-1', nom: 'Mathématiques', code: 'MATH' },
    { id: 'mat-2', nom: 'Français', code: 'FR' },
    { id: 'mat-3', nom: 'Histoire-géographie', code: 'HG' },
    { id: 'mat-4', nom: 'Sciences de la vie et de la Terre', code: 'SVT' },
    { id: 'mat-5', nom: 'Anglais', code: 'ANG' },
    { id: 'mat-6', nom: 'Éducation physique et sportive', code: 'EPS' },
  ];

  const emploiDuTemps: Creneau[] = [
    { id: 'cr-1', jour: 1, debut: '08:00', fin: '09:00', classeId: 'cl-1', matiereId: 'mat-1', enseignantId: 'ens-1', salle: 'Salle 12' },
    { id: 'cr-2', jour: 1, debut: '09:00', fin: '10:00', classeId: 'cl-1', matiereId: 'mat-2', enseignantId: 'ens-2', salle: 'Salle 12' },
    { id: 'cr-3', jour: 1, debut: '10:15', fin: '11:15', classeId: 'cl-2', matiereId: 'mat-1', enseignantId: 'ens-1', salle: 'Salle 8' },
    { id: 'cr-4', jour: 1, debut: '14:00', fin: '15:00', classeId: 'cl-2', matiereId: 'mat-2', enseignantId: 'ens-2', salle: 'Salle 8' },
    { id: 'cr-5', jour: 1, debut: '08:00', fin: '09:00', classeId: 'cl-3', matiereId: 'mat-3', enseignantId: 'ens-3', salle: 'Salle 4' },
    { id: 'cr-6', jour: 2, debut: '08:00', fin: '09:00', classeId: 'cl-1', matiereId: 'mat-5', enseignantId: 'ens-5', salle: 'Salle 12' },
    { id: 'cr-7', jour: 2, debut: '10:15', fin: '11:15', classeId: 'cl-1', matiereId: 'mat-3', enseignantId: 'ens-3', salle: 'Salle 12' },
    { id: 'cr-8', jour: 2, debut: '09:00', fin: '10:00', classeId: 'cl-2', matiereId: 'mat-4', enseignantId: 'ens-4', salle: 'Laboratoire' },
    { id: 'cr-9', jour: 2, debut: '14:00', fin: '15:00', classeId: 'cl-3', matiereId: 'mat-1', enseignantId: 'ens-1', salle: 'Salle 4' },
    { id: 'cr-10', jour: 3, debut: '08:00', fin: '09:00', classeId: 'cl-1', matiereId: 'mat-4', enseignantId: 'ens-4', salle: 'Laboratoire' },
    { id: 'cr-11', jour: 3, debut: '10:15', fin: '11:15', classeId: 'cl-2', matiereId: 'mat-5', enseignantId: 'ens-5', salle: 'Salle 8' },
    { id: 'cr-12', jour: 3, debut: '09:00', fin: '10:00', classeId: 'cl-3', matiereId: 'mat-2', enseignantId: 'ens-2', salle: 'Salle 4' },
    { id: 'cr-13', jour: 4, debut: '08:00', fin: '09:00', classeId: 'cl-1', matiereId: 'mat-1', enseignantId: 'ens-1', salle: 'Salle 12' },
    { id: 'cr-14', jour: 4, debut: '10:15', fin: '11:15', classeId: 'cl-2', matiereId: 'mat-3', enseignantId: 'ens-3', salle: 'Salle 8' },
    { id: 'cr-15', jour: 4, debut: '11:15', fin: '12:15', classeId: 'cl-3', matiereId: 'mat-5', enseignantId: 'ens-5', salle: 'Salle 4' },
    { id: 'cr-16', jour: 5, debut: '09:00', fin: '10:00', classeId: 'cl-1', matiereId: 'mat-6', enseignantId: 'ens-6', salle: 'Gymnase' },
    { id: 'cr-17', jour: 5, debut: '08:00', fin: '09:00', classeId: 'cl-2', matiereId: 'mat-1', enseignantId: 'ens-1', salle: 'Salle 8' },
    { id: 'cr-18', jour: 5, debut: '10:15', fin: '11:15', classeId: 'cl-3', matiereId: 'mat-4', enseignantId: 'ens-4', salle: 'Laboratoire' },
  ];

  const devoirs: Devoir[] = [
    {
      id: 'dev-1',
      titre: 'Exercices sur les fractions',
      description:
        'Faire les exercices 4 à 9 de la fiche jointe. Rédiger les calculs sur le cahier et corriger en vert.',
      classeId: 'cl-1',
      matiereId: 'mat-1',
      enseignantId: 'ens-1',
      dateRemise: dateRelativeIso(2),
      statut: 'publie',
      piecesJointes: [
        { id: 'pj-1', nom: 'fiche_fractions.pdf', taille: 184320, type: 'application/pdf' },
      ],
      remises: [
        { id: 'rem-1', eleveId: 'el-1', statut: 'remis', date: dateRelativeIso(-1) },
        { id: 'rem-2', eleveId: 'el-2', statut: 'en_retard' },
        { id: 'rem-3', eleveId: 'el-3', statut: 'non_remis' },
        { id: 'rem-4', eleveId: 'el-4', statut: 'remis', date: dateRelativeIso(-1) },
      ],
      dateCreation: dateRelativeIso(-3),
    },
    {
      id: 'dev-2',
      titre: 'Rédaction : portrait d’un lieu familier',
      description:
        'Écrire un texte de quinze lignes décrivant un lieu que vous aimez. Soigner les descriptions sensorielles.',
      classeId: 'cl-1',
      matiereId: 'mat-2',
      enseignantId: 'ens-2',
      dateRemise: dateRelativeIso(5),
      statut: 'publie',
      piecesJointes: [],
      remises: [
        { id: 'rem-5', eleveId: 'el-1', statut: 'remis', date: dateRelativeIso(0) },
        { id: 'rem-6', eleveId: 'el-4', statut: 'remis', date: dateRelativeIso(0) },
      ],
      dateCreation: dateRelativeIso(-1),
    },
    {
      id: 'dev-3',
      titre: 'Leçon : les fractions décimales',
      description: 'Relire la leçon et préparer trois questions pour la séance de mardi.',
      classeId: 'cl-2',
      matiereId: 'mat-1',
      enseignantId: 'ens-1',
      dateRemise: dateRelativeIso(4),
      statut: 'brouillon',
      piecesJointes: [
        { id: 'pj-2', nom: 'lecon_fractions_decimales.pdf', taille: 95232, type: 'application/pdf' },
      ],
      remises: [],
      dateCreation: dateRelativeIso(0),
    },
    {
      id: 'dev-4',
      titre: 'Vocabulaire anglais : la famille',
      description: 'Apprendre la liste de vocabulaire et écrire cinq phrases sur sa famille.',
      classeId: 'cl-3',
      matiereId: 'mat-5',
      enseignantId: 'ens-5',
      dateRemise: dateRelativeIso(-1),
      statut: 'publie',
      piecesJointes: [],
      remises: [
        { id: 'rem-7', eleveId: 'el-9', statut: 'remis', date: dateRelativeIso(-2) },
        { id: 'rem-8', eleveId: 'el-10', statut: 'en_retard' },
        { id: 'rem-9', eleveId: 'el-11', statut: 'remis', date: dateRelativeIso(-1) },
      ],
      dateCreation: dateRelativeIso(-5),
    },
    {
      id: 'dev-5',
      titre: 'Lecture : extrait de roman',
      description: 'Lire le chapitre 1 et répondre aux questions 1 à 4.',
      classeId: 'cl-2',
      matiereId: 'mat-2',
      enseignantId: 'ens-2',
      dateRemise: dateRelativeIso(1),
      statut: 'publie',
      piecesJointes: [{ id: 'pj-3', nom: 'extrait_roman.pdf', taille: 128000, type: 'application/pdf' }],
      remises: [],
      dateCreation: dateRelativeIso(-2),
    },
  ];

  const actualites: Actualite[] = [
    {
      id: 'act-1',
      titre: 'Rentrée du deuxième trimestre',
      contenu:
        'Les cours reprennent normalement lundi matin. Les bulletins du premier trimestre seront remis aux familles lors des rencontres parents-professeurs. Merci de vérifier les carnets de correspondance.',
      auteurNom: 'Administration',
      date: dateRelativeIso(-3),
      epingle: true,
      statut: 'publie',
      images: [
        {
          id: 'img-1',
          nom: 'affiche-rentree.svg',
          type: 'image/svg+xml',
          url: imageDemo('#E27A0F', 'Rentrée du trimestre'),
        },
      ],
      piecesJointes: [
        { id: 'pj-act-1', nom: 'calendrier_trimestre_2.pdf', taille: 154000, type: 'application/pdf' },
      ],
      commentaires: [
        {
          id: 'com-1',
          auteur: 'Sofia Berrada',
          texte: 'Merci pour les informations. Le calendrier sera-t-il aussi envoyé par messagerie ?',
          date: dateRelativeIso(-2),
          statut: 'approuve',
        },
        {
          id: 'com-2',
          auteur: 'Omar Chraibi',
          texte: 'Bonne reprise à toute l’équipe pédagogique !',
          date: dateRelativeIso(-1),
          statut: 'en_attente',
        },
      ],
    },
    {
      id: 'act-2',
      titre: 'Sortie pédagogique au musée',
      contenu:
        'La classe de 5e B se rendra au musée d’histoire naturelle jeudi prochain. L’autorisation parentale jointe doit être signée avant mercredi.',
      auteurNom: 'Claire Fontaine',
      date: dateRelativeIso(-1),
      epingle: false,
      statut: 'publie',
      images: [
        {
          id: 'img-2',
          nom: 'sortie-musee.svg',
          type: 'image/svg+xml',
          url: imageDemo('#21618F', 'Sortie pédagogique'),
        },
      ],
      piecesJointes: [
        { id: 'pj-act-2', nom: 'autorisation_sortie.pdf', taille: 88000, type: 'application/pdf' },
      ],
      commentaires: [
        {
          id: 'com-3',
          auteur: 'Nawal Lahlou',
          texte: 'L’autorisation est signée et sera remise demain.',
          date: dateRelativeIso(0),
          statut: 'en_attente',
        },
        {
          id: 'com-4',
          auteur: 'Visiteur',
          texte: 'Message publicitaire sans rapport avec l’école.',
          date: dateRelativeIso(0),
          statut: 'rejete',
        },
      ],
    },
    {
      id: 'act-3',
      titre: 'Préparation du conseil de classe',
      contenu: 'Brouillon à compléter avec les dates des conseils et les moyennes par classe.',
      auteurNom: 'Camille Moreau',
      date: dateRelativeIso(0),
      epingle: false,
      statut: 'brouillon',
      images: [],
      piecesJointes: [],
      commentaires: [],
    },
  ];

  const messages: FilMessage[] = [
    {
      id: 'fil-1',
      sujet: 'Suivi des devoirs de Lina',
      categorie: 'Pédagogie',
      participants: ['Sofia Berrada (parent)', 'Camille Moreau'],
      classeId: 'cl-1',
      eleveId: 'el-1',
      dateDernierMessage: dateRelativeIso(0),
      nonLu: true,
      messages: [
        {
          id: 'msg-1',
          auteur: 'Sofia Berrada',
          role: 'parent',
          date: `${dateRelativeIso(-1)}T17:40:00`,
          contenu:
            'Bonjour Madame, Lina a bien commencé les exercices sur les fractions. Pourriez-vous confirmer la date de remise ?',
          piecesJointes: [],
        },
        {
          id: 'msg-2',
          auteur: 'Camille Moreau',
          role: 'enseignant',
          date: `${dateRelativeIso(-1)}T18:05:00`,
          contenu:
            'Bonjour, la remise est prévue après-demain. La fiche jointe au devoir contient tous les exercices à faire.',
          piecesJointes: [
            { id: 'pj-msg-1', nom: 'fiche_fractions.pdf', taille: 184320, type: 'application/pdf' },
          ],
        },
        {
          id: 'msg-3',
          auteur: 'Sofia Berrada',
          role: 'parent',
          date: `${dateRelativeIso(0)}T08:15:00`,
          contenu: 'Merci beaucoup, c’est noté.',
          piecesJointes: [],
        },
      ],
    },
    {
      id: 'fil-2',
      sujet: 'Justificatif d’absence',
      categorie: 'Vie scolaire',
      participants: ['Sofia Berrada (parent)', 'Administration'],
      classeId: 'cl-1',
      eleveId: 'el-3',
      dateDernierMessage: dateRelativeIso(-1),
      nonLu: false,
      messages: [
        {
          id: 'msg-4',
          auteur: 'Karima Idrissi',
          role: 'parent',
          date: `${dateRelativeIso(-2)}T09:10:00`,
          contenu: 'Bonjour, Salma était absente pour un rendez-vous médical. Voici le justificatif.',
          piecesJointes: [
            { id: 'pj-msg-2', nom: 'certificat_medical.pdf', taille: 64400, type: 'application/pdf' },
          ],
        },
        {
          id: 'msg-5',
          auteur: 'Administration',
          role: 'administration',
          date: `${dateRelativeIso(-1)}T11:30:00`,
          contenu: 'Bonjour, le justificatif a bien été enregistré. L’absence sera mise à jour.',
          piecesJointes: [],
        },
      ],
    },
    {
      id: 'fil-3',
      sujet: 'Question sur les notes du trimestre',
      categorie: 'Administration',
      participants: ['Administration', 'Nawal Lahlou (parent)'],
      classeId: 'cl-2',
      eleveId: 'el-5',
      dateDernierMessage: dateRelativeIso(-2),
      nonLu: true,
      messages: [
        {
          id: 'msg-6',
          auteur: 'Nawal Lahlou',
          role: 'parent',
          date: `${dateRelativeIso(-2)}T15:20:00`,
          contenu:
            'Bonjour, quand les bulletins du trimestre seront-ils disponibles dans l’application ? Merci.',
          piecesJointes: [],
        },
      ],
    },
  ];

  const notes: Note[] = [
    { id: 'note-1', eleveId: 'el-1', classeId: 'cl-1', matiereId: 'mat-1', intitule: 'Contrôle 1', valeur: 16, coefficient: 3, date: dateRelativeIso(-12), enseignantId: 'ens-1' },
    { id: 'note-2', eleveId: 'el-1', classeId: 'cl-1', matiereId: 'mat-1', intitule: 'Interrogation', valeur: 14, coefficient: 1, date: dateRelativeIso(-5), enseignantId: 'ens-1' },
    { id: 'note-3', eleveId: 'el-1', classeId: 'cl-1', matiereId: 'mat-2', intitule: 'Rédaction', valeur: 15, coefficient: 2, date: dateRelativeIso(-7), enseignantId: 'ens-2' },
    { id: 'note-4', eleveId: 'el-2', classeId: 'cl-1', matiereId: 'mat-1', intitule: 'Contrôle 1', valeur: 11, coefficient: 3, date: dateRelativeIso(-12), enseignantId: 'ens-1' },
    { id: 'note-5', eleveId: 'el-2', classeId: 'cl-1', matiereId: 'mat-1', intitule: 'Interrogation', valeur: 13, coefficient: 1, date: dateRelativeIso(-5), enseignantId: 'ens-1' },
    { id: 'note-6', eleveId: 'el-2', classeId: 'cl-1', matiereId: 'mat-2', intitule: 'Rédaction', valeur: 10, coefficient: 2, date: dateRelativeIso(-7), enseignantId: 'ens-2' },
    { id: 'note-7', eleveId: 'el-3', classeId: 'cl-1', matiereId: 'mat-1', intitule: 'Contrôle 1', valeur: 8, coefficient: 3, date: dateRelativeIso(-12), enseignantId: 'ens-1' },
    { id: 'note-8', eleveId: 'el-3', classeId: 'cl-1', matiereId: 'mat-1', intitule: 'Interrogation', valeur: 12, coefficient: 2, date: dateRelativeIso(-5), enseignantId: 'ens-1' },
    { id: 'note-9', eleveId: 'el-3', classeId: 'cl-1', matiereId: 'mat-2', intitule: 'Rédaction', valeur: 9, coefficient: 1, date: dateRelativeIso(-7), enseignantId: 'ens-2' },
    { id: 'note-10', eleveId: 'el-4', classeId: 'cl-1', matiereId: 'mat-1', intitule: 'Contrôle 1', valeur: 17, coefficient: 3, date: dateRelativeIso(-12), enseignantId: 'ens-1' },
    { id: 'note-11', eleveId: 'el-4', classeId: 'cl-1', matiereId: 'mat-2', intitule: 'Rédaction', valeur: 16, coefficient: 2, date: dateRelativeIso(-7), enseignantId: 'ens-2' },
    { id: 'note-12', eleveId: 'el-5', classeId: 'cl-2', matiereId: 'mat-1', intitule: 'Contrôle 1', valeur: 14, coefficient: 2, date: dateRelativeIso(-10), enseignantId: 'ens-1' },
    { id: 'note-13', eleveId: 'el-6', classeId: 'cl-2', matiereId: 'mat-1', intitule: 'Contrôle 1', valeur: 9, coefficient: 2, date: dateRelativeIso(-10), enseignantId: 'ens-1' },
    { id: 'note-14', eleveId: 'el-7', classeId: 'cl-2', matiereId: 'mat-1', intitule: 'Contrôle 1', valeur: 12, coefficient: 3, date: dateRelativeIso(-10), enseignantId: 'ens-1' },
    { id: 'note-15', eleveId: 'el-8', classeId: 'cl-2', matiereId: 'mat-1', intitule: 'Contrôle 1', valeur: 15, coefficient: 1, date: dateRelativeIso(-10), enseignantId: 'ens-1' },
    { id: 'note-16', eleveId: 'el-9', classeId: 'cl-3', matiereId: 'mat-2', intitule: 'Rédaction', valeur: 13, coefficient: 2, date: dateRelativeIso(-8), enseignantId: 'ens-2' },
    { id: 'note-17', eleveId: 'el-10', classeId: 'cl-3', matiereId: 'mat-2', intitule: 'Rédaction', valeur: 7, coefficient: 2, date: dateRelativeIso(-8), enseignantId: 'ens-2' },
    { id: 'note-18', eleveId: 'el-11', classeId: 'cl-3', matiereId: 'mat-2', intitule: 'Rédaction', valeur: 16, coefficient: 1, date: dateRelativeIso(-8), enseignantId: 'ens-2' },
    { id: 'note-19', eleveId: 'el-12', classeId: 'cl-3', matiereId: 'mat-2', intitule: 'Rédaction', valeur: 10, coefficient: 2, date: dateRelativeIso(-8), enseignantId: 'ens-2' },
  ];

  const examens: Examen[] = [
    {
      id: 'exa-1',
      titre: 'Devoir surveillé — Fractions',
      classeId: 'cl-1',
      matiereId: 'mat-1',
      date: dateRelativeIso(2),
      heure: '08:00',
      dureeMinutes: 60,
      salle: 'Salle 12',
      coefficient: 2,
      chapitres: 'Chapitres 1 et 2',
    },
    {
      id: 'exa-2',
      titre: 'Compréhension écrite',
      classeId: 'cl-3',
      matiereId: 'mat-5',
      date: dateRelativeIso(4),
      heure: '10:15',
      dureeMinutes: 45,
      salle: 'Salle 4',
      coefficient: 1,
      chapitres: 'Unités 1 et 2',
    },
    {
      id: 'exa-3',
      titre: 'Histoire : le Moyen Âge',
      classeId: 'cl-2',
      matiereId: 'mat-3',
      date: dateRelativeIso(7),
      heure: '14:00',
      dureeMinutes: 90,
      salle: 'Salle 8',
      coefficient: 2,
      chapitres: 'Leçons 3 à 5',
    },
    {
      id: 'exa-4',
      titre: 'SVT : la photosynthèse',
      classeId: 'cl-1',
      matiereId: 'mat-4',
      date: dateRelativeIso(9),
      heure: '09:00',
      dureeMinutes: 60,
      salle: 'Laboratoire',
      coefficient: 1,
      chapitres: 'Chapitre 4',
    },
  ];

  const absences: Absence[] = [
    {
      id: 'abs-1',
      eleveId: 'el-3',
      classeId: 'cl-1',
      date: dateRelativeIso(-2),
      type: 'absence',
      duree: 'Journée',
      justifie: false,
    },
    {
      id: 'abs-2',
      eleveId: 'el-2',
      classeId: 'cl-1',
      date: dateRelativeIso(-1),
      type: 'retard',
      duree: '10 min',
      justifie: true,
      motif: 'Rendez-vous médical',
      justifiePar: 'Administration',
      dateJustification: dateRelativeIso(-1),
    },
    {
      id: 'abs-3',
      eleveId: 'el-5',
      classeId: 'cl-2',
      date: dateRelativeIso(-3),
      type: 'absence',
      duree: '2 heures',
      justifie: false,
    },
    {
      id: 'abs-4',
      eleveId: 'el-10',
      classeId: 'cl-3',
      date: dateRelativeIso(-1),
      type: 'retard',
      duree: '5 min',
      justifie: true,
      motif: 'Transports scolaires',
      justifiePar: 'Vie scolaire',
      dateJustification: dateRelativeIso(-1),
    },
  ];

  const discipline: Discipline[] = [
    {
      id: 'dis-1',
      eleveId: 'el-3',
      classeId: 'cl-1',
      date: dateRelativeIso(-4),
      type: 'Observation',
      description: 'Bavardages répétés en cours de mathématiques.',
      sanction: 'Rappel des règles de classe',
      signalePar: 'Camille Moreau',
    },
    {
      id: 'dis-2',
      eleveId: 'el-10',
      classeId: 'cl-3',
      date: dateRelativeIso(-2),
      type: 'Avertissement',
      description: 'Retards répétés et matériel oublié.',
      sanction: 'Convocation du responsable légal',
      signalePar: 'Nadia Benali',
    },
  ];

  const documents: DocumentRessource[] = [
    {
      id: 'doc-1',
      titre: 'Fiche de révision — Les fractions',
      description: 'Synthèse du cours, méthodes et exercices corrigés.',
      matiereId: 'mat-1',
      classeId: 'cl-1',
      fichiers: [
        { id: 'pj-doc-1', nom: 'fiche_revision_fractions.pdf', taille: 220000, type: 'application/pdf' },
      ],
      statut: 'publie',
      date: dateRelativeIso(-4),
      auteurNom: 'Camille Moreau',
    },
    {
      id: 'doc-2',
      titre: 'Règlement intérieur de l’école',
      description: 'Version applicable pour l’année scolaire en cours.',
      matiereId: 'mat-2',
      fichiers: [
        { id: 'pj-doc-2', nom: 'reglement_interieur.pdf', taille: 310000, type: 'application/pdf' },
      ],
      statut: 'publie',
      date: dateRelativeIso(-20),
      auteurNom: 'Administration',
    },
    {
      id: 'doc-3',
      titre: 'Projet de sortie pédagogique',
      description: 'Brouillon à valider par l’administration.',
      matiereId: 'mat-3',
      classeId: 'cl-2',
      fichiers: [],
      statut: 'brouillon',
      date: dateRelativeIso(0),
      auteurNom: 'Claire Fontaine',
    },
  ];

  const bibliotheque: RessourceBibliotheque[] = [
    {
      id: 'bib-1',
      titre: 'Manuel : nombres rationnels',
      description:
        'Chapitre 3 du manuel de mathématiques : lire les pages 42 à 49 et faire les exercices d’application.',
      matiereId: 'mat-1',
      fichiers: [
        { id: 'pj-bib-1', nom: 'chapitre_3_manuel.pdf', taille: 1450000, type: 'application/pdf' },
        { id: 'pj-bib-2', nom: 'corrige_exercices.pdf', taille: 420000, type: 'application/pdf' },
      ],
      statut: 'publie',
      date: dateRelativeIso(-6),
      auteurNom: 'Camille Moreau',
    },
    {
      id: 'bib-2',
      titre: 'Recueil de textes — contes',
      description: 'Textes à lire pour la séquence sur le récit court.',
      matiereId: 'mat-2',
      fichiers: [
        { id: 'pj-bib-3', nom: 'recueil_contes.pdf', taille: 980000, type: 'application/pdf' },
      ],
      statut: 'brouillon',
      date: dateRelativeIso(-1),
      auteurNom: 'Karim Haddad',
    },
  ];

  const quiz: Quiz[] = [
    {
      id: 'quiz-1',
      titre: 'Quiz de rentrée — Fractions',
      description: 'Vérifier les acquis avant le premier contrôle.',
      matiereId: 'mat-1',
      classeId: 'cl-1',
      statut: 'publie',
      date: dateRelativeIso(-5),
      questions: [
        {
          id: 'q-1',
          enonce: 'Quelle fraction est égale à un demi ?',
          choix: ['2/4', '2/3', '3/4', '1/4'],
          bonneReponse: 0,
          points: 1,
        },
        {
          id: 'q-2',
          enonce: 'Combien vaut 1/4 de 20 ?',
          choix: ['4', '5', '10', '15'],
          bonneReponse: 1,
          points: 1,
        },
      ],
    },
    {
      id: 'quiz-2',
      titre: 'Vocabulaire anglais : la famille',
      description: 'Quiz de révision du vocabulaire de l’unité 2.',
      matiereId: 'mat-5',
      classeId: 'cl-3',
      statut: 'brouillon',
      date: dateRelativeIso(0),
      questions: [
        {
          id: 'q-3',
          enonce: 'Comment dit-on « sœur » en anglais ?',
          choix: ['brother', 'sister', 'mother', 'aunt'],
          bonneReponse: 1,
          points: 1,
        },
        {
          id: 'q-4',
          enonce: 'Comment dit-on « grandparents » en français ?',
          choix: ['Les parents', 'Les grands-parents', 'Les cousins', 'Les voisins'],
          bonneReponse: 1,
          points: 1,
        },
      ],
    },
  ];

  const demandes: Demande[] = [
    {
      id: 'dem-1',
      sujet: 'Certificat de scolarité pour Lina Berrada',
      categorie: 'Scolarité',
      demandeurNom: 'Sofia Berrada',
      demandeurEmail: 'sofia.berrada@parent.demo.example',
      eleveId: 'el-1',
      classeId: 'cl-1',
      date: dateRelativeIso(-1),
      statut: 'nouvelle',
      contenu:
        'Bonjour, je souhaiterais obtenir un certificat de scolarité pour Lina dans le cadre d’une demande de bourse. Merci.',
    },
    {
      id: 'dem-2',
      sujet: 'Changement de classe pour le deuxième trimestre',
      categorie: 'Vie scolaire',
      demandeurNom: 'Karima Idrissi',
      demandeurEmail: 'karima.idrissi@parent.demo.example',
      eleveId: 'el-3',
      classeId: 'cl-1',
      date: dateRelativeIso(-2),
      statut: 'en_cours',
      contenu:
        'Bonjour, nous souhaitons discuter d’un éventuel changement de classe pour Salma afin de faciliter son suivi.',
    },
    {
      id: 'dem-3',
      sujet: 'Duplicata du carnet de correspondance',
      categorie: 'Scolarité',
      demandeurNom: 'Rachid Mansouri',
      demandeurEmail: 'rachid.mansouri@parent.demo.example',
      eleveId: 'el-6',
      classeId: 'cl-2',
      date: dateRelativeIso(-4),
      statut: 'traitee',
      contenu: 'Bonjour, le carnet de Rayan a été perdu. Est-il possible d’en obtenir un nouveau ?',
      reponse: 'Le duplicata est disponible au secrétariat à partir de 8 h. Merci de prévoir des frais de 20 MAD.',
      dateReponse: dateRelativeIso(-3),
    },
    {
      id: 'dem-4',
      sujet: 'Demande de paiement échelonné',
      categorie: 'Comptabilité',
      demandeurNom: 'Fatima Qadiri',
      demandeurEmail: 'fatima.qadiri@parent.demo.example',
      eleveId: 'el-8',
      classeId: 'cl-2',
      date: dateRelativeIso(-6),
      statut: 'refusee',
      contenu: 'Bonjour, serait-il possible de régler la sortie scolaire en plusieurs fois ?',
      reponse: 'Le paiement échelonné n’est pas proposé pour cette sortie. Le règlement complet reste attendu avant vendredi.',
      dateReponse: dateRelativeIso(-5),
    },
  ];

  const boutique: Boutique = {
    produits: [
      { id: 'prod-1', nom: 'Blouse de l’école', rubrique: 'Tenue', prix: 120, stock: 35, actif: true },
      { id: 'prod-2', nom: 'Carnet de correspondance', rubrique: 'Fournitures', prix: 25, stock: 80, actif: true },
      { id: 'prod-3', nom: 'Carte de cantine (10 repas)', rubrique: 'Cantine', prix: 85, stock: 50, actif: true },
      { id: 'prod-4', nom: 'Trousse Greenwood', rubrique: 'Fournitures', prix: 45, stock: 0, actif: false },
    ],
    commandes: [
      {
        id: 'cmd-1',
        demandeurNom: 'Sofia Berrada',
        eleveId: 'el-1',
        eleveNom: 'Lina Berrada',
        date: dateRelativeIso(-1),
        articles: [
          { nom: 'Blouse de l’école', quantite: 1, prixUnitaire: 120 },
          { nom: 'Carnet de correspondance', quantite: 2, prixUnitaire: 25 },
        ],
        total: 170,
        statut: 'en_cours',
      },
      {
        id: 'cmd-2',
        demandeurNom: 'Rachid Mansouri',
        eleveId: 'el-6',
        eleveNom: 'Rayan Mansouri',
        date: dateRelativeIso(-2),
        articles: [{ nom: 'Carte de cantine (10 repas)', quantite: 1, prixUnitaire: 85 }],
        total: 85,
        statut: 'en_cours',
      },
      {
        id: 'cmd-3',
        demandeurNom: 'Fatima Qadiri',
        eleveId: 'el-8',
        eleveNom: 'Othmane Qadiri',
        date: dateRelativeIso(-2),
        articles: [{ nom: 'Trousse Greenwood', quantite: 1, prixUnitaire: 45 }],
        total: 45,
        statut: 'validee',
      },
      {
        id: 'cmd-4',
        demandeurNom: 'Karima Idrissi',
        eleveId: 'el-3',
        eleveNom: 'Salma Idrissi',
        date: dateRelativeIso(-5),
        articles: [
          { nom: 'Blouse de l’école', quantite: 1, prixUnitaire: 120 },
          { nom: 'Carte de cantine (10 repas)', quantite: 1, prixUnitaire: 85 },
        ],
        total: 205,
        statut: 'validee',
      },
    ],
  };

  return {
    classes,
    eleves,
    enseignants,
    matieres,
    'emploi-du-temps': emploiDuTemps,
    devoirs,
    actualites,
    messages,
    notes,
    examens,
    absences,
    discipline,
    documents,
    bibliotheque,
    quiz,
    demandes,
    boutique,
  };
}

function cloner<T>(valeur: T): T {
  return JSON.parse(JSON.stringify(valeur)) as T;
}

export interface OptionsDemoApi {
  etatInitial?: ReturnType<typeof creerEtatDemo>;
  persister?: boolean;
  stockage?: Storage;
}

export class DemoApi implements EcoleApi {
  private etat: EtatDemo;
  private readonly persister: boolean;
  private readonly stockage?: Storage;
  private compteur = 0;
  private connecte: Utilisateur | null = null;

  constructor(options: OptionsDemoApi = {}) {
    this.persister = options.persister ?? false;
    this.stockage =
      options.stockage ??
      (typeof window !== 'undefined' && window.localStorage ? window.localStorage : undefined);
    if (options.etatInitial) {
      this.etat = cloner(options.etatInitial);
    } else {
      const charge = this.charger();
      this.etat = charge ?? creerEtatDemo();
    }
  }

  private charger(): EtatDemo | null {
    if (!this.persister || !this.stockage) return null;
    try {
      const brut = this.stockage.getItem(CLE_STOCKAGE_DEMO);
      if (!brut) return null;
      const analyse = JSON.parse(brut) as Partial<EtatDemo>;
      if (!analyse || !Array.isArray(analyse.classes) || !analyse.boutique) return null;
      return { ...creerEtatDemo(), ...analyse } as EtatDemo;
    } catch {
      return null;
    }
  }

  private sauvegarder(): void {
    if (!this.persister || !this.stockage) return;
    try {
      this.stockage.setItem(CLE_STOCKAGE_DEMO, JSON.stringify(this.etat));
    } catch {
      // Quota dépassé ou stockage indisponible : l'état reste en mémoire.
    }
  }

  reinitialiser(): void {
    this.etat = creerEtatDemo();
    this.compteur = 0;
    this.sauvegarder();
  }

  private prochainId(ressource: NomRessource): string {
    this.compteur += 1;
    return `${PREFIXES[ressource]}-${Date.now().toString(36)}-${this.compteur}`;
  }

  private liste(ressource: NomRessource): unknown[] {
    const valeur = this.etat[ressource];
    if (!Array.isArray(valeur)) {
      throw new ApiError(`Ressource inconnue : ${ressource}.`, 404);
    }
    return valeur;
  }

  async connexion(email: string, motDePasse: string): Promise<ResultatConnexion> {
    const normalise = email.trim().toLowerCase();
    const compte = COMPTES_DEMO.find(
      (element) => element.utilisateur.email.toLowerCase() === normalise && element.motDePasse === motDePasse,
    );
    if (!compte) {
      throw new ApiError(
        'Identifiants incorrects. Vérifiez l’adresse e-mail et le mot de passe de démonstration.',
        401,
      );
    }
    this.connecte = cloner(compte.utilisateur);
    return {
      utilisateur: cloner(compte.utilisateur),
      jeton: `demo-${compte.utilisateur.role}-${compte.utilisateur.id}`,
    };
  }

  async deconnexion(): Promise<void> {
    this.connecte = null;
  }

  async moi(): Promise<Utilisateur> {
    if (!this.connecte) {
      throw new ApiError('Votre session a expiré. Reconnectez-vous.', 401);
    }
    return cloner(this.connecte);
  }

  async lister<T>(ressource: NomRessource): Promise<T[]> {
    return cloner(this.liste(ressource)) as T[];
  }

  async obtenir<T>(ressource: NomRessource, id: string): Promise<T> {
    const element = this.liste(ressource).find(
      (candidat) => (candidat as { id?: string }).id === id,
    );
    if (!element) throw new ApiError('Cet élément est introuvable.', 404);
    return cloner(element) as T;
  }

  async creer<T>(
    ressource: NomRessource,
    donnees: Partial<T> | Record<string, unknown>,
  ): Promise<T> {
    const liste = this.liste(ressource);
    const brut = cloner((donnees ?? {}) as Record<string, unknown>);
    if (ressource === 'enseignants') {
      delete brut.password;
      delete brut.motDePasse;
    }
    const id = typeof brut.id === 'string' && brut.id ? brut.id : this.prochainId(ressource);
    const element = { ...brut, id };
    liste.push(element);
    this.sauvegarder();
    return cloner(element) as T;
  }

  async modifier<T>(
    ressource: NomRessource,
    id: string,
    donnees: Partial<T> | Record<string, unknown>,
  ): Promise<T> {
    const liste = this.liste(ressource);
    const index = liste.findIndex((candidat) => (candidat as { id?: string }).id === id);
    if (index < 0) throw new ApiError('Cet élément est introuvable.', 404);
    const ajout = cloner((donnees ?? {}) as Record<string, unknown>);
    if (ressource === 'enseignants') {
      delete ajout.password;
      delete ajout.motDePasse;
    }
    const fusion = {
      ...(liste[index] as Record<string, unknown>),
      ...ajout,
      id,
    };
    liste[index] = fusion;
    this.sauvegarder();
    return cloner(fusion) as T;
  }

  async supprimer(ressource: NomRessource, id: string): Promise<void> {
    const liste = this.liste(ressource);
    const index = liste.findIndex((candidat) => (candidat as { id?: string }).id === id);
    if (index < 0) throw new ApiError('Cet élément est introuvable.', 404);
    liste.splice(index, 1);
    this.sauvegarder();
  }

  async chargerBoutique(): Promise<Boutique> {
    return cloner(this.etat.boutique);
  }

  async modifierCommande(
    id: string,
    donnees: Partial<CommandeBoutique>,
  ): Promise<CommandeBoutique> {
    const index = this.etat.boutique.commandes.findIndex((commande) => commande.id === id);
    if (index < 0) throw new ApiError('Cette commande est introuvable.', 404);
    const fusion = { ...this.etat.boutique.commandes[index], ...donnees, id };
    this.etat.boutique.commandes[index] = fusion;
    this.sauvegarder();
    return cloner(fusion);
  }

  async repondreMessage(
    filId: string,
    contenu: string,
    piecesJointes: PieceJointe[],
    auteur?: { nom: string; role: Role },
  ): Promise<FilMessage> {
    const index = this.etat.messages.findIndex((fil) => fil.id === filId);
    if (index < 0) throw new ApiError('Cette conversation est introuvable.', 404);
    const fil = this.etat.messages[index];
    const maintenant = new Date().toISOString();
    fil.messages.push({
      id: `msg-${Date.now()}`,
      auteur: auteur?.nom ?? 'Équipe pédagogique',
      role: auteur?.role ?? 'enseignant',
      date: maintenant,
      contenu,
      piecesJointes: cloner(piecesJointes),
    });
    fil.dateDernierMessage = maintenant;
    fil.nonLu = false;
    this.sauvegarder();
    return cloner(fil);
  }

  async modererCommentaire(
    actualiteId: string,
    commentaireId: string,
    visible: boolean,
  ): Promise<Actualite> {
    const actualite = this.etat.actualites.find((element) => element.id === actualiteId);
    if (!actualite) throw new ApiError('Cette actualité est introuvable.', 404);
    const commentaire = actualite.commentaires.find((element) => element.id === commentaireId);
    if (!commentaire) throw new ApiError('Ce commentaire est introuvable.', 404);
    commentaire.statut = visible ? 'approuve' : 'rejete';
    this.sauvegarder();
    return cloner(actualite);
  }

  async supprimerCommentaire(actualiteId: string, commentaireId: string): Promise<Actualite> {
    const actualite = this.etat.actualites.find((element) => element.id === actualiteId);
    if (!actualite) throw new ApiError('Cette actualité est introuvable.', 404);
    const index = actualite.commentaires.findIndex((element) => element.id === commentaireId);
    if (index < 0) throw new ApiError('Ce commentaire est introuvable.', 404);
    actualite.commentaires.splice(index, 1);
    this.sauvegarder();
    return cloner(actualite);
  }

  async repondreDemande(
    id: string,
    reponse: string,
    statut: StatutDemande,
  ): Promise<Demande> {
    const demande = this.etat.demandes.find((element) => element.id === id);
    if (!demande) throw new ApiError('Cette demande est introuvable.', 404);
    demande.reponse = reponse;
    demande.statut = statut;
    demande.dateReponse = dateRelativeIso(0);
    this.sauvegarder();
    return cloner(demande);
  }

  /** Utilitaire de test : instantané profond de l'état. */
  instantane(): EtatDemo {
    return cloner(this.etat);
  }
}

export type { EtatDemo };
export type { Role };
