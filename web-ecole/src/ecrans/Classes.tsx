import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { messageErreur } from '../api/client';
import type { Classe } from '../api/types';
import {
  Banniere,
  Chargement,
  ErreurRessource,
  EtatVide,
  PageEntete,
} from '../composants/Composants';
import { Icone } from '../composants/Icones';
import { Modale } from '../composants/Modale';
import { useRessource } from '../contexte/EcoleContexte';
import { useSession } from '../contexte/SessionContexte';
import { correspondRecherche, nomComplet, pluriel } from '../logique/format';

const ANNEE_DEFAUT = '2026-2027';

interface FormulaireClasse {
  nom: string;
  niveau: string;
  anneeScolaire: string;
  salle: string;
  professeurPrincipalId: string;
}

const FORMULAIRE_VIDE: FormulaireClasse = {
  nom: '',
  niveau: '',
  anneeScolaire: ANNEE_DEFAUT,
  salle: '',
  professeurPrincipalId: '',
};

export function Classes() {
  const { estAdmin } = useSession();
  const classes = useRessource('classes');
  const eleves = useRessource('eleves');
  const enseignants = useRessource('enseignants');

  const [recherche, setRecherche] = useState('');
  const [modaleOuverte, setModaleOuverte] = useState(false);
  const [classeEnEdition, setClasseEnEdition] = useState<Classe | null>(null);
  const [formulaire, setFormulaire] = useState<FormulaireClasse>(FORMULAIRE_VIDE);
  const [erreurFormulaire, setErreurFormulaire] = useState<string | null>(null);
  const [enregistrement, setEnregistrement] = useState(false);
  const [retour, setRetour] = useState<string | null>(null);

  const nomEnseignant = (id: string | undefined): string | undefined => {
    if (!id) return undefined;
    const enseignant = enseignants.items.find((element) => element.id === id);
    return enseignant ? nomComplet(enseignant) : undefined;
  };

  const classesFiltrees = useMemo(() => {
    return classes.items.filter((classe) =>
      correspondRecherche(
        recherche,
        classe.nom,
        classe.niveau,
        classe.anneeScolaire,
        classe.salle,
        nomEnseignant(classe.professeurPrincipalId),
      ),
    );
  }, [classes.items, recherche, enseignants.items]);

  const ouvrirCreation = () => {
    setClasseEnEdition(null);
    setFormulaire(FORMULAIRE_VIDE);
    setErreurFormulaire(null);
    setModaleOuverte(true);
  };

  const ouvrirEdition = (classe: Classe) => {
    setClasseEnEdition(classe);
    setFormulaire({
      nom: classe.nom,
      niveau: classe.niveau,
      anneeScolaire: classe.anneeScolaire,
      salle: classe.salle ?? '',
      professeurPrincipalId: classe.professeurPrincipalId ?? '',
    });
    setErreurFormulaire(null);
    setModaleOuverte(true);
  };

  const enregistrer = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setRetour(null);
    if (!formulaire.nom.trim() || !formulaire.anneeScolaire.trim()) {
      setErreurFormulaire('Le nom et l’année scolaire sont obligatoires.');
      return;
    }
    const donnees = {
      nom: formulaire.nom.trim(),
      niveau: formulaire.niveau.trim(),
      anneeScolaire: formulaire.anneeScolaire.trim(),
      salle: formulaire.salle.trim() || undefined,
      professeurPrincipalId: formulaire.professeurPrincipalId || undefined,
    };
    setEnregistrement(true);
    setErreurFormulaire(null);
    try {
      if (classeEnEdition) {
        await classes.modifier(classeEnEdition.id, donnees);
        setRetour(`La classe « ${donnees.nom} » a été mise à jour.`);
      } else {
        await classes.creer(donnees);
        setRetour(`La classe « ${donnees.nom} » a été créée.`);
      }
      setModaleOuverte(false);
    } catch (erreur) {
      setErreurFormulaire(messageErreur(erreur));
    } finally {
      setEnregistrement(false);
    }
  };

  const supprimer = async (classe: Classe) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer la classe « ${classe.nom} » ?`)
    ) {
      return;
    }
    setRetour(null);
    try {
      await classes.supprimer(classe.id);
      setRetour(`La classe « ${classe.nom} » a été supprimée.`);
    } catch (erreur) {
      setRetour(messageErreur(erreur));
    }
  };

  return (
    <section className="pile" aria-label="Classes">
      <PageEntete
        surtitre="Vie scolaire"
        titre="Classes"
        description="Consultez les classes, leur effectif et leur professeur principal."
        actions={
          estAdmin ? (
            <button type="button" className="bouton" onClick={ouvrirCreation}>
              <Icone nom="plus" taille={16} />
              Nouvelle classe
            </button>
          ) : undefined
        }
      />

      {!estAdmin ? (
        <Banniere type="info">
          Consultation seule : la création et la modification des classes relèvent de l’administration.
        </Banniere>
      ) : null}

      {retour ? (
        <Banniere type="succes">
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
          <label htmlFor="recherche-classes">Rechercher une classe</label>
          <input
            id="recherche-classes"
            type="search"
            placeholder="Nom, niveau, salle, professeur…"
            value={recherche}
            onChange={(evenement) => setRecherche(evenement.target.value)}
          />
        </div>
      </div>

      {classes.erreur || eleves.erreur ? (
        <ErreurRessource
          erreur={classes.erreur ?? eleves.erreur ?? ''}
          onReessayer={() => {
            void classes.rafraichir();
            void eleves.rafraichir();
          }}
        />
      ) : null}

      {classes.chargement && classes.items.length === 0 ? (
        <Chargement message="Chargement des classes…" />
      ) : classes.items.length === 0 ? (
        <EtatVide
          titre="Aucune classe enregistrée"
          description={
            estAdmin
              ? 'Créez une première classe pour y inscrire des élèves.'
              : 'L’administration n’a encore enregistré aucune classe.'
          }
          action={
            estAdmin ? (
              <button type="button" className="bouton" onClick={ouvrirCreation}>
                Nouvelle classe
              </button>
            ) : undefined
          }
        />
      ) : classesFiltrees.length === 0 ? (
        <EtatVide titre="Aucune classe ne correspond" description="Modifiez votre recherche pour retrouver une classe." />
      ) : (
        <>
          <p className="texte-secondaire" role="status">
            {pluriel(classesFiltrees.length, 'classe affichée', 'classes affichées')}
          </p>
          <div className="grille-cartes">
            {classesFiltrees.map((classe) => {
              const effectif = eleves.items.filter((eleve) => eleve.classeId === classe.id).length;
              const professeur = nomEnseignant(classe.professeurPrincipalId);
              return (
                <article className="carte" key={classe.id}>
                  <div className="carte-entete">
                    <div className="pile-serre">
                      <h2 className="carte-titre">{classe.nom}</h2>
                      <p className="carte-sous-titre">
                        {[classe.niveau, classe.anneeScolaire].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <span className="badge badge-accent">{pluriel(effectif, 'élève', 'élèves')}</span>
                  </div>
                  <dl className="detail-ligne">
                    <dt>Professeur principal</dt>
                    <dd>{professeur ?? 'Non désigné'}</dd>
                    <dt>Salle</dt>
                    <dd>{classe.salle || 'Non renseignée'}</dd>
                    <dt>Effectif</dt>
                    <dd>{effectif}</dd>
                  </dl>
                  <div className="actions-page">
                    <Link to={`/classes/${classe.id}`} className="bouton bouton-secondaire bouton-petit">
                      Voir la classe
                    </Link>
                    {estAdmin ? (
                      <>
                        <button
                          type="button"
                          className="bouton bouton-secondaire bouton-petit"
                          onClick={() => ouvrirEdition(classe)}
                        >
                          <Icone nom="crayon" taille={15} />
                          Modifier
                        </button>
                        <button
                          type="button"
                          className="bouton bouton-danger bouton-petit"
                          onClick={() => {
                            void supprimer(classe);
                          }}
                        >
                          <Icone nom="corbeille" taille={15} />
                          Supprimer
                        </button>
                      </>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {modaleOuverte ? (
        <Modale
          titre={classeEnEdition ? 'Modifier la classe' : 'Nouvelle classe'}
          sousTitre="Le nom et l’année scolaire sont obligatoires."
          onFermer={() => setModaleOuverte(false)}
        >
          <form className="formulaire" onSubmit={enregistrer} noValidate>
            {erreurFormulaire ? (
              <Banniere type="erreur">
                <span>{erreurFormulaire}</span>
              </Banniere>
            ) : null}
            <div className="grille-champs">
              <div className="champ">
                <label htmlFor="classe-nom">Nom de la classe</label>
                <input
                  id="classe-nom"
                  value={formulaire.nom}
                  onChange={(evenement) => setFormulaire({ ...formulaire, nom: evenement.target.value })}
                  placeholder="6e A"
                  aria-invalid={erreurFormulaire ? 'true' : undefined}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="classe-niveau">Niveau</label>
                <input
                  id="classe-niveau"
                  value={formulaire.niveau}
                  onChange={(evenement) => setFormulaire({ ...formulaire, niveau: evenement.target.value })}
                  placeholder="6e"
                />
              </div>
              <div className="champ">
                <label htmlFor="classe-annee">Année scolaire</label>
                <input
                  id="classe-annee"
                  value={formulaire.anneeScolaire}
                  onChange={(evenement) =>
                    setFormulaire({ ...formulaire, anneeScolaire: evenement.target.value })
                  }
                  placeholder="2026-2027"
                  aria-invalid={erreurFormulaire ? 'true' : undefined}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="classe-salle">Salle principale</label>
                <input
                  id="classe-salle"
                  value={formulaire.salle}
                  onChange={(evenement) => setFormulaire({ ...formulaire, salle: evenement.target.value })}
                  placeholder="Salle 12"
                />
              </div>
            </div>
            <div className="champ">
              <label htmlFor="classe-professeur">Professeur principal</label>
              <select
                id="classe-professeur"
                value={formulaire.professeurPrincipalId}
                onChange={(evenement) =>
                  setFormulaire({ ...formulaire, professeurPrincipalId: evenement.target.value })
                }
              >
                <option value="">Non désigné</option>
                {enseignants.items.map((enseignant) => (
                  <option key={enseignant.id} value={enseignant.id}>
                    {nomComplet(enseignant)}
                  </option>
                ))}
              </select>
            </div>
            <div className="actions-formulaire">
              <button type="button" className="bouton bouton-secondaire" onClick={() => setModaleOuverte(false)}>
                Annuler
              </button>
              <button type="submit" className="bouton" disabled={enregistrement}>
                {enregistrement ? 'Enregistrement…' : classeEnEdition ? 'Enregistrer les modifications' : 'Créer la classe'}
              </button>
            </div>
          </form>
        </Modale>
      ) : null}
    </section>
  );
}
