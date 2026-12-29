/**
 * Client d'API REST de l'espace web scolaire — MODULE UNIQUE D'ADAPTATION.
 *
 * Contrat de référence : docs/api/SELF-HOSTED-API.md (serveur `serveur/`).
 * Toutes les particularités du dialogue avec le serveur restent ici :
 *
 * 1. Base : `VITE_API_BASE_URL` ou `/api`. Authentification :
 *    POST /auth/login `{ login, password }`, POST /auth/logout,
 *    GET /auth/me. Réponses enveloppées dans `{ data: … }`. Le jeton est
 *    envoyé en `Authorization: Bearer …` et le cookie `gws_session` est
 *    transmis (`credentials: 'include'`).
 * 2. Rôles serveur : `enseignant`, `vie_scolaire`, `administration`. Le rôle
 *    `vie_scolaire` ouvre l'espace d'administration côté web (le serveur
 *    contrôle ensuite les écritures autorisées par ressource).
 * 3. CRUD : GET/POST `/<ressource>`, GET/PATCH/DELETE `/<ressource>/<id>`
 *    (PATCH accepte une charge partielle). Les réponses sont `{ data }` ou
 *    `{ data: [...], total }` ; une suppression répond 204.
 * 4. Erreurs : `{ error: "code", message: "Message français" }` ; le message
 *    lisible est préféré au code, sinon un message français par statut.
 *    Un 401 hors connexion déclenche `onSessionExpiree`.
 * 5. Médias : POST `/medias` multipart avec le champ `file` (25 Mio max)
 *    puis transmission des identifiants `media_ids`, `images_media_ids`,
 *    `media_id` ou `fichiers[].media_id` selon la ressource. Les
 *    normalisateurs transforment les médias reçus en `PieceJointe`.
 * 6. Adaptations UI → contrat (dans `construireCharge`) :
 *    - classes : salle et professeur principal ne sont pas des champs serveur ;
 *    - élèves : parent/élève sont lus depuis `parents[]` / `login` ; la
 *      création de comptes parents n'est pas exposée par `/api/eleves` ;
 *    - enseignants : `matiereIds` → `matiere_id` (première matière) et
 *      `motDePasse` → `password` ;
 *    - devoirs : `piecesJointes` → `media_ids` ; les remises viennent de
 *      `soumissions[]` (lecture seule côté serveur) ;
 *    - actualités : `contenu` → `description`, `statut` → `visible`, les
 *      commentaires sont modérés via les sous-routes dédiées ;
 *    - messages : catégorie → `theme_id` (résolu/créé via `/messages/themes`),
 *      réponse via `/messages/:id/reponses` ;
 *    - notes/examens/absences/discipline/documents/bibliothèque/quiz :
 *      champs mappés vers les noms du contrat ; les champs absents du
 *      serveur (durée d'absence, coefficient d'examen, etc.) restent des
 *      confort du mode démonstration ;
 *    - demandes : réponse + statut via `/demandes/:id/reponses` ;
 *    - boutique : statuts UI `en_cours | validee | annulee` ↔ serveur
 *      `en-cours | validee | annulee`, commande mise à jour via
 *      PATCH `/boutique/commandes/:id`.
 */

import type {
  Absence,
  Actualite,
  ArticleCommande,
  Boutique,
  Classe,
  CommandeBoutique,
  Commentaire,
  Creneau,
  Demande,
  Devoir,
  Discipline,
  DocumentRessource,
  Eleve,
  Enseignant,
  Examen,
  FilMessage,
  JourSemaine,
  Matiere,
  MessageUnitaire,
  NomRessource,
  Note,
  PieceJointe,
  ProduitBoutique,
  Quiz,
  RessourceBibliotheque,
  ResultatConnexion,
  Role,
  Session,
  StatutCommande,
  StatutCommentaire,
  StatutDemande,
  StatutPublication,
  StatutRemise,
  Utilisateur,
} from './types';

export class ApiError extends Error {
  readonly statut?: number;

  constructor(message: string, statut?: number) {
    super(message);
    this.name = 'ApiError';
    this.statut = statut;
  }
}

/** Message lisible pour l'interface, jamais une pile d'exception. */
export function messageErreur(erreur: unknown): string {
  if (erreur instanceof Error && erreur.message.trim().length > 0) {
    return erreur.message;
  }
  return 'Une erreur inattendue est survenue. Réessayez.';
}

export interface OptionsClientApi {
  baseUrl?: string;
  fetchImpl?: typeof fetch;
  obtenirJeton?: () => string | null;
  onSessionExpiree?: () => void;
}

export interface EcoleApi {
  connexion(email: string, motDePasse: string): Promise<ResultatConnexion>;
  deconnexion(): Promise<void>;
  moi(): Promise<Utilisateur>;
  lister<T>(ressource: NomRessource): Promise<T[]>;
  obtenir<T>(ressource: NomRessource, id: string): Promise<T>;
  creer<T>(ressource: NomRessource, donnees: Partial<T> | Record<string, unknown>): Promise<T>;
  modifier<T>(
    ressource: NomRessource,
    id: string,
    donnees: Partial<T> | Record<string, unknown>,
  ): Promise<T>;
  supprimer(ressource: NomRessource, id: string): Promise<void>;
  repondreMessage(
    filId: string,
    contenu: string,
    piecesJointes: PieceJointe[],
    auteur?: { nom: string; role: Role },
  ): Promise<FilMessage>;
  modererCommentaire(actualiteId: string, commentaireId: string, visible: boolean): Promise<Actualite>;
  supprimerCommentaire(actualiteId: string, commentaireId: string): Promise<Actualite>;
  repondreDemande(id: string, reponse: string, statut: StatutDemande): Promise<Demande>;
  chargerBoutique(): Promise<Boutique>;
  modifierCommande(
    id: string,
    donnees: Partial<CommandeBoutique>,
  ): Promise<CommandeBoutique>;
}

export const RESSOURCES: NomRessource[] = [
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
];

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur);
}

function texte(valeur: unknown, defaut = ''): string {
  if (typeof valeur === 'string') return valeur;
  if (typeof valeur === 'number') return String(valeur);
  return defaut;
}

function nombre(valeur: unknown, defaut = 0): number {
  if (typeof valeur === 'number' && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === 'string') {
    const converti = Number(valeur.replace(',', '.'));
    if (Number.isFinite(converti)) return converti;
  }
  return defaut;
}

function booleen(valeur: unknown, defaut = false): boolean {
  if (typeof valeur === 'boolean') return valeur;
  if (typeof valeur === 'number') return valeur !== 0;
  if (typeof valeur === 'string') {
    const minuscule = valeur.trim().toLowerCase();
    if (['true', '1', 'oui', 'yes', 'vrai'].includes(minuscule)) return true;
    if (['false', '0', 'non', 'no', 'faux', ''].includes(minuscule)) return false;
  }
  return defaut;
}

function premier(...valeurs: unknown[]): unknown {
  for (const valeur of valeurs) {
    if (valeur !== undefined && valeur !== null && valeur !== '') return valeur;
  }
  return undefined;
}

function identifiantDe(valeur: unknown): string | undefined {
  if (typeof valeur === 'string' || typeof valeur === 'number') return String(valeur);
  if (estObjet(valeur)) return identifiantDe(premier(valeur.id, valeur._id, valeur.identifiant));
  return undefined;
}

export function normaliserRole(valeur: unknown): Role {
  const brut = texte(valeur).trim().toLowerCase().replace(/[\s_-]+/g, '');
  if (
    brut === 'administration' ||
    brut === 'admin' ||
    brut === 'administrateur' ||
    brut === 'viescolaire' ||
    brut === 'viescol' ||
    brut === 'staff'
  ) {
    return 'administration';
  }
  if (
    brut === 'enseignant' ||
    brut === 'enseignante' ||
    brut === 'professeur' ||
    brut === 'teacher' ||
    brut === 'prof'
  ) {
    return 'enseignant';
  }
  throw new ApiError('Rôle de compte non reconnu. Contactez l’administration.', 403);
}

export function normaliserUtilisateur(brut: unknown): Utilisateur {
  const conteneur = estObjet(brut) && estObjet(brut.data) ? brut.data : brut;
  const source = estObjet(conteneur) ? conteneur : {};
  const candidat = estObjet(source.user)
    ? source.user
    : estObjet(source.utilisateur)
      ? source.utilisateur
      : source;
  return {
    id: texte(premier(candidat.id, candidat._id, candidat.user_id, candidat.utilisateur_id), 'utilisateur'),
    prenom: texte(premier(candidat.prenom, candidat.firstName, candidat.first_name), ''),
    nom: texte(premier(candidat.nom, candidat.lastName, candidat.last_name), ''),
    email: texte(premier(candidat.email, candidat.courriel, candidat.mail), ''),
    role: normaliserRole(premier(candidat.role, source.role, candidat.type_compte, candidat.statut)),
  };
}

