/**
 * Client d'API REST de l'espace web scolaire — MODULE UNIQUE D'ADAPTATION.
 *
 * Contrat attendu (voir aussi docs/api/SELF-HOSTED-API.md à venir, et
 * web-ecole/README.md § « Contrat d'API »). Toutes les hypothèses ci-dessous
 * sont volontairement concentrées dans ce fichier pour être alignées vite :
 *
 * 1. Base : `VITE_API_BASE_URL` ou `/api` par défaut. Chemins :
 *    POST /auth/login, POST /auth/logout, GET /auth/me,
 *    GET|POST /<ressource>, GET|PUT|DELETE /<ressource>/<id> (le PUT
 *    accepte une charge partielle) pour
 *    classes, eleves, enseignants, matieres, emploi-du-temps, devoirs,
 *    actualites, messages, notes, examens, absences, discipline,
 *    documents, bibliotheque, quiz, demandes.
 * 2. Connexion : corps JSON `{ email, password }` ; réponse acceptée sous
 *    `{ token|accessToken|jeton, user|utilisateur }` ou à plat. Le jeton est
 *    renvoyé dans `Authorization: Bearer …` ; les cookies de session sont
 *    aussi envoyés (`credentials: 'include'`).
 * 3. Listes : tableau nu ou enveloppé dans `data`, `items`, `resultats`,
 *    `<ressource>` (ou `creneaux` pour l'emploi du temps). Un objet créé ou
 *    modifié peut être enveloppé dans `data`, `item` ou `<ressource>`.
 *    Si le serveur répond 204/ vide à une création, le client renvoie la
 *    charge utile avec l'identifiant fourni ou un identifiant local.
 * 4. Erreurs : message extrait de `error`, `erreur` ou `message` (chaîne ou
 *    `{ message }`) ; sinon message français par code HTTP. Un 401 hors
 *    connexion déclenche `onSessionExpiree`.
 * 5. Pièces jointes : dès qu'un `File` est présent dans la charge utile,
 *    le corps devient multipart : champ `donnees` = JSON sans les fichiers,
 *    puis chaque fichier ajouté sous le champ répété `fichiers`.
 * 6. Boutique : GET `/boutique` accepte `{ produits, commandes }` ou un
 *    tableau mixte ; la mise à jour d'une commande fait PUT
 *    `/boutique/<id>` (adapter `cheminCommande` si le serveur expose un
 *    sous-chemin dédié).
 *
 * Les normalisateurs traduisent les variantes de noms de champs (français /
 * anglais / snake_case) vers les modèles de `types.ts`. L'UI ne voit jamais
 * de JSON brut.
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
  const brut = texte(valeur).trim().toLowerCase();
  if (brut === 'administration' || brut === 'admin' || brut === 'administrateur') {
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
  const source = estObjet(brut) ? brut : {};
  const candidat = estObjet(source.utilisateur)
    ? source.utilisateur
    : estObjet(source.user)
      ? source.user
      : source;
  return {
    id: texte(premier(candidat.id, candidat._id, candidat.user_id, candidat.utilisateur_id), 'utilisateur'),
    prenom: texte(premier(candidat.prenom, candidat.firstName, candidat.first_name), ''),
    nom: texte(premier(candidat.nom, candidat.lastName, candidat.last_name), ''),
    email: texte(premier(candidat.email, candidat.courriel, candidat.mail), ''),
    role: normaliserRole(premier(candidat.role, candidat.type_compte, candidat.statut)),
  };
}

function extraireJeton(brut: unknown): string | undefined {
  if (!estObjet(brut)) return undefined;
  const jeton = premier(brut.token, brut.accessToken, brut.access_token, brut.jeton);
  if (typeof jeton === 'string' && jeton.length > 0) return jeton;
  if (estObjet(brut.session)) {
    return extraireJeton(brut.session);
  }
  return undefined;
}

/** Extrait une liste d'éléments d'une réponse serveur. */
export function normaliserListe(brut: unknown, ressource?: NomRessource): unknown[] {
  if (Array.isArray(brut)) return brut;
  if (!estObjet(brut)) return [];
  const cles: string[] = [
    'data',
    'items',
    'resultats',
    'results',
    'elements',
  ];
  if (ressource) {
    cles.push(ressource);
    if (ressource === 'emploi-du-temps') cles.push('emploiDuTemps', 'creneaux');
    if (ressource === 'actualites') cles.push('actualites', 'posts');
    if (ressource === 'bibliotheque') cles.push('bibliotheque', 'ressources');
    if (ressource === 'documents') cles.push('documents', 'ressources');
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
  messages: ['fil', 'message', 'conversation'],
  notes: ['note'],
  examens: ['examen'],
  absences: ['absence'],
  discipline: ['discipline', 'incident'],
  documents: ['document'],
  bibliotheque: ['ressource', 'fiche'],
  quiz: ['quiz'],
  demandes: ['demande'],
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
  if (typeof brut === 'string') {
    return { nom: brut };
  }
  const source = estObjet(brut) ? brut : {};
  const nom = texte(
    premier(source.nom, source.name, source.filename, source.fileName, source.titre),
    'Document sans nom',
  );
  const tailleBrute = premier(source.taille, source.size, source.taille_octets);
  const url = premier(
    source.url,
    source.chemin,
    source.path,
    source.downloadUrl,
    source.download_url,
    source.lien,
  );
  return {
    id: identifiantDe(premier(source.id, source._id)),
    nom,
    taille: typeof tailleBrute === 'number' ? tailleBrute : undefined,
    type: texte(premier(source.type, source.mime, source.contentType, source.type_mime)) || undefined,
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
    parentNom: texte(premier(source.parentNom, source.parent_nom, parent.nom, comptes.parentNom)) || undefined,
    parentEmail:
      texte(
        premier(
          source.parentEmail,
          source.parent_email,
          parent.email,
          comptes.parent,
          comptes.parentEmail,
        ),
      ) || undefined,
    eleveEmail:
      texte(
        premier(
          source.eleveEmail,
          source.eleve_email,
          source.email_eleve,
          source.email,
          comptes.eleve,
          comptes.eleveEmail,
        ),
      ) || undefined,
    telephone: texte(premier(source.telephone, source.phone, source.tel)) || undefined,
  };
}

export function normaliserEnseignant(brut: unknown): Enseignant {
  const source = estObjet(brut) ? brut : {};
  const matieresBrutes = premier(source.matiereIds, source.matiere_ids, source.matieres);
  const matiereIds = Array.isArray(matieresBrutes)
    ? matieresBrutes
        .map((element) => identifiantDe(element))
        .filter((element): element is string => Boolean(element))
    : [];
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
  if (['publie', 'publié', 'publiee', 'publiée', 'published', 'true', '1'].includes(brut)) {
    return 'publie';
  }
  return 'brouillon';
}

function normaliserStatutRemise(valeur: unknown): StatutRemise {
  if (typeof valeur === 'boolean') return valeur ? 'remis' : 'non_remis';
  const brut = texte(valeur).trim().toLowerCase();
  if (['remis', 'rendu', 'submitted', 'done'].includes(brut)) return 'remis';
  if (['en_retard', 'en retard', 'retard', 'late'].includes(brut)) return 'en_retard';
  return 'non_remis';
}

export function normaliserRemise(brut: unknown): { id?: string; eleveId: string; statut: StatutRemise; date?: string } {
  const source = estObjet(brut) ? brut : { eleveId: brut };
  return {
    id: identifiantDe(premier(source.id, source._id)),
    eleveId: texte(
      premier(identifiantDe(source.eleveId), identifiantDe(source.eleve_id), identifiantDe(source.eleve)),
      '',
    ),
    statut: normaliserStatutRemise(premier(source.statut, source.status, source.etat, source.remis)),
    date: texte(premier(source.date, source.dateRemise, source.date_remise, source.renduLe)) || undefined,
  };
}

export function normaliserDevoir(brut: unknown): Devoir {
  const source = estObjet(brut) ? brut : {};
  const remisesBrutes = premier(source.remises, source.soumissions, source.submissions);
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
    piecesJointes: normaliserListePieces(
      premier(source.piecesJointes, source.pieces_jointes, source.attachments, source.fichiers, source.files),
    ),
    remises: Array.isArray(remisesBrutes) ? remisesBrutes.map(normaliserRemise) : [],
    dateCreation: texte(premier(source.dateCreation, source.date_creation, source.createdAt)) || undefined,
  };
}

