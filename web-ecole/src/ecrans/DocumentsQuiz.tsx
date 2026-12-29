import { useMemo, useState, type FormEvent } from 'react';
import { messageErreur } from '../api/client';
import { formatTaille, pieceJointeDepuisFichier } from '../api/fichiers';
import type {
  NomRessource,
  PieceJointe,
  QuestionQuiz,
  Quiz,
  RessourcePedagogique,
  StatutPublication,
} from '../api/types';
import {
  Badge,
  Banniere,
  Chargement,
  ErreurRessource,
  EtatVide,
  Onglets,
  PageEntete,
} from '../composants/Composants';
import { Icone } from '../composants/Icones';
import { Modale } from '../composants/Modale';
import { useRessource } from '../contexte/EcoleContexte';
import { useSession } from '../contexte/SessionContexte';
import { validerQuiz } from '../logique/calculs';
import { correspondRecherche, formatDateCourte, nomComplet, pluriel } from '../logique/format';
import {
  LIBELLES_PUBLICATION,
  VARIANTES_PUBLICATION,
} from '../logique/libelles';

type NomRessourcePedagogique = Extract<NomRessource, 'documents' | 'bibliotheque'>;

interface PropsFormulaireRessource {
  nom: NomRessourcePedagogique;
  element: RessourcePedagogique | null;
  onFermer: () => void;
  onEnregistre: (message: string) => void;
}

