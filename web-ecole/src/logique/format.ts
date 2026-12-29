import type { Eleve } from '../api/types';

export const JOURS_FR = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
] as const;

export const MOIS_FR = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
] as const;

function analyserDate(iso: string | undefined | null): Date | null {
  if (!iso) return null;
  const texte = iso.trim();
  const dateSeule = /^(\d{4})-(\d{2})-(\d{2})/.exec(texte);
  if (dateSeule) {
    const [, annee, mois, jour] = dateSeule;
    const date = new Date(Number(annee), Number(mois) - 1, Number(jour));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(texte);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formate une date ISO en français : « 29 décembre 2026 ». */
export function formatDateFr(iso: string | undefined | null): string {
  const date = analyserDate(iso);
  if (!date) return '—';
  return `${date.getDate()} ${MOIS_FR[date.getMonth()]} ${date.getFullYear()}`;
}

/** Formate une date ISO en français court : « 29/12/2026 ». */
export function formatDateCourte(iso: string | undefined | null): string {
  const date = analyserDate(iso);
  if (!date) return '—';
  const jour = String(date.getDate()).padStart(2, '0');
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  return `${jour}/${mois}/${date.getFullYear()}`;
}

/** Formate une date et une heure : « 29/12/2026 à 14:30 ». */
export function formatDateHeure(iso: string | undefined | null): string {
  const date = analyserDate(iso);
  if (!date) return '—';
  const jour = String(date.getDate()).padStart(2, '0');
  const mois = String(date.getMonth() + 1).padStart(2, '0');
  const heures = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${jour}/${mois}/${date.getFullYear()} à ${heures}:${minutes}`;
}

/** « lundi 29 décembre » (sans année) pour les en-têtes. */
export function formatJourEtDate(iso: string | undefined | null): string {
  const date = analyserDate(iso);
  if (!date) return '—';
  const jour = JOURS_FR[(date.getDay() + 6) % 7].toLowerCase();
  return `${jour} ${date.getDate()} ${MOIS_FR[date.getMonth()]}`;
}

export function formatNombre(valeur: number, decimales = 2): string {
  if (!Number.isFinite(valeur)) return '—';
  return valeur.toFixed(decimales).replace('.', ',');
}

/** Moyenne sur 20 avec virgule française, ou tiret si aucune note. */
export function formatMoyenne(valeur: number | null | undefined): string {
  if (valeur === null || valeur === undefined || !Number.isFinite(valeur)) return '—';
  return `${formatNombre(valeur, 2)} / 20`;
}

export function formatMontant(valeur: number | null | undefined): string {
  if (valeur === null || valeur === undefined || !Number.isFinite(valeur)) return '—';
  return `${formatNombre(valeur, 2)} MAD`;
}

export function formatNote(valeur: number | null | undefined): string {
  if (valeur === null || valeur === undefined || !Number.isFinite(valeur)) return '—';
  return formatNombre(valeur, 2);
}

export function formatCoefficient(valeur: number | undefined): string {
  if (valeur === undefined || !Number.isFinite(valeur)) return '—';
  return Number.isInteger(valeur) ? String(valeur) : formatNombre(valeur, 1);
}

export function aujourdhuiIso(): string {
  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  const mois = String(maintenant.getMonth() + 1).padStart(2, '0');
  const jour = String(maintenant.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
}

export function ajouterJoursIso(dateIso: string, jours: number): string {
  const base = analyserDate(dateIso) ?? new Date();
  const copie = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  copie.setDate(copie.getDate() + jours);
  const annee = copie.getFullYear();
  const mois = String(copie.getMonth() + 1).padStart(2, '0');
  const jour = String(copie.getDate()).padStart(2, '0');
  return `${annee}-${mois}-${jour}`;
}

export function dateRelativeIso(jours: number): string {
  return ajouterJoursIso(aujourdhuiIso(), jours);
}

export function estDatePassee(dateIso: string | undefined, reference = aujourdhuiIso()): boolean {
  if (!dateIso) return false;
  return dateIso.slice(0, 10) < reference.slice(0, 10);
}

export function jourSemaineDeDate(dateIso: string): number {
  const date = analyserDate(dateIso);
  if (!date) return 1;
  const jour = date.getDay();
  return jour === 0 ? 7 : jour;
}

/** Normalise un texte pour la recherche (sans accents ni casse). */
export function normaliserTexte(valeur: string | undefined | null): string {
  return (valeur ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function correspondRecherche(termes: string, ...valeurs: Array<string | undefined>): boolean {
  const requete = normaliserTexte(termes);
  if (!requete) return true;
  const cible = normaliserTexte(valeurs.filter(Boolean).join(' '));
  return requete.split(/\s+/).every((terme) => cible.includes(terme));
}

export function initiales(prenom: string | undefined, nom: string | undefined): string {
  const premiere = (prenom ?? '').trim().charAt(0);
  const seconde = (nom ?? '').trim().charAt(0);
  const total = `${premiere}${seconde}`.toUpperCase();
  return total || '?';
}

export function nomComplet(personne: { prenom?: string; nom?: string } | undefined | null): string {
  if (!personne) return '—';
  return [personne.prenom, personne.nom].filter(Boolean).join(' ').trim() || '—';
}

export function nomEleve(eleve: Eleve | undefined | null): string {
  if (!eleve) return 'Élève inconnu';
  return nomComplet(eleve);
}

export function pluriel(nombre: number, singulier: string, plurielMot?: string): string {
  return `${nombre} ${nombre === 1 ? singulier : (plurielMot ?? `${singulier}s`)}`;
}

export function valeurSelect(valeur: string): string {
  return valeur
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