export function normaliserCommentaire(brut: unknown): Commentaire {
  const source = estObjet(brut) ? brut : {};
  const statutBrut = texte(premier(source.statut, source.status, source.etat)).trim().toLowerCase();
  let statut: StatutCommentaire = 'en_attente';
  if (['approuve', 'approuvé', 'approuvee', 'approved', 'visible', 'publie', 'publié'].includes(statutBrut)) {
    statut = 'approuve';
  } else if (['rejete', 'rejeté', 'rejetee', 'rejetée', 'refuse', 'refusé', 'rejected', 'masque', 'masqué'].includes(statutBrut)) {
    statut = 'rejete';
  }
  return {
    id: texte(premier(source.id, source._id), ''),
    auteur: texte(premier(source.auteur, source.auteurNom, source.author, source.nom), 'Anonyme'),
    texte: texte(premier(source.texte, source.contenu, source.message, source.content)),
    date: texte(premier(source.date, source.createdAt, source.dateCreation)),
    statut,
  };
}

export function normaliserActualite(brut: unknown): Actualite {
  const source = estObjet(brut) ? brut : {};
  const commentairesBruts = premier(source.commentaires, source.comments);
  return {
    id: texte(premier(source.id, source._id), ''),
    titre: texte(premier(source.titre, source.title, source.nom), 'Actualité sans titre'),
    contenu: texte(premier(source.contenu, source.texte, source.description, source.body)),
    auteurNom: texte(premier(source.auteurNom, source.auteur_nom, source.auteur, source.author)) || undefined,
    date: texte(premier(source.date, source.datePublication, source.date_publication, source.createdAt)),
    epingle: booleen(premier(source.epingle, source.pinned, source.estEpingle), false),
    statut: normaliserStatutPublication(premier(source.statut, source.status, source.publie, source.published)),
    images: normaliserListePieces(premier(source.images, source.image)),
    piecesJointes: normaliserListePieces(
      premier(source.piecesJointes, source.pieces_jointes, source.attachments, source.fichiers, source.files),
    ),
    commentaires: Array.isArray(commentairesBruts)
      ? commentairesBruts.map(normaliserCommentaire)
      : [],
  };
}

