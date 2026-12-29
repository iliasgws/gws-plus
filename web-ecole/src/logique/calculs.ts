import type {
  Absence,
  Creneau,
  Demande,
  Devoir,
  Eleve,
  Note,
  Quiz,
} from '../api/types';

export interface NotePonderee {
  valeur: number;
  coefficient: number;
}

/**
 * Moyenne pondérée sur 20 : Σ(note × coefficient) / Σ(coefficient).
 * Retourne `null` si aucune note valide (coefficient strictement positif).
 */
export function moyennePonderee(notes: readonly NotePonderee[]): number | null {
  let sommePonderee = 0;
  let totalCoefficients = 0;
  for (const note of notes) {
    if (!Number.isFinite(note.valeur) || !Number.isFinite(note.coefficient)) continue;
    if (note.coefficient <= 0) continue;
    sommePonderee += note.valeur * note.coefficient;
    totalCoefficients += note.coefficient;
  }
  if (totalCoefficients <= 0) return null;
  return sommePonderee / totalCoefficients;
}

export function notesEleve(notes: readonly Note[], eleveId: string): Note[] {
  return notes.filter((note) => note.eleveId === eleveId);
}

export function moyenneEleve(notes: readonly Note[], eleveId: string): number | null {
  return moyennePonderee(notesEleve(notes, eleveId));
}

export function moyenneEleveMatiere(
  notes: readonly Note[],
  eleveId: string,
  matiereId: string,
): number | null {
  return moyennePonderee(
    notes.filter((note) => note.eleveId === eleveId && note.matiereId === matiereId),
  );
}

export interface MoyenneEleve {
  eleveId: string;
  moyenne: number | null;
  nombreNotes: number;
  totalCoefficients: number;
}

export function moyennesParEleve(
  notes: readonly Note[],
  eleves: readonly Eleve[],
): MoyenneEleve[] {
  return eleves.map((eleve) => {
    const notesDeLEleve = notesEleve(notes, eleve.id);
    return {
      eleveId: eleve.id,
      moyenne: moyennePonderee(notesDeLEleve),
      nombreNotes: notesDeLEleve.length,
      totalCoefficients: notesDeLEleve.reduce((somme, note) => somme + note.coefficient, 0),
    };
  });
}

/** Moyenne de la classe : moyenne des moyennes d'élèves (élèves sans note ignorés). */
export function moyenneClasse(notes: readonly Note[], eleves: readonly Eleve[]): number | null {
  const moyennes = moyennesParEleve(notes, eleves)
    .map((element) => element.moyenne)
    .filter((moyenne): moyenne is number => moyenne !== null);
  if (moyennes.length === 0) return null;
  return moyennes.reduce((somme, moyenne) => somme + moyenne, 0) / moyennes.length;
}

export interface ValidationNote {
  valide: boolean;
  message?: string;
}

export function validerNote(valeur: number, coefficient: number): ValidationNote {
  if (!Number.isFinite(valeur)) return { valide: false, message: 'La note doit être un nombre.' };
  if (valeur < 0 || valeur > 20) {
    return { valide: false, message: 'La note doit être comprise entre 0 et 20.' };
  }
  if (!Number.isFinite(coefficient) || coefficient <= 0 || coefficient > 10) {
    return { valide: false, message: 'Le coefficient doit être compris entre 0,5 et 10.' };
  }
  return { valide: true };
}

export function heureEnMinutes(heure: string): number {
  const correspondance = /^(\d{1,2}):(\d{2})$/.exec(heure.trim());
  if (!correspondance) return Number.NaN;
  const heures = Number(correspondance[1]);
  const minutes = Number(correspondance[2]);
  if (heures > 23 || minutes > 59) return Number.NaN;
  return heures * 60 + minutes;
}

