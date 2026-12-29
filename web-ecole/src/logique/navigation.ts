import type { Role } from '../api/types';

export type CleAccent = 'vert' | 'ambre' | 'bleu' | 'violet' | 'ocre' | 'corail' | 'sarcelle';

export type NomIcone =
  | 'tableau'
  | 'classes'
  | 'eleves'
  | 'calendrier'
  | 'devoirs'
  | 'actualites'
  | 'messages'
  | 'notes'
  | 'absences'
  | 'documents'
  | 'demandes'
  | 'equipe'
  | 'boutique';

export interface SectionNav {
  chemin: string;
  libelle: string;
  description: string;
  accent: CleAccent;
  groupe: 'Pilotage' | 'Vie scolaire' | 'Pédagogie' | 'Communication' | 'Administration';
  roles: Role[];
  icone: NomIcone;
}

const TOUS: Role[] = ['enseignant', 'administration'];
const ADMIN: Role[] = ['administration'];

export const SECTIONS: SectionNav[] = [
  {
    chemin: '/tableau-de-bord',
    libelle: 'Tableau de bord',
    description: 'Vue d’ensemble de la journée et des actions en attente.',
    accent: 'vert',
    groupe: 'Pilotage',
    roles: TOUS,
    icone: 'tableau',
  },
  {
    chemin: '/classes',
    libelle: 'Classes',
    description: 'Liste des classes, effectifs et professeurs principaux.',
    accent: 'bleu',
    groupe: 'Vie scolaire',
    roles: TOUS,
    icone: 'classes',
  },
  {
    chemin: '/eleves',
    libelle: 'Élèves',
    description: 'Recherche, fiches élèves et comptes parents ou élèves.',
    accent: 'bleu',
    groupe: 'Vie scolaire',
    roles: TOUS,
    icone: 'eleves',
  },
  {
    chemin: '/emploi-du-temps',
    libelle: 'Emploi du temps',
    description: 'Vue hebdomadaire par classe et édition des créneaux.',
    accent: 'bleu',
    groupe: 'Vie scolaire',
    roles: TOUS,
    icone: 'calendrier',
  },
  {
    chemin: '/absences',
    libelle: 'Absences et discipline',
    description: 'Absences, retards, justificatifs et suivi disciplinaire.',
    accent: 'corail',
    groupe: 'Vie scolaire',
    roles: TOUS,
    icone: 'absences',
  },
  {
    chemin: '/devoirs',
    libelle: 'Devoirs',
    description: 'Création, publication, pièces jointes et suivi des remises.',
    accent: 'violet',
    groupe: 'Pédagogie',
    roles: TOUS,
    icone: 'devoirs',
  },
  {
    chemin: '/notes-examens',
    libelle: 'Notes et examens',
    description: 'Saisie des notes, coefficients, moyennes et planning des examens.',
    accent: 'ocre',
    groupe: 'Pédagogie',
    roles: TOUS,
    icone: 'notes',
  },
  {
    chemin: '/documents',
    libelle: 'Documents et quiz',
    description: 'Documents, bibliothèque et création de quiz.',
    accent: 'ocre',
    groupe: 'Pédagogie',
    roles: TOUS,
    icone: 'documents',
  },
  {
    chemin: '/actualites',
    libelle: 'Actualités',
    description: 'Rédaction, épinglage, images et modération des commentaires.',
    accent: 'ambre',
    groupe: 'Communication',
    roles: TOUS,
    icone: 'actualites',
  },
  {
    chemin: '/messagerie',
    libelle: 'Messagerie',
    description: 'Fils de discussion avec les familles et l’administration.',
    accent: 'corail',
    groupe: 'Communication',
    roles: TOUS,
    icone: 'messages',
  },
  {
    chemin: '/demandes',
    libelle: 'Demandes',
    description: 'Traitement et réponse aux demandes administratives.',
    accent: 'corail',
    groupe: 'Administration',
    roles: ADMIN,
    icone: 'demandes',
  },
  {
    chemin: '/equipe',
    libelle: 'Équipe et matières',
    description: 'Comptes enseignants, matières et affectations.',
    accent: 'sarcelle',
    groupe: 'Administration',
    roles: ADMIN,
    icone: 'equipe',
  },
  {
    chemin: '/boutique',
    libelle: 'Boutique et commandes',
    description: 'Produits scolaires et suivi des commandes.',
    accent: 'sarcelle',
    groupe: 'Administration',
    roles: ADMIN,
    icone: 'boutique',
  },
];

export const ORDRE_GROUPES: SectionNav['groupe'][] = [
  'Pilotage',
  'Vie scolaire',
  'Pédagogie',
  'Communication',
  'Administration',
];

export function sectionsPourRole(role: Role): SectionNav[] {
  return SECTIONS.filter((section) => section.roles.includes(role));
}

export function roleAutorise(section: SectionNav, role: Role): boolean {
  return section.roles.includes(role);
}

export function trouverSection(chemin: string): SectionNav | undefined {
  const normalise = chemin.split('?')[0].replace(/\/+$/, '') || '/';
  const correspondances = SECTIONS.filter(
    (section) => normalise === section.chemin || normalise.startsWith(`${section.chemin}/`),
  );
  correspondances.sort((a, b) => b.chemin.length - a.chemin.length);
  return correspondances[0];
}