function extraireJeton(brut: unknown): string | undefined {
  if (!estObjet(brut)) return undefined;
  const jeton = premier(brut.token, brut.accessToken, brut.access_token, brut.jeton);
  if (typeof jeton === 'string' && jeton.length > 0) return jeton;
  if (estObjet(brut.data)) return extraireJeton(brut.data);
  if (estObjet(brut.session)) return extraireJeton(brut.session);
  return undefined;
}

/** Extrait une liste d'éléments d'une réponse serveur. */
export function normaliserListe(brut: unknown, ressource?: NomRessource): unknown[] {
  if (Array.isArray(brut)) return brut;
  if (!estObjet(brut)) return [];
  const cles: string[] = ['data', 'items', 'resultats', 'results', 'elements'];
  if (ressource) {
    cles.push(ressource);
    if (ressource === 'emploi-du-temps') cles.push('emploiDuTemps', 'creneaux');
    if (ressource === 'actualites') cles.push('actualites', 'posts');
    if (ressource === 'bibliotheque') cles.push('bibliotheque', 'ressources');
    if (ressource === 'documents') cles.push('documents', 'ressources');
    if (ressource === 'messages') cles.push('themes', 'conversations');
  }
  for (const cle of cles) {
    const valeur = brut[cle];
    if (Array.isArray(valeur)) return valeur;
  }
  return [];
}

const CLES_SINGULIER: Record<NomRessource, string[]> = {
  classes: ['classe'],
  eleves: ['eleve'],
  enseignants: ['enseignant'],
  matieres: ['matiere'],
  'emploi-du-temps': ['creneau', 'emploiDuTemps'],
  devoirs: ['devoir'],
  actualites: ['actualite'],
  messages: ['conversation', 'fil', 'message', 'theme'],
  notes: ['note'],
  examens: ['examen'],
  absences: ['absence'],
  discipline: ['discipline', 'incident'],
  documents: ['document'],
  bibliotheque: ['ressource', 'fiche'],
  quiz: ['quiz'],
  demandes: ['demande', 'type'],
};

function extraireObjet(brut: unknown, ressource?: NomRessource): Record<string, unknown> {
  if (!estObjet(brut)) return {};
  for (const cle of ['data', 'item', 'element', 'resultat', 'result']) {
    const valeur = brut[cle];
    if (estObjet(valeur)) return valeur;
  }
  if (ressource) {
    const valeur = brut[ressource];
    if (estObjet(valeur)) return valeur;
    for (const cle of CLES_SINGULIER[ressource]) {
      const contenu = brut[cle];
      if (estObjet(contenu)) return contenu;
    }
  }
  return brut;
}

export function normaliserPieceJointe(brut: unknown): PieceJointe {
  if (typeof brut === 'string') return { nom: brut };
  const source = estObjet(brut) ? brut : {};
  const nom = texte(
    premier(source.nom, source.name, source.filename, source.fileName, source.original_name, source.titre),
    'Document sans nom',
  );
  const tailleBrute = premier(source.taille, source.size, source.taille_octets, source.size_bytes);
  const url = premier(
    source.url,
    source.chemin,
    source.path,
    source.downloadUrl,
    source.download_url,
    source.lien,
    source.content_url,
  );
  const type = premier(source.type, source.mime, source.mime_type, source.contentType, source.type_mime);
  return {
    id: identifiantDe(premier(source.id, source._id, source.media_id, source.mediaId)),
    nom,
    taille: typeof tailleBrute === 'number' ? tailleBrute : undefined,
    type: texte(type) || undefined,
    url: typeof url === 'string' ? url : undefined,
  };
}

function normaliserListePieces(valeur: unknown): PieceJointe[] {
  if (!Array.isArray(valeur)) return [];
  return valeur.map(normaliserPieceJointe);
}

export function normaliserClasse(brut: unknown): Classe {
  const source = estObjet(brut) ? brut : {};
  return {
    id: texte(premier(source.id, source._id), ''),
    nom: texte(premier(source.nom, source.libelle, source.name), 'Classe sans nom'),
    niveau: texte(premier(source.niveau, source.level, source.cycle), ''),
    anneeScolaire: texte(
      premier(source.anneeScolaire, source.annee_scolaire, source.annee, source.schoolYear),
      '',
    ),
    salle: texte(premier(source.salle, source.room)) || undefined,
    professeurPrincipalId:
      identifiantDe(premier(source.professeurPrincipalId, source.professeur_principal_id, source.professeurPrincipal)) ||
      undefined,
  };
}

export function normaliserEleve(brut: unknown): Eleve {
  const source = estObjet(brut) ? brut : {};
  const comptes = estObjet(source.comptes) ? source.comptes : {};
  const parent = estObjet(source.parent) ? source.parent : {};
  const parentsBruts = Array.isArray(source.parents) ? source.parents.filter(estObjet) : [];
  const premierParent = parentsBruts[0] ?? {};
  const parentIds = parentsBruts
    .map((element) => identifiantDe(element.id))
    .filter((element): element is string => Boolean(element));
  return {
    id: texte(premier(source.id, source._id), ''),
    prenom: texte(premier(source.prenom, source.firstName, source.first_name), ''),
    nom: texte(premier(source.nom, source.lastName, source.last_name), ''),
    classeId: texte(
      premier(
        identifiantDe(source.classeId),
        identifiantDe(source.classe_id),
        identifiantDe(source.classe),
      ),
      '',
    ),
    dateNaissance: texte(premier(source.dateNaissance, source.date_naissance, source.birthDate)) || undefined,
    parentNom:
      texte(
        premier(
          source.parentNom,
          source.parent_nom,
          parent.nom,
          premierParent.nom_complet,
          `${texte(premierParent.prenom)} ${texte(premierParent.nom)}`.trim(),
          comptes.parentNom,
        ),
      ) || undefined,
    parentEmail:
      texte(
        premier(
          source.parentEmail,
          source.parent_email,
          parent.email,
          premierParent.email,
          comptes.parent,
          comptes.parentEmail,
        ),
      ) || undefined,
    parentIds: parentIds.length > 0 ? parentIds : undefined,
    eleveEmail:
      texte(
        premier(
          source.eleveEmail,
          source.eleve_email,
          source.email_eleve,
          source.login,
          source.email,
          comptes.eleve,
          comptes.eleveEmail,
        ),
      ) || undefined,
    telephone:
      texte(premier(source.telephone, source.phone, source.tel, premierParent.telephone)) || undefined,
  };
}

export function normaliserEnseignant(brut: unknown): Enseignant {
  const source = estObjet(brut) ? brut : {};
  const matieresBrutes = premier(source.matiereIds, source.matiere_ids, source.matieres);
  let matiereIds = Array.isArray(matieresBrutes)
    ? matieresBrutes
        .map((element) => identifiantDe(element))
        .filter((element): element is string => Boolean(element))
    : [];
  if (matiereIds.length === 0) {
    const unique = identifiantDe(premier(source.matiere_id, source.matiereId));
    if (unique) matiereIds = [unique];
  }
  return {
    id: texte(premier(source.id, source._id), ''),
    prenom: texte(premier(source.prenom, source.firstName, source.first_name), ''),
    nom: texte(premier(source.nom, source.lastName, source.last_name), ''),
    email: texte(premier(source.email, source.courriel), ''),
    matiereIds,
    telephone: texte(premier(source.telephone, source.phone)) || undefined,
  };
}

export function normaliserMatiere(brut: unknown): Matiere {
  const source = estObjet(brut) ? brut : {};
  return {
    id: texte(premier(source.id, source._id), ''),
    nom: texte(premier(source.nom, source.libelle, source.name), 'Matière'),
    code: texte(premier(source.code, source.abrege)) || undefined,
  };
}

export function normaliserJour(valeur: unknown): JourSemaine {
  if (typeof valeur === 'number' && valeur >= 1 && valeur <= 6) return valeur as JourSemaine;
  const brut = texte(valeur).trim().toLowerCase();
  if (/^[1-6]$/.test(brut)) return Number(brut) as JourSemaine;
  if (brut.startsWith('lun') || brut === 'monday' || brut === 'mon') return 1;
  if (brut.startsWith('mar') || brut === 'tuesday' || brut === 'tue') return 2;
  if (brut.startsWith('mer') || brut === 'wednesday' || brut === 'wed') return 3;
  if (brut.startsWith('jeu') || brut === 'thursday' || brut === 'thu') return 4;
  if (brut.startsWith('ven') || brut === 'friday' || brut === 'fri') return 5;
  if (brut.startsWith('sam') || brut === 'saturday' || brut === 'sat') return 6;
  return 1;
}