export function chevauchementHoraire(
  debutA: string,
  finA: string,
  debutB: string,
  finB: string,
): boolean {
  const dA = heureEnMinutes(debutA);
  const fA = heureEnMinutes(finA);
  const dB = heureEnMinutes(debutB);
  const fB = heureEnMinutes(finB);
  if ([dA, fA, dB, fB].some((valeur) => Number.isNaN(valeur))) return false;
  return dA < fB && dB < fA;
}

export function creneauValide(creneau: {
  jour: number;
  debut: string;
  fin: string;
  classeId: string;
  matiereId: string;
  enseignantId: string;
}): ValidationNote {
  if (!creneau.classeId || !creneau.matiereId || !creneau.enseignantId) {
    return { valide: false, message: 'Choisissez une classe, une matière et un enseignant.' };
  }
  const debut = heureEnMinutes(creneau.debut);
  const fin = heureEnMinutes(creneau.fin);
  if (Number.isNaN(debut) || Number.isNaN(fin)) {
    return { valide: false, message: 'Saisissez des horaires valides (format HH:MM).' };
  }
  if (fin <= debut) {
    return { valide: false, message: 'L’heure de fin doit être après l’heure de début.' };
  }
  if (creneau.jour < 1 || creneau.jour > 6) {
    return { valide: false, message: 'Choisissez un jour du lundi au samedi.' };
  }
  return { valide: true };
}

export interface ConflitCreneau {
  creneauId: string;
  type: 'classe' | 'enseignant' | 'salle';
  message: string;
}

/**
 * Détecte les chevauchements pour une classe, un enseignant ou une salle
 * sur le même jour. `idExclu` ignore le créneau en cours de modification.
 */
export function detecterConflitsCreneaux(
  creneaux: readonly Creneau[],
  candidat: Pick<Creneau, 'id' | 'jour' | 'debut' | 'fin' | 'classeId' | 'matiereId' | 'enseignantId' | 'salle'>,
  idExclu?: string,
  libelles: { classes?: Record<string, string>; enseignants?: Record<string, string> } = {},
): ConflitCreneau[] {
  const conflits: ConflitCreneau[] = [];
  const identifiantExclu = idExclu ?? candidat.id;
  for (const creneau of creneaux) {
    if (creneau.id === identifiantExclu) continue;
    if (creneau.id === candidat.id && candidat.id) continue;
    if (creneau.jour !== candidat.jour) continue;
    if (!chevauchementHoraire(creneau.debut, creneau.fin, candidat.debut, candidat.fin)) continue;
    if (creneau.classeId === candidat.classeId) {
      const nomClasse = libelles.classes?.[creneau.classeId] ?? 'Cette classe';
      conflits.push({
        creneauId: creneau.id,
        type: 'classe',
        message: `${nomClasse} a déjà un cours de ${creneau.debut} à ${creneau.fin}.`,
      });
    }
    if (creneau.enseignantId === candidat.enseignantId) {
      const nomEnseignant = libelles.enseignants?.[creneau.enseignantId] ?? 'Cet enseignant';
      conflits.push({
        creneauId: creneau.id,
        type: 'enseignant',
        message: `${nomEnseignant} assure déjà un cours de ${creneau.debut} à ${creneau.fin}.`,
      });
    }
    if (
      candidat.salle &&
      creneau.salle &&
      candidat.salle.trim().toLowerCase() === creneau.salle.trim().toLowerCase()
    ) {
      conflits.push({
        creneauId: creneau.id,
        type: 'salle',
        message: `La salle ${creneau.salle} est occupée de ${creneau.debut} à ${creneau.fin}.`,
      });
    }
  }
  return conflits;
}

export function trierParDate<T extends { date: string }>(
  elements: readonly T[],
  ordre: 'asc' | 'desc' = 'asc',
): T[] {
  return [...elements].sort((a, b) => {
    const comparaison = (a.date ?? '').localeCompare(b.date ?? '');
    return ordre === 'asc' ? comparaison : -comparaison;
  });
}

