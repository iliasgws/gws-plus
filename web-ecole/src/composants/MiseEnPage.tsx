import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useSession } from '../contexte/SessionContexte';
import { useTheme } from '../contexte/ThemeContexte';
import { initiales, nomComplet } from '../logique/format';
import { ORDRE_GROUPES, sectionsPourRole, trouverSection } from '../logique/navigation';
import { Banniere } from './Composants';
import { Icone } from './Icones';

const ROLE_LIBELLE = {
  enseignant: 'Enseignant',
  administration: 'Administration',
} as const;

export function MiseEnPage() {
  const { session, deconnexion, reinitialiserDemo } = useSession();
  const { theme, basculerTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOuvert, setMenuOuvert] = useState(false);

  const section = trouverSection(location.pathname);
  const accent = section?.accent ?? 'vert';
  const utilisateur = session?.utilisateur;
  const role = utilisateur?.role ?? 'enseignant';

  useEffect(() => {
    setMenuOuvert(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOuvert) return;
    const surTouche = (evenement: KeyboardEvent) => {
      if (evenement.key === 'Escape') setMenuOuvert(false);
    };
    document.addEventListener('keydown', surTouche);
    return () => document.removeEventListener('keydown', surTouche);
  }, [menuOuvert]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = section
        ? `${section.libelle} — Greenwood School`
        : 'Greenwood School — Espace enseignant et administration';
    }
  }, [section]);

  const seDeconnecter = async () => {
    await deconnexion();
    navigate('/connexion', { replace: true });
  };

  const reinitialiser = () => {
    if (
      typeof window === 'undefined' ||
      window.confirm(
        'Réinitialiser toutes les données fictives de la démonstration ? Les modifications locales seront perdues.',
      )
    ) {
      reinitialiserDemo();
    }
  };

  const groupes = ORDRE_GROUPES.map((groupe) => ({
    groupe,
    sections: sectionsPourRole(role).filter((element) => element.groupe === groupe),
  })).filter((element) => element.sections.length > 0);

  const logo = `${import.meta.env.BASE_URL}favicon.svg`;

  return (
    <div className="coquille" data-accent={accent}>
      <a className="lien-evitement" href="#contenu-principal">
        Aller au contenu principal
      </a>

      {menuOuvert ? (
        <button
          type="button"
          className="voile-menu"
          aria-label="Fermer le menu de navigation"
          onClick={() => setMenuOuvert(false)}
        />
      ) : null}

      <aside
        className={`barre-laterale${menuOuvert ? ' ouverte' : ''}`}
        id="navigation-principale"
        aria-label="Navigation principale"
      >
        <NavLink to="/tableau-de-bord" className="marque" onClick={() => setMenuOuvert(false)}>
          <img src={logo} alt="" width={34} height={34} />
          <span className="marque-texte">
            <span className="marque-nom">Greenwood School</span>
            <span className="marque-sous">Espace école</span>
          </span>
        </NavLink>

        <nav className="navigation" aria-label="Sections de l’espace école">
          {groupes.map(({ groupe, sections }) => (
            <div className="nav-groupe" key={groupe}>
              <p className="nav-groupe-titre">{groupe}</p>
              {sections.map((element) => (
                <NavLink
                  key={element.chemin}
                  to={element.chemin}
                  className="nav-lien"
                  onClick={() => setMenuOuvert(false)}
                >
                  <Icone nom={element.icone} taille={18} />
                  <span>{element.libelle}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="pied-barre">
          {session?.modeDemo ? (
            <>
              <span>Mode démonstration — données fictives.</span>
              <button type="button" className="bouton bouton-secondaire bouton-petit" onClick={reinitialiser}>
                Réinitialiser la démonstration
              </button>
            </>
          ) : (
            <span>Espace scolaire auto-hébergé.</span>
          )}
        </div>
      </aside>

      <div className="zone-principale">
        <header className="barre-haute">
          <div className="barre-haute-gauche">
            <button
              type="button"
              className="bouton bouton-secondaire bouton-icone bouton-menu-mobile"
              aria-label={menuOuvert ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={menuOuvert}
              aria-controls="navigation-principale"
              onClick={() => setMenuOuvert((ouvert) => !ouvert)}
            >
              <Icone nom={menuOuvert ? 'fermer' : 'menu'} />
            </button>
            <div className="fil-ariane">
              <span className="fil-ariane-section">{section?.groupe ?? 'Espace école'}</span>
              <span className="fil-ariane-titre">{section?.libelle ?? 'Greenwood School'}</span>
            </div>
          </div>

          <div className="barre-haute-droite">
            {session?.modeDemo ? (
              <span className="badge badge-attente">Démonstration</span>
            ) : null}
            <button
              type="button"
              className="bouton bouton-secondaire bouton-icone"
              onClick={basculerTheme}
              aria-label={theme === 'clair' ? 'Passer au thème sombre' : 'Passer au thème clair'}
              title={theme === 'clair' ? 'Thème sombre' : 'Thème clair'}
            >
              <Icone nom={theme === 'clair' ? 'lune' : 'soleil'} />
            </button>
            {utilisateur ? (
              <span className="pilule-utilisateur">
                <span className="avatar" aria-hidden="true">
                  {initiales(utilisateur.prenom, utilisateur.nom)}
                </span>
                <span>
                  <span className="pilule-nom">{nomComplet(utilisateur)}</span>
                  <span className="pilule-role">{ROLE_LIBELLE[utilisateur.role]}</span>
                </span>
              </span>
            ) : null}
            <button
              type="button"
              className="bouton bouton-secondaire bouton-petit"
              onClick={() => {
                void seDeconnecter();
              }}
              aria-label="Se déconnecter"
            >
              <Icone nom="deconnexion" taille={16} />
              <span className="texte-deconnexion">Se déconnecter</span>
            </button>
          </div>
        </header>

        <main className="contenu" id="contenu-principal" tabIndex={-1}>
          {session?.modeDemo ? (
            <Banniere type="demo">
              <strong>Mode démonstration.</strong> Les données sont fictives et enregistrées uniquement dans ce
              navigateur. Aucun serveur n’est contacté.
            </Banniere>
          ) : null}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
