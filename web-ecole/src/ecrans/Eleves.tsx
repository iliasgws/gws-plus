import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { messageErreur } from '../api/client';
import type { Eleve } from '../api/types';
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
import { correspondRecherche, initiales, pluriel } from '../logique/format';

interface FormulaireEleve {
  prenom: string;
  nom: string;
  classeId: string;
  dateNaissance: string;
  parentNom: string;
  parentEmail: string;
  eleveEmail: string;
  telephone: string;
}

const FORMULAIRE_VIDE: FormulaireEleve = {
  prenom: '',
  nom: '',
  classeId: '',
  dateNaissance: '',
  parentNom: '',
  parentEmail: '',
  eleveEmail: '',
  telephone: '',
};

export function Eleves() {
  const { estAdmin } = useSession();
  const eleves = useRessource('eleves');
  const classes = useRessource('classes');

  const [recherche, setRecherche] = useState('');
  const [filtreClasse, setFiltreClasse] = useState('');
  const [modaleOuverte, setModaleOuverte] = useState(false);
  const [eleveEnEdition, setEleveEnEdition] = useState<Eleve | null>(null);
  const [formulaire, setFormulaire] = useState<FormulaireEleve>(FORMULAIRE_VIDE);
  const [erreurFormulaire, setErreurFormulaire] = useState<string | null>(null);
  const [enregistrement, setEnregistrement] = useState(false);
  const [retour, setRetour] = useState<string | null>(null);

  const nomClasse = (id: string) => classes.items.find((classe) => classe.id === id)?.nom ?? '—';

  const elevesFiltres = useMemo(() => {
    return eleves.items
      .filter((eleve) => !filtreClasse || eleve.classeId === filtreClasse)
      .filter((eleve) =>
        correspondRecherche(
          recherche,
          eleve.prenom,
          eleve.nom,
          eleve.parentNom,
          eleve.parentEmail,
          eleve.eleveEmail,
          eleve.telephone,
          nomClasse(eleve.classeId),
        ),
      )
      .sort((a, b) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, 'fr'));
  }, [eleves.items, filtreClasse, recherche, classes.items]);

  const ouvrirCreation = () => {
    setEleveEnEdition(null);
    setFormulaire({ ...FORMULAIRE_VIDE, classeId: classes.items[0]?.id ?? '' });
    setErreurFormulaire(null);
    setModaleOuverte(true);
  };

  const ouvrirEdition = (eleve: Eleve) => {
    setEleveEnEdition(eleve);
    setFormulaire({
      prenom: eleve.prenom,
      nom: eleve.nom,
      classeId: eleve.classeId,
      dateNaissance: eleve.dateNaissance ?? '',
      parentNom: eleve.parentNom ?? '',
      parentEmail: eleve.parentEmail ?? '',
      eleveEmail: eleve.eleveEmail ?? '',
      telephone: eleve.telephone ?? '',
    });
    setErreurFormulaire(null);
    setModaleOuverte(true);
  };

  const validerEmail = (valeur: string) => !valeur.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valeur.trim());

  const enregistrer = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setRetour(null);
    if (!formulaire.prenom.trim() || !formulaire.nom.trim() || !formulaire.classeId) {
      setErreurFormulaire('Le prénom, le nom et la classe sont obligatoires.');
      return;
    }
    if (!validerEmail(formulaire.parentEmail) || !validerEmail(formulaire.eleveEmail)) {
      setErreurFormulaire('Les adresses e-mail des comptes doivent être valides.');
      return;
    }
    const donnees = {
      prenom: formulaire.prenom.trim(),
      nom: formulaire.nom.trim(),
      classeId: formulaire.classeId,
      dateNaissance: formulaire.dateNaissance || undefined,
      parentNom: formulaire.parentNom.trim() || undefined,
      parentEmail: formulaire.parentEmail.trim() || undefined,
      eleveEmail: formulaire.eleveEmail.trim() || undefined,
      telephone: formulaire.telephone.trim() || undefined,
    };
    setEnregistrement(true);
    setErreurFormulaire(null);
    try {
      if (eleveEnEdition) {
        await eleves.modifier(eleveEnEdition.id, donnees);
        setRetour(`La fiche de ${donnees.prenom} ${donnees.nom} a été mise à jour.`);
      } else {
        await eleves.creer(donnees);
        setRetour(`L’élève ${donnees.prenom} ${donnees.nom} a été inscrit.`);
      }
      setModaleOuverte(false);
    } catch (erreur) {
      setErreurFormulaire(messageErreur(erreur));
    } finally {
      setEnregistrement(false);
    }
  };

  const supprimer = async (eleve: Eleve) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer la fiche de ${eleve.prenom} ${eleve.nom} ?`)
    ) {
      return;
    }
    setRetour(null);
    try {
      await eleves.supprimer(eleve.id);
      setRetour(`La fiche de ${eleve.prenom} ${eleve.nom} a été supprimée.`);
    } catch (erreur) {
      setRetour(messageErreur(erreur));
    }
  };

  return (
    <section className="pile" aria-label="Élèves">
      <PageEntete
        surtitre="Vie scolaire"
        titre="Élèves"
        description="Recherchez un élève, consultez sa classe et ses comptes parent ou élève."
        actions={
          estAdmin ? (
            <button type="button" className="bouton" onClick={ouvrirCreation}>
              <Icone nom="plus" taille={16} />
              Nouvel élève
            </button>
          ) : undefined
        }
      />

      {!estAdmin ? (
        <Banniere type="info">
          Consultation seule : l’inscription des élèves et la gestion des comptes relèvent de l’administration.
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
          <label htmlFor="recherche-eleves">Rechercher un élève</label>
          <input
            id="recherche-eleves"
            type="search"
            placeholder="Nom, prénom, classe, e-mail du parent…"
            value={recherche}
            onChange={(evenement) => setRecherche(evenement.target.value)}
          />
        </div>
        <div className="champ">
          <label htmlFor="filtre-classe-eleves">Classe</label>
          <select
            id="filtre-classe-eleves"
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
      </div>

      {eleves.erreur || classes.erreur ? (
        <ErreurRessource
          erreur={eleves.erreur ?? classes.erreur ?? ''}
          onReessayer={() => {
            void eleves.rafraichir();
            void classes.rafraichir();
          }}
        />
      ) : null}

      {eleves.chargement && eleves.items.length === 0 ? (
        <Chargement message="Chargement des élèves…" />
      ) : eleves.items.length === 0 ? (
        <EtatVide
          titre="Aucun élève inscrit"
          description={
            estAdmin
              ? 'Inscrivez un premier élève et rattachez ses comptes parent et élève.'
              : 'L’administration n’a encore inscrit aucun élève.'
          }
          action={
            estAdmin ? (
              <button type="button" className="bouton" onClick={ouvrirCreation}>
                Inscrire un élève
              </button>
            ) : undefined
          }
        />
      ) : elevesFiltres.length === 0 ? (
        <EtatVide
          titre="Aucun élève ne correspond"
          description="Modifiez la recherche ou le filtre de classe."
        />
      ) : (
        <>
          <p className="texte-secondaire" role="status">
            {pluriel(elevesFiltres.length, 'élève affiché', 'élèves affichés')}
          </p>
          <div className="tableau-enveloppe">
            <table className="tableau">
              <caption>Liste des élèves inscrits</caption>
              <thead>
                <tr>
                  <th scope="col">Élève</th>
                  <th scope="col">Classe</th>
                  <th scope="col">Compte parent</th>
                  <th scope="col">Compte élève</th>
                  <th scope="col" className="colonne-actions">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {elevesFiltres.map((eleve) => (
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
                      <Link to={`/classes/${eleve.classeId}`}>{nomClasse(eleve.classeId)}</Link>
                    </td>
                    <td>{eleve.parentEmail || <span className="texte-secondaire">Non configuré</span>}</td>
                    <td>{eleve.eleveEmail || <span className="texte-secondaire">Non configuré</span>}</td>
                    <td className="colonne-actions">
                      <div className="rangee" style={{ justifyContent: 'flex-end' }}>
                        <Link
                          to={`/eleves/${eleve.id}`}
                          className="bouton bouton-secondaire bouton-petit"
                        >
                          Fiche
                        </Link>
                        {estAdmin ? (
                          <>
                            <button
                              type="button"
                              className="bouton bouton-secondaire bouton-petit"
                              onClick={() => ouvrirEdition(eleve)}
                              aria-label={`Modifier ${eleve.prenom} ${eleve.nom}`}
                            >
                              <Icone nom="crayon" taille={15} />
                              Modifier
                            </button>
                            <button
                              type="button"
                              className="bouton bouton-danger bouton-petit"
                              onClick={() => {
                                void supprimer(eleve);
                              }}
                              aria-label={`Supprimer ${eleve.prenom} ${eleve.nom}`}
                            >
                              <Icone nom="corbeille" taille={15} />
                              Supprimer
                            </button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {modaleOuverte ? (
        <Modale
          titre={eleveEnEdition ? 'Modifier l’élève' : 'Nouvel élève'}
          sousTitre="Les comptes parent et élève sont les adresses de connexion à l’application."
          onFermer={() => setModaleOuverte(false)}
          large
        >
          <form className="formulaire" onSubmit={enregistrer} noValidate>
            {erreurFormulaire ? (
              <Banniere type="erreur">
                <span>{erreurFormulaire}</span>
              </Banniere>
            ) : null}
            <div className="grille-champs">
              <div className="champ">
                <label htmlFor="eleve-prenom">Prénom</label>
                <input
                  id="eleve-prenom"
                  value={formulaire.prenom}
                  onChange={(evenement) => setFormulaire({ ...formulaire, prenom: evenement.target.value })}
                  aria-invalid={erreurFormulaire ? 'true' : undefined}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="eleve-nom">Nom</label>
                <input
                  id="eleve-nom"
                  value={formulaire.nom}
                  onChange={(evenement) => setFormulaire({ ...formulaire, nom: evenement.target.value })}
                  aria-invalid={erreurFormulaire ? 'true' : undefined}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="eleve-classe">Classe</label>
                <select
                  id="eleve-classe"
                  value={formulaire.classeId}
                  onChange={(evenement) => setFormulaire({ ...formulaire, classeId: evenement.target.value })}
                  aria-invalid={erreurFormulaire ? 'true' : undefined}
                  required
                >
                  <option value="">Choisir une classe</option>
                  {classes.items.map((classe) => (
                    <option key={classe.id} value={classe.id}>
                      {classe.nom}
                    </option>
                  ))}
                </select>
              </div>
              <div className="champ">
                <label htmlFor="eleve-naissance">Date de naissance</label>
                <input
                  id="eleve-naissance"
                  type="date"
                  value={formulaire.dateNaissance}
                  onChange={(evenement) =>
                    setFormulaire({ ...formulaire, dateNaissance: evenement.target.value })
                  }
                />
              </div>
              <div className="champ">
                <label htmlFor="eleve-parent-nom">Nom du responsable légal</label>
                <input
                  id="eleve-parent-nom"
                  value={formulaire.parentNom}
                  onChange={(evenement) => setFormulaire({ ...formulaire, parentNom: evenement.target.value })}
                  placeholder="Prénom et nom"
                />
              </div>
              <div className="champ">
                <label htmlFor="eleve-parent-email">Compte parent (e-mail)</label>
                <input
                  id="eleve-parent-email"
                  type="email"
                  value={formulaire.parentEmail}
                  onChange={(evenement) =>
                    setFormulaire({ ...formulaire, parentEmail: evenement.target.value })
                  }
                  placeholder="parent@exemple.example"
                  aria-invalid={erreurFormulaire ? 'true' : undefined}
                />
              </div>
              <div className="champ">
                <label htmlFor="eleve-email">Compte élève (identifiant ou e-mail)</label>
                <input
                  id="eleve-email"
                  type="email"
                  value={formulaire.eleveEmail}
                  onChange={(evenement) => setFormulaire({ ...formulaire, eleveEmail: evenement.target.value })}
                  placeholder="eleve@exemple.example ou 06…"
                  aria-invalid={erreurFormulaire ? 'true' : undefined}
                />
              </div>
              <div className="champ">
                <label htmlFor="eleve-telephone">Téléphone du responsable</label>
                <input
                  id="eleve-telephone"
                  type="tel"
                  value={formulaire.telephone}
                  onChange={(evenement) => setFormulaire({ ...formulaire, telephone: evenement.target.value })}
                  placeholder="0600000000"
                />
              </div>
            </div>
            <div className="actions-formulaire">
              <button type="button" className="bouton bouton-secondaire" onClick={() => setModaleOuverte(false)}>
                Annuler
              </button>
              <button type="submit" className="bouton" disabled={enregistrement}>
                {enregistrement ? 'Enregistrement…' : eleveEnEdition ? 'Enregistrer les modifications' : 'Inscrire l’élève'}
              </button>
            </div>
          </form>
        </Modale>
      ) : null}
    </section>
  );
}
