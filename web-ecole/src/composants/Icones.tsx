import type { NomIcone } from '../logique/navigation';

export type IconeNom =
  | NomIcone
  | 'menu'
  | 'fermer'
  | 'soleil'
  | 'lune'
  | 'plus'
  | 'recherche'
  | 'crayon'
  | 'corbeille'
  | 'retour'
  | 'check'
  | 'alerte'
  | 'epingle'
  | 'piece'
  | 'deconnexion'
  | 'telecharger'
  | 'utilisateur'
  | 'horloge'
  | 'courrier';

const CHEMINS: Record<IconeNom, string> = {
  tableau:
    '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  classes:
    '<path d="M4 21V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14"/><path d="M16 10h2a2 2 0 0 1 2 2v9"/><path d="M2 21h20"/><path d="M8 9h4M8 13h4"/>',
  eleves:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  calendrier:
    '<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M8 14h2M14 14h2M8 18h2"/>',
  devoirs:
    '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="M8 7h8M8 11h6"/>',
  actualites:
    '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M14 8.5a5 5 0 0 1 0 7"/><path d="M17 6a9 9 0 0 1 0 12"/>',
  messages:
    '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
  notes:
    '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  absences:
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  documents:
    '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
  demandes:
    '<path d="M4 4h16v16H4z"/><path d="M4 13h5l1.5 2h3L15 13h5"/>',
  equipe:
    '<circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/><path d="M19 8v6M22 11h-6"/>',
  boutique:
    '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  fermer: '<path d="M18 6 6 18M6 6l12 12"/>',
  soleil:
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  lune: '<path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  recherche: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  crayon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  corbeille:
    '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
  retour: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  alerte: '<path d="M12 3 2 20h20z"/><path d="M12 9v5M12 17h.01"/>',
  epingle:
    '<path d="M12 17v5"/><path d="M9 10.8V4h6v6.8l2 3.2H7z"/>',
  piece: '<path d="m21 12-9 9a3 3 0 0 1-4-4l9-9a5 5 0 0 1 7 7l-9 9a7 7 0 0 1-10-10l8-8"/>',
  deconnexion:
    '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  telecharger: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>',
  utilisateur:
    '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  horloge: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  courrier:
    '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
};

interface PropsIcone {
  nom: IconeNom;
  taille?: number;
  className?: string;
}

export function Icone({ nom, taille = 18, className }: PropsIcone) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <g dangerouslySetInnerHTML={{ __html: CHEMINS[nom] }} />
    </svg>
  );
}