export interface StatistiquesAbsences {
  total: number;
  absences: number;
  retards: number;
  nonJustifiees: number;
  justifiees: number;
}

export function statistiquesAbsences(absences: readonly Absence[]): StatistiquesAbsences {
  const absencesSeules = absences.filter((element) => element.type === 'absence').length;
  const retards = absences.filter((element) => element.type === 'retard').length;
  const nonJustifiees = absences.filter((element) => !element.justifie).length;
  return {
    total: absences.length,
    absences: absencesSeules,
    retards,
    nonJustifiees,
    justifiees: absences.length - nonJustifiees,
  };
}

export interface StatistiquesRemises {
  total: number;
  remis: number;
  enRetard: number;
  nonRemis: number;
  tauxRemise: number;
}

export function statistiquesRemises(devoir: Pick<Devoir, 'remises'>, eleves: readonly Eleve[]): StatistiquesRemises {
  const remisesParEleve = new Map(devoir.remises.map((remise) => [remise.eleveId, remise.statut]));
  let remis = 0;
  let enRetard = 0;
  let nonRemis = 0;
  for (const eleve of eleves) {
    const statut = remisesParEleve.get(eleve.id) ?? 'non_remis';
    if (statut === 'remis') remis += 1;
    else if (statut === 'en_retard') enRetard += 1;
    else nonRemis += 1;
  }
  const total = eleves.length;
  return {
    total,
    remis,
    enRetard,
    nonRemis,
    tauxRemise: total === 0 ? 0 : Math.round(((remis + enRetard) / total) * 100),
  };
}

export function statutRemiseEleve(devoir: Pick<Devoir, 'remises'>, eleveId: string): 'remis' | 'en_retard' | 'non_remis' {
  return devoir.remises.find((remise) => remise.eleveId === eleveId)?.statut ?? 'non_remis';
}

export interface ValidationQuiz {
  valide: boolean;
  erreurs: string[];
}

export function validerQuiz(quiz: Pick<Quiz, 'titre' | 'matiereId' | 'questions'>): ValidationQuiz {
  const erreurs: string[] = [];
  if (!quiz.titre.trim()) erreurs.push('Le titre du quiz est obligatoire.');
  if (!quiz.matiereId) erreurs.push('Choisissez une matière.');
  if (quiz.questions.length === 0) erreurs.push('Ajoutez au moins une question.');
  quiz.questions.forEach((question, index) => {
    const numero = index + 1;
    if (!question.enonce.trim()) erreurs.push(`Question ${numero} : l’énoncé est vide.`);
    const choixRemplis = question.choix.filter((choix) => choix.trim().length > 0);
    if (choixRemplis.length < 2) {
      erreurs.push(`Question ${numero} : proposez au moins deux réponses.`);
    }
    if (
      question.bonneReponse < 0 ||
      question.bonneReponse >= question.choix.length ||
      !question.choix[question.bonneReponse]?.trim()
    ) {
      erreurs.push(`Question ${numero} : indiquez la bonne réponse.`);
    }
  });
  return { valide: erreurs.length === 0, erreurs };
}

export interface StatistiquesDemandes {
  total: number;
  nouvelles: number;
  enCours: number;
  traitees: number;
  refusees: number;
}

export function statistiquesDemandes(demandes: readonly Demande[]): StatistiquesDemandes {
  return {
    total: demandes.length,
    nouvelles: demandes.filter((demande) => demande.statut === 'nouvelle').length,
    enCours: demandes.filter((demande) => demande.statut === 'en_cours').length,
    traitees: demandes.filter((demande) => demande.statut === 'traitee').length,
    refusees: demandes.filter((demande) => demande.statut === 'refusee').length,
  };
}

/** Construit la liste des remises par défaut (non remis) pour tous les élèves. */
export function remisesParDefaut(eleveIds: readonly string[]): Devoir['remises'] {
  return eleveIds.map((eleveId) => ({ eleveId, statut: 'non_remis' as const }));
}