function normaliserMessageUnitaire(brut: unknown): MessageUnitaire {
  const source = estObjet(brut) ? brut : {};
  const roleBrut = texte(premier(source.role, source.typeAuteur)).trim().toLowerCase();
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
    auteur: texte(premier(source.auteur, source.auteurNom, source.author, source.expediteur), 'Inconnu'),
    role,
    date: texte(premier(source.date, source.dateEnvoi, source.date_envoi, source.createdAt)),
    contenu: texte(premier(source.contenu, source.texte, source.message, source.body)),
    piecesJointes: normaliserListePieces(
      premier(source.piecesJointes, source.pieces_jointes, source.attachments, source.fichiers),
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
  return {
    id: texte(premier(source.id, source._id), ''),
    sujet: texte(premier(source.sujet, source.subject, source.titre, source.objet), 'Sans objet'),
    categorie: texte(premier(source.categorie, source.category, source.theme, source.type), 'Général'),
    participants: Array.isArray(participantsBruts)
      ? participantsBruts.map((element) =>
          typeof element === 'string'
            ? element
            : texte(premier(estObjet(element) ? element.nom : '', estObjet(element) ? element.email : '')),
        )
      : [],
    classeId:
      identifiantDe(premier(source.classeId, source.classe_id, source.classe)) || undefined,
    eleveId:
      identifiantDe(premier(identifiantDe(source.eleveId), identifiantDe(source.eleve_id), identifiantDe(source.eleve))) ||
      undefined,
    dateDernierMessage:
      texte(premier(source.dateDernierMessage, source.date_dernier_message, source.lastMessageAt)) ||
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
      premier(identifiantDe(source.eleveId), identifiantDe(source.eleve_id), identifiantDe(source.eleve)),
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
    intitule: texte(premier(source.intitule, source.titre, source.evaluation, source.libelle), 'Évaluation'),
    valeur: nombre(premier(source.valeur, source.note, source.grade, source.value)),
    coefficient: nombre(premier(source.coefficient, source.coef, source.weight), 1),
    date: texte(premier(source.date, source.dateEvaluation, source.date_evaluation)).slice(0, 10),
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
    heure: texte(premier(source.heure, source.horaire, source.startTime), heureDansDate.slice(0, 5) || '08:00').slice(0, 5),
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
      premier(identifiantDe(source.eleveId), identifiantDe(source.eleve_id), identifiantDe(source.eleve)),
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
    motif: texte(premier(source.motif, source.raison, source.justification, source.reason)) || undefined,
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
      premier(identifiantDe(source.eleveId), identifiantDe(source.eleve_id), identifiantDe(source.eleve)),
      '',
    ),
    classeId: texte(
      premier(identifiantDe(source.classeId), identifiantDe(source.classe_id), identifiantDe(source.classe)),
      '',
    ),
    date: texte(premier(source.date, source.dateIncident, source.date_incident)).slice(0, 10),
    type: texte(premier(source.type, source.gravite, source.categorie), 'Observation'),
    description: texte(premier(source.description, source.motif, source.contenu, source.texte)),
    sanction: texte(premier(source.sanction, source.mesure)) || undefined,
    signalePar: texte(premier(source.signalePar, source.signale_par, source.auteur)) || undefined,
  };
}

