import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { messageErreur } from '../api/client';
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
  Quiz,
  RessourceBibliotheque,
} from '../api/types';

/** Association ressource → modèle pour l'inférence automatique de `useRessource`. */
export interface CarteRessources {
  classes: Classe;
  eleves: Eleve;
  enseignants: Enseignant;
  matieres: Matiere;
  'emploi-du-temps': Creneau;
  devoirs: Devoir;
  actualites: Actualite;
  messages: FilMessage;
  notes: Note;
  examens: Examen;
  absences: Absence;
  discipline: Discipline;
  documents: DocumentRessource;
  bibliotheque: RessourceBibliotheque;
  quiz: Quiz;
  demandes: Demande;
}
import { useSession } from './SessionContexte';

interface EtatRessource {
  donnees: unknown[] | null;
  chargement: boolean;
  erreur: string | null;
}

interface EcoleContexteValeur {
  etats: Partial<Record<NomRessource, EtatRessource>>;
  charger: (nom: NomRessource, force?: boolean) => Promise<void>;
  creer: <T>(nom: NomRessource, donnees: Partial<T> | Record<string, unknown>) => Promise<T>;
  modifier: <T>(
    nom: NomRessource,
    id: string,
    donnees: Partial<T> | Record<string, unknown>,
  ) => Promise<T>;
  supprimer: (nom: NomRessource, id: string) => Promise<void>;
  boutique: Boutique | null;
  chargementBoutique: boolean;
  erreurBoutique: string | null;
  chargerBoutique: (force?: boolean) => Promise<void>;
  modifierCommande: (
    id: string,
    donnees: Partial<CommandeBoutique>,
  ) => Promise<CommandeBoutique>;
  reinitialiserDemo: () => void;
  modeDemo: boolean;
}

const ContexteEcole = createContext<EcoleContexteValeur | null>(null);

export function EcoleProvider({ children }: { children: ReactNode }) {
  const { api, session, reinitialiserDemo } = useSession();
  const modeDemo = Boolean(session?.modeDemo);
  const [etats, setEtats] = useState<Partial<Record<NomRessource, EtatRessource>>>({});
  const etatsRef = useRef<Partial<Record<NomRessource, EtatRessource>>>({});
  const enVolRef = useRef<Set<NomRessource>>(new Set());
  const generationRef = useRef(0);
  const [boutique, setBoutique] = useState<Boutique | null>(null);
  const boutiqueRef = useRef<Boutique | null>(null);
  const boutiqueEnVolRef = useRef(false);
  const [chargementBoutique, setChargementBoutique] = useState(false);
  const [erreurBoutique, setErreurBoutique] = useState<string | null>(null);

  const appliquerEtat = useCallback((nom: NomRessource, etat: EtatRessource) => {
    const suivant = { ...etatsRef.current, [nom]: etat };
    etatsRef.current = suivant;
    setEtats(suivant);
  }, []);

  const charger = useCallback(
    async (nom: NomRessource, force = false): Promise<void> => {
      const etatActuel = etatsRef.current[nom];
      if (!force && etatActuel && etatActuel.donnees !== null && !etatActuel.erreur) {
        return;
      }
      if (enVolRef.current.has(nom)) return;
      const generation = generationRef.current;
      enVolRef.current.add(nom);
      appliquerEtat(nom, {
        donnees: etatActuel?.donnees ?? null,
        chargement: true,
        erreur: null,
      });
      try {
        const donnees = (await api.lister(nom)) as unknown[];
        if (generation !== generationRef.current) return;
        appliquerEtat(nom, { donnees, chargement: false, erreur: null });
      } catch (erreur) {
        if (generation !== generationRef.current) return;
        appliquerEtat(nom, {
          donnees: etatsRef.current[nom]?.donnees ?? null,
          chargement: false,
          erreur: messageErreur(erreur),
        });
      } finally {
        enVolRef.current.delete(nom);
      }
    },
    [api, appliquerEtat],
  );

  const creer = useCallback(
    async <T,>(nom: NomRessource, donnees: Partial<T> | Record<string, unknown>): Promise<T> => {
      const cree = await api.creer<T>(nom, donnees);
      const existantes = (etatsRef.current[nom]?.donnees ?? []) as T[];
      appliquerEtat(nom, {
        donnees: [...existantes, cree],
        chargement: false,
        erreur: null,
      });
      return cree;
    },
    [api, appliquerEtat],
  );

  const modifier = useCallback(
    async <T,>(
      nom: NomRessource,
      id: string,
      donnees: Partial<T> | Record<string, unknown>,
    ): Promise<T> => {
      const modifie = await api.modifier<T>(nom, id, donnees);
      const existantes = (etatsRef.current[nom]?.donnees ?? []) as Array<{ id?: string }>;
      const suivantes = existantes.some((element) => element.id === id)
        ? existantes.map((element) => (element.id === id ? modifie : element))
        : [...existantes, modifie];
      appliquerEtat(nom, {
        donnees: suivantes,
        chargement: false,
        erreur: null,
      });
      return modifie;
    },
    [api, appliquerEtat],
  );

  const supprimer = useCallback(
    async (nom: NomRessource, id: string): Promise<void> => {
      await api.supprimer(nom, id);
      const existantes = (etatsRef.current[nom]?.donnees ?? []) as Array<{ id?: string }>;
      appliquerEtat(nom, {
        donnees: existantes.filter((element) => element.id !== id),
        chargement: false,
        erreur: null,
      });
    },
    [api, appliquerEtat],
  );

  const chargerBoutique = useCallback(
    async (force = false): Promise<void> => {
      if (!force && boutiqueRef.current) return;
      if (boutiqueEnVolRef.current) return;
      boutiqueEnVolRef.current = true;
      const generation = generationRef.current;
      setChargementBoutique(true);
      setErreurBoutique(null);
      try {
        const resultat = await api.chargerBoutique();
        if (generation !== generationRef.current) return;
        boutiqueRef.current = resultat;
        setBoutique(resultat);
      } catch (erreur) {
        if (generation !== generationRef.current) return;
        setErreurBoutique(messageErreur(erreur));
      } finally {
        boutiqueEnVolRef.current = false;
        setChargementBoutique(false);
      }
    },
    [api],
  );

  const modifierCommande = useCallback(
    async (id: string, donnees: Partial<CommandeBoutique>): Promise<CommandeBoutique> => {
      const modifiee = await api.modifierCommande(id, donnees);
      const actuelle = boutiqueRef.current;
      if (actuelle) {
        const suivante: Boutique = {
          ...actuelle,
          commandes: actuelle.commandes.map((commande) =>
            commande.id === id ? modifiee : commande,
          ),
        };
        boutiqueRef.current = suivante;
        setBoutique(suivante);
      }
      return modifiee;
    },
    [api],
  );

  const valeur = useMemo<EcoleContexteValeur>(
    () => ({
      etats,
      charger,
      creer,
      modifier,
      supprimer,
      boutique,
      chargementBoutique,
      erreurBoutique,
      chargerBoutique,
      modifierCommande,
      reinitialiserDemo,
      modeDemo,
    }),
    [
      etats,
      charger,
      creer,
      modifier,
      supprimer,
      boutique,
      chargementBoutique,
      erreurBoutique,
      chargerBoutique,
      modifierCommande,
      reinitialiserDemo,
      modeDemo,
    ],
  );

  return <ContexteEcole.Provider value={valeur}>{children}</ContexteEcole.Provider>;
}

