import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { messageErreur } from '../api/client';
import { formatTaille, pieceJointeDepuisFichier } from '../api/fichiers';
import type { Actualite, Commentaire, PieceJointe, StatutCommentaire, StatutPublication } from '../api/types';
import {
  Badge,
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
import { correspondRecherche, formatDateFr, nomComplet, pluriel } from '../logique/format';
import {
  LIBELLES_COMMENTAIRE,
  LIBELLES_PUBLICATION,
  VARIANTES_COMMENTAIRE,
  VARIANTES_PUBLICATION,
} from '../logique/libelles';

interface PropsFormulaire {
  actualite: Actualite | null;
  onFermer: () => void;
  onEnregistre: (message: string) => void;
}

function FormulaireActualiteModal({ actualite, onFermer, onEnregistre }: PropsFormulaire) {
  const { session, modeDemo } = useSession();
  const actualites = useRessource('actualites');
  const [titre, setTitre] = useState(actualite?.titre ?? '');
  const [contenu, setContenu] = useState(actualite?.contenu ?? '');
  const [statut, setStatut] = useState<StatutPublication>(actualite?.statut ?? 'brouillon');
  const [epingle, setEpingle] = useState(actualite?.epingle ?? false);
  const [images, setImages] = useState<PieceJointe[]>(actualite?.images ?? []);
  const [piecesJointes, setPiecesJointes] = useState<PieceJointe[]>(actualite?.piecesJointes ?? []);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enregistrement, setEnregistrement] = useState(false);
  const [ajoutEnCours, setAjoutEnCours] = useState(false);

  const ajouterImages = async (fichiers: FileList | null) => {
    if (!fichiers || fichiers.length === 0) return;
    setErreur(null);
    setAjoutEnCours(true);
    try {
      const converties = await Promise.all(
        Array.from(fichiers).map((fichier) =>
          pieceJointeDepuisFichier(fichier, { conservationFichier: !modeDemo }),
        ),
      );
      setImages((actuelles) => [...actuelles, ...converties]);
    } catch {
      setErreur('Impossible de lire une image sélectionnée. Réessayez.');
    } finally {
      setAjoutEnCours(false);
    }
  };

  const ajouterPieces = async (fichiers: FileList | null) => {
    if (!fichiers || fichiers.length === 0) return;
    setErreur(null);
    setAjoutEnCours(true);
    try {
      const converties = await Promise.all(
        Array.from(fichiers).map((fichier) =>
          pieceJointeDepuisFichier(fichier, { conservationFichier: !modeDemo }),
        ),
      );
      setPiecesJointes((actuelles) => [...actuelles, ...converties]);
    } catch {
      setErreur('Impossible de lire une pièce jointe. Réessayez.');
    } finally {
      setAjoutEnCours(false);
    }
  };

  const enregistrer = async (evenement: FormEvent) => {
    evenement.preventDefault();
    if (!titre.trim()) {
      setErreur('Le titre de l’actualité est obligatoire.');
      return;
    }
    if (!contenu.trim()) {
      setErreur('Le texte de l’actualité est obligatoire.');
      return;
    }
    const donnees = {
      titre: titre.trim(),
      contenu: contenu.trim(),
      statut,
      epingle,
      images,
      piecesJointes,
      commentaires: actualite?.commentaires ?? [],
      auteurNom: actualite?.auteurNom ?? (session ? nomComplet(session.utilisateur) : 'Équipe pédagogique'),
      date: actualite?.date ?? new Date().toISOString().slice(0, 10),
    };
    setEnregistrement(true);
    setErreur(null);
    try {
      if (actualite) {
        await actualites.modifier(actualite.id, donnees);
        onEnregistre(`L’actualité « ${donnees.titre} » a été mise à jour.`);
      } else {
        await actualites.creer(donnees);
        onEnregistre(
          statut === 'publie'
            ? `L’actualité « ${donnees.titre} » a été créée et publiée.`
            : `L’actualité « ${donnees.titre} » a été enregistrée en brouillon.`,
        );
      }
    } catch (erreurEnvoi) {
      setErreur(messageErreur(erreurEnvoi));
    } finally {
      setEnregistrement(false);
    }
  };

  return (
    <Modale
      titre={actualite ? 'Modifier l’actualité' : 'Nouvelle actualité'}
      sousTitre="Rédigez l’information, ajoutez images et pièces jointes, puis publiez ou épinglez-la."
      onFermer={onFermer}
      large
    >
      <form className="formulaire" onSubmit={enregistrer} noValidate>
        {erreur ? (
          <Banniere type="erreur">
            <span>{erreur}</span>
          </Banniere>
        ) : null}
        <div className="champ">
          <label htmlFor="actualite-titre">Titre</label>
          <input
            id="actualite-titre"
            value={titre}
            onChange={(evenement) => setTitre(evenement.target.value)}
            placeholder="Rentrée du deuxième trimestre"
            aria-invalid={erreur ? 'true' : undefined}
            required
          />
        </div>
        <div className="champ">
          <label htmlFor="actualite-contenu">Texte de l’actualité</label>
          <textarea
            id="actualite-contenu"
            value={contenu}
            onChange={(evenement) => setContenu(evenement.target.value)}
            placeholder="Écrivez le message destiné aux familles."
            style={{ minHeight: 150 }}
            aria-invalid={erreur ? 'true' : undefined}
            required
          />
        </div>
        <div className="grille-champs">
          <div className="champ">
            <label htmlFor="actualite-statut">État</label>
            <select
              id="actualite-statut"
              value={statut}
              onChange={(evenement) => setStatut(evenement.target.value as StatutPublication)}
            >
              <option value="brouillon">Brouillon</option>
              <option value="publie">Publié</option>
            </select>
          </div>
          <div className="champ" style={{ justifyContent: 'flex-end' }}>
            <label className="case">
              <input
                type="checkbox"
                checked={epingle}
                onChange={(evenement) => setEpingle(evenement.target.checked)}
              />
              <span>Épingler cette actualité en tête du registre</span>
            </label>
          </div>
        </div>

        <div className="champ">
          <label htmlFor="actualite-images">Images</label>
          <input
            id="actualite-images"
            className="champ-fichier"
            type="file"
            accept="image/*"
            multiple
            disabled={ajoutEnCours}
            onChange={(evenement) => {
              void ajouterImages(evenement.target.files);
              evenement.target.value = '';
            }}
          />
          {images.length > 0 ? (
            <ul className="liste-simple">
              {images.map((image, index) => (
                <li key={`${image.nom}-${index}`}>
                  <div className="rangee">
                    {image.url ? (
                      <img
                        src={image.url}
                        alt=""
                        style={{ width: 64, height: 40, objectFit: 'cover', borderRadius: 10 }}
                      />
                    ) : null}
                    <div className="ligne-principale">
                      <strong>{image.nom}</strong>
                      <span className="texte-secondaire">{formatTaille(image.taille) || 'Image'}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="bouton bouton-discret bouton-petit"
                    onClick={() => setImages((actuelles) => actuelles.filter((_, position) => position !== index))}
                    aria-label={`Retirer l’image ${image.nom}`}
                  >
                    <Icone nom="fermer" taille={14} />
                    Retirer
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <span className="indication">Aucune image ajoutée.</span>
          )}
        </div>

        <div className="champ">
          <label htmlFor="actualite-pieces">Pièces jointes</label>
          <input
            id="actualite-pieces"
            className="champ-fichier"
            type="file"
            multiple
            disabled={ajoutEnCours}
            onChange={(evenement) => {
              void ajouterPieces(evenement.target.files);
              evenement.target.value = '';
            }}
          />
          {piecesJointes.length > 0 ? (
            <ul className="liste-simple">
              {piecesJointes.map((piece, index) => (
                <li key={`${piece.nom}-${index}`}>
                  <div className="ligne-principale">
                    <strong>{piece.nom}</strong>
                    <span className="texte-secondaire">{formatTaille(piece.taille) || 'Fichier'}</span>
                  </div>
                  <button
                    type="button"
                    className="bouton bouton-discret bouton-petit"
                    onClick={() =>
                      setPiecesJointes((actuelles) => actuelles.filter((_, position) => position !== index))
                    }
                    aria-label={`Retirer la pièce jointe ${piece.nom}`}
                  >
                    <Icone nom="fermer" taille={14} />
                    Retirer
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <span className="indication">Aucune pièce jointe.</span>
          )}
        </div>

        <div className="actions-formulaire">
          <button type="button" className="bouton bouton-secondaire" onClick={onFermer}>
            Annuler
          </button>
          <button type="submit" className="bouton" disabled={enregistrement || ajoutEnCours}>
            {enregistrement
              ? 'Enregistrement…'
              : actualite
                ? 'Enregistrer les modifications'
                : statut === 'publie'
                  ? 'Créer et publier'
                  : 'Enregistrer le brouillon'}
          </button>
        </div>
      </form>
    </Modale>
  );
}

interface PropsModeration {
  actualiteId: string;
  onFermer: () => void;
  onMessage: (message: string, erreur?: boolean) => void;
}

function ModerationCommentaires({ actualiteId, onFermer, onMessage }: PropsModeration) {
  const { api } = useSession();
  const actualites = useRessource('actualites');
  const [detail, setDetail] = useState<Actualite | null>(
    () => actualites.items.find((element) => element.id === actualiteId) ?? null,
  );
  const [chargement, setChargement] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  useEffect(() => {
    let annule = false;
    setChargement(true);
    api
      .obtenir<Actualite>('actualites', actualiteId)
      .then((actualise) => {
        if (!annule) setDetail(actualise);
      })
      .catch((erreurEnvoi) => {
        if (!annule) setErreur(messageErreur(erreurEnvoi));
      })
      .finally(() => {
        if (!annule) setChargement(false);
      });
    return () => {
      annule = true;
    };
  }, [actualiteId, api]);

  const changerStatut = async (commentaire: Commentaire, statut: StatutCommentaire) => {
    setErreur(null);
    setActionId(commentaire.id);
    try {
      const actualise = await api.modererCommentaire(
        actualiteId,
        commentaire.id,
        statut === 'approuve',
      );
      setDetail(actualise);
      await actualites.rafraichir();
      onMessage(`Le commentaire de ${commentaire.auteur} est maintenant « ${LIBELLES_COMMENTAIRE[statut]} ».`);
    } catch (erreurEnvoi) {
      setErreur(messageErreur(erreurEnvoi));
    } finally {
      setActionId(null);
    }
  };

  const supprimer = async (commentaire: Commentaire) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer définitivement le commentaire de ${commentaire.auteur} ?`)
    ) {
      return;
    }
    setErreur(null);
    setActionId(commentaire.id);
    try {
      const actualise = await api.supprimerCommentaire(actualiteId, commentaire.id);
      setDetail(actualise);
      await actualites.rafraichir();
      onMessage(`Le commentaire de ${commentaire.auteur} a été supprimé.`);
    } catch (erreurEnvoi) {
      setErreur(messageErreur(erreurEnvoi));
    } finally {
      setActionId(null);
    }
  };

  const commentaires = detail?.commentaires ?? [];
  const tries = [...commentaires].sort((a, b) => {
    const priorite = (statut: StatutCommentaire) => (statut === 'en_attente' ? 0 : statut === 'approuve' ? 1 : 2);
    return priorite(a.statut) - priorite(b.statut) || b.date.localeCompare(a.date);
  });

  return (
    <Modale
      titre="Modérer les commentaires"
      sousTitre={detail?.titre ?? 'Chargement de l’actualité…'}
      onFermer={onFermer}
      large
    >
      {erreur ? (
        <Banniere type="erreur">
          <span>{erreur}</span>
        </Banniere>
      ) : null}
      {chargement && !detail ? (
        <Chargement lignes={3} message="Chargement des commentaires…" />
      ) : tries.length === 0 ? (
        <EtatVide
          titre="Aucun commentaire"
          description="Les commentaires des familles apparaîtront ici pour validation."
        />
      ) : (
        <div className="pile">
          {tries.map((commentaire) => (
            <article className={`commentaire${commentaire.statut === 'rejete' ? ' commentaire-rejete' : ''}`} key={commentaire.id}>
              <div className="rangee rangee-espacee">
                <div className="ligne-principale">
                  <strong>{commentaire.auteur}</strong>
                  <span className="texte-secondaire">{formatDateFr(commentaire.date)}</span>
                </div>
                <Badge variante={VARIANTES_COMMENTAIRE[commentaire.statut]}>
                  {LIBELLES_COMMENTAIRE[commentaire.statut]}
                </Badge>
              </div>
              <p style={{ whiteSpace: 'pre-wrap' }}>{commentaire.texte}</p>
              <div className="actions-page">
                {commentaire.statut !== 'approuve' ? (
                  <button
                    type="button"
                    className="bouton bouton-accent bouton-petit"
                    disabled={actionId === commentaire.id}
                    onClick={() => {
                      void changerStatut(commentaire, 'approuve');
                    }}
                  >
                    <Icone nom="check" taille={14} />
                    Approuver
                  </button>
                ) : null}
                {commentaire.statut !== 'rejete' ? (
                  <button
                    type="button"
                    className="bouton bouton-secondaire bouton-petit"
                    disabled={actionId === commentaire.id}
                    onClick={() => {
                      void changerStatut(commentaire, 'rejete');
                    }}
                  >
                    Rejeter
                  </button>
                ) : null}
                <button
                  type="button"
                  className="bouton bouton-danger bouton-petit"
                  disabled={actionId === commentaire.id}
                  onClick={() => {
                    void supprimer(commentaire);
                  }}
                >
                  <Icone nom="corbeille" taille={14} />
                  Supprimer
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </Modale>
  );
}

export function Actualites() {
  const actualites = useRessource('actualites');
  const [recherche, setRecherche] = useState('');
  const [filtreStatut, setFiltreStatut] = useState<'' | 'brouillon' | 'publie'>('');
  const [modaleForm, setModaleForm] = useState(false);
  const [actualiteEnEdition, setActualiteEnEdition] = useState<Actualite | null>(null);
  const [actualiteModereeId, setActualiteModereeId] = useState<string | null>(null);
  const [retour, setRetour] = useState<{ message: string; erreur: boolean } | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  const actualitesFiltrees = useMemo(() => {
    return actualites.items
      .filter((actualite) => !filtreStatut || actualite.statut === filtreStatut)
      .filter((actualite) => correspondRecherche(recherche, actualite.titre, actualite.contenu, actualite.auteurNom))
      .sort(
        (a, b) =>
          Number(b.epingle) - Number(a.epingle) || (b.date ?? '').localeCompare(a.date ?? ''),
      );
  }, [actualites.items, filtreStatut, recherche]);


  const basculerEpingle = async (actualite: Actualite) => {
    setRetour(null);
    setActionId(actualite.id);
    try {
      const epingle = !actualite.epingle;
      await actualites.modifier(actualite.id, { epingle });
      setRetour({
        message: epingle
          ? `L’actualité « ${actualite.titre} » est maintenant épinglée.`
          : `L’actualité « ${actualite.titre} » n’est plus épinglée.`,
        erreur: false,
      });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    } finally {
      setActionId(null);
    }
  };

  const basculerPublication = async (actualite: Actualite) => {
    setRetour(null);
    setActionId(actualite.id);
    try {
      const statut: StatutPublication = actualite.statut === 'publie' ? 'brouillon' : 'publie';
      await actualites.modifier(actualite.id, { statut });
      setRetour({
        message:
          statut === 'publie'
            ? `L’actualité « ${actualite.titre} » est publiée.`
            : `L’actualité « ${actualite.titre} » est repassée en brouillon.`,
        erreur: false,
      });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    } finally {
      setActionId(null);
    }
  };

  const supprimer = async (actualite: Actualite) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer l’actualité « ${actualite.titre} » et ses commentaires ?`)
    ) {
      return;
    }
    setRetour(null);
    try {
      await actualites.supprimer(actualite.id);
      setRetour({ message: `L’actualité « ${actualite.titre} » a été supprimée.`, erreur: false });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    }
  };

  return (
    <section className="pile" aria-label="Actualités">
      <PageEntete
        surtitre="Communication"
        titre="Actualités"
        description="Rédigez les informations de l’école, épinglez les annonces importantes et modérez les commentaires."
        actions={
          <button
            type="button"
            className="bouton"
            onClick={() => {
              setActualiteEnEdition(null);
              setModaleForm(true);
            }}
          >
            <Icone nom="plus" taille={16} />
            Nouvelle actualité
          </button>
        }
      />

      {retour ? (
        <Banniere type={retour.erreur ? 'erreur' : 'succes'}>
          <div className="rangee rangee-espacee">
            <span>{retour.message}</span>
            <button type="button" className="lien-bouton" onClick={() => setRetour(null)}>
              Fermer
            </button>
          </div>
        </Banniere>
      ) : null}

      <div className="filtres-rangee">
        <div className="champ">
          <label htmlFor="recherche-actualites">Rechercher une actualité</label>
          <input
            id="recherche-actualites"
            type="search"
            placeholder="Titre, contenu, auteur…"
            value={recherche}
            onChange={(evenement) => setRecherche(evenement.target.value)}
          />
        </div>
        <div className="champ">
          <label htmlFor="filtre-statut-actualites">État</label>
          <select
            id="filtre-statut-actualites"
            value={filtreStatut}
            onChange={(evenement) => setFiltreStatut(evenement.target.value as '' | 'brouillon' | 'publie')}
          >
            <option value="">Tous les états</option>
            <option value="publie">Publiées</option>
            <option value="brouillon">Brouillons</option>
          </select>
        </div>
      </div>

      {actualites.erreur ? (
        <ErreurRessource erreur={actualites.erreur} onReessayer={() => void actualites.rafraichir()} />
      ) : null}

      {actualites.chargement && actualites.items.length === 0 ? (
        <Chargement lignes={4} message="Chargement des actualités…" />
      ) : actualites.items.length === 0 ? (
        <EtatVide
          titre="Aucune actualité pour le moment"
          description="Rédigez la première actualité destinée aux familles."
          action={
            <button
              type="button"
              className="bouton"
              onClick={() => {
                setActualiteEnEdition(null);
                setModaleForm(true);
              }}
            >
              Rédiger une actualité
            </button>
          }
        />
      ) : actualitesFiltrees.length === 0 ? (
        <EtatVide titre="Aucune actualité ne correspond" description="Modifiez la recherche ou le filtre d’état." />
      ) : (
        <>
          <p className="texte-secondaire" role="status">
            {pluriel(actualitesFiltrees.length, 'actualité affichée', 'actualités affichées')}
          </p>
          <div className="grille-2">
            {actualitesFiltrees.map((actualite) => {
              const commentairesEnAttente = actualite.commentaires.filter(
                (commentaire) => commentaire.statut === 'en_attente',
              ).length;
              return (
                <article className="carte" key={actualite.id}>
                  {actualite.images[0]?.url ? (
                    <img
                      className="image-actualite"
                      src={actualite.images[0].url}
                      alt={`Illustration de l’actualité « ${actualite.titre} »`}
                    />
                  ) : null}
                  <div className="carte-entete">
                    <div className="pile-serre">
                      <h2 className="carte-titre">{actualite.titre}</h2>
                      <p className="carte-sous-titre">
                        {formatDateFr(actualite.date)}
                        {actualite.auteurNom ? ` · ${actualite.auteurNom}` : ''}
                      </p>
                    </div>
                    <div className="rangee">
                      {actualite.epingle ? (
                        <Badge variante="attente">
                          <Icone nom="epingle" taille={13} />
                          Épinglée
                        </Badge>
                      ) : null}
                      <Badge variante={VARIANTES_PUBLICATION[actualite.statut]}>
                        {LIBELLES_PUBLICATION[actualite.statut]}
                      </Badge>
                    </div>
                  </div>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{actualite.contenu}</p>
                  {actualite.images.length > 1 ? (
                    <p className="texte-secondaire">
                      {pluriel(actualite.images.length, 'image', 'images')} au total.
                    </p>
                  ) : null}
                  {actualite.piecesJointes.length > 0 ? (
                    <div className="rangee">
                      {actualite.piecesJointes.map((piece, index) => (
                        <span className="piece-jointe" key={`${piece.nom}-${index}`}>
                          <Icone nom="piece" taille={13} />
                          {piece.nom}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <div className="rangee rangee-espacee">
                    <span className="texte-secondaire">
                      {pluriel(actualite.commentaires.length, 'commentaire', 'commentaires')}
                      {commentairesEnAttente > 0
                        ? ` · ${commentairesEnAttente} en attente`
                        : ''}
                    </span>
                    <button
                      type="button"
                      className="bouton bouton-secondaire bouton-petit"
                      onClick={() => setActualiteModereeId(actualite.id)}
                    >
                      Modérer les commentaires
                    </button>
                  </div>
                  <div className="actions-page">
                    <button
                      type="button"
                      className="bouton bouton-secondaire bouton-petit"
                      disabled={actionId === actualite.id}
                      onClick={() => {
                        void basculerEpingle(actualite);
                      }}
                    >
                      <Icone nom="epingle" taille={14} />
                      {actualite.epingle ? 'Désépingler' : 'Épingler'}
                    </button>
                    <button
                      type="button"
                      className="bouton bouton-accent bouton-petit"
                      disabled={actionId === actualite.id}
                      onClick={() => {
                        void basculerPublication(actualite);
                      }}
                    >
                      {actualite.statut === 'publie' ? 'Dépublier' : 'Publier'}
                    </button>
                    <button
                      type="button"
                      className="bouton bouton-secondaire bouton-petit"
                      onClick={() => {
                        setActualiteEnEdition(actualite);
                        setModaleForm(true);
                      }}
                    >
                      <Icone nom="crayon" taille={14} />
                      Modifier
                    </button>
                    <button
                      type="button"
                      className="bouton bouton-danger bouton-petit"
                      onClick={() => {
                        void supprimer(actualite);
                      }}
                    >
                      <Icone nom="corbeille" taille={14} />
                      Supprimer
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {modaleForm ? (
        <FormulaireActualiteModal
          actualite={actualiteEnEdition}
          onFermer={() => setModaleForm(false)}
          onEnregistre={(message) => {
            setModaleForm(false);
            setRetour({ message, erreur: false });
          }}
        />
      ) : null}

      {actualiteModereeId ? (
        <ModerationCommentaires
          actualiteId={actualiteModereeId}
          onFermer={() => setActualiteModereeId(null)}
          onMessage={(message, erreur) => setRetour({ message, erreur: Boolean(erreur) })}
        />
      ) : null}
    </section>
  );
}
