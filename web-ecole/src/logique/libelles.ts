import type {
  StatutCommande,
  StatutCommentaire,
  StatutDemande,
  StatutPublication,
  StatutRemise,
} from '../api/types';

type VarianteBadge = 'neutre' | 'accent' | 'danger' | 'attente' | 'info' | 'succes' | 'violet';

export const LIBELLES_PUBLICATION: Record<StatutPublication, string> = {
  brouillon: 'Brouillon',
  publie: 'Publié',
};

export const VARIANTES_PUBLICATION: Record<StatutPublication, VarianteBadge> = {
  brouillon: 'neutre',
  publie: 'succes',
};

export const LIBELLES_REMISE: Record<StatutRemise, string> = {
  remis: 'Remis',
  en_retard: 'En retard',
  non_remis: 'Non remis',
};

export const VARIANTES_REMISE: Record<StatutRemise, VarianteBadge> = {
  remis: 'succes',
  en_retard: 'attente',
  non_remis: 'danger',
};

export const LIBELLES_COMMENTAIRE: Record<StatutCommentaire, string> = {
  en_attente: 'En attente',
  approuve: 'Approuvé',
  rejete: 'Rejeté',
};

export const VARIANTES_COMMENTAIRE: Record<StatutCommentaire, VarianteBadge> = {
  en_attente: 'attente',
  approuve: 'succes',
  rejete: 'danger',
};

export const LIBELLES_DEMANDE: Record<StatutDemande, string> = {
  nouvelle: 'Nouvelle',
  en_cours: 'En cours',
  traitee: 'Traitée',
  refusee: 'Refusée',
};

export const VARIANTES_DEMANDE: Record<StatutDemande, VarianteBadge> = {
  nouvelle: 'danger',
  en_cours: 'attente',
  traitee: 'succes',
  refusee: 'neutre',
};

export const LIBELLES_COMMANDE: Record<StatutCommande, string> = {
  en_attente: 'En attente',
  en_preparation: 'En préparation',
  prete: 'Prête',
  livree: 'Livrée',
  annulee: 'Annulée',
};

export const VARIANTES_COMMANDE: Record<StatutCommande, VarianteBadge> = {
  en_attente: 'attente',
  en_preparation: 'info',
  prete: 'violet',
  livree: 'succes',
  annulee: 'neutre',
};

export const LIBELLES_JOURS: Record<number, string> = {
  1: 'Lundi',
  2: 'Mardi',
  3: 'Mercredi',
  4: 'Jeudi',
  5: 'Vendredi',
  6: 'Samedi',
};

export const CATEGORIES_MESSAGES_DEFAUT = [
  'Administration',
  'Vie scolaire',
  'Pédagogie',
  'Vie de classe',
  'Autre',
];

export const CATEGORIES_DEMANDES_DEFAUT = [
  'Scolarité',
  'Vie scolaire',
  'Comptabilité',
  'Cantine',
  'Transport',
  'Autre',
];