export function normaliserRessourcePedagogique(brut: unknown): RessourceBibliotheque {
  const source = estObjet(brut) ? brut : {};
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
    fichiers: normaliserListePieces(
      premier(source.fichiers, source.files, source.piecesJointes, source.pieces_jointes, source.attachments),
    ),
    statut: normaliserStatutPublication(premier(source.statut, source.status, source.publie, source.published)),
    date: texte(premier(source.date, source.datePublication, source.date_publication, source.createdAt)),
    auteurNom: texte(premier(source.auteurNom, source.auteur_nom, source.auteur, source.author)) || undefined,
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
        const choixBruts = premier(question.choix, question.options, question.reponses);
        const choix = Array.isArray(choixBruts)
          ? choixBruts.map((option) => (typeof option === 'string' ? option : texte(option)))
          : [];
        let bonneReponse = 0;
        const bonneBrute = premier(
          question.bonneReponse,
          question.bonne_reponse,
          question.correct,
          question.indexBonneReponse,
        );
        if (typeof bonneBrute === 'number') {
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
    titre: texte(premier(source.titre, source.title, source.nom), 'Quiz sans titre'),
    description: texte(premier(source.description, source.consigne, source.contenu)),
    matiereId: texte(
      premier(identifiantDe(source.matiereId), identifiantDe(source.matiere_id), identifiantDe(source.matiere)),
      '',
    ),
    classeId:
      identifiantDe(premier(source.classeId, source.classe_id, source.classe)) || undefined,
    statut: normaliserStatutPublication(premier(source.statut, source.status, source.publie, source.published)),
    date: texte(premier(source.date, source.datePublication, source.date_publication, source.createdAt)),
    questions,
  };
}

export function normaliserStatutDemande(valeur: unknown): StatutDemande {
  const brut = texte(valeur).trim().toLowerCase();
  if (brut === 'en_cours' || brut === 'en cours' || brut === 'encours' || brut === 'in_progress') {
    return 'en_cours';
  }
  if (['traitee', 'traitée', 'traite', 'traité', 'resolue', 'résolue', 'closed', 'done'].includes(brut)) {
    return 'traitee';
  }
  if (['refusee', 'refusée', 'refuse', 'refusé', 'rejected', 'declinee'].includes(brut)) {
    return 'refusee';
  }
  return 'nouvelle';
}

export function normaliserDemande(brut: unknown): Demande {
  const source = estObjet(brut) ? brut : {};
  return {
    id: texte(premier(source.id, source._id), ''),
    sujet: texte(premier(source.sujet, source.objet, source.titre, source.subject), 'Demande sans objet'),
    categorie: texte(premier(source.categorie, source.category, source.type), 'Général'),
    demandeurNom: texte(
      premier(source.demandeurNom, source.demandeur_nom, source.demandeur, source.nom),
      'Demandeur inconnu',
    ),
    demandeurEmail:
      texte(premier(source.demandeurEmail, source.demandeur_email, source.email)) || undefined,
    eleveId:
      identifiantDe(premier(source.eleveId, source.eleve_id, source.eleve)) || undefined,
    classeId:
      identifiantDe(premier(source.classeId, source.classe_id, source.classe)) || undefined,
    date: texte(premier(source.date, source.dateCreation, source.date_creation, source.createdAt)),
    statut: normaliserStatutDemande(premier(source.statut, source.status, source.etat)),
    contenu: texte(premier(source.contenu, source.message, source.description, source.texte)),
    reponse: texte(premier(source.reponse, source.reponseAdministration, source.answer)) || undefined,
    dateReponse:
      texte(premier(source.dateReponse, source.date_reponse, source.answeredAt)) || undefined,
  };
}