function FormulaireRessourceModal({ nom, element, onFermer, onEnregistre }: PropsFormulaireRessource) {
  const { session, modeDemo } = useSession();
  const ressources = useRessource(nom);
  const matieres = useRessource('matieres');
  const classes = useRessource('classes');
  const [titre, setTitre] = useState(element?.titre ?? '');
  const [description, setDescription] = useState(element?.description ?? '');
  const [matiereId, setMatiereId] = useState(element?.matiereId ?? matieres.items[0]?.id ?? '');
  const [classeId, setClasseId] = useState(element?.classeId ?? '');
  const [statut, setStatut] = useState<StatutPublication>(element?.statut ?? 'brouillon');
  const [fichiers, setFichiers] = useState<PieceJointe[]>(element?.fichiers ?? []);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enregistrement, setEnregistrement] = useState(false);
  const [ajoutEnCours, setAjoutEnCours] = useState(false);

  const estBibliotheque = nom === 'bibliotheque';

  const ajouterFichiers = async (listeFichiers: FileList | null) => {
    if (!listeFichiers || listeFichiers.length === 0) return;
    setErreur(null);
    setAjoutEnCours(true);
    try {
      const converties = await Promise.all(
        Array.from(listeFichiers).map((fichier) =>
          pieceJointeDepuisFichier(fichier, { conservationFichier: !modeDemo }),
        ),
      );
      setFichiers((actuels) => [...actuels, ...converties]);
    } catch {
      setErreur('Impossible de lire un fichier sélectionné. Réessayez.');
    } finally {
      setAjoutEnCours(false);
    }
  };

  const enregistrer = async (evenement: FormEvent) => {
    evenement.preventDefault();
    if (!titre.trim()) {
      setErreur('Le titre est obligatoire.');
      return;
    }
    if (!matiereId) {
      setErreur('Choisissez une matière.');
      return;
    }
    if (!estBibliotheque && fichiers.length === 0) {
      setErreur('Ajoutez un fichier au document : le serveur exige un média pour chaque document.');
      return;
    }
    const donnees = {
      titre: titre.trim(),
      description: description.trim(),
      matiereId,
      classeId: classeId || undefined,
      fichiers,
      statut,
      date: element?.date ?? new Date().toISOString().slice(0, 10),
      auteurNom: element?.auteurNom ?? (session ? nomComplet(session.utilisateur) : 'Équipe pédagogique'),
    };
    setEnregistrement(true);
    setErreur(null);
    try {
      if (element) {
        await ressources.modifier(element.id, donnees);
        onEnregistre(
          `${
            estBibliotheque ? 'La fiche' : 'Le document'
          } « ${donnees.titre} » a été mis à jour.`,
        );
      } else {
        await ressources.creer(donnees);
        onEnregistre(
          statut === 'publie'
            ? `${
                estBibliotheque ? 'La fiche' : 'Le document'
              } « ${donnees.titre} » a été publié.`
            : `${
                estBibliotheque ? 'La fiche' : 'Le document'
              } « ${donnees.titre} » a été enregistré en brouillon.`,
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
      titre={
        element
          ? estBibliotheque
            ? 'Modifier la fiche de bibliothèque'
            : 'Modifier le document'
          : estBibliotheque
            ? 'Nouvelle fiche de bibliothèque'
            : 'Nouveau document'
      }
      sousTitre={
        estBibliotheque
          ? 'La fiche et ses pièces jointes sont publiées dans la bibliothèque des élèves.'
          : 'Le document est publié dans l’espace Documents des familles.'
      }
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
          <label htmlFor={`ressource-titre-${nom}`}>Titre</label>
          <input
            id={`ressource-titre-${nom}`}
            value={titre}
            onChange={(evenement) => setTitre(evenement.target.value)}
            aria-invalid={erreur ? 'true' : undefined}
            required
          />
        </div>
        <div className="champ">
          <label htmlFor={`ressource-description-${nom}`}>
            {estBibliotheque ? 'Consigne ou description' : 'Description'}
          </label>
          <textarea
            id={`ressource-description-${nom}`}
            value={description}
            onChange={(evenement) => setDescription(evenement.target.value)}
            placeholder="Expliquez aux familles ou aux élèves l’usage de cette ressource."
          />
        </div>
        <div className="grille-champs">
          <div className="champ">
            <label htmlFor={`ressource-matiere-${nom}`}>Matière</label>
            <select
              id={`ressource-matiere-${nom}`}
              value={matiereId}
              onChange={(evenement) => setMatiereId(evenement.target.value)}
              aria-invalid={erreur ? 'true' : undefined}
              required
            >
              <option value="">Choisir une matière</option>
              {matieres.items.map((matiere) => (
                <option key={matiere.id} value={matiere.id}>
                  {matiere.nom}
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label htmlFor={`ressource-classe-${nom}`}>Classe (facultatif)</label>
            <select
              id={`ressource-classe-${nom}`}
              value={classeId}
              onChange={(evenement) => setClasseId(evenement.target.value)}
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
            <label htmlFor={`ressource-statut-${nom}`}>État</label>
            <select
              id={`ressource-statut-${nom}`}
              value={statut}
              onChange={(evenement) => setStatut(evenement.target.value as StatutPublication)}
            >
              <option value="brouillon">Brouillon</option>
              <option value="publie">Publié</option>
            </select>
          </div>
        </div>
        <div className="champ">
          <label htmlFor={`ressource-fichiers-${nom}`}>Fichiers</label>
          <input
            id={`ressource-fichiers-${nom}`}
            className="champ-fichier"
            type="file"
            multiple
            disabled={ajoutEnCours}
            onChange={(evenement) => {
              void ajouterFichiers(evenement.target.files);
              evenement.target.value = '';
            }}
          />
          {fichiers.length > 0 ? (
            <ul className="liste-simple">
              {fichiers.map((piece, index) => (
                <li key={`${piece.nom}-${index}`}>
                  <div className="ligne-principale">
                    <strong>{piece.nom}</strong>
                    <span className="texte-secondaire">{formatTaille(piece.taille) || 'Fichier'}</span>
                  </div>
                  <button
                    type="button"
                    className="bouton bouton-discret bouton-petit"
                    onClick={() =>
                      setFichiers((actuels) => actuels.filter((_, position) => position !== index))
                    }
                    aria-label={`Retirer le fichier ${piece.nom}`}
                  >
                    <Icone nom="fermer" taille={14} />
                    Retirer
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <span className="indication">Aucun fichier ajouté pour le moment.</span>
          )}
        </div>
        <div className="actions-formulaire">
          <button type="button" className="bouton bouton-secondaire" onClick={onFermer}>
            Annuler
          </button>
          <button type="submit" className="bouton" disabled={enregistrement || ajoutEnCours}>
            {enregistrement
              ? 'Enregistrement…'
              : element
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

function SectionRessources({ nom }: { nom: NomRessourcePedagogique }) {
  const ressources = useRessource(nom);
  const matieres = useRessource('matieres');
  const classes = useRessource('classes');
  const [recherche, setRecherche] = useState('');
  const [modaleOuverte, setModaleOuverte] = useState(false);
  const [enEdition, setEnEdition] = useState<RessourcePedagogique | null>(null);
  const [retour, setRetour] = useState<{ message: string; erreur: boolean } | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  const estBibliotheque = nom === 'bibliotheque';
  const libelle = estBibliotheque ? 'fiche' : 'document';
  const libellePluriel = estBibliotheque ? 'fiches' : 'documents';

  const nomMatiere = (id: string) => matieres.items.find((matiere) => matiere.id === id)?.nom ?? 'Matière';
  const nomClasse = (id: string | undefined) =>
    id ? classes.items.find((classe) => classe.id === id)?.nom ?? 'Classe' : 'Toutes les classes';

  const filtrees = useMemo(() => {
    return ressources.items
      .filter((element) =>
        correspondRecherche(
          recherche,
          element.titre,
          element.description,
          nomMatiere(element.matiereId),
          element.auteurNom,
        ),
      )
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  }, [ressources.items, recherche, matieres.items]);

  const basculerPublication = async (element: RessourcePedagogique) => {
    setRetour(null);
    setActionId(element.id);
    try {
      const statut: StatutPublication = element.statut === 'publie' ? 'brouillon' : 'publie';
      await ressources.modifier(element.id, { statut });
      setRetour({
        message:
          statut === 'publie'
            ? `${estBibliotheque ? 'La fiche' : 'Le document'} « ${element.titre} » est publié${
                estBibliotheque ? 'e' : ''
              }.`
            : `${estBibliotheque ? 'La fiche' : 'Le document'} « ${element.titre} » est repassé${
                estBibliotheque ? 'e' : ''
              } en brouillon.`,
        erreur: false,
      });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    } finally {
      setActionId(null);
    }
  };

  const supprimer = async (element: RessourcePedagogique) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer ${estBibliotheque ? 'la fiche' : 'le document'} « ${element.titre} » ?`)
    ) {
      return;
    }
    setRetour(null);
    try {
      await ressources.supprimer(element.id);
      setRetour({
        message: `${estBibliotheque ? 'La fiche' : 'Le document'} « ${element.titre} » a été supprimé${
          estBibliotheque ? 'e' : ''
        }.`,
        erreur: false,
      });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    }
  };

  return (
    <div role="tabpanel" id={`panneau-${nom}`} aria-labelledby={`onglet-${nom}`} className="pile">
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

      <div className="rangee rangee-espacee">
        <div className="champ" style={{ flex: '1 1 260px', maxWidth: 420 }}>
          <label htmlFor={`recherche-${nom}`}>Rechercher dans les {libellePluriel}</label>
          <input
            id={`recherche-${nom}`}
            type="search"
            placeholder="Titre, matière, auteur…"
            value={recherche}
            onChange={(evenement) => setRecherche(evenement.target.value)}
          />
        </div>
        <button
          type="button"
          className="bouton"
          onClick={() => {
            setEnEdition(null);
            setModaleOuverte(true);
          }}
        >
          <Icone nom="plus" taille={16} />
          {estBibliotheque ? 'Nouvelle fiche' : 'Nouveau document'}
        </button>
      </div>

      {ressources.erreur ? (
        <ErreurRessource erreur={ressources.erreur} onReessayer={() => void ressources.rafraichir()} />
      ) : null}

      {ressources.chargement && ressources.items.length === 0 ? (
        <Chargement lignes={3} message={`Chargement des ${libellePluriel}…`} />
      ) : ressources.items.length === 0 ? (
        <EtatVide
          titre={estBibliotheque ? 'Aucune fiche dans la bibliothèque' : 'Aucun document publié'}
          description={
            estBibliotheque
              ? 'Publiez une fiche avec sa consigne et ses pièces jointes.'
              : 'Créez un document à destination des familles.'
          }
          action={
            <button
              type="button"
              className="bouton"
              onClick={() => {
                setEnEdition(null);
                setModaleOuverte(true);
              }}
            >
              {estBibliotheque ? 'Nouvelle fiche' : 'Nouveau document'}
            </button>
          }
        />
      ) : filtrees.length === 0 ? (
        <EtatVide titre="Aucun résultat" description="Modifiez votre recherche." />
      ) : (
        <>
          <p className="texte-secondaire" role="status">
            {pluriel(filtrees.length, `${libelle} affiché${estBibliotheque ? 'e' : ''}`, `${libellePluriel} affichés`)}
          </p>
          <div className="grille-cartes">
            {filtrees.map((element) => (
              <article className="carte" key={element.id}>
                <div className="carte-entete">
                  <div className="pile-serre">
                    <h2 className="carte-titre">{element.titre}</h2>
                    <p className="carte-sous-titre">
                      {nomMatiere(element.matiereId)} · {nomClasse(element.classeId)}
                      {element.auteurNom ? ` · ${element.auteurNom}` : ''}
                    </p>
                  </div>
                  <Badge variante={VARIANTES_PUBLICATION[element.statut]}>
                    {LIBELLES_PUBLICATION[element.statut]}
                  </Badge>
                </div>
                {element.description ? (
                  <p style={{ whiteSpace: 'pre-wrap' }}>{element.description}</p>
                ) : (
                  <p className="texte-secondaire">Aucune description.</p>
                )}
                <dl className="detail-ligne">
                  <dt>Date</dt>
                  <dd>{formatDateCourte(element.date)}</dd>
                  <dt>Fichiers</dt>
                  <dd>
                    {element.fichiers.length === 0 ? (
                      'Aucun fichier'
                    ) : (
                      <div className="rangee">
                        {element.fichiers.map((fichier, index) =>
                          fichier.url ? (
                            <a
                              key={`${fichier.nom}-${index}`}
                              className="piece-jointe"
                              href={fichier.url}
                              download={fichier.nom}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <Icone nom="piece" taille={13} />
                              {fichier.nom}
                            </a>
                          ) : (
                            <span className="piece-jointe" key={`${fichier.nom}-${index}`}>
                              <Icone nom="piece" taille={13} />
                              {fichier.nom}
                              {fichier.taille ? ` (${formatTaille(fichier.taille)})` : ''}
                            </span>
                          ),
                        )}
                      </div>
                    )}
                  </dd>
                </dl>
                <div className="actions-page">
                  <button
                    type="button"
                    className="bouton bouton-accent bouton-petit"
                    disabled={actionId === element.id}
                    onClick={() => {
                      void basculerPublication(element);
                    }}
                  >
                    {element.statut === 'publie' ? 'Dépublier' : 'Publier'}
                  </button>
                  <button
                    type="button"
                    className="bouton bouton-secondaire bouton-petit"
                    onClick={() => {
                      setEnEdition(element);
                      setModaleOuverte(true);
                    }}
                  >
                    <Icone nom="crayon" taille={14} />
                    Modifier
                  </button>
                  <button
                    type="button"
                    className="bouton bouton-danger bouton-petit"
                    onClick={() => {
                      void supprimer(element);
                    }}
                  >
                    <Icone nom="corbeille" taille={14} />
                    Supprimer
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      {modaleOuverte ? (
        <FormulaireRessourceModal
          nom={nom}
          element={enEdition}
          onFermer={() => setModaleOuverte(false)}
          onEnregistre={(message) => {
            setModaleOuverte(false);
            setRetour({ message, erreur: false });
          }}
        />
      ) : null}
    </div>
  );
}

function nouvelleQuestion(): QuestionQuiz {
  return {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    enonce: '',
    choix: ['', ''],
    bonneReponse: 0,
    points: 1,
  };
}

interface PropsFormulaireQuiz {
  quiz: Quiz | null;
  onFermer: () => void;
  onEnregistre: (message: string) => void;
}

function FormulaireQuizModal({ quiz, onFermer, onEnregistre }: PropsFormulaireQuiz) {
  const quizApi = useRessource('quiz');
  const matieres = useRessource('matieres');
  const classes = useRessource('classes');
  const [titre, setTitre] = useState(quiz?.titre ?? '');
  const [description, setDescription] = useState(quiz?.description ?? '');
  const [matiereId, setMatiereId] = useState(quiz?.matiereId ?? matieres.items[0]?.id ?? '');
  const [classeId, setClasseId] = useState(quiz?.classeId ?? '');
  const [statut, setStatut] = useState<StatutPublication>(quiz?.statut ?? 'brouillon');
  const [questions, setQuestions] = useState<QuestionQuiz[]>(
    quiz?.questions && quiz.questions.length > 0 ? quiz.questions : [nouvelleQuestion()],
  );
  const [erreur, setErreur] = useState<string | null>(null);
  const [erreursValidation, setErreursValidation] = useState<string[]>([]);
  const [enregistrement, setEnregistrement] = useState(false);

  const modifierQuestion = (index: number, miseAJour: Partial<QuestionQuiz>) => {
    setQuestions((actuelles) =>
      actuelles.map((question, position) => (position === index ? { ...question, ...miseAJour } : question)),
    );
  };

  const modifierChoix = (questionIndex: number, choixIndex: number, valeur: string) => {
    setQuestions((actuelles) =>
      actuelles.map((question, position) =>
        position === questionIndex
          ? {
              ...question,
              choix: question.choix.map((choix, index) => (index === choixIndex ? valeur : choix)),
            }
          : question,
      ),
    );
  };

  const ajouterChoix = (questionIndex: number) => {
    setQuestions((actuelles) =>
      actuelles.map((question, position) =>
        position === questionIndex ? { ...question, choix: [...question.choix, ''] } : question,
      ),
    );
  };

  const retirerChoix = (questionIndex: number, choixIndex: number) => {
    setQuestions((actuelles) =>
      actuelles.map((question, position) => {
        if (position !== questionIndex || question.choix.length <= 2) return question;
        const choix = question.choix.filter((_, index) => index !== choixIndex);
        const bonneReponse =
          question.bonneReponse === choixIndex
            ? 0
            : question.bonneReponse > choixIndex
              ? question.bonneReponse - 1
              : question.bonneReponse;
        return { ...question, choix, bonneReponse };
      }),
    );
  };

  const enregistrer = async (evenement: FormEvent) => {
    evenement.preventDefault();
    const validation = validerQuiz({ titre, matiereId, questions });
    if (!validation.valide) {
      setErreur(null);
      setErreursValidation(validation.erreurs);
      return;
    }
    const donnees = {
      titre: titre.trim(),
      description: description.trim(),
      matiereId,
      classeId: classeId || undefined,
      statut,
      date: quiz?.date ?? new Date().toISOString().slice(0, 10),
      questions,
    };
    setEnregistrement(true);
    setErreur(null);
    setErreursValidation([]);
    try {
      if (quiz) {
        await quizApi.modifier(quiz.id, donnees);
        onEnregistre(`Le quiz « ${donnees.titre} » a été mis à jour.`);
      } else {
        await quizApi.creer(donnees);
        onEnregistre(
          statut === 'publie'
            ? `Le quiz « ${donnees.titre} » a été créé et publié.`
            : `Le quiz « ${donnees.titre} » a été enregistré en brouillon.`,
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
      titre={quiz ? 'Modifier le quiz' : 'Nouveau quiz'}
      sousTitre="Chaque question propose au moins deux réponses et une seule bonne réponse."
      onFermer={onFermer}
      large
    >
      <form className="formulaire" onSubmit={enregistrer} noValidate>
        {erreur ? (
          <Banniere type="erreur">
            <span>{erreur}</span>
          </Banniere>
        ) : null}
        {erreursValidation.length > 0 ? (
          <Banniere type="erreur">
            <ul>
              {erreursValidation.map((message, index) => (
                <li key={index}>{message}</li>
              ))}
            </ul>
          </Banniere>
        ) : null}
        <div className="champ">
          <label htmlFor="quiz-titre">Titre du quiz</label>
          <input
            id="quiz-titre"
            value={titre}
            onChange={(evenement) => setTitre(evenement.target.value)}
            aria-invalid={erreursValidation.length > 0 ? 'true' : undefined}
            required
          />
        </div>
        <div className="champ">
          <label htmlFor="quiz-description">Description</label>
          <textarea
            id="quiz-description"
            value={description}
            onChange={(evenement) => setDescription(evenement.target.value)}
          />
        </div>
        <div className="grille-champs-trois">
          <div className="champ">
            <label htmlFor="quiz-matiere">Matière</label>
            <select
              id="quiz-matiere"
              value={matiereId}
              onChange={(evenement) => setMatiereId(evenement.target.value)}
              required
            >
              <option value="">Choisir une matière</option>
              {matieres.items.map((matiere) => (
                <option key={matiere.id} value={matiere.id}>
                  {matiere.nom}
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label htmlFor="quiz-classe">Classe (facultatif)</label>
            <select
              id="quiz-classe"
              value={classeId}
              onChange={(evenement) => setClasseId(evenement.target.value)}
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
            <label htmlFor="quiz-statut">État</label>
            <select
              id="quiz-statut"
              value={statut}
              onChange={(evenement) => setStatut(evenement.target.value as StatutPublication)}
            >
              <option value="brouillon">Brouillon</option>
              <option value="publie">Publié</option>
            </select>
          </div>
        </div>

        <div className="pile">
          <div className="rangee rangee-espacee">
            <h3>Questions ({questions.length})</h3>
            <button
              type="button"
              className="bouton bouton-secondaire bouton-petit"
              onClick={() => setQuestions((actuelles) => [...actuelles, nouvelleQuestion()])}
            >
              <Icone nom="plus" taille={14} />
              Ajouter une question
            </button>
          </div>
          {questions.map((question, questionIndex) => (
            <fieldset className="question-quiz" key={question.id ?? questionIndex}>
              <legend className="etiquette">Question {questionIndex + 1}</legend>
              <div className="rangee rangee-espacee">
                <div className="champ" style={{ flex: 1 }}>
                  <label htmlFor={`quiz-enonce-${questionIndex}`}>Énoncé</label>
                  <input
                    id={`quiz-enonce-${questionIndex}`}
                    value={question.enonce}
                    onChange={(evenement) => modifierQuestion(questionIndex, { enonce: evenement.target.value })}
                    required
                  />
                </div>
                <button
                  type="button"
                  className="bouton bouton-danger bouton-petit"
                  onClick={() =>
                    setQuestions((actuelles) => actuelles.filter((_, position) => position !== questionIndex))
                  }
                  disabled={questions.length <= 1}
                  aria-label={`Supprimer la question ${questionIndex + 1}`}
                >
                  <Icone nom="corbeille" taille={14} />
                  Question
                </button>
              </div>
              <p className="texte-secondaire">
                Cochez la bonne réponse et saisissez au moins deux propositions.
              </p>
              <div className="pile-serre">
                {question.choix.map((choix, choixIndex) => (
                  <div className="choix-quiz" key={choixIndex}>
                    <input
                      type="radio"
                      name={`bonne-reponse-${questionIndex}`}
                      checked={question.bonneReponse === choixIndex}
                      onChange={() => modifierQuestion(questionIndex, { bonneReponse: choixIndex })}
                      aria-label={`Bonne réponse ${choixIndex + 1} pour la question ${questionIndex + 1}`}
                    />
                    <label className="sr-only" htmlFor={`quiz-choix-${questionIndex}-${choixIndex}`}>
                      Réponse {choixIndex + 1} de la question {questionIndex + 1}
                    </label>
                    <input
                      id={`quiz-choix-${questionIndex}-${choixIndex}`}
                      type="text"
                      value={choix}
                      onChange={(evenement) => modifierChoix(questionIndex, choixIndex, evenement.target.value)}
                      placeholder={`Réponse ${choixIndex + 1}`}
                      required
                    />
                    <button
                      type="button"
                      className="bouton bouton-discret bouton-icone"
                      onClick={() => retirerChoix(questionIndex, choixIndex)}
                      disabled={question.choix.length <= 2}
                      aria-label={`Retirer la réponse ${choixIndex + 1} de la question ${questionIndex + 1}`}
                    >
                      <Icone nom="fermer" taille={14} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="rangee">
                <button
                  type="button"
                  className="bouton bouton-secondaire bouton-petit"
                  onClick={() => ajouterChoix(questionIndex)}
                >
                  <Icone nom="plus" taille={14} />
                  Ajouter une réponse
                </button>
                <div className="champ" style={{ maxWidth: 130 }}>
                  <label htmlFor={`quiz-points-${questionIndex}`}>Points</label>
                  <input
                    id={`quiz-points-${questionIndex}`}
                    type="number"
                    min="1"
                    step="1"
                    value={question.points ?? 1}
                    onChange={(evenement) =>
                      modifierQuestion(questionIndex, {
                        points: evenement.target.value === '' ? undefined : Number(evenement.target.value),
                      })
                    }
                  />
                </div>
              </div>
            </fieldset>
          ))}
        </div>

        <div className="actions-formulaire">
          <button type="button" className="bouton bouton-secondaire" onClick={onFermer}>
            Annuler
          </button>
          <button type="submit" className="bouton" disabled={enregistrement}>
            {enregistrement
              ? 'Enregistrement…'
              : quiz
                ? 'Enregistrer les modifications'
                : statut === 'publie'
                  ? 'Créer et publier le quiz'
                  : 'Enregistrer le brouillon'}
          </button>
        </div>
      </form>
    </Modale>
  );
}

function SectionQuiz() {
  const quizApi = useRessource('quiz');
  const matieres = useRessource('matieres');
  const classes = useRessource('classes');
  const [modaleOuverte, setModaleOuverte] = useState(false);
  const [enEdition, setEnEdition] = useState<Quiz | null>(null);
  const [retour, setRetour] = useState<{ message: string; erreur: boolean } | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  const nomMatiere = (id: string) => matieres.items.find((matiere) => matiere.id === id)?.nom ?? 'Matière';
  const nomClasse = (id: string | undefined) =>
    id ? classes.items.find((classe) => classe.id === id)?.nom ?? 'Classe' : 'Toutes les classes';

  const basculerPublication = async (quiz: Quiz) => {
    setRetour(null);
    setActionId(quiz.id);
    try {
      const statut: StatutPublication = quiz.statut === 'publie' ? 'brouillon' : 'publie';
      await quizApi.modifier(quiz.id, { statut });
      setRetour({
        message:
          statut === 'publie'
            ? `Le quiz « ${quiz.titre} » est publié.`
            : `Le quiz « ${quiz.titre} » est repassé en brouillon.`,
        erreur: false,
      });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    } finally {
      setActionId(null);
    }
  };

  const supprimer = async (quiz: Quiz) => {
    if (typeof window !== 'undefined' && !window.confirm(`Supprimer le quiz « ${quiz.titre} » ?`)) {
      return;
    }
    setRetour(null);
    try {
      await quizApi.supprimer(quiz.id);
      setRetour({ message: `Le quiz « ${quiz.titre} » a été supprimé.`, erreur: false });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    }
  };

  return (
    <div role="tabpanel" id="panneau-quiz" aria-labelledby="onglet-quiz" className="pile">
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

      <div className="rangee rangee-espacee">
        <p className="texte-secondaire">
          {pluriel(quizApi.items.length, 'quiz', 'quiz')} dans l’espace Documents.
        </p>
        <button
          type="button"
          className="bouton"
          onClick={() => {
            setEnEdition(null);
            setModaleOuverte(true);
          }}
        >
          <Icone nom="plus" taille={16} />
          Nouveau quiz
        </button>
      </div>

      {quizApi.erreur ? (
        <ErreurRessource erreur={quizApi.erreur} onReessayer={() => void quizApi.rafraichir()} />
      ) : null}

      {quizApi.chargement && quizApi.items.length === 0 ? (
        <Chargement lignes={3} message="Chargement des quiz…" />
      ) : quizApi.items.length === 0 ? (
        <EtatVide
          titre="Aucun quiz créé"
          description="Créez un quiz avec ses questions et publiez-le pour les élèves."
          action={
            <button
              type="button"
              className="bouton"
              onClick={() => {
                setEnEdition(null);
                setModaleOuverte(true);
              }}
            >
              Créer un quiz
            </button>
          }
        />
      ) : (
        <div className="grille-cartes">
          {quizApi.items.map((quiz) => (
            <article className="carte" key={quiz.id}>
              <div className="carte-entete">
                <div className="pile-serre">
                  <h2 className="carte-titre">{quiz.titre}</h2>
                  <p className="carte-sous-titre">
                    {nomMatiere(quiz.matiereId)} · {nomClasse(quiz.classeId)} · {formatDateCourte(quiz.date)}
                  </p>
                </div>
                <Badge variante={VARIANTES_PUBLICATION[quiz.statut]}>
                  {LIBELLES_PUBLICATION[quiz.statut]}
                </Badge>
              </div>
              {quiz.description ? <p>{quiz.description}</p> : null}
              <p className="texte-secondaire">
                {pluriel(quiz.questions.length, 'question', 'questions')} ·{' '}
                {pluriel(
                  quiz.questions.reduce((total, question) => total + (question.points ?? 1), 0),
                  'point',
                  'points',
                )}
              </p>
              <div className="actions-page">
                <button
                  type="button"
                  className="bouton bouton-accent bouton-petit"
                  disabled={actionId === quiz.id}
                  onClick={() => {
                    void basculerPublication(quiz);
                  }}
                >
                  {quiz.statut === 'publie' ? 'Dépublier' : 'Publier'}
                </button>
                <button
                  type="button"
                  className="bouton bouton-secondaire bouton-petit"
                  onClick={() => {
                    setEnEdition(quiz);
                    setModaleOuverte(true);
                  }}
                >
                  <Icone nom="crayon" taille={14} />
                  Modifier
                </button>
                <button
                  type="button"
                  className="bouton bouton-danger bouton-petit"
                  onClick={() => {
                    void supprimer(quiz);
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

      {modaleOuverte ? (
        <FormulaireQuizModal
          quiz={enEdition}
          onFermer={() => setModaleOuverte(false)}
          onEnregistre={(message) => {
            setModaleOuverte(false);
            setRetour({ message, erreur: false });
          }}
        />
      ) : null}
    </div>
  );
}

export function DocumentsQuiz() {
  const documents = useRessource('documents');
  const bibliotheque = useRessource('bibliotheque');
  const quiz = useRessource('quiz');
  const [onglet, setOnglet] = useState<'documents' | 'bibliotheque' | 'quiz'>('documents');

  return (
    <section className="pile" aria-label="Documents et quiz">
      <PageEntete
        surtitre="Pédagogie"
        titre="Documents et quiz"
        description="Publiez des documents, des fiches de bibliothèque avec leurs pièces jointes et créez des quiz."
      />

      <Onglets
        etiquette="Ressources pédagogiques"
        actif={onglet}
        onChange={(id) => setOnglet(id as 'documents' | 'bibliotheque' | 'quiz')}
        onglets={[
          { id: 'documents', libelle: 'Documents', compteur: documents.items.length },
          { id: 'bibliotheque', libelle: 'Bibliothèque', compteur: bibliotheque.items.length },
          { id: 'quiz', libelle: 'Quiz', compteur: quiz.items.length },
        ]}
      />

      {onglet === 'documents' ? <SectionRessources nom="documents" /> : null}
      {onglet === 'bibliotheque' ? <SectionRessources nom="bibliotheque" /> : null}
      {onglet === 'quiz' ? <SectionQuiz /> : null}
    </section>
  );
}