export function normaliserCreneau(brut: unknown): Creneau {
  const source = estObjet(brut) ? brut : {};
  return {
    id: texte(premier(source.id, source._id), ''),
    jour: normaliserJour(premier(source.jour, source.day, source.jourSemaine)),
    debut: texte(premier(source.debut, source.heureDebut, source.heure_debut, source.start), '08:00'),
    fin: texte(premier(source.fin, source.heureFin, source.heure_fin, source.end), '09:00'),
    classeId: texte(
      premier(identifiantDe(source.classeId), identifiantDe(source.classe_id), identifiantDe(source.classe)),
      '',
    ),
    matiereId: texte(
      premier(identifiantDe(source.matiereId), identifiantDe(source.matiere_id), identifiantDe(source.matiere)),
      '',
    ),
    enseignantId: texte(
      premier(
        identifiantDe(source.enseignantId),
        identifiantDe(source.enseignant_id),
        identifiantDe(source.enseignant),
      ),
      '',
    ),
    salle: texte(premier(source.salle, source.room)) || undefined,
  };
}

function normaliserStatutPublication(valeur: unknown): StatutPublication {
  if (typeof valeur === 'boolean') return valeur ? 'publie' : 'brouillon';
  const brut = texte(valeur).trim().toLowerCase();
  if (['publie', 'publié', 'publiee', 'publiée', 'published', 'true', '1', 'oui'].includes(brut)) {
    return 'publie';
  }
  return 'brouillon';
}

function normaliserStatutRemise(valeur: unknown): StatutRemise {
  if (typeof valeur === 'boolean') return valeur ? 'remis' : 'non_remis';
  const brut = texte(valeur).trim().toLowerCase();
  if (['remis', 'rendu', 'submitted', 'done', 'oui', 'true', '1'].includes(brut)) return 'remis';
  if (['en_retard', 'en retard', 'retard', 'late'].includes(brut)) return 'en_retard';
  return 'non_remis';
}

export function normaliserRemise(brut: unknown): {
  id?: string;
  eleveId: string;
  statut: StatutRemise;
  date?: string;
} {
  const source = estObjet(brut) ? brut : { eleveId: brut };
  const statutBrut = premier(source.statut, source.status, source.etat);
  let statut: StatutRemise;
  if (statutBrut !== undefined) {
    statut = normaliserStatutRemise(statutBrut);
  } else {
    const fait = booleen(premier(source.fait, source.remis), false) || booleen(source.file_sent, false);
    statut = fait ? 'remis' : 'non_remis';
  }
  return {
    id: identifiantDe(premier(source.id, source._id)),
    eleveId: texte(
      premier(
        identifiantDe(source.eleveId),
        identifiantDe(source.eleve_id),
        identifiantDe(source.student_id),
        identifiantDe(source.eleve),
      ),
      '',
    ),
    statut,
    date:
      texte(
        premier(
          source.date,
          source.dateRemise,
          source.date_remise,
          source.renduLe,
          source.submitted_at,
          source.date_rendu,
        ),
      ) || undefined,
  };
}

export function normaliserDevoir(brut: unknown): Devoir {
  const source = estObjet(brut) ? brut : {};
  const remisesBrutes = premier(source.soumissions, source.remises, source.submissions);
  const piecesBrutes = premier(
    source.medias,
    source.piecesJointes,
    source.pieces_jointes,
    source.attachments,
    source.fichiers,
    source.files,
  );
  return {
    id: texte(premier(source.id, source._id), ''),
    titre: texte(premier(source.titre, source.title, source.nom), 'Devoir sans titre'),
    description: texte(premier(source.description, source.contenu, source.consigne)),
    classeId: texte(
      premier(identifiantDe(source.classeId), identifiantDe(source.classe_id), identifiantDe(source.classe)),
      '',
    ),
    matiereId: texte(
      premier(identifiantDe(source.matiereId), identifiantDe(source.matiere_id), identifiantDe(source.matiere)),
      '',
    ),
    enseignantId:
      identifiantDe(
        premier(
          source.enseignantId,
          source.enseignant_id,
          source.enseignant,
          source.createurId,
        ),
      ) || undefined,
    dateRemise: texte(
      premier(source.dateRemise, source.date_remise, source.dateRendu, source.date_rendu, source.dueDate),
      '',
    ).slice(0, 10),
    statut: normaliserStatutPublication(premier(source.statut, source.status, source.publie, source.published)),
    piecesJointes: Array.isArray(piecesBrutes) ? normaliserListePieces(piecesBrutes) : [],
    remises: Array.isArray(remisesBrutes) ? remisesBrutes.map(normaliserRemise) : [],
    dateCreation:
      texte(premier(source.dateCreation, source.date_creation, source.date_publication, source.createdAt, source.created_at)) ||
      undefined,
  };
}

export function normaliserCommentaire(brut: unknown): Commentaire {
  const source = estObjet(brut) ? brut : {};
  let statut: StatutCommentaire = 'en_attente';
  if (typeof source.visible === 'boolean') {
    statut = source.visible ? 'approuve' : 'rejete';
  } else {
    const statutBrut = texte(premier(source.statut, source.status, source.etat)).trim().toLowerCase();
    if (['approuve', 'approuvé', 'approuvee', 'approved', 'visible', 'publie', 'publié'].includes(statutBrut)) {
      statut = 'approuve';
    } else if (
      [
        'rejete',
        'rejeté',
        'rejetee',
        'rejetée',
        'refuse',
        'refusé',
        'rejected',
        'masque',
        'masqué',
        'cache',
        'caché',
      ].includes(statutBrut)
    ) {
      statut = 'rejete';
    }
  }
  return {
    id: texte(premier(source.id, source._id), ''),
    auteur: texte(
      premier(source.auteur, source.auteurNom, source.author, source.nom, source.parent_nom),
      'Anonyme',
    ),
    texte: texte(premier(source.texte, source.contenu, source.message, source.content)),
    date: texte(premier(source.date, source.createdAt, source.created_at, source.dateCreation)),
    statut,
  };
}

export function normaliserActualite(brut: unknown): Actualite {
  const source = estObjet(brut) ? brut : {};
  const commentairesBruts = premier(source.commentaires, source.comments);
  const imagesBrutes = premier(source.images, source.image);
  const piecesBrutes = premier(
    source.fichiers,
    source.piecesJointes,
    source.pieces_jointes,
    source.attachments,
    source.files,
  );
  return {
    id: texte(premier(source.id, source._id), ''),
    titre: texte(premier(source.titre, source.title, source.nom), 'Actualité sans titre'),
    contenu: texte(premier(source.contenu, source.texte, source.description, source.body)),
    auteurNom:
      texte(premier(source.auteurNom, source.auteur_nom, source.auteur, source.author)) || undefined,
    date: texte(
      premier(
        source.date,
        source.datePublication,
        source.date_publication,
        source.createdAt,
        source.created_at,
      ),
    ),
    epingle: booleen(premier(source.epingle, source.pinned, source.estEpingle), false),
    statut: normaliserStatutPublication(
      premier(source.statut, source.status, source.publie, source.published, source.visible),
    ),
    images: Array.isArray(imagesBrutes) ? normaliserListePieces(imagesBrutes) : [],
    piecesJointes: Array.isArray(piecesBrutes) ? normaliserListePieces(piecesBrutes) : [],
    commentaires: Array.isArray(commentairesBruts)
      ? commentairesBruts.map(normaliserCommentaire)
      : [],
  };
}

function normaliserMessageUnitaire(brut: unknown): MessageUnitaire {
  const source = estObjet(brut) ? brut : {};
  const roleBrut = texte(premier(source.role, source.typeAuteur, source.auteur_type)).trim().toLowerCase();
  const role =
    roleBrut === 'administration' || roleBrut === 'admin'
      ? 'administration'
      : roleBrut === 'enseignant' || roleBrut === 'professeur'
        ? 'enseignant'
        : roleBrut === 'parent'
          ? 'parent'
          : roleBrut === 'eleve' || roleBrut === 'élève'
            ? 'eleve'
            : undefined;
  return {
    id: texte(premier(source.id, source._id), ''),
    auteur: texte(
      premier(source.auteur, source.auteurNom, source.author, source.expediteur, source.auteur_nom),
      'Inconnu',
    ),
    role,
    date: texte(
      premier(source.date, source.dateEnvoi, source.date_envoi, source.createdAt, source.created_at, source.datetime),
    ),
    contenu: texte(premier(source.contenu, source.texte, source.message, source.body)),
    piecesJointes: normaliserListePieces(
      premier(source.piecesJointes, source.pieces_jointes, source.attachments, source.fichiers, source.medias),
    ),
  };
}