export function normaliserProduitBoutique(brut: unknown): ProduitBoutique {
  const source = estObjet(brut) ? brut : {};
  return {
    id: texte(premier(source.id, source._id), ''),
    nom: texte(premier(source.nom, source.titre, source.name), 'Produit'),
    rubrique: texte(premier(source.rubrique, source.categorie, source.category), 'Boutique'),
    prix: nombre(premier(source.prix, source.price, source.tarif)),
    stock: source.stock !== undefined ? nombre(source.stock) : undefined,
    actif: booleen(premier(source.actif, source.active, source.disponible), true),
  };
}

function normaliserStatutCommande(valeur: unknown): StatutCommande {
  const brut = texte(valeur).trim().toLowerCase();
  if (['en_preparation', 'en préparation', 'en cours', 'en_cours', 'preparation'].includes(brut)) {
    return 'en_preparation';
  }
  if (['prete', 'prête', 'pret', 'prêt', 'ready'].includes(brut)) return 'prete';
  if (['livree', 'livrée', 'livre', 'livré', 'delivered', 'terminee', 'terminée'].includes(brut)) {
    return 'livree';
  }
  if (['annulee', 'annulée', 'annule', 'annulé', 'cancelled', 'canceled'].includes(brut)) {
    return 'annulee';
  }
  return 'en_attente';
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
        nom: texte(premier(article.nom, article.produit, article.libelle, article.name), 'Article'),
        quantite: nombre(premier(article.quantite, article.qte, article.quantity), 1),
        prixUnitaire: nombre(
          premier(article.prixUnitaire, article.prix_unitaire, article.prix, article.unitPrice),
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
        source.eleveNom,
        source.nom,
      ),
      'Client inconnu',
    ),
    eleveId:
      identifiantDe(premier(source.eleveId, source.eleve_id, source.eleve)) || undefined,
    eleveNom: texte(premier(source.eleveNom, source.eleve_nom, source.eleve)) || undefined,
    date: texte(premier(source.date, source.dateCommande, source.date_commande, source.createdAt)),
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
  const messageErreur = estObjet(brut.error) ? brut.error.message : undefined;
  const candidat = premier(brut.error, brut.erreur, brut.message, brut.detail, messageErreur);
  if (typeof candidat === 'string' && candidat.trim().length > 0) return candidat.trim();
  if (estObjet(candidat)) {
    const interne = premier(candidat.message, candidat.texte, candidat.error);
    if (typeof interne === 'string' && interne.trim().length > 0) return interne.trim();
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

function estFichier(valeur: unknown): valeur is File {
  return typeof File !== 'undefined' && valeur instanceof File;
}

interface CorpsPrepare {
  corps: BodyInit | undefined;
  estMultipart: boolean;
  chargeJson: unknown;
}

/**
 * Sépare les fichiers réels de la charge JSON. Chaque `File` rencontré
 * (directement ou via `PieceJointe.fichier`) est ajouté sous `fichiers`.
 */
export function preparerCorps(donnees: unknown): CorpsPrepare {
  const fichiers: File[] = [];
  const copie = (valeur: unknown): unknown => {
    if (estFichier(valeur)) {
      fichiers.push(valeur);
      return undefined;
    }
    if (Array.isArray(valeur)) {
      return valeur.map(copie).filter((element) => element !== undefined);
    }
    if (estObjet(valeur)) {
      const resultat: Record<string, unknown> = {};
      for (const [cle, contenu] of Object.entries(valeur)) {
        if (cle === 'fichier' && estFichier(contenu)) {
          fichiers.push(contenu);
          continue;
        }
        const converti = copie(contenu);
        if (converti !== undefined) resultat[cle] = converti;
      }
      return resultat;
    }
    return valeur;
  };
  const sansFichiers = copie(donnees);
  if (fichiers.length === 0) {
    return {
      corps: JSON.stringify(sansFichiers ?? {}),
      estMultipart: false,
      chargeJson: sansFichiers ?? {},
    };
  }
  const formulaire = new FormData();
  formulaire.append('donnees', JSON.stringify(sansFichiers ?? {}));
  for (const fichier of fichiers) {
    formulaire.append('fichiers', fichier, fichier.name);
  }
  return { corps: formulaire, estMultipart: true, chargeJson: sansFichiers };
}

function extraireChargeJson(reponse: unknown): unknown {
  if (estObjet(reponse) && estObjet(reponse.donnees)) return reponse.donnees;
  return reponse;
}

export class ClientApi implements EcoleApi {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly obtenirJeton: () => string | null;
  private readonly onSessionExpiree?: () => void;

  constructor(options: OptionsClientApi = {}) {
    const configuree = options.baseUrl ?? import.meta.env.VITE_API_BASE_URL ?? '/api';
    this.baseUrl = configuree.replace(/\/+$/, '') || '/api';
    this.fetchImpl = options.fetchImpl ?? ((...args) => fetch(...args));
    this.obtenirJeton = options.obtenirJeton ?? (() => null);
    this.onSessionExpiree = options.onSessionExpiree;
  }

  /** Point d'adaptation si le serveur expose un sous-chemin de commande. */
  protected cheminCommande(id: string): string {
    return `/boutique/${encodeURIComponent(id)}`;
  }

  private async requete(
    chemin: string,
    init: RequestInit = {},
    options: { ignorerSessionExpiree?: boolean } = {},
  ): Promise<unknown> {
    const entetes = new Headers(init.headers);
    entetes.set('Accept', 'application/json');
    if (init.body !== undefined && !(init.body instanceof FormData)) {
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
        body: JSON.stringify({ email: email.trim(), password: motDePasse }),
      },
      { ignorerSessionExpiree: true },
    );
    const source = estObjet(reponse) ? reponse : {};
    const utilisateurBrut = premier(source.utilisateur, source.user, reponse);
    const utilisateur = normaliserUtilisateur(utilisateurBrut);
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

  async creer<T>(
    ressource: NomRessource,
    donnees: Partial<T> | Record<string, unknown>,
  ): Promise<T> {
    const prepare = preparerCorps(donnees);
    const reponse = await this.requete(`/${ressource}`, {
      method: 'POST',
      body: prepare.corps,
    });
    const brut = extraireChargeJson(reponse);
    if (brut === undefined || (estObjet(brut) && Object.keys(brut).length === 0)) {
      const donneesSansFichiers = estObjet(prepare.chargeJson) ? prepare.chargeJson : {};
      return normaliserRessource<T>(ressource, {
        ...donneesSansFichiers,
        id: donneesSansFichiers.id ?? `local-${crypto.randomUUID()}`,
      });
    }
    return normaliserRessource<T>(ressource, extraireObjet(brut, ressource));
  }

  async modifier<T>(
    ressource: NomRessource,
    id: string,
    donnees: Partial<T> | Record<string, unknown>,
  ): Promise<T> {
    const prepare = preparerCorps(donnees);
    const reponse = await this.requete(`/${ressource}/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: prepare.corps,
    });
    const brut = extraireChargeJson(reponse);
    if (brut === undefined || (estObjet(brut) && Object.keys(brut).length === 0)) {
      const donneesSansFichiers = estObjet(prepare.chargeJson) ? prepare.chargeJson : {};
      return normaliserRessource<T>(ressource, { ...donneesSansFichiers, id });
    }
    return normaliserRessource<T>(ressource, extraireObjet(brut, ressource));
  }

  async supprimer(ressource: NomRessource, id: string): Promise<void> {
    await this.requete(`/${ressource}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  }

  async chargerBoutique(): Promise<Boutique> {
    const reponse = await this.requete('/boutique');
    return normaliserBoutique(reponse);
  }

  async modifierCommande(
    id: string,
    donnees: Partial<CommandeBoutique>,
  ): Promise<CommandeBoutique> {
    const prepare = preparerCorps(donnees);
    const reponse = await this.requete(this.cheminCommande(id), {
      method: 'PUT',
      body: prepare.corps,
    });
    const brut = extraireChargeJson(reponse);
    if (brut === undefined || (estObjet(brut) && Object.keys(brut).length === 0)) {
      return normaliserCommande({ ...(estObjet(prepare.chargeJson) ? prepare.chargeJson : {}), id });
    }
    return normaliserCommande(extraireObjet(brut));
  }
}

/** Construit une session stockable à partir d'un résultat de connexion. */
export function creerSession(
  resultat: ResultatConnexion,
  modeDemo: boolean,
): Session {
  return {
    utilisateur: resultat.utilisateur,
    jeton: resultat.jeton,
    modeDemo,
  };
}
