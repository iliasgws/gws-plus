import { Link, useParams } from 'react-router-dom';
import {
  Banniere,
  Chargement,
  EtatVide,
  PageEntete,
} from '../composants/Composants';
import { useRessource } from '../contexte/EcoleContexte';
import { initiales, nomComplet, pluriel } from '../logique/format';

export function ClasseDetail() {
  const { id } = useParams<{ id: string }>();
  const classes = useRessource('classes');
  const eleves = useRessource('eleves');
  const enseignants = useRessource('enseignants');

  const classe = classes.items.find((element) => element.id === id);

  if (classes.chargement && classes.items.length === 0) {
    return (
      <section className="pile" aria-label="Détail de la classe">
        <Chargement message="Chargement de la classe…" />
      </section>
    );
  }

  if (!classe) {
    return (
      <section className="pile" aria-label="Détail de la classe">
        <PageEntete surtitre="Classes" titre="Classe introuvable" />
        <EtatVide
          titre="Cette classe n’existe pas ou a été supprimée"
          description="Revenez à la liste des classes pour choisir une autre classe."
          action={
            <Link to="/classes" className="bouton">
              Retour aux classes
            </Link>
          }
        />
      </section>
    );
  }

  const elevesDeLaClasse = eleves.items
    .filter((eleve) => eleve.classeId === classe.id)
    .sort((a, b) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, 'fr'));
  const professeur = enseignants.items.find((element) => element.id === classe.professeurPrincipalId);

  return (
    <section className="pile" aria-label={`Classe ${classe.nom}`}>
      <PageEntete
        surtitre="Vie scolaire · Classes"
        titre={classe.nom}
        description={[classe.niveau, classe.anneeScolaire].filter(Boolean).join(' · ')}
        actions={
          <>
            <Link to="/classes" className="bouton bouton-secondaire">
              Retour aux classes
            </Link>
            <Link to={`/emploi-du-temps?classe=${classe.id}`} className="bouton">
              Emploi du temps
            </Link>
          </>
        }
      />

      {classes.erreur || eleves.erreur ? (
        <Banniere type="erreur">
          <div className="rangee rangee-espacee">
            <span>{classes.erreur ?? eleves.erreur}</span>
            <button
              type="button"
              className="bouton bouton-secondaire bouton-petit"
              onClick={() => {
                void classes.rafraichir();
                void eleves.rafraichir();
              }}
            >
              Réessayer
            </button>
          </div>
        </Banniere>
      ) : null}

      <div className="grille-2">
        <article className="carte">
          <h2 className="carte-titre">Informations</h2>
          <dl className="detail-ligne">
            <dt>Nom</dt>
            <dd>{classe.nom}</dd>
            <dt>Niveau</dt>
            <dd>{classe.niveau || 'Non renseigné'}</dd>
            <dt>Année scolaire</dt>
            <dd>{classe.anneeScolaire || 'Non renseignée'}</dd>
            <dt>Salle principale</dt>
            <dd>{classe.salle || 'Non renseignée'}</dd>
            <dt>Professeur principal</dt>
            <dd>{professeur ? `${nomComplet(professeur)} (${professeur.email})` : 'Non désigné'}</dd>
            <dt>Effectif</dt>
            <dd>{pluriel(elevesDeLaClasse.length, 'élève', 'élèves')}</dd>
          </dl>
        </article>

        <article className="carte">
          <h2 className="carte-titre">Élèves inscrits</h2>
          {elevesDeLaClasse.length === 0 ? (
            <EtatVide
              titre="Aucun élève dans cette classe"
              description="Inscrivez des élèves depuis la section Élèves."
              action={
                <Link to="/eleves" className="bouton bouton-secondaire bouton-petit">
                  Gérer les élèves
                </Link>
              }
            />
          ) : (
            <div className="tableau-enveloppe">
              <table className="tableau">
                <caption>Élèves de la classe {classe.nom}</caption>
                <thead>
                  <tr>
                    <th scope="col">Élève</th>
                    <th scope="col">Compte parent</th>
                    <th scope="col">Compte élève</th>
                  </tr>
                </thead>
                <tbody>
                  {elevesDeLaClasse.map((eleve) => (
                    <tr key={eleve.id}>
                      <td className="cellule-principale">
                        <Link to={`/eleves/${eleve.id}`} className="rangee" style={{ gap: 8 }}>
                          <span className="avatar" aria-hidden="true">
                            {initiales(eleve.prenom, eleve.nom)}
                          </span>
                          <span>
                            {eleve.prenom} {eleve.nom}
                          </span>
                        </Link>
                      </td>
                      <td>{eleve.parentEmail || <span className="texte-secondaire">Non configuré</span>}</td>
                      <td>{eleve.eleveEmail || <span className="texte-secondaire">Non configuré</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
