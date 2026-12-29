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
import { ClientApi, type EcoleApi } from '../api/client';
import { COMPTES_DEMO, DemoApi } from '../api/demo';
import type { ResultatConnexion, Role, Session, Utilisateur } from '../api/types';

export const CLE_SESSION = 'gws-web-ecole-session-v1';

interface SessionContexteValeur {
  session: Session | null;
  api: EcoleApi;
  initialisation: boolean;
  messageSession: string | null;
  estAdmin: boolean;
  estEnseignant: boolean;
  modeDemo: boolean;
  versionDemo: number;
  connexion: (email: string, motDePasse: string) => Promise<Session>;
  connexionDemo: (role: Role) => Promise<Session>;
  deconnexion: () => Promise<void>;
  reinitialiserDemo: () => void;
  effacerMessageSession: () => void;
}

const ContexteSession = createContext<SessionContexteValeur | null>(null);

function lireSessionStockee(): Session | null {
  if (typeof window === 'undefined') return null;
  try {
    const brut = window.sessionStorage.getItem(CLE_SESSION);
    if (!brut) return null;
    const analyse = JSON.parse(brut) as Partial<Session>;
    if (
      !analyse ||
      typeof analyse.modeDemo !== 'boolean' ||
      !analyse.utilisateur ||
      typeof analyse.utilisateur.id !== 'string' ||
      (analyse.utilisateur.role !== 'enseignant' && analyse.utilisateur.role !== 'administration')
    ) {
      return null;
    }
    return {
      utilisateur: analyse.utilisateur as Utilisateur,
      jeton: typeof analyse.jeton === 'string' ? analyse.jeton : undefined,
      modeDemo: analyse.modeDemo,
    };
  } catch {
    return null;
  }
}

function ecrireSessionStockee(session: Session | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) window.sessionStorage.removeItem(CLE_SESSION);
    else window.sessionStorage.setItem(CLE_SESSION, JSON.stringify(session));
  } catch {
    // Stockage indisponible : la session reste en mémoire.
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => lireSessionStockee());
  const [initialisation, setInitialisation] = useState<boolean>(() => {
    const stockee = lireSessionStockee();
    return Boolean(stockee && !stockee.modeDemo);
  });
  const [messageSession, setMessageSession] = useState<string | null>(null);
  const [versionDemo, setVersionDemo] = useState(0);
  const jetonRef = useRef<string | null>(session?.jeton ?? null);
  const sessionRef = useRef<Session | null>(session);
  sessionRef.current = session;

  const demoApi = useMemo(() => new DemoApi({ persister: true }), []);

  const appliquerExpiration = useCallback(() => {
    jetonRef.current = null;
    ecrireSessionStockee(null);
    setSession((actuelle) => (actuelle ? null : actuelle));
    setMessageSession('Votre session a expiré. Reconnectez-vous.');
  }, []);

  const clientApi = useMemo(
    () =>
      new ClientApi({
        obtenirJeton: () => jetonRef.current,
        onSessionExpiree: appliquerExpiration,
      }),
    [appliquerExpiration],
  );

  // Vérifie la session réelle enregistrée auprès du serveur (GET /auth/me).
  useEffect(() => {
    const stockee = lireSessionStockee();
    if (!stockee) {
      setInitialisation(false);
      return;
    }
    if (stockee.modeDemo) {
      jetonRef.current = stockee.jeton ?? null;
      setSession(stockee);
      setInitialisation(false);
      return;
    }
    let annule = false;
    jetonRef.current = stockee.jeton ?? null;
    setInitialisation(true);
    clientApi
      .moi()
      .then((utilisateur) => {
        if (annule) return;
        const rafraichie: Session = { ...stockee, utilisateur };
        ecrireSessionStockee(rafraichie);
        setSession(rafraichie);
        setInitialisation(false);
      })
      .catch((erreur: unknown) => {
        if (annule) return;
        jetonRef.current = null;
        ecrireSessionStockee(null);
        setSession(null);
        setInitialisation(false);
        const message =
          erreur instanceof Error && erreur.message
            ? erreur.message
            : 'Votre session a expiré. Reconnectez-vous.';
        setMessageSession(message);
      });
    return () => {
      annule = true;
    };
  }, [clientApi]);

  const finaliserConnexion = useCallback(
    (resultat: ResultatConnexion, modeDemo: boolean): Session => {
      const nouvelle: Session = {
        utilisateur: resultat.utilisateur,
        jeton: resultat.jeton,
        modeDemo,
      };
      jetonRef.current = resultat.jeton ?? null;
      ecrireSessionStockee(nouvelle);
      setSession(nouvelle);
      setMessageSession(null);
      return nouvelle;
    },
    [],
  );

  const connexion = useCallback(
    async (email: string, motDePasse: string): Promise<Session> => {
      const resultat = await clientApi.connexion(email, motDePasse);
      return finaliserConnexion(resultat, false);
    },
    [clientApi, finaliserConnexion],
  );

  const connexionDemo = useCallback(
    async (role: Role): Promise<Session> => {
      const compte = COMPTES_DEMO.find((element) => element.utilisateur.role === role);
      if (!compte) throw new Error('Compte de démonstration indisponible.');
      const resultat = await demoApi.connexion(compte.utilisateur.email, compte.motDePasse);
      return finaliserConnexion(resultat, true);
    },
    [demoApi, finaliserConnexion],
  );

  const deconnexion = useCallback(async (): Promise<void> => {
    const courante = sessionRef.current;
    try {
      if (courante?.modeDemo) await demoApi.deconnexion();
      else await clientApi.deconnexion();
    } catch {
      // La déconnexion locale reste garantie même si le serveur répond mal.
    }
    jetonRef.current = null;
    ecrireSessionStockee(null);
    setSession(null);
    setMessageSession(null);
  }, [clientApi, demoApi]);

  const reinitialiserDemo = useCallback(() => {
    demoApi.reinitialiser();
    setVersionDemo((valeur) => valeur + 1);
  }, [demoApi]);

  const effacerMessageSession = useCallback(() => setMessageSession(null), []);

  const api: EcoleApi = session?.modeDemo ? demoApi : clientApi;

  const valeur = useMemo<SessionContexteValeur>(
    () => ({
      session,
      api,
      initialisation,
      messageSession,
      estAdmin: session?.utilisateur.role === 'administration',
      estEnseignant: session?.utilisateur.role === 'enseignant',
      modeDemo: Boolean(session?.modeDemo),
      versionDemo,
      connexion,
      connexionDemo,
      deconnexion,
      reinitialiserDemo,
      effacerMessageSession,
    }),
    [
      session,
      api,
      initialisation,
      messageSession,
      versionDemo,
      connexion,
      connexionDemo,
      deconnexion,
      reinitialiserDemo,
      effacerMessageSession,
    ],
  );

  return <ContexteSession.Provider value={valeur}>{children}</ContexteSession.Provider>;
}

export function useSession(): SessionContexteValeur {
  const valeur = useContext(ContexteSession);
  if (!valeur) {
    throw new Error('useSession doit être utilisé dans SessionProvider.');
  }
  return valeur;
}
