import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { messageErreur } from '../api/client';
import { formatTaille } from '../api/fichiers';
import type { Devoir, StatutRemise } from '../api/types';
import {
  Badge,
  Banniere,
  Chargement,
  EtatVide,
  PageEntete,
} from '../composants/Composants';
import { Icone } from '../composants/Icones';
import { useRessource } from '../contexte/EcoleContexte';
import { useSession } from '../contexte/SessionContexte';
import {
  remisesParDefaut,
  statistiquesRemises,
  statutRemiseEleve,
} from '../logique/calculs';
import {
  aujourdhuiIso,
  formatDateFr,
  initiales,
  nomComplet,
  pluriel,
} from '../logique/format';
import {
  LIBELLES_PUBLICATION,
  LIBELLES_REMISE,
  VARIANTES_PUBLICATION,
  VARIANTES_REMISE,
} from '../logique/libelles';
import { FormulaireDevoirModal } from './FormulaireDevoir';

export function DevoirDetail() {
  const { id } = useParams<{ id: string }>();
  const { api, modeDemo } = useSession();
  const devoirs = useRessource('devoirs');
  const classes = useRessource('classes');
  const matieres = useRessource('matieres');
  const enseignants = useRessource('enseignants');
  const eleves = useRessource('eleves');
  const [modaleOuverte, setModaleOuverte] = useState(false);
  const [retour, setRetour] = useState<string | null>(null);
  const [erreurAction, setErreurAction] = useState<string | null>(null);
  const [miseAJour, setMiseAJour] = useState<string | null>(null);
  const [detail, setDetail] = useState<Devoir | null>(null);

  // Le serveur renvoie les soumissions dans GET /devoirs/:id (pas dans la liste).
  useEffect(() => {
    if (!id || modeDemo) {
      setDetail(null);
      return;
    }
    let annule = false;
    api
      .obtenir<Devoir>('devoirs', id)
      .then((complet) => {
        if (!annule) setDetail(complet);
      })
      .catch(() => {
        // Le devoir de la liste reste affiché si le détail est indisponible.
      });
    return () => {
      annule = true;
    };
  }, [id, api, modeDemo]);

  const devoir = detail ?? devoirs.items.find((element) => element.id === id);

  if (devoirs.chargement && devoirs.items.length === 0) {
    return (
      <section className="pile" aria-label="Détail du devoir">
        <Chargement message="Chargement du devoir…" />
      </section>
    );
  }

  if (!devoir) {
    return (
      <section className="pile" aria-label="Détail du devoir">
        <PageEntete surtitre="Devoirs" titre="Devoir introuvable" />
        <EtatVide
          titre="Ce devoir n’existe pas ou a été supprimé"
          description="Revenez à la liste des devoirs pour en choisir un autre."
          action={
            <Link to="/devoirs" className="bouton">
              Retour aux devoirs
            </Link>
          }
        />
      </section>
    );
  }

  const classe = classes.items.find((element) => element.id === devoir.classeId);
  const matiere = matieres.items.find((element) => element.id === devoir.matiereId);
  const enseignant = enseignants.items.find((element) => element.id === devoir.enseignantId);
  const elevesClasse = eleves.items
    .filter((eleve) => eleve.classeId === devoir.classeId)
    .sort((a, b) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, 'fr'));
  const stats = statistiquesRemises(devoir, elevesClasse);

  const basculerPublication = async () => {
    setRetour(null);
    setErreurAction(null);
    try {
      const statut = devoir.statut === 'publie' ? 'brouillon' : 'publie';
      const resultat = await devoirs.modifier(devoir.id, { statut });
      if (!modeDemo) setDetail(resultat);
      setRetour(statut === 'publie' ? 'Le devoir est maintenant publié.' : 'Le devoir est repassé en brouillon.');
    } catch (erreur) {
      setErreurAction(messageErreur(erreur));
    }
  };

  const changerRemise = async (eleveId: string, statut: StatutRemise) => {
    setMiseAJour(eleveId);
    setErreurAction(null);
    setRetour(null);
    const remises = remisesParDefaut(elevesClasse.map((eleve) => eleve.id)).map((remise) => {
      const existante = devoir.remises.find((element) => element.eleveId === remise.eleveId);
      if (remise.eleveId === eleveId) {
        return {
          ...(existante ?? {}),
          eleveId,
          statut,
          date: statut === 'non_remis' ? undefined : aujourdhuiIso(),
        };
      }
      return existante ?? remise;
    });
    try {
      await devoirs.modifier(devoir.id, { remises });
      setRetour('Le suivi des remises a été mis à jour.');
    } catch (erreur) {
      setErreurAction(messageErreur(erreur));
    } finally {
      setMiseAJour(null);
    }
  };

  return (
    <section className="pile" aria-label={`Devoir ${devoir.titre}`}>
      <PageEntete
        surtitre="Pédagogie · Devoirs"
        titre={devoir.titre}
        description={`${classe?.nom ?? 'Classe'} · ${matiere?.nom ?? 'Matière'} · à rendre le ${formatDateFr(devoir.dateRemise)}`}
        actions={
          <>
            <Link to="/devoirs" className="bouton bouton-secondaire">
              Retour aux devoirs
            </Link>
            <button
              type="button"
              className="bouton bouton-secondaire"
              onClick={() => setModaleOuverte(true)}
            >
              <Icone nom="crayon" taille={15} />
              Modifier
            </button>
            <button
              type="button"
              className={devoir.statut === 'publie' ? 'bouton bouton-secondaire' : 'bouton'}
              onClick={() => {
                void basculerPublication();
              }}
            >
              {devoir.statut === 'publie' ? 'Dépublier' : 'Publier le devoir'}
            </button>
          </>
        }
      />

      {retour ? (
        <Banniere type="succes">
          <span>{retour}</span>
        </Banniere>
      ) : null}
      {erreurAction ? (
        <Banniere type="erreur">
          <span>{erreurAction}</span>
        </Banniere>
      ) : null}

      <div className="grille-2">
        <article className="carte">
          <div className="carte-entete">
            <h2 className="carte-titre">Consigne</h2>
            <Badge variante={VARIANTES_PUBLICATION[devoir.statut]}>
              {LIBELLES_PUBLICATION[devoir.statut]}
            </Badge>
          </div>
          <p style={{ whiteSpace: 'pre-wrap' }}>{devoir.description || 'Aucune consigne détaillée.'}</p>
          <hr className="separateur" />
          <dl className="detail-ligne">
            <dt>Classe</dt>
            <dd>
              <Link to={`/classes/${devoir.classeId}`}>{classe?.nom ?? 'Classe inconnue'}</Link>
            </dd>
            <dt>Matière</dt>
            <dd>{matiere?.nom ?? 'Matière inconnue'}</dd>
            <dt>Enseignant</dt>
            <dd>{enseignant ? nomComplet(enseignant) : 'Non précisé'}</dd>
            <dt>Date de remise</dt>
            <dd>{formatDateFr(devoir.dateRemise)}</dd>
            <dt>Pièces jointes</dt>
            <dd>
              {devoir.piecesJointes.length === 0 ? (
                'Aucune pièce jointe'
              ) : (
                <ul className="liste-simple">
                  {devoir.piecesJointes.map((piece, index) => (
                    <li key={`${piece.nom}-${index}`}>
                      <span className="rangee">
                        <Icone nom="piece" taille={15} />
                        <span>{piece.nom}</span>
                        {piece.taille ? (
                          <span className="texte-secondaire">{formatTaille(piece.taille)}</span>
                        ) : null}
                      </span>
                      {piece.url ? (
                        <a
                          href={piece.url}
                          download={piece.nom}
                          className="bouton bouton-secondaire bouton-petit"
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Icone nom="telecharger" taille={14} />
                          Ouvrir
                        </a>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </dd>
          </dl>
        </article>

        <article className="carte">
          <div className="carte-entete">
            <div>
              <h2 className="carte-titre">Suivi des remises</h2>
              <p className="carte-sous-titre">
                {stats.total === 0
                  ? 'Aucun élève inscrit dans cette classe.'
                  : `${stats.tauxRemise} % de remises (${stats.remis + stats.enRetard} sur ${stats.total})`}
              </p>
            </div>
          </div>
          {stats.total > 0 ? (
            <div className="grille-stats">
              <div className="carte-stat carte-plate">
                <span className="carte-stat-valeur chiffres">{stats.remis}</span>
                <span className="carte-stat-libelle">Remis</span>
              </div>
              <div className="carte-stat carte-plate">
                <span className="carte-stat-valeur chiffres">{stats.enRetard}</span>
                <span className="carte-stat-libelle">En retard</span>
              </div>
              <div className={`carte-stat carte-plate${stats.nonRemis > 0 ? ' carte-stat-action' : ''}`}>
                <span className="carte-stat-valeur chiffres">{stats.nonRemis}</span>
                <span className="carte-stat-libelle">Non remis</span>
              </div>
            </div>
          ) : null}
          {elevesClasse.length === 0 ? (
            <EtatVide
              titre="Aucun élève à suivre"
              description="Inscrivez des élèves dans la classe pour suivre leurs remises."
              action={
                <Link to="/eleves" className="bouton bouton-secondaire bouton-petit">
                  Gérer les élèves
                </Link>
              }
            />
          ) : (
            <div className="tableau-enveloppe">
              <table className="tableau">
                <caption>Remises des élèves de la classe {classe?.nom ?? ''}</caption>
                <thead>
                  <tr>
                    <th scope="col">Élève</th>
                    <th scope="col">Statut</th>
                    <th scope="col">Mettre à jour</th>
                  </tr>
                </thead>
                <tbody>
                  {elevesClasse.map((eleve) => {
                    const statut = statutRemiseEleve(devoir, eleve.id);
                    return (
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
                        <td>
                          <Badge variante={VARIANTES_REMISE[statut]}>{LIBELLES_REMISE[statut]}</Badge>
                        </td>
                        <td>
                          {modeDemo ? (
                            <>
                              <label className="sr-only" htmlFor={`remise-${eleve.id}`}>
                                Statut de remise pour {eleve.prenom} {eleve.nom}
                              </label>
                              <select
                                id={`remise-${eleve.id}`}
                                value={statut}
                                disabled={miseAJour === eleve.id}
                                onChange={(evenement) => {
                                  void changerRemise(eleve.id, evenement.target.value as StatutRemise);
                                }}
                              >
                                <option value="non_remis">Non remis</option>
                                <option value="remis">Remis</option>
                                <option value="en_retard">En retard</option>
                              </select>
                            </>
                          ) : (
                            <span className="texte-secondaire">Mis à jour par l’élève</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="texte-secondaire">
            {pluriel(elevesClasse.length, 'élève suivi', 'élèves suivis')} —{' '}
            {modeDemo
              ? 'les statuts sont enregistrés dans le devoir.'
              : 'le statut des remises est mis à jour par les élèves depuis l’application.'}
          </p>
        </article>
      </div>

      {modaleOuverte ? (
        <FormulaireDevoirModal
          devoir={devoir}
          onFermer={() => setModaleOuverte(false)}
          onEnregistre={(devoirMisAJour, message) => {
            if (!modeDemo) setDetail(devoirMisAJour);
            setModaleOuverte(false);
            setRetour(message);
          }}
        />
      ) : null}
    </section>
  );
}
