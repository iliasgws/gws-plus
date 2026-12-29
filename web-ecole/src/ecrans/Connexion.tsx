import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { messageErreur } from '../api/client';
import { Banniere } from '../composants/Composants';
import { Icone } from '../composants/Icones';
import { useSession } from '../contexte/SessionContexte';
import type { Role } from '../api/types';

const ATOUTS = [
  'Classes, élèves et comptes',
  'Emploi du temps hebdomadaire',
  'Devoirs et suivi des remises',
  'Actualités et commentaires',
  'Notes, examens et moyennes',
  'Absences, retards et discipline',
  'Documents, bibliothèque et quiz',
  'Messagerie et demandes',
];

export function Connexion() {
  const { connexion, connexionDemo, messageSession, effacerMessageSession } = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [chargement, setChargement] = useState(false);
  const [demoEnCours, setDemoEnCours] = useState<Role | null>(null);

  const logo = `${import.meta.env.BASE_URL}favicon.svg`;

  const soumettre = async (evenement: FormEvent) => {
    evenement.preventDefault();
    effacerMessageSession();
    if (!email.trim() || !motDePasse) {
      setErreur('Saisissez votre adresse e-mail et votre mot de passe.');
      return;
    }
    setErreur(null);
    setChargement(true);
    try {
      await connexion(email, motDePasse);
      navigate('/tableau-de-bord', { replace: true });
    } catch (erreurConnexion) {
      setErreur(messageErreur(erreurConnexion));
    } finally {
      setChargement(false);
    }
  };

  const entrerEnDemo = async (role: Role) => {
    effacerMessageSession();
    setErreur(null);
    setDemoEnCours(role);
    try {
      await connexionDemo(role);
      navigate('/tableau-de-bord', { replace: true });
    } catch (erreurDemo) {
      setErreur(messageErreur(erreurDemo));
    } finally {
      setDemoEnCours(null);
    }
  };

  const messageAffiche = erreur ?? messageSession;

  return (
    <main className="page-connexion" data-accent="vert">
      <section className="panneau-connexion" aria-labelledby="titre-connexion">
        <div className="marque-connexion">
          <img src={logo} alt="" width={38} height={38} />
          <span>Greenwood School</span>
        </div>

        <div className="hero-connexion">
          <p className="surtitre">Espace enseignant et administration</p>
          <h1 id="titre-connexion">L’école, côté enseignant et administration.</h1>
          <p>
            Retrouvez les classes, les élèves, l’emploi du temps, les devoirs, les notes, les absences et la
            communication avec les familles dans un seul espace clair, pensé pour le quotidien de l’école.
          </p>
          <ul className="liste-atouts">
            {ATOUTS.map((atout) => (
              <li key={atout}>
                <Icone nom="check" taille={16} />
                <span>{atout}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="note-connexion">
          Application autonome : elle fonctionne avec le serveur auto-hébergé de l’école ou en mode démonstration,
          sans réseau. Aucune donnée réelle d’élève n’est incluse dans la démonstration.
        </p>
      </section>

      <section className="zone-formulaire-connexion" aria-label="Formulaire de connexion">
        <div className="carte-connexion">
          <div className="pile-serre">
            <h2>Connexion à l’espace école</h2>
            <p className="texte-secondaire">
              Utilisez le compte fourni par l’administration de l’école.
            </p>
          </div>

          {messageAffiche ? (
            <Banniere type="erreur">
              <span>{messageAffiche}</span>
            </Banniere>
          ) : null}

          <form className="formulaire" onSubmit={soumettre} noValidate>
            <div className="champ">
              <label htmlFor="connexion-email">Adresse e-mail</label>
              <input
                id="connexion-email"
                name="email"
                type="email"
                autoComplete="username"
                inputMode="email"
                placeholder="prenom.nom@ecole.example"
                value={email}
                onChange={(evenement) => setEmail(evenement.target.value)}
                aria-invalid={erreur ? 'true' : undefined}
                required
              />
            </div>
            <div className="champ">
              <label htmlFor="connexion-mot-de-passe">Mot de passe</label>
              <input
                id="connexion-mot-de-passe"
                name="password"
                type="password"
                autoComplete="current-password"
                value={motDePasse}
                onChange={(evenement) => setMotDePasse(evenement.target.value)}
                aria-invalid={erreur ? 'true' : undefined}
                required
              />
            </div>
            <button type="submit" className="bouton" disabled={chargement || demoEnCours !== null}>
              {chargement ? 'Connexion en cours…' : 'Se connecter'}
            </button>
          </form>

          <div className="separateur-texte">ou découvrir sans serveur</div>

          <div className="bloc-demo">
            <p>
              <strong>Mode démonstration</strong> — données fictives, aucun serveur requis.
            </p>
            <button
              type="button"
              className="bouton bouton-secondaire"
              onClick={() => {
                void entrerEnDemo('enseignant');
              }}
              disabled={demoEnCours !== null || chargement}
            >
              {demoEnCours === 'enseignant'
                ? 'Ouverture de la démonstration…'
                : 'Entrer en démonstration — Enseignant'}
            </button>
            <button
              type="button"
              className="bouton bouton-secondaire"
              onClick={() => {
                void entrerEnDemo('administration');
              }}
              disabled={demoEnCours !== null || chargement}
            >
              {demoEnCours === 'administration'
                ? 'Ouverture de la démonstration…'
                : 'Entrer en démonstration — Administration'}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
