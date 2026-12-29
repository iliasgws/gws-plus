import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { messageErreur } from '../api/client';
import type { Devoir } from '../api/types';
import {
  Badge,
  Banniere,
  Chargement,
  ErreurRessource,
  EtatVide,
  PageEntete,
} from '../composants/Composants';
import { Icone } from '../composants/Icones';
import { useRessource } from '../contexte/EcoleContexte';
import { statistiquesRemises } from '../logique/calculs';
import { correspondRecherche, formatDateCourte, nomComplet, pluriel } from '../logique/format';
import {
  LIBELLES_PUBLICATION,
  VARIANTES_PUBLICATION,
} from '../logique/libelles';
import { FormulaireDevoirModal } from './FormulaireDevoir';

export function Devoirs() {
  const devoirs = useRessource('devoirs');
  const classes = useRessource('classes');
  const matieres = useRessource('matieres');
  const enseignants = useRessource('enseignants');
  const eleves = useRessource('eleves');

  const [recherche, setRecherche] = useState('');
  const [filtreClasse, setFiltreClasse] = useState('');
  const [filtreStatut, setFiltreStatut] = useState<'' | 'brouillon' | 'publie'>('');
  const [modaleOuverte, setModaleOuverte] = useState(false);
  const [devoirEnEdition, setDevoirEnEdition] = useState<Devoir | null>(null);
  const [retour, setRetour] = useState<string | null>(null);
  const [actionEnCours, setActionEnCours] = useState<string | null>(null);

  const nomClasse = (id: string) => classes.items.find((classe) => classe.id === id)?.nom ?? 'Classe';
  const nomMatiere = (id: string) => matieres.items.find((matiere) => matiere.id === id)?.nom ?? 'Matière';
  const nomEnseignant = (id: string | undefined) => {
    if (!id) return 'Non précisé';
    const enseignant = enseignants.items.find((element) => element.id === id);
    return enseignant ? nomComplet(enseignant) : 'Non précisé';
  };

  const devoirsFiltres = useMemo(() => {
    return devoirs.items
      .filter((devoir) => !filtreClasse || devoir.classeId === filtreClasse)
      .filter((devoir) => !filtreStatut || devoir.statut === filtreStatut)
      .filter((devoir) =>
        correspondRecherche(
          recherche,
          devoir.titre,
          devoir.description,
          nomClasse(devoir.classeId),
          nomMatiere(devoir.matiereId),
        ),
      )
      .sort((a, b) => (b.dateRemise ?? '').localeCompare(a.dateRemise ?? ''));
  }, [devoirs.items, filtreClasse, filtreStatut, recherche, classes.items, matieres.items]);

  const basculerPublication = async (devoir: Devoir) => {
    setRetour(null);
    setActionEnCours(devoir.id);
    const nouveauStatut = devoir.statut === 'publie' ? 'brouillon' : 'publie';
    try {
      await devoirs.modifier(devoir.id, { statut: nouveauStatut });
      setRetour(
        nouveauStatut === 'publie'
          ? `Le devoir « ${devoir.titre} » est maintenant publié.`
          : `Le devoir « ${devoir.titre} » est repassé en brouillon.`,
      );
    } catch (erreur) {
      setRetour(messageErreur(erreur));
    } finally {
      setActionEnCours(null);
    }
  };

  const supprimer = async (devoir: Devoir) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer le devoir « ${devoir.titre} » et son suivi des remises ?`)
    ) {
      return;
    }
    setRetour(null);
    try {
      await devoirs.supprimer(devoir.id);
      setRetour(`Le devoir « ${devoir.titre} » a été supprimé.`);
    } catch (erreur) {
      setRetour(messageErreur(erreur));
    }
  };

  return (
    <section className="pile" aria-label="Devoirs">
      <PageEntete
        surtitre="Pédagogie"
        titre="Devoirs"
        description="Créez un devoir, joignez des fichiers, publiez-le puis suivez les remises de la classe."
        actions={
          <button
            type="button"
            className="bouton"
            onClick={() => {
              setDevoirEnEdition(null);
              setModaleOuverte(true);
            }}
          >
            <Icone nom="plus" taille={16} />
            Nouveau devoir
          </button>
        }
      />

      {retour ? (
        <Banniere type={retour.toLowerCase().includes('erreur') || retour.toLowerCase().includes('impossible') ? 'erreur' : 'succes'}>
          <div className="rangee rangee-espacee">
            <span>{retour}</span>
            <button type="button" className="lien-bouton" onClick={() => setRetour(null)}>
              Fermer
            </button>
          </div>
        </Banniere>
      ) : null}

      <div className="filtres-rangee">
        <div className="champ">
          <label htmlFor="recherche-devoirs">Rechercher un devoir</label>
          <input
            id="recherche-devoirs"
            type="search"
            placeholder="Titre, consigne, matière…"
            value={recherche}
            onChange={(evenement) => setRecherche(evenement.target.value)}
          />
        </div>
        <div className="champ">
          <label htmlFor="filtre-classe-devoirs">Classe</label>
          <select
            id="filtre-classe-devoirs"
            value={filtreClasse}
            onChange={(evenement) => setFiltreClasse(evenement.target.value)}
          >
            <option value="">Toutes les classes</option>
            {classes.items.map((classe) => (
              <option key={classe.id} value={classe.id}>
                {classe.nom}
              </option>
            ))}
          </select>
        </div>
        <div className="champ">
          <label htmlFor="filtre-statut-devoirs">État</label>
          <select
            id="filtre-statut-devoirs"
            value={filtreStatut}
            onChange={(evenement) => setFiltreStatut(evenement.target.value as '' | 'brouillon' | 'publie')}
          >
            <option value="">Tous les états</option>
            <option value="brouillon">Brouillons</option>
            <option value="publie">Publiés</option>
          </select>
        </div>
      </div>

      {devoirs.erreur ? (
        <ErreurRessource erreur={devoirs.erreur} onReessayer={() => void devoirs.rafraichir()} />
      ) : null}

      {devoirs.chargement && devoirs.items.length === 0 ? (
        <Chargement lignes={4} message="Chargement des devoirs…" />
      ) : devoirs.items.length === 0 ? (
        <EtatVide
          titre="Aucun devoir pour le moment"
          description="Créez un devoir avec sa consigne et ses pièces jointes, puis publiez-le pour les familles."
          action={
            <button
              type="button"
              className="bouton"
              onClick={() => {
                setDevoirEnEdition(null);
                setModaleOuverte(true);
              }}
            >
              Créer un devoir
            </button>
          }
        />
      ) : devoirsFiltres.length === 0 ? (
        <EtatVide titre="Aucun devoir ne correspond" description="Modifiez la recherche ou les filtres." />
      ) : (
        <>
          <p className="texte-secondaire" role="status">
            {pluriel(devoirsFiltres.length, 'devoir affiché', 'devoirs affichés')}
          </p>
          <div className="grille-cartes">
            {devoirsFiltres.map((devoir) => {
              const elevesClasse = eleves.items.filter((eleve) => eleve.classeId === devoir.classeId);
              const stats = statistiquesRemises(devoir, elevesClasse);
              return (
                <article className="carte" key={devoir.id}>
                  <div className="carte-entete">
                    <div className="pile-serre">
                      <h2 className="carte-titre">
                        <Link to={`/devoirs/${devoir.id}`}>{devoir.titre}</Link>
                      </h2>
                      <p className="carte-sous-titre">
                        {nomClasse(devoir.classeId)} · {nomMatiere(devoir.matiereId)} · {nomEnseignant(devoir.enseignantId)}
                      </p>
                    </div>
                    <Badge variante={VARIANTES_PUBLICATION[devoir.statut]}>
                      {LIBELLES_PUBLICATION[devoir.statut]}
                    </Badge>
                  </div>
                  <dl className="detail-ligne">
                    <dt>À rendre le</dt>
                    <dd>{formatDateCourte(devoir.dateRemise)}</dd>
                    <dt>Pièces jointes</dt>
                    <dd>
                      {devoir.piecesJointes.length === 0
                        ? 'Aucune'
                        : devoir.piecesJointes.map((piece) => piece.nom).join(', ')}
                    </dd>
                    <dt>Remises</dt>
                    <dd>
                      {stats.total === 0
                        ? 'Aucun élève dans la classe'
                        : `${stats.remis} remis · ${stats.enRetard} en retard · ${stats.nonRemis} non remis (${stats.tauxRemise} %)`}
                    </dd>
                  </dl>
                  <div className="actions-page">
                    <Link to={`/devoirs/${devoir.id}`} className="bouton bouton-secondaire bouton-petit">
                      Suivi des remises
                    </Link>
                    <button
                      type="button"
                      className="bouton bouton-accent bouton-petit"
                      onClick={() => {
                        void basculerPublication(devoir);
                      }}
                      disabled={actionEnCours === devoir.id}
                    >
                      {devoir.statut === 'publie' ? 'Dépublier' : 'Publier'}
                    </button>
                    <button
                      type="button"
                      className="bouton bouton-secondaire bouton-petit"
                      onClick={() => {
                        setDevoirEnEdition(devoir);
                        setModaleOuverte(true);
                      }}
                    >
                      <Icone nom="crayon" taille={15} />
                      Modifier
                    </button>
                    <button
                      type="button"
                      className="bouton bouton-danger bouton-petit"
                      onClick={() => {
                        void supprimer(devoir);
                      }}
                    >
                      <Icone nom="corbeille" taille={15} />
                      Supprimer
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {modaleOuverte ? (
        <FormulaireDevoirModal
          devoir={devoirEnEdition}
          onFermer={() => setModaleOuverte(false)}
          onEnregistre={(_devoir, message) => {
            setModaleOuverte(false);
            setRetour(message);
          }}
        />
      ) : null}
    </section>
  );
}