export function normaliserFilMessage(brut: unknown): FilMessage {
  const source = estObjet(brut) ? brut : {};
  const messagesBruts = premier(source.messages, source.conversation, source.fil);
  const messages = Array.isArray(messagesBruts)
    ? messagesBruts.map(normaliserMessageUnitaire)
    : source.contenu
      ? [normaliserMessageUnitaire(source)]
      : [];
  const participantsBruts = premier(source.participants, source.destinataires);
  let participants: string[] = [];
  if (Array.isArray(participantsBruts)) {
    participants = participantsBruts.map((element) =>
      typeof element === 'string'
        ? element
        : texte(premier(estObjet(element) ? element.nom : '', estObjet(element) ? element.email : '')),
    );
  } else {
    participants = [texte(source.parent_nom), texte(source.eleve_nom)].filter(Boolean);
  }
  return {
    id: texte(premier(source.id, source._id), ''),
    sujet: texte(premier(source.sujet, source.subject, source.titre, source.objet), 'Sans objet'),
    categorie: texte(
      premier(source.categorie, source.category, source.theme, source.theme_label, source.type),
      'Général',
    ),
    participants,
    classeId:
      identifiantDe(premier(source.classeId, source.classe_id, source.classe)) || undefined,
    eleveId:
      identifiantDe(
        premier(
          identifiantDe(source.eleveId),
          identifiantDe(source.eleve_id),
          identifiantDe(source.student_id),
          identifiantDe(source.eleve),
        ),
      ) || undefined,
    parentId:
      identifiantDe(
        premier(identifiantDe(source.parentId), identifiantDe(source.parent_id), identifiantDe(source.parent)),
      ) || undefined,
    dateDernierMessage:
      texte(
        premier(
          source.dateDernierMessage,
          source.date_dernier_message,
          source.lastMessageAt,
          source.updated_at,
        ),
      ) ||
      messages[messages.length - 1]?.date ||
      undefined,
    nonLu: booleen(premier(source.nonLu, source.non_lu, source.unread), false),
    messages,
  };
}

export function normaliserNote(brut: unknown): Note {
  const source = estObjet(brut) ? brut : {};
  return {
    id: texte(premier(source.id, source._id), ''),
    eleveId: texte(
      premier(
        identifiantDe(source.eleveId),
        identifiantDe(source.eleve_id),
        identifiantDe(source.student_id),
        identifiantDe(source.eleve),
      ),
      '',
    ),
    classeId: texte(
      premier(identifiantDe(source.classeId), identifiantDe(source.classe_id), identifiantDe(source.classe)),
      '',
    ),
    matiereId: texte(
      premier(identifiantDe(source.matiereId), identifiantDe(source.matiere_id), identifiantDe(source.matiere)),
      '',
    ),
    intitule: texte(
      premier(source.intitule, source.titre, source.evaluation, source.libelle),
      'Évaluation',
    ),
    valeur: nombre(premier(source.valeur, source.note, source.grade, source.value)),
    coefficient: nombre(premier(source.coefficient, source.coef, source.weight), 1),
    date: texte(
      premier(source.date, source.dateEvaluation, source.date_evaluation, source.created_at),
    ).slice(0, 10),
    enseignantId:
      identifiantDe(premier(source.enseignantId, source.enseignant_id, source.enseignant)) || undefined,
  };
}

export function normaliserExamen(brut: unknown): Examen {
  const source = estObjet(brut) ? brut : {};
  const dateBrute = texte(premier(source.date, source.dateExamen, source.date_examen));
  const [dateSeule, heureDansDate] = dateBrute.includes('T') ? dateBrute.split('T') : [dateBrute, ''];
  return {
    id: texte(premier(source.id, source._id), ''),
    titre: texte(premier(source.titre, source.nom, source.title), 'Examen'),
    classeId: texte(
      premier(identifiantDe(source.classeId), identifiantDe(source.classe_id), identifiantDe(source.classe)),
      '',
    ),
    matiereId: texte(
      premier(identifiantDe(source.matiereId), identifiantDe(source.matiere_id), identifiantDe(source.matiere)),
      '',
    ),
    date: dateSeule.slice(0, 10),
    heure: texte(
      premier(source.heure, source.horaire, source.startTime, source.heure_debut, source.heureDebut),
      heureDansDate.slice(0, 5) || '08:00',
    ).slice(0, 5),
    dureeMinutes: nombre(premier(source.dureeMinutes, source.duree_minutes, source.duree), 60),
    salle: texte(premier(source.salle, source.room)) || undefined,
    coefficient: source.coefficient !== undefined ? nombre(source.coefficient) : undefined,
    chapitres: texte(premier(source.chapitres, source.description, source.contenu)) || undefined,
  };
}

export function normaliserAbsence(brut: unknown): Absence {
  const source = estObjet(brut) ? brut : {};
  const typeBrut = texte(premier(source.type, source.nature)).trim().toLowerCase();
  return {
    id: texte(premier(source.id, source._id), ''),
    eleveId: texte(
      premier(
        identifiantDe(source.eleveId),
        identifiantDe(source.eleve_id),
        identifiantDe(source.student_id),
        identifiantDe(source.eleve),
      ),
      '',
    ),
    classeId: texte(
      premier(identifiantDe(source.classeId), identifiantDe(source.classe_id), identifiantDe(source.classe)),
      '',
    ),
    date: texte(premier(source.date, source.dateAbsence, source.date_absence)).slice(0, 10),
    type: typeBrut === 'retard' || typeBrut === 'late' ? 'retard' : 'absence',
    duree: texte(premier(source.duree, source.duration, source.horaire)) || undefined,
    justifie: booleen(premier(source.justifie, source.justified, source.estJustifie), false),
    motif:
      texte(
        premier(
          source.motif,
          source.raison,
          source.justification,
          source.reason,
          source.justification_motif,
        ),
      ) || undefined,
    justifiePar: texte(premier(source.justifiePar, source.justifie_par)) || undefined,
    dateJustification:
      texte(premier(source.dateJustification, source.date_justification)) || undefined,
  };
}

export function normaliserDiscipline(brut: unknown): Discipline {
  const source = estObjet(brut) ? brut : {};
  return {
    id: texte(premier(source.id, source._id), ''),
    eleveId: texte(
      premier(
        identifiantDe(source.eleveId),
        identifiantDe(source.eleve_id),
        identifiantDe(source.student_id),
        identifiantDe(source.eleve),
      ),
      '',
    ),
    classeId: texte(
      premier(identifiantDe(source.classeId), identifiantDe(source.classe_id), identifiantDe(source.classe)),
      '',
    ),
    date: texte(
      premier(
        source.date,
        source.dateIncident,
        source.date_incident,
        source.created_at,
        source.dateCreation,
      ),
    ).slice(0, 10),
    type: texte(premier(source.type, source.label, source.gravite, source.categorie), 'Observation'),
    description: texte(premier(source.description, source.motif, source.contenu, source.texte)),
    sanction: texte(premier(source.sanction, source.mesure)) || undefined,
    signalePar: texte(premier(source.signalePar, source.signale_par, source.auteur)) || undefined,
  };
}

export function normaliserRessourcePedagogique(brut: unknown): RessourceBibliotheque {
  const source = estObjet(brut) ? brut : {};
  const fichiersBruts = premier(
    source.fichiers,
    source.files,
    source.piecesJointes,
    source.pieces_jointes,
    source.attachments,
  );
  let fichiers: PieceJointe[];
  if (Array.isArray(fichiersBruts)) {
    fichiers = normaliserListePieces(fichiersBruts);
  } else if (source.media_id || source.filename) {
    fichiers = [
      normaliserPieceJointe({
        media_id: source.media_id,
        filename: source.filename,
        mime_type: source.mime_type,
        taille: source.taille,
        size_bytes: source.taille,
        url: source.url ?? source.content_url,
      }),
    ];
  } else {
    fichiers = [];
  }
  return {
    id: texte(premier(source.id, source._id), ''),
    titre: texte(premier(source.titre, source.title, source.nom), 'Ressource sans titre'),
    description: texte(premier(source.description, source.consigne, source.contenu)),
    matiereId: texte(
      premier(identifiantDe(source.matiereId), identifiantDe(source.matiere_id), identifiantDe(source.matiere)),
      '',
    ),
    classeId:
      identifiantDe(premier(source.classeId, source.classe_id, source.classe)) || undefined,
    fichiers,
    statut: normaliserStatutPublication(
      premier(source.statut, source.status, source.publie, source.published, source.visible),
    ),
    date: texte(
      premier(
        source.date,
        source.datePublication,
        source.date_publication,
        source.createdAt,
        source.created_at,
      ),
    ),
    auteurNom:
      texte(premier(source.auteurNom, source.auteur_nom, source.auteur, source.author)) || undefined,
  };
}

