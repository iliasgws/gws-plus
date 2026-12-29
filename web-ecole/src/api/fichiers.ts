import type { PieceJointe } from './types';

/** Lit un fichier en URL de données (aperçu local et démonstration). */
export function lireFichierEnDataUrl(fichier: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader();
    lecteur.onload = () => resolve(typeof lecteur.result === 'string' ? lecteur.result : '');
    lecteur.onerror = () => reject(new Error('Lecture du fichier impossible.'));
    lecteur.readAsDataURL(fichier);
  });
}

const TAILLE_APERCU_IMAGE = 1_500_000;
const TAILLE_APERCU_FICHIER = 300_000;

/**
 * Transforme un `File` choisi dans un formulaire en pièce jointe.
 * - `conservationFichier` est vrai en mode serveur : le `File` reste joint
 *   pour le téléversement multipart.
 * - En démonstration (`conservationFichier = false`), une URL de données est
 *   conservée pour les images et les petits fichiers afin de garder l'aperçu.
 */
export async function pieceJointeDepuisFichier(
  fichier: File,
  options: { conservationFichier?: boolean } = {},
): Promise<PieceJointe> {
  const base: PieceJointe = {
    nom: fichier.name,
    taille: fichier.size,
    type: fichier.type || undefined,
  };
  if (options.conservationFichier) {
    return {
      ...base,
      url: typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
        ? URL.createObjectURL(fichier)
        : undefined,
      fichier,
    };
  }
  const estImage = fichier.type.startsWith('image/');
  if (estImage && fichier.size <= TAILLE_APERCU_IMAGE) {
    try {
      return { ...base, url: await lireFichierEnDataUrl(fichier) };
    } catch {
      return base;
    }
  }
  if (!estImage && fichier.size <= TAILLE_APERCU_FICHIER) {
    try {
      return { ...base, url: await lireFichierEnDataUrl(fichier) };
    } catch {
      return base;
    }
  }
  return base;
}

export async function piecesJointesDepuisFichiers(
  fichiers: FileList | File[],
  options: { conservationFichier?: boolean } = {},
): Promise<PieceJointe[]> {
  const liste = Array.from(fichiers);
  return Promise.all(liste.map((fichier) => pieceJointeDepuisFichier(fichier, options)));
}

/** Retire la propriété `fichier` avant persistance JSON. */
export function pieceJointeSansFichier(piece: PieceJointe): PieceJointe {
  const { fichier: _fichier, ...reste } = piece;
  return reste;
}

export function piecesJointesSansFichiers(pieces: PieceJointe[] | undefined): PieceJointe[] {
  return (pieces ?? []).map(pieceJointeSansFichier);
}

export function formatTaille(octets: number | undefined): string {
  if (octets === undefined || !Number.isFinite(octets) || octets < 0) return '';
  if (octets < 1024) return `${Math.round(octets)} o`;
  if (octets < 1024 * 1024) return `${(octets / 1024).toFixed(0)} Ko`;
  return `${(octets / (1024 * 1024)).toFixed(1).replace('.', ',')} Mo`;
}
