import { useState, type FormEvent } from 'react';
import { messageErreur } from '../api/client';
import type { Enseignant, Matiere } from '../api/types';
import {
  Badge,
  Banniere,
  Chargement,
  EtatVide,
  Onglets,
  PageEntete,
} from '../composants/Composants';
import { Icone } from '../composants/Icones';
import { Modale } from '../composants/Modale';
import { useRessource } from '../contexte/EcoleContexte';
import { nomComplet, pluriel } from '../logique/format';

interface FormulaireEnseignant {
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  motDePasse: string;
  matiereIds: string[];
}

interface FormulaireMatiere {
  nom: string;
  code: string;
}

export function EquipeEtMatieres() {
  const enseignants = useRessource('enseignants');
  const matieres = useRessource('matieres');
  const [onglet, setOnglet] = useState<'enseignants' | 'matieres'>('enseignants');
  const [retour, setRetour] = useState<string | null>(null);

  const [modaleEnseignant, setModaleEnseignant] = useState(false);
  const [enseignantEnEdition, setEnseignantEnEdition] = useState<Enseignant | null>(null);
  const [formulaireEnseignant, setFormulaireEnseignant] = useState<FormulaireEnseignant>({
    prenom: '',
    nom: '',
    email: '',
    telephone: '',
    motDePasse: '',
    matiereIds: [],
  });
  const [erreurEnseignant, setErreurEnseignant] = useState<string | null>(null);

  const [modaleMatiere, setModaleMatiere] = useState(false);
  const [matiereEnEdition, setMatiereEnEdition] = useState<Matiere | null>(null);
  const [formulaireMatiere, setFormulaireMatiere] = useState<FormulaireMatiere>({ nom: '', code: '' });
  const [erreurMatiere, setErreurMatiere] = useState<string | null>(null);
  const [enregistrement, setEnregistrement] = useState(false);

  const nomMatiere = (id: string) => matieres.items.find((matiere) => matiere.id === id)?.nom ?? id;

  const ouvrirEnseignant = (enseignant: Enseignant | null) => {
    setEnseignantEnEdition(enseignant);
    setFormulaireEnseignant(
      enseignant
        ? {
            prenom: enseignant.prenom,
            nom: enseignant.nom,
            email: enseignant.email,
            telephone: enseignant.telephone ?? '',
            motDePasse: '',
            matiereIds: enseignant.matiereIds,
          }
        : { prenom: '', nom: '', email: '', telephone: '', motDePasse: '', matiereIds: [] },
    );
    setErreurEnseignant(null);
    setModaleEnseignant(true);
  };

  const enregistrerEnseignant = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setRetour(null);
    if (!formulaireEnseignant.prenom.trim() || !formulaireEnseignant.nom.trim()) {
      setErreurEnseignant('Le prénom et le nom sont obligatoires.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formulaireEnseignant.email.trim())) {
      setErreurEnseignant('Saisissez une adresse e-mail valide pour le compte enseignant.');
      return;
    }
    if (!enseignantEnEdition && !formulaireEnseignant.motDePasse.trim()) {
      setErreurEnseignant('Le mot de passe initial est obligatoire pour créer un compte enseignant.');
      return;
    }
    const donnees = {
      prenom: formulaireEnseignant.prenom.trim(),
      nom: formulaireEnseignant.nom.trim(),
      email: formulaireEnseignant.email.trim(),
      telephone: formulaireEnseignant.telephone.trim() || undefined,
      motDePasse: formulaireEnseignant.motDePasse || undefined,
      matiereIds: formulaireEnseignant.matiereIds,
    };
    setEnregistrement(true);
    setErreurEnseignant(null);
    try {
      if (enseignantEnEdition) {
        await enseignants.modifier(enseignantEnEdition.id, donnees);
        setRetour(`Le compte de ${donnees.prenom} ${donnees.nom} a été mis à jour.`);
      } else {
        await enseignants.creer(donnees);
        setRetour(`Le compte enseignant de ${donnees.prenom} ${donnees.nom} a été créé.`);
      }
      setModaleEnseignant(false);
    } catch (erreur) {
      setErreurEnseignant(messageErreur(erreur));
    } finally {
      setEnregistrement(false);
    }
  };

  const supprimerEnseignant = async (enseignant: Enseignant) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer le compte de ${nomComplet(enseignant)} ?`)
    ) {
      return;
    }
    setRetour(null);
    try {
      await enseignants.supprimer(enseignant.id);
      setRetour(`Le compte de ${nomComplet(enseignant)} a été supprimé.`);
    } catch (erreur) {
      setRetour(messageErreur(erreur));
    }
  };

  const ouvrirMatiere = (matiere: Matiere | null) => {
    setMatiereEnEdition(matiere);
    setFormulaireMatiere(matiere ? { nom: matiere.nom, code: matiere.code ?? '' } : { nom: '', code: '' });
    setErreurMatiere(null);
    setModaleMatiere(true);
  };

  const enregistrerMatiere = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setRetour(null);
    if (!formulaireMatiere.nom.trim()) {
      setErreurMatiere('Le nom de la matière est obligatoire.');
      return;
    }
    const donnees = {
      nom: formulaireMatiere.nom.trim(),
      code: formulaireMatiere.code.trim() || undefined,
    };
    setEnregistrement(true);
    setErreurMatiere(null);
    try {
      if (matiereEnEdition) {
        await matieres.modifier(matiereEnEdition.id, donnees);
        setRetour(`La matière « ${donnees.nom} » a été mise à jour.`);
      } else {
        await matieres.creer(donnees);
        setRetour(`La matière « ${donnees.nom} » a été créée.`);
      }
      setModaleMatiere(false);
    } catch (erreur) {
      setErreurMatiere(messageErreur(erreur));
    } finally {
      setEnregistrement(false);
    }
  };

  const supprimerMatiere = async (matiere: Matiere) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer la matière « ${matiere.nom} » ?`)
    ) {
      return;
    }
    setRetour(null);
    try {
      await matieres.supprimer(matiere.id);
      setRetour(`La matière « ${matiere.nom} » a été supprimée.`);
    } catch (erreur) {
      setRetour(messageErreur(erreur));
    }
  };

  const basculerMatiere = (matiereId: string) => {
    setFormulaireEnseignant((actuel) => ({
      ...actuel,
      matiereIds: actuel.matiereIds.includes(matiereId)
        ? actuel.matiereIds.filter((id) => id !== matiereId)
        : [...actuel.matiereIds, matiereId],
    }));
  };

  return (
    <section className="pile" aria-label="Équipe et matières">
      <PageEntete
        surtitre="Administration"
        titre="Équipe et matières"
        description="Gérez les comptes enseignants, les matières et leurs affectations."
        actions={
          onglet === 'enseignants' ? (
            <button type="button" className="bouton" onClick={() => ouvrirEnseignant(null)}>
              <Icone nom="plus" taille={16} />
              Nouvel enseignant
            </button>
          ) : (
            <button type="button" className="bouton" onClick={() => ouvrirMatiere(null)}>
              <Icone nom="plus" taille={16} />
              Nouvelle matière
            </button>
          )
        }
      />

      <Banniere type="info">
        Les comptes créés ici identifient les enseignants dans l’espace web. Aucun mot de passe n’est affiché ni
        stocké par cette interface.
      </Banniere>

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

      <Onglets
        etiquette="Gestion de l’équipe et des matières"
        actif={onglet}
        onChange={(id) => setOnglet(id as 'enseignants' | 'matieres')}
        onglets={[
          { id: 'enseignants', libelle: 'Enseignants', compteur: enseignants.items.length },
          { id: 'matieres', libelle: 'Matières', compteur: matieres.items.length },
        ]}
      />

      {onglet === 'enseignants' ? (
        <div role="tabpanel" id="panneau-enseignants" aria-labelledby="onglet-enseignants" className="pile">
          {enseignants.erreur ? <Banniere type="erreur">{enseignants.erreur}</Banniere> : null}
          {enseignants.chargement && enseignants.items.length === 0 ? (
            <Chargement message="Chargement des enseignants…" />
          ) : enseignants.items.length === 0 ? (
            <EtatVide
              titre="Aucun enseignant enregistré"
              description="Créez un compte enseignant et affectez-lui ses matières."
              action={
                <button type="button" className="bouton" onClick={() => ouvrirEnseignant(null)}>
                  Nouvel enseignant
                </button>
              }
            />
          ) : (
            <>
              <p className="texte-secondaire" role="status">
                {pluriel(enseignants.items.length, 'enseignant', 'enseignants')}
              </p>
              <div className="grille-cartes">
                {enseignants.items.map((enseignant) => (
                  <article className="carte" key={enseignant.id}>
                    <div className="carte-entete">
                      <div className="pile-serre">
                        <h2 className="carte-titre">{nomComplet(enseignant)}</h2>
                        <p className="carte-sous-titre">{enseignant.email}</p>
                      </div>
                      {enseignant.telephone ? (
                        <span className="badge">{enseignant.telephone}</span>
                      ) : null}
                    </div>
                    <div className="puces-filtres">
                      {enseignant.matiereIds.length === 0 ? (
                        <span className="texte-secondaire">Aucune matière affectée</span>
                      ) : (
                        enseignant.matiereIds.map((matiereId) => (
                          <Badge key={matiereId} variante="accent">
                            {nomMatiere(matiereId)}
                          </Badge>
                        ))
                      )}
                    </div>
                    <div className="actions-page">
                      <button
                        type="button"
                        className="bouton bouton-secondaire bouton-petit"
                        onClick={() => ouvrirEnseignant(enseignant)}
                      >
                        <Icone nom="crayon" taille={15} />
                        Modifier
                      </button>
                      <button
                        type="button"
                        className="bouton bouton-danger bouton-petit"
                        onClick={() => {
                          void supprimerEnseignant(enseignant);
                        }}
                      >
                        <Icone nom="corbeille" taille={15} />
                        Supprimer
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        <div role="tabpanel" id="panneau-matieres" aria-labelledby="onglet-matieres" className="pile">
          {matieres.erreur ? <Banniere type="erreur">{matieres.erreur}</Banniere> : null}
          {matieres.chargement && matieres.items.length === 0 ? (
            <Chargement message="Chargement des matières…" />
          ) : matieres.items.length === 0 ? (
            <EtatVide
              titre="Aucune matière enregistrée"
              description="Créez les matières enseignées dans l’école."
              action={
                <button type="button" className="bouton" onClick={() => ouvrirMatiere(null)}>
                  Nouvelle matière
                </button>
              }
            />
          ) : (
            <div className="tableau-enveloppe">
              <table className="tableau">
                <caption>Matières enseignées</caption>
                <thead>
                  <tr>
                    <th scope="col">Matière</th>
                    <th scope="col">Code</th>
                    <th scope="col">Enseignants affectés</th>
                    <th scope="col" className="colonne-actions">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {matieres.items.map((matiere) => {
                    const nombre = enseignants.items.filter((enseignant) =>
                      enseignant.matiereIds.includes(matiere.id),
                    ).length;
                    return (
                      <tr key={matiere.id}>
                        <td className="cellule-principale">{matiere.nom}</td>
                        <td>{matiere.code || <span className="texte-secondaire">—</span>}</td>
                        <td>{pluriel(nombre, 'enseignant', 'enseignants')}</td>
                        <td className="colonne-actions">
                          <div className="rangee" style={{ justifyContent: 'flex-end' }}>
                            <button
                              type="button"
                              className="bouton bouton-secondaire bouton-petit"
                              onClick={() => ouvrirMatiere(matiere)}
                            >
                              <Icone nom="crayon" taille={15} />
                              Modifier
                            </button>
                            <button
                              type="button"
                              className="bouton bouton-danger bouton-petit"
                              onClick={() => {
                                void supprimerMatiere(matiere);
                              }}
                            >
                              <Icone nom="corbeille" taille={15} />
                              Supprimer
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {modaleEnseignant ? (
        <Modale
          titre={enseignantEnEdition ? 'Modifier l’enseignant' : 'Nouvel enseignant'}
          sousTitre="Le compte enseignant donne accès à l’espace pédagogique."
          onFermer={() => setModaleEnseignant(false)}
          large
        >
          <form className="formulaire" onSubmit={enregistrerEnseignant} noValidate>
            {erreurEnseignant ? (
              <Banniere type="erreur">
                <span>{erreurEnseignant}</span>
              </Banniere>
            ) : null}
            <div className="grille-champs">
              <div className="champ">
                <label htmlFor="ens-prenom">Prénom</label>
                <input
                  id="ens-prenom"
                  value={formulaireEnseignant.prenom}
                  onChange={(evenement) =>
                    setFormulaireEnseignant({ ...formulaireEnseignant, prenom: evenement.target.value })
                  }
                  aria-invalid={erreurEnseignant ? 'true' : undefined}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="ens-nom">Nom</label>
                <input
                  id="ens-nom"
                  value={formulaireEnseignant.nom}
                  onChange={(evenement) =>
                    setFormulaireEnseignant({ ...formulaireEnseignant, nom: evenement.target.value })
                  }
                  aria-invalid={erreurEnseignant ? 'true' : undefined}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="ens-email">Adresse e-mail</label>
                <input
                  id="ens-email"
                  type="email"
                  value={formulaireEnseignant.email}
                  onChange={(evenement) =>
                    setFormulaireEnseignant({ ...formulaireEnseignant, email: evenement.target.value })
                  }
                  aria-invalid={erreurEnseignant ? 'true' : undefined}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="ens-telephone">Téléphone</label>
                <input
                  id="ens-telephone"
                  type="tel"
                  value={formulaireEnseignant.telephone}
                  onChange={(evenement) =>
                    setFormulaireEnseignant({ ...formulaireEnseignant, telephone: evenement.target.value })
                  }
                />
              </div>
              <div className="champ">
                <label htmlFor="ens-mot-de-passe">
                  {enseignantEnEdition ? 'Nouveau mot de passe (facultatif)' : 'Mot de passe initial'}
                </label>
                <input
                  id="ens-mot-de-passe"
                  type="password"
                  autoComplete="new-password"
                  value={formulaireEnseignant.motDePasse}
                  onChange={(evenement) =>
                    setFormulaireEnseignant({ ...formulaireEnseignant, motDePasse: evenement.target.value })
                  }
                  aria-invalid={erreurEnseignant ? 'true' : undefined}
                  required={!enseignantEnEdition}
                />
                <span className="indication">
                  Jamais réaffiché ensuite ; en démonstration, il n’est pas conservé.
                </span>
              </div>
            </div>
            <fieldset className="champ" style={{ border: 0, padding: 0, margin: 0 }}>
              <legend className="etiquette">Matières enseignées</legend>
              <span className="indication">
                Le serveur associe une matière principale par enseignant ; la première cochée est retenue.
              </span>
              <div className="puces-filtres" style={{ marginTop: 6 }}>
                {matieres.items.length === 0 ? (
                  <span className="texte-secondaire">Créez d’abord des matières.</span>
                ) : (
                  matieres.items.map((matiere) => (
                    <label key={matiere.id} className="case">
                      <input
                        type="checkbox"
                        checked={formulaireEnseignant.matiereIds.includes(matiere.id)}
                        onChange={() => basculerMatiere(matiere.id)}
                      />
                      <span>{matiere.nom}</span>
                    </label>
                  ))
                )}
              </div>
            </fieldset>
            <div className="actions-formulaire">
              <button
                type="button"
                className="bouton bouton-secondaire"
                onClick={() => setModaleEnseignant(false)}
              >
                Annuler
              </button>
              <button type="submit" className="bouton" disabled={enregistrement}>
                {enregistrement
                  ? 'Enregistrement…'
                  : enseignantEnEdition
                    ? 'Enregistrer les modifications'
                    : 'Créer le compte enseignant'}
              </button>
            </div>
          </form>
        </Modale>
      ) : null}

      {modaleMatiere ? (
        <Modale
          titre={matiereEnEdition ? 'Modifier la matière' : 'Nouvelle matière'}
          onFermer={() => setModaleMatiere(false)}
        >
          <form className="formulaire" onSubmit={enregistrerMatiere} noValidate>
            {erreurMatiere ? (
              <Banniere type="erreur">
                <span>{erreurMatiere}</span>
              </Banniere>
            ) : null}
            <div className="grille-champs">
              <div className="champ">
                <label htmlFor="matiere-nom">Nom de la matière</label>
                <input
                  id="matiere-nom"
                  value={formulaireMatiere.nom}
                  onChange={(evenement) =>
                    setFormulaireMatiere({ ...formulaireMatiere, nom: evenement.target.value })
                  }
                  aria-invalid={erreurMatiere ? 'true' : undefined}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="matiere-code">Code court</label>
                <input
                  id="matiere-code"
                  value={formulaireMatiere.code}
                  onChange={(evenement) =>
                    setFormulaireMatiere({ ...formulaireMatiere, code: evenement.target.value })
                  }
                  placeholder="MATH"
                />
              </div>
            </div>
            <div className="actions-formulaire">
              <button
                type="button"
                className="bouton bouton-secondaire"
                onClick={() => setModaleMatiere(false)}
              >
                Annuler
              </button>
              <button type="submit" className="bouton" disabled={enregistrement}>
                {enregistrement
                  ? 'Enregistrement…'
                  : matiereEnEdition
                    ? 'Enregistrer les modifications'
                    : 'Créer la matière'}
              </button>
            </div>
          </form>
        </Modale>
      ) : null}
    </section>
  );
}