export function normaliserDocument(brut: unknown): DocumentRessource {
  return normaliserRessourcePedagogique(brut);
}

export function normaliserQuiz(brut: unknown): Quiz {
  const source = estObjet(brut) ? brut : {};
  const questionsBrutes = premier(source.questions, source.items);
  const questions = Array.isArray(questionsBrutes)
    ? questionsBrutes.map((element) => {
        const question = estObjet(element) ? element : {};
        const choixBruts = premier(question.choix, question.options, question.reponses, question.choices);
        const choix: string[] = [];
        let indiceCorrect: number | null = null;
        if (Array.isArray(choixBruts)) {
          choixBruts.forEach((option, index) => {
            if (typeof option === 'string') {
              choix.push(option);
            } else if (estObjet(option)) {
              const texteOption = texte(premier(option.reponse, option.texte, option.label, option.choix));
              choix.push(texteOption);
              if (option.correct === true || option.estCorrecte === true) indiceCorrect = index;
            } else {
              choix.push(texte(option));
            }
          });
        }
        let bonneReponse = 0;
        const bonneBrute = premier(
          question.bonneReponse,
          question.bonne_reponse,
          question.correct,
          question.indexBonneReponse,
        );
        if (indiceCorrect !== null) {
          bonneReponse = indiceCorrect;
        } else if (typeof bonneBrute === 'number') {
          bonneReponse = Math.min(Math.max(0, bonneBrute), Math.max(0, choix.length - 1));
        } else if (typeof bonneBrute === 'string') {
          const indice = choix.findIndex((option) => option === bonneBrute);
          if (indice >= 0) bonneReponse = indice;
          else if (/^\d+$/.test(bonneBrute)) {
            bonneReponse = Math.min(Math.max(0, Number(bonneBrute)), Math.max(0, choix.length - 1));
          }
        }
        return {
          id: texte(premier(question.id, question._id), ''),
          enonce: texte(premier(question.enonce, question.question, question.texte, question.intitule)),
          choix,
          bonneReponse,
          points: question.points !== undefined ? nombre(question.points, 1) : undefined,
        };
      })
    : [];
  return {
    id: texte(premier(source.id, source._id), ''),
    titre: texte(premier(source.titre, source.title, source.nom, source.label), 'Quiz sans titre'),
    description: texte(
      premier(source.description, source.consigne, source.contenu, source.presentation),
    ),
    matiereId: texte(
      premier(identifiantDe(source.matiereId), identifiantDe(source.matiere_id), identifiantDe(source.matiere)),
      '',
    ),
    classeId:
      identifiantDe(premier(source.classeId, source.classe_id, source.classe)) || undefined,
    statut: normaliserStatutPublication(
      premier(source.statut, source.status, source.publie, source.published, source.visible),
    ),
    date: texte(
      premier(
        source.date,
        source.datePublication,
        source.date_publication,
        source.createdAt,
        source.created_at,
      ),
    ),
    questions,
  };
}

export function normaliserStatutDemande(valeur: unknown): StatutDemande {
  const brut = texte(valeur).trim().toLowerCase().replace(/_/g, ' ');
  if (brut === 'en cours' || brut === 'encours' || brut === 'in progress') return 'en_cours';
  if (['traitee', 'traitée', 'traite', 'traité', 'resolue', 'résolue', 'closed', 'done'].includes(brut)) {
    return 'traitee';
  }
  if (['refusee', 'refusée', 'refuse', 'refusé', 'rejected', 'declinee'].includes(brut)) {
    return 'refusee';
  }
  return 'nouvelle';
}

function statutDemandeVersServeur(statut: StatutDemande): string {
  if (statut === 'en_cours') return 'En Cours';
  if (statut === 'traitee') return 'Traitée';
  if (statut === 'refusee') return 'Refusée';
  return 'Nouvelle';
}

export function normaliserDemande(brut: unknown): Demande {
  const source = estObjet(brut) ? brut : {};
  const reponsesBrutes = Array.isArray(source.reponses) ? source.reponses.filter(estObjet) : [];
  const estReponseAdmin = (element: Record<string, unknown>) =>
    /r[ée]ponse/i.test(texte(element.label));
  const reponseAdmin = [...reponsesBrutes].reverse().find(estReponseAdmin);
  const contenuExplicite = texte(
    premier(source.contenu, source.message, source.description, source.texte),
  );
  const contenuReponses = reponsesBrutes
    .filter((element) => !estReponseAdmin(element))
    .map((element) => {
      const label = texte(element.label);
      const reponse = texte(element.reponse);
      return label ? `${label} : ${reponse}` : reponse;
    })
    .filter(Boolean)
    .join('\n');
  return {
    id: texte(premier(source.id, source._id), ''),
    sujet: texte(
      premier(source.sujet, source.objet, source.titre, source.subject, source.type_label),
      'Demande sans objet',
    ),
    categorie: texte(
      premier(source.categorie, source.category, source.type, source.type_label),
      'Général',
    ),
    demandeurNom: texte(
      premier(
        source.demandeurNom,
        source.demandeur_nom,
        source.demandeur,
        source.nom,
        source.parent_nom,
        source.parentNom,
      ),
      'Demandeur inconnu',
    ),
    demandeurEmail:
      texte(premier(source.demandeurEmail, source.demandeur_email, source.email)) || undefined,
    eleveId:
      identifiantDe(premier(identifiantDe(source.eleveId), identifiantDe(source.eleve_id), identifiantDe(source.student_id), identifiantDe(source.eleve))) ||
      undefined,
    classeId:
      identifiantDe(premier(source.classeId, source.classe_id, source.classe)) || undefined,
    date: texte(
      premier(source.date, source.dateCreation, source.date_creation, source.created_at, source.createdAt),
    ).slice(0, 10),
    statut: normaliserStatutDemande(premier(source.statut, source.status, source.etat)),
    contenu: contenuExplicite || contenuReponses,
    reponse:
      texte(
        premier(
          source.reponse,
          source.reponseAdministration,
          source.answer,
          estObjet(reponseAdmin) ? reponseAdmin.reponse : undefined,
        ),
      ) || undefined,
    dateReponse:
      texte(
        premier(
          source.dateReponse,
          source.date_reponse,
          source.answeredAt,
          estObjet(reponseAdmin) ? reponseAdmin.created_at : undefined,
        ),
      ) || undefined,
  };
}

export function normaliserProduitBoutique(brut: unknown): ProduitBoutique {
  const source = estObjet(brut) ? brut : {};
  return {
    id: texte(premier(source.id, source._id), ''),
    nom: texte(premier(source.nom, source.titre, source.name, source.label), 'Produit'),
    rubrique: texte(
      premier(source.rubrique, source.categorie, source.category, source.rubrique_label, source.rubriqueLabel),
      'Boutique',
    ),
    prix: nombre(premier(source.prix, source.price, source.tarif)),
    stock: source.stock !== undefined ? nombre(source.stock) : undefined,
    actif: booleen(premier(source.actif, source.active, source.disponible), true),
  };
}

function normaliserStatutCommande(valeur: unknown): StatutCommande {
  const brut = texte(valeur).trim().toLowerCase().replace(/_/g, '-');
  if (brut.includes('annul')) return 'annulee';
  if (
    brut.includes('valid') ||
    brut.includes('livr') ||
    brut.includes('prete') ||
    brut.includes('prêt') ||
    brut.includes('pret') ||
    brut.includes('deliver') ||
    brut.includes('termine')
  ) {
    return 'validee';
  }
  return 'en_cours';
}

function statutCommandeVersServeur(statut: StatutCommande): string {
  if (statut === 'en_cours') return 'en-cours';
  return statut;
}

