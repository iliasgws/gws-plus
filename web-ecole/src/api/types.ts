/**
 * Modèles métier de l'espace web enseignant / administration.
 * Les identifiants sont des chaînes ; les dates sont des chaînes ISO
 * (`AAAA-MM-JJ`) et les horaires des chaînes `HH:MM`.
 */

export type Role = 'enseignant' | 'administration';

export interface Utilisateur {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  role: Role;
}

export interface Session {
  utilisateur: Utilisateur;
  jeton?: string;
  modeDemo: boolean;
}

export type NomRessource =
  | 'classes'
  | 'eleves'
  | 'enseignants'
  | 'matieres'
  | 'emploi-du-temps'
  | 'devoirs'
  | 'actualites'
  | 'messages'
  | 'notes'
  | 'examens'
  | 'absences'
  | 'discipline'
  | 'documents'
  | 'bibliotheque'
  | 'quiz'
  | 'demandes';

export interface Classe {
  id: string;
  nom: string;
  niveau: string;
  anneeScolaire: string;
  salle?: string;
  professeurPrincipalId?: string;
}

export interface Eleve {
  id: string;
  prenom: string;
  nom: string;
  classeId: string;
  dateNaissance?: string;
  parentNom?: string;
  parentEmail?: string;
  /** Identifiants des comptes parents rattachés (contrat serveur `parents[].id`). */
  parentIds?: string[];
  eleveEmail?: string;
  telephone?: string;
}

export interface Enseignant {
  id: string;
  prenom: string;
  nom: string;
  email: string;
  matiereIds: string[];
  telephone?: string;
}

export interface Matiere {
  id: string;
  nom: string;
  code?: string;
}

export type JourSemaine = 1 | 2 | 3 | 4 | 5 | 6;

export interface Creneau {
  id: string;
  jour: JourSemaine;
  debut: string;
  fin: string;
  classeId: string;
  matiereId: string;
  enseignantId: string;
  salle?: string;
}

export interface PieceJointe {
  id?: string;
  nom: string;
  taille?: number;
  type?: string;
  /** URL signée ou aperçu local (data: / blob:) pour le mode démonstration. */
  url?: string;
  /** Fichier réel à téléverser en mode serveur ; jamais envoyé en JSON. */
  fichier?: File;
}

export type StatutRemise = 'remis' | 'non_remis' | 'en_retard';

export interface Remise {
  id?: string;
  eleveId: string;
  statut: StatutRemise;
  date?: string;
}

export type StatutPublication = 'brouillon' | 'publie';

export interface Devoir {
  id: string;
  titre: string;
  description: string;
  classeId: string;
  matiereId: string;
  enseignantId?: string;
  dateRemise: string;
  statut: StatutPublication;
  piecesJointes: PieceJointe[];
  remises: Remise[];
  dateCreation?: string;
}

export type StatutCommentaire = 'en_attente' | 'approuve' | 'rejete';

export interface Commentaire {
  id: string;
  auteur: string;
  texte: string;
  date: string;
  statut: StatutCommentaire;
}

export interface Actualite {
  id: string;
  titre: string;
  contenu: string;
  auteurNom?: string;
  date: string;
  epingle: boolean;
  statut: StatutPublication;
  images: PieceJointe[];
  piecesJointes: PieceJointe[];
  commentaires: Commentaire[];
}

export interface MessageUnitaire {
  id: string;
  auteur: string;
  role?: Role | 'parent' | 'eleve';
  date: string;
  contenu: string;
  piecesJointes: PieceJointe[];
}

export interface FilMessage {
  id: string;
  sujet: string;
  categorie: string;
  participants: string[];
  classeId?: string;
  eleveId?: string;
  parentId?: string;
  dateDernierMessage?: string;
  nonLu?: boolean;
  messages: MessageUnitaire[];
}

export interface Note {
  id: string;
  eleveId: string;
  classeId: string;
  matiereId: string;
  intitule: string;
  valeur: number;
  coefficient: number;
  date: string;
  enseignantId?: string;
}

export interface Examen {
  id: string;
  titre: string;
  classeId: string;
  matiereId: string;
  date: string;
  heure: string;
  dureeMinutes: number;
  salle?: string;
  coefficient?: number;
  chapitres?: string;
}

export type TypeAbsence = 'absence' | 'retard';

export interface Absence {
  id: string;
  eleveId: string;
  classeId: string;
  date: string;
  type: TypeAbsence;
  duree?: string;
  justifie: boolean;
  motif?: string;
  justifiePar?: string;
  dateJustification?: string;
}

export interface Discipline {
  id: string;
  eleveId: string;
  classeId: string;
  date: string;
  type: string;
  description: string;
  sanction?: string;
  signalePar?: string;
}

export interface RessourcePedagogique {
  id: string;
  titre: string;
  description: string;
  matiereId: string;
  classeId?: string;
  fichiers: PieceJointe[];
  statut: StatutPublication;
  date: string;
  auteurNom?: string;
}

export type DocumentRessource = RessourcePedagogique;
export type RessourceBibliotheque = RessourcePedagogique;

export interface QuestionQuiz {
  id: string;
  enonce: string;
  choix: string[];
  bonneReponse: number;
  points?: number;
}

export interface Quiz {
  id: string;
  titre: string;
  description: string;
  matiereId: string;
  classeId?: string;
  statut: StatutPublication;
  date: string;
  questions: QuestionQuiz[];
}

export type StatutDemande = 'nouvelle' | 'en_cours' | 'traitee' | 'refusee';

export interface Demande {
  id: string;
  sujet: string;
  categorie: string;
  demandeurNom: string;
  demandeurEmail?: string;
  eleveId?: string;
  classeId?: string;
  date: string;
  statut: StatutDemande;
  contenu: string;
  reponse?: string;
  dateReponse?: string;
}

export interface ProduitBoutique {
  id: string;
  nom: string;
  rubrique: string;
  prix: number;
  stock?: number;
  actif?: boolean;
}

export type StatutCommande = 'en_cours' | 'validee' | 'annulee';

export interface ArticleCommande {
  nom: string;
  quantite: number;
  prixUnitaire: number;
}

export interface CommandeBoutique {
  id: string;
  demandeurNom: string;
  eleveId?: string;
  eleveNom?: string;
  date: string;
  articles: ArticleCommande[];
  total: number;
  statut: StatutCommande;
  commentaire?: string;
}

export interface Boutique {
  produits: ProduitBoutique[];
  commandes: CommandeBoutique[];
}

export interface ResultatConnexion {
  utilisateur: Utilisateur;
  jeton?: string;
}