export function useEcole(): EcoleContexteValeur {
  const valeur = useContext(ContexteEcole);
  if (!valeur) {
    throw new Error('useEcole doit être utilisé dans EcoleProvider.');
  }
  return valeur;
}

export interface RessourceHook<T> {
  items: T[];
  chargement: boolean;
  erreur: string | null;
  rafraichir: () => Promise<void>;
  creer: (donnees: Partial<T> | Record<string, unknown>) => Promise<T>;
  modifier: (id: string, donnees: Partial<T> | Record<string, unknown>) => Promise<T>;
  supprimer: (id: string) => Promise<void>;
}

/** Charge une collection (une seule requête partagée) et expose le CRUD. */
export function useRessource<N extends NomRessource>(nom: N): RessourceHook<CarteRessources[N]> {
  const ctx = useEcole();
  const { charger, creer, modifier, supprimer, etats } = ctx;
  useEffect(() => {
    void charger(nom);
  }, [charger, nom]);
  const etat = etats[nom];
  const modele = creer as <T>(nom: NomRessource, donnees: Partial<T> | Record<string, unknown>) => Promise<T>;
  const modif = modifier as <T>(
    nom: NomRessource,
    id: string,
    donnees: Partial<T> | Record<string, unknown>,
  ) => Promise<T>;
  return {
    items: (etat?.donnees ?? []) as CarteRessources[N][],
    chargement: etat?.donnees === null || etat?.donnees === undefined ? etat?.chargement ?? true : etat.chargement,
    erreur: etat?.erreur ?? null,
    rafraichir: () => charger(nom, true),
    creer: (donnees) => modele<CarteRessources[N]>(nom, donnees),
    modifier: (id, donnees) => modif<CarteRessources[N]>(nom, id, donnees),
    supprimer: (id) => supprimer(nom, id),
  };
}

export function useBoutique() {
  const { boutique, chargementBoutique, erreurBoutique, chargerBoutique, modifierCommande } = useEcole();
  useEffect(() => {
    void chargerBoutique();
  }, [chargerBoutique]);
  return {
    boutique,
    chargement: chargementBoutique,
    erreur: erreurBoutique,
    rafraichir: () => chargerBoutique(true),
    modifierCommande,
  };
}