export function normaliserCommande(brut: unknown): CommandeBoutique {
  const source = estObjet(brut) ? brut : {};
  const articlesBruts = premier(source.articles, source.lignes, source.items);
  let articles: ArticleCommande[];
  if (Array.isArray(articlesBruts)) {
    articles = articlesBruts.map((element) => {
      if (typeof element === 'string') {
        return { nom: element, quantite: 1, prixUnitaire: 0 };
      }
      const article = estObjet(element) ? element : {};
      return {
        nom: texte(
          premier(article.nom, article.produit, article.libelle, article.name, article.label),
          'Article',
        ),
        quantite: nombre(premier(article.quantite, article.qte, article.quantity), 1),
        prixUnitaire: nombre(
          premier(article.prixUnitaire, article.prix_unitaire, article.prix, article.unitPrice, article.price),
        ),
      };
    });
  } else if (typeof articlesBruts === 'string' && articlesBruts.trim().length > 0) {
    articles = articlesBruts
      .split(/[,;\n]/)
      .map((nom) => nom.trim())
      .filter(Boolean)
      .map((nom) => ({ nom, quantite: 1, prixUnitaire: 0 }));
  } else {
    articles = [];
  }
  const totalCalcule = articles.reduce(
    (somme, article) => somme + article.quantite * article.prixUnitaire,
    0,
  );
  return {
    id: texte(premier(source.id, source._id), ''),
    demandeurNom: texte(
      premier(
        source.demandeurNom,
        source.demandeur_nom,
        source.demandeur,
        source.parentNom,
        source.parent_nom,
        source.eleveNom,
        source.nom,
      ),
      'Client inconnu',
    ),
    eleveId:
      identifiantDe(premier(identifiantDe(source.eleveId), identifiantDe(source.eleve_id), identifiantDe(source.student_id), identifiantDe(source.eleve))) ||
      undefined,
    eleveNom:
      texte(premier(source.eleveNom, source.eleve_nom, estObjet(source.eleve) ? '' : source.eleve)) ||
      undefined,
    date: texte(
      premier(
        source.date,
        source.dateCommande,
        source.date_commande,
        source.createdAt,
        source.created_at,
      ),
    ),
    articles,
    total: nombre(premier(source.total, source.montant), totalCalcule),
    statut: normaliserStatutCommande(premier(source.statut, source.status, source.etat)),
    commentaire: texte(premier(source.commentaire, source.note)) || undefined,
  };
}

export function normaliserBoutique(brut: unknown): Boutique {
  if (Array.isArray(brut)) {
    const produits: ProduitBoutique[] = [];
    const commandes: CommandeBoutique[] = [];
    for (const element of brut) {
      if (estObjet(element) && ('articles' in element || 'lignes' in element || 'total' in element)) {
        commandes.push(normaliserCommande(element));
      } else {
        produits.push(normaliserProduitBoutique(element));
      }
    }
    return { produits, commandes };
  }
  const source = estObjet(brut) ? brut : {};
  const conteneur = estObjet(source.data) ? source.data : source;
  const produitsBruts = premier(conteneur.produits, conteneur.products);
  const commandesBrutes = premier(conteneur.commandes, conteneur.orders);
  return {
    produits: Array.isArray(produitsBruts) ? produitsBruts.map(normaliserProduitBoutique) : [],
    commandes: Array.isArray(commandesBrutes) ? commandesBrutes.map(normaliserCommande) : [],
  };
}

export function normaliserRessource<T>(ressource: NomRessource, brut: unknown): T {
  switch (ressource) {
    case 'classes':
      return normaliserClasse(brut) as T;
    case 'eleves':
      return normaliserEleve(brut) as T;
    case 'enseignants':
      return normaliserEnseignant(brut) as T;
    case 'matieres':
      return normaliserMatiere(brut) as T;
    case 'emploi-du-temps':
      return normaliserCreneau(brut) as T;
    case 'devoirs':
      return normaliserDevoir(brut) as T;
    case 'actualites':
      return normaliserActualite(brut) as T;
    case 'messages':
      return normaliserFilMessage(brut) as T;
    case 'notes':
      return normaliserNote(brut) as T;
    case 'examens':
      return normaliserExamen(brut) as T;
    case 'absences':
      return normaliserAbsence(brut) as T;
    case 'discipline':
      return normaliserDiscipline(brut) as T;
    case 'documents':
      return normaliserDocument(brut) as T;
    case 'bibliotheque':
      return normaliserRessourcePedagogique(brut) as T;
    case 'quiz':
      return normaliserQuiz(brut) as T;
    case 'demandes':
      return normaliserDemande(brut) as T;
    default:
      return brut as T;
  }
}

function messageDepuisCorps(brut: unknown): string | undefined {
  if (typeof brut === 'string' && brut.trim().length > 0) {
    const texteBrut = brut.trim();
    if (texteBrut.startsWith('<')) return undefined;
    return texteBrut;
  }
  if (!estObjet(brut)) return undefined;
  const codeErreur = typeof brut.error === 'string' ? brut.error : undefined;
  const codeRessembleAUnCode = Boolean(codeErreur && /^[a-z0-9_]+$/.test(codeErreur));
  const messageErreurObjet = estObjet(brut.error)
    ? premier(brut.error.message, brut.error.texte, brut.error.error)
    : undefined;
  const candidats = [
    brut.message,
    messageErreurObjet,
    codeErreur && !codeRessembleAUnCode ? codeErreur : undefined,
    brut.erreur,
    brut.detail,
  ];
  for (const candidat of candidats) {
    if (typeof candidat === 'string' && candidat.trim().length > 0) return candidat.trim();
  }
  if (Array.isArray(brut.erreurs) && brut.erreurs.length > 0) {
    return brut.erreurs.map((element) => texte(element)).join(' ');
  }
  return undefined;
}

function messageParStatut(statut: number): string {
  if (statut === 400) return 'La demande est incomplète ou invalide.';
  if (statut === 401) return 'Identifiants incorrects ou session expirée.';
  if (statut === 403) return 'Vous n’avez pas les droits nécessaires pour cette action.';
  if (statut === 404) return 'Cet élément est introuvable.';
  if (statut === 409) return 'Cet élément existe déjà ou entre en conflit avec un autre.';
  if (statut === 422) return 'Les données envoyées ne sont pas valides.';
  if (statut === 429) return 'Trop de tentatives. Réessayez dans un instant.';
  if (statut >= 500) return 'Le serveur a rencontré une erreur. Réessayez plus tard.';
  return 'La requête a échoué. Réessayez.';
}

function estFormulaire(valeur: unknown): valeur is FormData {
  return typeof FormData !== 'undefined' && valeur instanceof FormData;
}

export class ClientApi implements EcoleApi {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly obtenirJeton: () => string | null;
  private readonly onSessionExpiree?: () => void;
  private themesCache: Array<{ id: string; label: string }> | null = null;

  constructor(options: OptionsClientApi = {}) {
    const configuree = options.baseUrl ?? import.meta.env.VITE_API_BASE_URL ?? '/api';
    this.baseUrl = configuree.replace(/\/+$/, '') || '/api';
    this.fetchImpl = options.fetchImpl ?? ((...args) => fetch(...args));
    this.obtenirJeton = options.obtenirJeton ?? (() => null);
    this.onSessionExpiree = options.onSessionExpiree;
  }

  private async requete(
    chemin: string,
    init: RequestInit = {},
    options: { ignorerSessionExpiree?: boolean } = {},
  ): Promise<unknown> {
    const entetes = new Headers(init.headers);
    entetes.set('Accept', 'application/json');
    if (init.body !== undefined && !estFormulaire(init.body)) {
      entetes.set('Content-Type', 'application/json');
    }
    const jeton = this.obtenirJeton();
    if (jeton) entetes.set('Authorization', `Bearer ${jeton}`);

    let reponse: Response;
    try {
      reponse = await this.fetchImpl(`${this.baseUrl}${chemin}`, {
        ...init,
        headers: entetes,
        credentials: 'include',
      });
    } catch (erreur) {
      if (erreur instanceof DOMException && erreur.name === 'AbortError') {
        throw new ApiError('La requête a expiré. Vérifiez votre connexion et réessayez.');
      }
      throw new ApiError(
        'Connexion impossible. Vérifiez votre réseau ou l’adresse du serveur.',
      );
    }

    const texteReponse = reponse.status === 204 ? '' : await reponse.text();
    let corps: unknown = undefined;
    if (texteReponse.length > 0) {
      try {
        corps = JSON.parse(texteReponse);
      } catch {
        corps = texteReponse;
      }
    }

    if (!reponse.ok) {
      if (reponse.status === 401 && !options.ignorerSessionExpiree) {
        this.onSessionExpiree?.();
      }
      const messageServeur = messageDepuisCorps(corps);
      const message = messageServeur ?? messageParStatut(reponse.status);
      throw new ApiError(message, reponse.status);
    }

    return corps;
  }

