import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useSession } from '../contexte/SessionContexte';
import { PageEntete } from './Composants';

export function GardeRole({
  role,
  children,
}: {
  role: 'administration';
  children: ReactNode;
}) {
  const { session } = useSession();
  if (session?.utilisateur.role === role) return <>{children}</>;

  return (
    <section className="pile" aria-labelledby="acces-refuse-titre">
      <PageEntete
        surtitre="Accès restreint"
        titre="Accès réservé à l’administration"
        description="Cette section permet de gérer les demandes, les comptes et les commandes de l’école. Votre compte enseignant ne dispose pas de ces droits."
      />
      <div className="carte">
        <p id="acces-refuse-titre">
          Vous pouvez continuer à gérer vos classes, devoirs, notes, actualités et messages depuis les sections
          pédagogiques.
        </p>
        <div>
          <Link to="/tableau-de-bord" className="bouton">
            Retour au tableau de bord
          </Link>
        </div>
      </div>
    </section>
  );
}
