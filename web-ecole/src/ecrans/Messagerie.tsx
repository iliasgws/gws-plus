import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { messageErreur } from '../api/client';
import { formatTaille, pieceJointeDepuisFichier } from '../api/fichiers';
import type { FilMessage, MessageUnitaire, PieceJointe } from '../api/types';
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
import {
  correspondRecherche,
  formatDateHeure,
  nomComplet,
  pluriel,
} from '../logique/format';
import { CATEGORIES_MESSAGES_DEFAUT } from '../logique/libelles';

export function Messagerie() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { session, modeDemo } = useSession();
  const messages = useRessource('messages');
  const classes = useRessource('classes');
  const eleves = useRessource('eleves');

  const [recherche, setRecherche] = useState('');
  const [filtreCategorie, setFiltreCategorie] = useState('');
  const [modaleNouveau, setModaleNouveau] = useState(false);
  const [retour, setRetour] = useState<{ message: string; erreur: boolean } | null>(null);
  const [envoiEnCours, setEnvoiEnCours] = useState(false);

  const [sujet, setSujet] = useState('');
  const [categorie, setCategorie] = useState(CATEGORIES_MESSAGES_DEFAUT[0]);
  const [participants, setParticipants] = useState('');
  const [classeId, setClasseId] = useState('');
  const [eleveId, setEleveId] = useState('');
  const [premierMessage, setPremierMessage] = useState('');
  const [piecesNouveau, setPiecesNouveau] = useState<PieceJointe[]>([]);
  const [erreurNouveau, setErreurNouveau] = useState<string | null>(null);
  const [creationEnCours, setCreationEnCours] = useState(false);

  const [reponse, setReponse] = useState('');
  const [piecesReponse, setPiecesReponse] = useState<PieceJointe[]>([]);
  const [ajoutFichier, setAjoutFichier] = useState(false);

  const utilisateur = session?.utilisateur;
  const nomUtilisateur = utilisateur ? nomComplet(utilisateur) : '';

  const categories = useMemo(() => {
    const ensemble = new Set<string>(CATEGORIES_MESSAGES_DEFAUT);
    messages.items.forEach((fil) => {
      if (fil.categorie) ensemble.add(fil.categorie);
    });
    return Array.from(ensemble).sort((a, b) => a.localeCompare(b, 'fr'));
  }, [messages.items]);

  const filsFiltres = useMemo(() => {
    return messages.items
      .filter((fil) => !filtreCategorie || fil.categorie === filtreCategorie)
      .filter((fil) =>
        correspondRecherche(
          recherche,
          fil.sujet,
          fil.categorie,
          fil.participants.join(' '),
          fil.messages.map((message) => message.contenu).join(' '),
        ),
      )
      .sort((a, b) => (b.dateDernierMessage ?? '').localeCompare(a.dateDernierMessage ?? ''));
  }, [messages.items, filtreCategorie, recherche]);

  const filActif = id ? messages.items.find((fil) => fil.id === id) ?? null : null;

  // Marque le fil ouvert comme lu.
  useEffect(() => {
    if (!filActif || !filActif.nonLu) return;
    let annule = false;
    messages
      .modifier(filActif.id, { nonLu: false })
      .catch(() => {
        if (!annule) {
          // Le marquage « lu » est secondaire : ne pas bloquer la lecture.
        }
      });
    return () => {
      annule = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filActif?.id, filActif?.nonLu]);

  const estMoi = (message: MessageUnitaire) =>
    message.auteur === nomUtilisateur ||
    (utilisateur?.role === 'administration' && message.auteur === 'Administration');

  const ajouterPieces = async (
    fichiers: FileList | null,
    setter: (miseAJour: (actuelles: PieceJointe[]) => PieceJointe[]) => void,
    setErreur: (message: string | null) => void,
  ) => {
    if (!fichiers || fichiers.length === 0) return;
    setErreur(null);
    setAjoutFichier(true);
    try {
      const converties = await Promise.all(
        Array.from(fichiers).map((fichier) =>
          pieceJointeDepuisFichier(fichier, { conservationFichier: !modeDemo }),
        ),
      );
      setter((actuelles) => [...actuelles, ...converties]);
    } catch {
      setErreur('Impossible de lire la pièce jointe sélectionnée. Réessayez.');
    } finally {
      setAjoutFichier(false);
    }
  };

  const envoyerReponse = async (evenement: FormEvent) => {
    evenement.preventDefault();
    if (!filActif) return;
    if (!reponse.trim()) {
      setRetour({ message: 'Écrivez un message avant de l’envoyer.', erreur: true });
      return;
    }
    if (!utilisateur) return;
    setEnvoiEnCours(true);
    setRetour(null);
    const nouveauMessage: MessageUnitaire = {
      id: `msg-${Date.now()}`,
      auteur: nomUtilisateur,
      role: utilisateur.role,
      date: new Date().toISOString(),
      contenu: reponse.trim(),
      piecesJointes: piecesReponse,
    };
    try {
      await messages.modifier(filActif.id, {
        messages: [...filActif.messages, nouveauMessage],
        dateDernierMessage: nouveauMessage.date,
        nonLu: false,
      });
      setReponse('');
      setPiecesReponse([]);
      setRetour({ message: 'Votre réponse a été envoyée.', erreur: false });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    } finally {
      setEnvoiEnCours(false);
    }
  };

  const changerCategorie = async (nouvelleCategorie: string) => {
    if (!filActif) return;
    setRetour(null);
    try {
      await messages.modifier(filActif.id, { categorie: nouvelleCategorie });
      setRetour({ message: `La catégorie du fil est maintenant « ${nouvelleCategorie} ».`, erreur: false });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    }
  };

  const creerFil = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setErreurNouveau(null);
    if (!sujet.trim()) {
      setErreurNouveau('Le sujet du fil est obligatoire.');
      return;
    }
    if (!premierMessage.trim()) {
      setErreurNouveau('Écrivez le premier message du fil.');
      return;
    }
    if (!utilisateur) return;
    const maintenant = new Date().toISOString();
    const nouveau: Omit<FilMessage, 'id'> & { id?: string } = {
      sujet: sujet.trim(),
      categorie,
      participants: participants
        .split(',')
        .map((element) => element.trim())
        .filter(Boolean),
      classeId: classeId || undefined,
      eleveId: eleveId || undefined,
      dateDernierMessage: maintenant,
      nonLu: false,
      messages: [
        {
          id: `msg-${Date.now()}`,
          auteur: nomUtilisateur,
          role: utilisateur.role,
          date: maintenant,
          contenu: premierMessage.trim(),
          piecesJointes: piecesNouveau,
        },
      ],
    };
    if (nouveau.participants.length === 0) nouveau.participants = ['Familles'];
    setCreationEnCours(true);
    try {
      const cree = await messages.creer(nouveau);
      setModaleNouveau(false);
      setSujet('');
      setCategorie(CATEGORIES_MESSAGES_DEFAUT[0]);
      setParticipants('');
      setClasseId('');
      setEleveId('');
      setPremierMessage('');
      setPiecesNouveau([]);
      setRetour({ message: `Le fil « ${cree.sujet} » a été créé.`, erreur: false });
      navigate(`/messagerie/${cree.id}`);
    } catch (erreur) {
      setErreurNouveau(messageErreur(erreur));
    } finally {
      setCreationEnCours(false);
    }
  };

  return (
    <section className="pile" aria-label="Messagerie">
      <PageEntete
        surtitre="Communication"
        titre="Messagerie"
        description="Répondez aux familles et à l’administration, classez les fils par catégorie et joignez des pièces."
        actions={
          <button type="button" className="bouton" onClick={() => setModaleNouveau(true)}>
            <Icone nom="plus" taille={16} />
            Nouveau fil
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

      {messages.erreur ? (
        <ErreurRessource erreur={messages.erreur} onReessayer={() => void messages.rafraichir()} />
      ) : null}

      <div className="disposition-detail">
        <aside
          className={`pile messagerie-liste${filActif ? ' messagerie-liste-masquee-mobile' : ''}`}
          aria-label="Fils de discussion"
        >
          <div className="carte carte-plate pile">
            <div className="champ">
              <label htmlFor="recherche-messages">Rechercher dans les fils</label>
              <input
                id="recherche-messages"
                type="search"
                placeholder="Sujet, participant, message…"
                value={recherche}
                onChange={(evenement) => setRecherche(evenement.target.value)}
              />
            </div>
            <div className="champ">
              <label htmlFor="filtre-categorie-messages">Catégorie</label>
              <select
                id="filtre-categorie-messages"
                value={filtreCategorie}
                onChange={(evenement) => setFiltreCategorie(evenement.target.value)}
              >
                <option value="">Toutes les catégories</option>
                {categories.map((element) => (
                  <option key={element} value={element}>
                    {element}
                  </option>
                ))}
              </select>
            </div>
            <p className="texte-secondaire" role="status">
              {pluriel(filsFiltres.length, 'fil affiché', 'fils affichés')}
            </p>
          </div>

          {messages.chargement && messages.items.length === 0 ? (
            <Chargement lignes={4} message="Chargement des conversations…" />
          ) : filsFiltres.length === 0 ? (
            <EtatVide
              titre={messages.items.length === 0 ? 'Aucune conversation' : 'Aucun fil ne correspond'}
              description={
                messages.items.length === 0
                  ? 'Créez un fil pour écrire à une famille ou à un collègue.'
                  : 'Modifiez la recherche ou la catégorie.'
              }
            />
          ) : (
            <div className="liste-fils">
              {filsFiltres.map((fil) => {
                const dernier = fil.messages[fil.messages.length - 1];
                return (
                  <Link
                    key={fil.id}
                    to={`/messagerie/${fil.id}`}
                    className="fil-carte"
                    aria-current={fil.id === id ? 'true' : undefined}
                  >
                    <div className="fil-carte-entete">
                      <strong>{fil.sujet}</strong>
                      {fil.nonLu ? <Badge variante="danger">Non lu</Badge> : null}
                    </div>
                    <div className="rangee rangee-espacee">
                      <Badge variante="accent">{fil.categorie}</Badge>
                      <span className="texte-secondaire chiffres">
                        {fil.dateDernierMessage ? formatDateHeure(fil.dateDernierMessage) : ''}
                      </span>
                    </div>
                    {dernier ? (
                      <span className="texte-secondaire">
                        {dernier.auteur} : {dernier.contenu.slice(0, 90)}
                        {dernier.contenu.length > 90 ? '…' : ''}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          )}
        </aside>

        <div className="pile">
          {!filActif ? (
            <div className="carte">
              <EtatVide
                titre={id ? 'Conversation introuvable' : 'Sélectionnez une conversation'}
                description={
                  id
                    ? 'Ce fil n’existe pas ou a été supprimé.'
                    : 'Choisissez un fil dans la liste ou créez-en un nouveau pour écrire.'
                }
                action={
                  id ? (
                    <Link to="/messagerie" className="bouton bouton-secondaire bouton-petit">
                      Voir tous les fils
                    </Link>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <>
              <article className="carte" aria-label={`Conversation : ${filActif.sujet}`}>
                <div className="carte-entete">
                  <div className="pile-serre">
                    <h2 className="carte-titre">{filActif.sujet}</h2>
                    <p className="carte-sous-titre">
                      {filActif.participants.length > 0
                        ? filActif.participants.join(', ')
                        : 'Participants non précisés'}
                      {filActif.classeId
                        ? ` · ${classes.items.find((classe) => classe.id === filActif.classeId)?.nom ?? ''}`
                        : ''}
                      {filActif.eleveId
                        ? ` · ${eleves.items
                            .filter((eleve) => eleve.id === filActif.eleveId)
                            .map((eleve) => `${eleve.prenom} ${eleve.nom}`)
                            .join('')}`
                        : ''}
                    </p>
                  </div>
                  <div className="champ" style={{ minWidth: 190 }}>
                    <label htmlFor="categorie-fil">Catégorie du fil</label>
                    <select
                      id="categorie-fil"
                      value={filActif.categorie}
                      onChange={(evenement) => {
                        void changerCategorie(evenement.target.value);
                      }}
                    >
                      {categories.map((element) => (
                        <option key={element} value={element}>
                          {element}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="fil-messages">
                  {filActif.messages.length === 0 ? (
                    <p className="texte-secondaire">Aucun message dans ce fil.</p>
                  ) : (
                    filActif.messages.map((message) => (
                      <div
                        className={`bulle-message${estMoi(message) ? ' bulle-message-moi' : ''}`}
                        key={message.id}
                      >
                        <div className="bulle-message-entete">
                          <strong>{message.auteur}</strong>
                          <span className="chiffres">{formatDateHeure(message.date)}</span>
                        </div>
                        <p className="bulle-message-corps">{message.contenu}</p>
                        {message.piecesJointes.length > 0 ? (
                          <div className="rangee">
                            {message.piecesJointes.map((piece, index) =>
                              piece.url ? (
                                <a
                                  key={`${piece.nom}-${index}`}
                                  className="piece-jointe"
                                  href={piece.url}
                                  download={piece.nom}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <Icone nom="piece" taille={13} />
                                  {piece.nom}
                                </a>
                              ) : (
                                <span className="piece-jointe" key={`${piece.nom}-${index}`}>
                                  <Icone nom="piece" taille={13} />
                                  {piece.nom}
                                  {piece.taille ? ` (${formatTaille(piece.taille)})` : ''}
                                </span>
                              ),
                            )}
                          </div>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </article>

              <article className="carte">
                <h2 className="carte-titre">Répondre</h2>
                <form className="formulaire" onSubmit={envoyerReponse}>
                  <div className="champ">
                    <label htmlFor="reponse-message">Votre message</label>
                    <textarea
                      id="reponse-message"
                      value={reponse}
                      onChange={(evenement) => setReponse(evenement.target.value)}
                      placeholder="Écrivez votre réponse…"
                      required
                    />
                  </div>
                  <div className="champ">
                    <label htmlFor="reponse-fichiers">Pièces jointes</label>
                    <input
                      id="reponse-fichiers"
                      className="champ-fichier"
                      type="file"
                      multiple
                      disabled={ajoutFichier}
                      onChange={(evenement) => {
                        void ajouterPieces(evenement.target.files, setPiecesReponse, (message) =>
                          setRetour(message ? { message, erreur: true } : null),
                        );
                        evenement.target.value = '';
                      }}
                    />
                    {piecesReponse.length > 0 ? (
                      <ul className="liste-simple">
                        {piecesReponse.map((piece, index) => (
                          <li key={`${piece.nom}-${index}`}>
                            <div className="ligne-principale">
                              <strong>{piece.nom}</strong>
                              <span className="texte-secondaire">
                                {formatTaille(piece.taille) || 'Fichier'}
                              </span>
                            </div>
                            <button
                              type="button"
                              className="bouton bouton-discret bouton-petit"
                              onClick={() =>
                                setPiecesReponse((actuelles) =>
                                  actuelles.filter((_, position) => position !== index),
                                )
                              }
                              aria-label={`Retirer la pièce jointe ${piece.nom}`}
                            >
                              <Icone nom="fermer" taille={14} />
                              Retirer
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <div className="actions-formulaire">
                    <button type="submit" className="bouton" disabled={envoiEnCours || ajoutFichier}>
                      {envoiEnCours ? 'Envoi en cours…' : 'Envoyer la réponse'}
                    </button>
                  </div>
                </form>
              </article>
            </>
          )}
        </div>
      </div>

      {modaleNouveau ? (
        <Modale
          titre="Nouveau fil de discussion"
          sousTitre="Le fil sera visible par les participants indiqués."
          onFermer={() => setModaleNouveau(false)}
          large
        >
          <form className="formulaire" onSubmit={creerFil} noValidate>
            {erreurNouveau ? (
              <Banniere type="erreur">
                <span>{erreurNouveau}</span>
              </Banniere>
            ) : null}
            <div className="grille-champs">
              <div className="champ">
                <label htmlFor="nouveau-sujet">Sujet</label>
                <input
                  id="nouveau-sujet"
                  value={sujet}
                  onChange={(evenement) => setSujet(evenement.target.value)}
                  placeholder="Suivi des devoirs de…"
                  aria-invalid={erreurNouveau ? 'true' : undefined}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="nouveau-categorie">Catégorie</label>
                <select
                  id="nouveau-categorie"
                  value={categorie}
                  onChange={(evenement) => setCategorie(evenement.target.value)}
                >
                  {categories.map((element) => (
                    <option key={element} value={element}>
                      {element}
                    </option>
                  ))}
                </select>
              </div>
              <div className="champ">
                <label htmlFor="nouveau-participants">Participants</label>
                <input
                  id="nouveau-participants"
                  value={participants}
                  onChange={(evenement) => setParticipants(evenement.target.value)}
                  placeholder="Parent, administration…"
                />
                <span className="indication">Séparez plusieurs noms par des virgules.</span>
              </div>
              <div className="champ">
                <label htmlFor="nouveau-classe">Classe concernée (facultatif)</label>
                <select
                  id="nouveau-classe"
                  value={classeId}
                  onChange={(evenement) => {
                    setClasseId(evenement.target.value);
                    setEleveId('');
                  }}
                >
                  <option value="">Aucune classe</option>
                  {classes.items.map((classe) => (
                    <option key={classe.id} value={classe.id}>
                      {classe.nom}
                    </option>
                  ))}
                </select>
              </div>
              <div className="champ">
                <label htmlFor="nouveau-eleve">Élève concerné (facultatif)</label>
                <select
                  id="nouveau-eleve"
                  value={eleveId}
                  onChange={(evenement) => setEleveId(evenement.target.value)}
                >
                  <option value="">Aucun élève</option>
                  {eleves.items
                    .filter((eleve) => !classeId || eleve.classeId === classeId)
                    .map((eleve) => (
                      <option key={eleve.id} value={eleve.id}>
                        {eleve.prenom} {eleve.nom}
                      </option>
                    ))}
                </select>
              </div>
            </div>
            <div className="champ">
              <label htmlFor="nouveau-message">Premier message</label>
              <textarea
                id="nouveau-message"
                value={premierMessage}
                onChange={(evenement) => setPremierMessage(evenement.target.value)}
                aria-invalid={erreurNouveau ? 'true' : undefined}
                required
              />
            </div>
            <div className="champ">
              <label htmlFor="nouveau-fichiers">Pièces jointes</label>
              <input
                id="nouveau-fichiers"
                className="champ-fichier"
                type="file"
                multiple
                disabled={ajoutFichier}
                onChange={(evenement) => {
                  void ajouterPieces(evenement.target.files, setPiecesNouveau, setErreurNouveau);
                  evenement.target.value = '';
                }}
              />
              {piecesNouveau.length > 0 ? (
                <ul className="liste-simple">
                  {piecesNouveau.map((piece, index) => (
                    <li key={`${piece.nom}-${index}`}>
                      <div className="ligne-principale">
                        <strong>{piece.nom}</strong>
                        <span className="texte-secondaire">{formatTaille(piece.taille) || 'Fichier'}</span>
                      </div>
                      <button
                        type="button"
                        className="bouton bouton-discret bouton-petit"
                        onClick={() =>
                          setPiecesNouveau((actuelles) =>
                            actuelles.filter((_, position) => position !== index),
                          )
                        }
                        aria-label={`Retirer la pièce jointe ${piece.nom}`}
                      >
                        <Icone nom="fermer" taille={14} />
                        Retirer
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            <div className="actions-formulaire">
              <button
                type="button"
                className="bouton bouton-secondaire"
                onClick={() => setModaleNouveau(false)}
              >
                Annuler
              </button>
              <button type="submit" className="bouton" disabled={creationEnCours || ajoutFichier}>
                {creationEnCours ? 'Création…' : 'Créer le fil'}
              </button>
            </div>
          </form>
        </Modale>
      ) : null}
    </section>
  );
}