  async connexion(email: string, motDePasse: string): Promise<ResultatConnexion> {
    const reponse = await this.requete(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ login: email.trim(), password: motDePasse }),
      },
      { ignorerSessionExpiree: true },
    );
    const donnees = extraireObjet(reponse);
    const utilisateur = normaliserUtilisateur(premier(donnees.user, donnees.utilisateur, donnees));
    const jeton = extraireJeton(reponse);
    return { utilisateur, jeton };
  }

  async deconnexion(): Promise<void> {
    await this.requete('/auth/logout', { method: 'POST' }, { ignorerSessionExpiree: true });
  }

  async moi(): Promise<Utilisateur> {
    const reponse = await this.requete('/auth/me');
    return normaliserUtilisateur(reponse);
  }

  async lister<T>(ressource: NomRessource): Promise<T[]> {
    const reponse = await this.requete(`/${ressource}`);
    return normaliserListe(reponse, ressource).map((element) =>
      normaliserRessource<T>(ressource, element),
    );
  }

  async obtenir<T>(ressource: NomRessource, id: string): Promise<T> {
    const reponse = await this.requete(`/${ressource}/${encodeURIComponent(id)}`);
    return normaliserRessource<T>(ressource, extraireObjet(reponse, ressource));
  }

  /** Téléverse un fichier sur /medias (champ multipart `file`). */
  private async televerserMedia(fichier: File): Promise<PieceJointe> {
    const formulaire = new FormData();
    formulaire.append('file', fichier, fichier.name);
    const reponse = await this.requete('/medias', { method: 'POST', body: formulaire });
    const media = extraireObjet(reponse, 'messages');
    return {
      id: texte(premier(media.id, media.media_id)),
      nom: texte(premier(media.original_name, media.filename, media.nom, fichier.name), fichier.name),
      taille: typeof media.size_bytes === 'number' ? media.size_bytes : fichier.size,
      type: texte(premier(media.mime_type, media.type), fichier.type) || undefined,
      url: texte(premier(media.url, media.content_url)) || undefined,
    };
  }

  private async identifiantsMedias(pieces: PieceJointe[] | undefined): Promise<string[]> {
    const ids: string[] = [];
    for (const piece of pieces ?? []) {
      if (piece.fichier) {
        const media = await this.televerserMedia(piece.fichier);
        if (media.id) ids.push(media.id);
      } else if (piece.id) {
        ids.push(piece.id);
      }
    }
    return ids;
  }

  private async fichiersBibliotheque(
    pieces: PieceJointe[] | undefined,
  ): Promise<Array<{ media_id: string; filename: string }>> {
    const fichiers: Array<{ media_id: string; filename: string }> = [];
    for (const piece of pieces ?? []) {
      if (piece.fichier) {
        const media = await this.televerserMedia(piece.fichier);
        if (media.id) fichiers.push({ media_id: media.id, filename: media.nom || piece.nom });
      } else if (piece.id) {
        fichiers.push({ media_id: piece.id, filename: piece.nom });
      }
    }
    return fichiers;
  }

  private async chargerThemes(): Promise<Array<{ id: string; label: string }>> {
    if (this.themesCache) return this.themesCache;
    const reponse = await this.requete('/messages/themes');
    const themes = normaliserListe(reponse, 'messages').map((element) => {
      const source = estObjet(element) ? element : {};
      return {
        id: texte(premier(source.id, source._id)),
        label: texte(premier(source.label, source.libelle, source.nom)),
      };
    });
    this.themesCache = themes;
    return themes;
  }

  private async resoudreThemeId(label: string): Promise<string | undefined> {
    const cible = label.trim();
    if (!cible) return undefined;
    const themes = await this.chargerThemes();
    const trouve = themes.find((theme) => theme.label.trim().toLowerCase() === cible.toLowerCase());
    if (trouve) return trouve.id;
    const reponse = await this.requete('/messages/themes', {
      method: 'POST',
      body: JSON.stringify({ label: cible }),
    });
    const cree = extraireObjet(reponse, 'messages');
    const id = texte(premier(cree.id, cree._id));
    if (!id) return undefined;
    this.themesCache = [...themes, { id, label: cible }];
    return id;
  }

  private async construireCharge(
    ressource: NomRessource,
    donnees: Partial<unknown> | Record<string, unknown>,
    estCreation: boolean,
  ): Promise<Record<string, unknown>> {
    const source = estObjet(donnees) ? donnees : {};
    const present = (cle: string) =>
      Object.prototype.hasOwnProperty.call(source, cle) && source[cle] !== undefined;
    const val = (cle: string): unknown => source[cle];
    const charge: Record<string, unknown> = {};

    switch (ressource) {
      case 'classes': {
        if (present('nom')) charge.nom = val('nom');
        if (present('niveau')) charge.niveau = val('niveau');
        if (present('anneeScolaire')) charge.annee_scolaire = val('anneeScolaire') || null;
        break;
      }
      case 'eleves': {
        if (present('nom')) charge.nom = val('nom');
        if (present('prenom')) charge.prenom = val('prenom');
        if (present('dateNaissance')) charge.date_naissance = val('dateNaissance') || null;
        if (present('classeId')) charge.classe_id = val('classeId') || null;
        if (present('eleveEmail')) charge.login = val('eleveEmail') || null;
        if (present('parentIds')) charge.parent_ids = val('parentIds');
        if (present('password')) charge.password = val('password');
        break;
      }
      case 'enseignants': {
        if (present('prenom')) charge.prenom = val('prenom');
        if (present('nom')) charge.nom = val('nom');
        if (present('email')) charge.email = val('email');
        if (present('telephone')) charge.telephone = val('telephone') || null;
        if (present('matiereIds')) {
          const ids = val('matiereIds');
          charge.matiere_id = Array.isArray(ids) && ids.length > 0 ? String(ids[0]) : null;
        }
        const motDePasse = present('motDePasse') ? String(val('motDePasse') ?? '') : '';
        if (motDePasse.length > 0) charge.password = motDePasse;
        if (present('password')) charge.password = val('password');
        break;
      }
      case 'matieres': {
        if (present('nom')) charge.nom = val('nom');
        break;
      }
      case 'emploi-du-temps': {
        if (present('jour')) charge.jour = val('jour');
        if (present('debut')) charge.heure_debut = val('debut');
        if (present('fin')) charge.heure_fin = val('fin');
        if (present('classeId')) charge.classe_id = val('classeId');
        if (present('matiereId')) charge.matiere_id = val('matiereId');
        if (present('enseignantId')) charge.enseignant_id = val('enseignantId') || null;
        if (present('salle')) charge.salle = val('salle') || null;
        break;
      }
      case 'devoirs': {
        if (present('titre')) charge.titre = val('titre');
        if (present('description')) charge.description = String(val('description') ?? '');
        if (present('matiereId')) charge.matiere_id = val('matiereId') || null;
        if (present('classeId')) charge.classe_id = val('classeId') || null;
        if (present('enseignantId')) charge.enseignant_id = val('enseignantId') || null;
        if (present('dateRemise')) charge.date_remise = val('dateRemise') || null;
        if (present('statut')) charge.publie = val('statut') === 'publie';
        if (present('piecesJointes')) {
          charge.media_ids = await this.identifiantsMedias(val('piecesJointes') as PieceJointe[]);
        }
        break;
      }
      case 'actualites': {
        if (present('titre')) charge.titre = val('titre');
        if (present('contenu')) charge.description = String(val('contenu') ?? '');
        if (present('epingle')) charge.epingle = Boolean(val('epingle'));
        if (present('statut')) charge.visible = val('statut') === 'publie';
        if (present('date')) charge.date_publication = val('date');
        if (present('images')) {
          charge.images_media_ids = await this.identifiantsMedias(val('images') as PieceJointe[]);
        }
        if (present('piecesJointes')) {
          charge.media_ids = await this.identifiantsMedias(val('piecesJointes') as PieceJointe[]);
        }
        if (estCreation) {
          charge.permit_comments = true;
          charge.permit_new_comments = true;
        }
        break;
      }
      case 'messages': {
        if (present('sujet')) charge.sujet = val('sujet');
        if (present('categorie')) {
          const themeId = await this.resoudreThemeId(String(val('categorie') ?? ''));
          if (themeId) charge.theme_id = themeId;
        }
        if (present('parentId')) charge.parent_id = val('parentId');
        if (present('eleveId')) charge.eleve_id = val('eleveId');
        if (estCreation) {
          const messages = val('messages');
          const premierMessage =
            Array.isArray(messages) && estObjet(messages[0])
              ? (messages[0] as unknown as MessageUnitaire)
              : undefined;
          if (premierMessage) {
            charge.texte = premierMessage.contenu ?? '';
            const ids = await this.identifiantsMedias(premierMessage.piecesJointes);
            if (ids.length > 0) charge.media_ids = ids;
          }
        }
        break;
      }
      case 'notes': {
        if (present('eleveId')) charge.eleve_id = val('eleveId');
        if (present('matiereId')) charge.matiere_id = val('matiereId');
        if (present('intitule')) charge.titre = val('intitule');
        if (present('valeur')) charge.note = val('valeur');
        if (present('coefficient')) charge.coefficient = val('coefficient');
        if (present('date')) charge.date = val('date');
        break;
      }
      case 'examens': {
        if (present('titre')) charge.titre = val('titre');
        if (present('classeId')) charge.classe_id = val('classeId');
        if (present('matiereId')) charge.matiere_id = val('matiereId');
        if (present('date')) charge.date = val('date');
        if (present('heure')) charge.heure_debut = val('heure');
        if (present('dureeMinutes')) charge.duree_minutes = val('dureeMinutes');
        if (present('salle')) charge.salle = val('salle') || null;
        if (present('chapitres')) charge.description = val('chapitres') || null;
        break;
      }
      case 'absences': {
        if (present('eleveId')) charge.eleve_id = val('eleveId');
        if (present('date')) charge.date = val('date');
        if (present('type')) charge.type = val('type');
        if (present('justifie')) charge.justifie = Boolean(val('justifie'));
        if (present('motif')) charge.justification_motif = val('motif') || null;
        break;
      }
      case 'discipline': {
        if (present('eleveId')) charge.eleve_id = val('eleveId');
        if (present('type')) charge.label = val('type');
        if (present('description')) charge.description = String(val('description') ?? '');
        break;
      }
      case 'documents': {
        if (present('titre')) charge.titre = val('titre');
        if (present('description')) charge.description = String(val('description') ?? '');
        if (present('matiereId')) charge.matiere_id = val('matiereId') || null;
        if (present('classeId')) charge.classe_id = val('classeId') || null;
        if (present('statut')) charge.visible = val('statut') === 'publie';
        if (present('fichiers')) {
          const fichiers = val('fichiers') as PieceJointe[];
          const premierFichier = Array.isArray(fichiers) ? fichiers[0] : undefined;
          if (premierFichier) {
            if (premierFichier.fichier) {
              const media = await this.televerserMedia(premierFichier.fichier);
              if (media.id) charge.media_id = media.id;
            } else if (premierFichier.id) {
              charge.media_id = premierFichier.id;
            }
          }
        }
        break;
      }
      case 'bibliotheque': {
        if (present('titre')) charge.titre = val('titre');
        if (present('description')) charge.description = String(val('description') ?? '');
        if (present('matiereId')) charge.matiere_id = val('matiereId');
        if (present('statut')) charge.visible = val('statut') === 'publie';
        if (present('date')) charge.date_publication = val('date') || null;
        if (present('fichiers')) {
          charge.fichiers = await this.fichiersBibliotheque(val('fichiers') as PieceJointe[]);
        }
        break;
      }
      case 'quiz': {
        if (present('titre')) charge.label = val('titre');
        if (present('description')) charge.presentation = val('description') || null;
        if (present('matiereId')) charge.matiere_id = val('matiereId') || null;
        if (present('statut')) charge.visible = val('statut') === 'publie';
        if (present('questions')) {
          const questions = val('questions');
          charge.questions = Array.isArray(questions)
            ? questions.map((element) => {
                const question = estObjet(element) ? element : {};
                const choix = Array.isArray(question.choix)
                  ? question.choix.map((option) => texte(option))
                  : [];
                const indexBrut = nombre(question.bonneReponse, 0);
                const index = Math.min(Math.max(0, indexBrut), Math.max(0, choix.length - 1));
                const bonneReponse = choix[index] ?? '';
                return {
                  question: texte(question.enonce),
                  bonne_reponse: bonneReponse,
                  reponses: choix.map((reponse, position) => ({
                    reponse,
                    correct: position === index,
                  })),
                };
              })
            : [];
        }
        break;
      }
      case 'demandes': {
        if (present('statut')) {
          charge.statut = statutDemandeVersServeur(val('statut') as StatutDemande);
        }
        break;
      }
      default:
        break;
    }
    return charge;
  }

  async creer<T>(
    ressource: NomRessource,
    donnees: Partial<T> | Record<string, unknown>,
  ): Promise<T> {
    const charge = await this.construireCharge(ressource, donnees as Record<string, unknown>, true);
    const reponse = await this.requete(`/${ressource}`, {
      method: 'POST',
      body: JSON.stringify(charge),
    });
    const brut = extraireObjet(reponse, ressource);
    if (Object.keys(brut).length === 0) {
      return normaliserRessource<T>(ressource, charge);
    }
    return normaliserRessource<T>(ressource, brut);
  }

  async modifier<T>(
    ressource: NomRessource,
    id: string,
    donnees: Partial<T> | Record<string, unknown>,
  ): Promise<T> {
    const charge = await this.construireCharge(ressource, donnees as Record<string, unknown>, false);
    if (Object.keys(charge).length === 0) {
      return this.obtenir<T>(ressource, id);
    }
    const reponse = await this.requete(`/${ressource}/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(charge),
    });
    const brut = extraireObjet(reponse, ressource);
    if (Object.keys(brut).length === 0) {
      return normaliserRessource<T>(ressource, { ...charge, id });
    }
    return normaliserRessource<T>(ressource, brut);
  }

  async supprimer(ressource: NomRessource, id: string): Promise<void> {
    await this.requete(`/${ressource}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  async repondreMessage(
    filId: string,
    contenu: string,
    piecesJointes: PieceJointe[],
    _auteur?: { nom: string; role: Role },
  ): Promise<FilMessage> {
    const mediaIds = await this.identifiantsMedias(piecesJointes);
    const charge: Record<string, unknown> = { texte: contenu };
    if (mediaIds.length > 0) charge.media_ids = mediaIds;
    await this.requete(`/messages/${encodeURIComponent(filId)}/reponses`, {
      method: 'POST',
      body: JSON.stringify(charge),
    });
    return this.obtenir<FilMessage>('messages', filId);
  }

  async modererCommentaire(
    actualiteId: string,
    commentaireId: string,
    visible: boolean,
  ): Promise<Actualite> {
    await this.requete(
      `/actualites/${encodeURIComponent(actualiteId)}/commentaires/${encodeURIComponent(commentaireId)}`,
      { method: 'PATCH', body: JSON.stringify({ visible }) },
    );
    return this.obtenir<Actualite>('actualites', actualiteId);
  }

  async supprimerCommentaire(actualiteId: string, commentaireId: string): Promise<Actualite> {
    await this.requete(
      `/actualites/${encodeURIComponent(actualiteId)}/commentaires/${encodeURIComponent(commentaireId)}`,
      { method: 'DELETE' },
    );
    return this.obtenir<Actualite>('actualites', actualiteId);
  }

  async repondreDemande(
    id: string,
    reponse: string,
    statut: StatutDemande,
  ): Promise<Demande> {
    await this.requete(`/demandes/${encodeURIComponent(id)}/reponses`, {
      method: 'POST',
      body: JSON.stringify({
        label: 'Réponse',
        reponse,
        statut: statutDemandeVersServeur(statut),
      }),
    });
    return this.obtenir<Demande>('demandes', id);
  }

  async chargerBoutique(): Promise<Boutique> {
    const reponse = await this.requete('/boutique');
    return normaliserBoutique(reponse);
  }

  async modifierCommande(
    id: string,
    donnees: Partial<CommandeBoutique>,
  ): Promise<CommandeBoutique> {
    const charge: Record<string, unknown> = {};
    if (donnees.statut) charge.statut = statutCommandeVersServeur(donnees.statut);
    const reponse = await this.requete(`/boutique/commandes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(charge),
    });
    const brut = extraireObjet(reponse);
    if (Object.keys(brut).length === 0) {
      return normaliserCommande({ ...charge, id });
    }
    return normaliserCommande(brut);
  }
}

/** Construit une session stockable à partir d'un résultat de connexion. */
export function creerSession(resultat: ResultatConnexion, modeDemo: boolean): Session {
  return {
    utilisateur: resultat.utilisateur,
    jeton: resultat.jeton,
    modeDemo,
  };
}
