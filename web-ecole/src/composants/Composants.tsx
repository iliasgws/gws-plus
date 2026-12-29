import type { ReactNode } from 'react';
import { Icone } from './Icones';

interface PropsEntete {
  surtitre?: string;
  titre: string;
  description?: string;
  actions?: ReactNode;
}

export function PageEntete({ surtitre, titre, description, actions }: PropsEntete) {
  return (
    <header className="entete-page">
      <div className="entete-page-texte">
        {surtitre ? <p className="surtitre">{surtitre}</p> : null}
        <h1>
          <span className="titre-page">{titre}</span>
        </h1>
        {description ? <p className="sous-titre-page">{description}</p> : null}
      </div>
      {actions ? <div className="actions-page">{actions}</div> : null}
    </header>
  );
}

interface PropsBanniere {
  type?: 'info' | 'succes' | 'erreur' | 'demo';
  children: ReactNode;
  role?: 'status' | 'alert';
}

export function Banniere({ type = 'info', children, role }: PropsBanniere) {
  const roleEffectif = role ?? (type === 'erreur' ? 'alert' : 'status');
  return (
    <div className={`banniere banniere-${type}`} role={roleEffectif}>
      {type === 'erreur' ? <Icone nom="alerte" taille={18} /> : null}
      {type === 'succes' ? <Icone nom="check" taille={18} /> : null}
      <div>{children}</div>
    </div>
  );
}

export function Badge({
  children,
  variante = 'neutre',
}: {
  children: ReactNode;
  variante?: 'neutre' | 'accent' | 'danger' | 'attente' | 'info' | 'succes' | 'violet';
}) {
  const classe = variante === 'neutre' ? 'badge' : `badge badge-${variante}`;
  return <span className={classe}>{children}</span>;
}

export function Chargement({
  lignes = 3,
  message = 'Chargement des données…',
}: {
  lignes?: number;
  message?: string;
}) {
  return (
    <div className="zone-chargement" role="status" aria-live="polite">
      <span className="sr-only">{message}</span>
      {Array.from({ length: lignes }).map((_, index) => (
        <div
          key={index}
          className="squelette"
          style={{ height: index === 0 ? 26 : 16, width: index === 0 ? '55%' : `${88 - index * 9}%` }}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}

interface PropsEtatVide {
  titre: string;
  description?: string;
  action?: ReactNode;
}

export function EtatVide({ titre, description, action }: PropsEtatVide) {
  return (
    <div className="etat-vide">
      <p className="etat-vide-titre">{titre}</p>
      {description ? <p>{description}</p> : null}
      {action ? <div className="actions-page">{action}</div> : null}
    </div>
  );
}

export function ErreurRessource({
  erreur,
  onReessayer,
}: {
  erreur: string;
  onReessayer?: () => void;
}) {
  return (
    <Banniere type="erreur">
      <div className="rangee rangee-espacee">
        <span>{erreur}</span>
        {onReessayer ? (
          <button type="button" className="bouton bouton-secondaire bouton-petit" onClick={onReessayer}>
            Réessayer
          </button>
        ) : null}
      </div>
    </Banniere>
  );
}

export function Champ({
  id,
  label,
  indication,
  children,
}: {
  id: string;
  label: string;
  indication?: string;
  children: ReactNode;
}) {
  return (
    <div className="champ">
      <label htmlFor={id}>{label}</label>
      {children}
      {indication ? (
        <span className="indication" id={`${id}-indication`}>
          {indication}
        </span>
      ) : null}
    </div>
  );
}

export function Onglets({
  onglets,
  actif,
  onChange,
  etiquette,
}: {
  onglets: Array<{ id: string; libelle: string; compteur?: number }>;
  actif: string;
  onChange: (id: string) => void;
  etiquette: string;
}) {
  return (
    <div className="onglets" role="tablist" aria-label={etiquette}>
      {onglets.map((onglet) => (
        <button
          key={onglet.id}
          type="button"
          role="tab"
          id={`onglet-${onglet.id}`}
          aria-selected={actif === onglet.id}
          aria-controls={`panneau-${onglet.id}`}
          className="onglet"
          onClick={() => onChange(onglet.id)}
        >
          {onglet.libelle}
          {onglet.compteur !== undefined ? ` (${onglet.compteur})` : ''}
        </button>
      ))}
    </div>
  );
}
