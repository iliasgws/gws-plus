import { useState, type FormEvent } from 'react';
import { messageErreur } from '../api/client';
import { pieceJointeDepuisFichier } from '../api/fichiers';
import type { Devoir, PieceJointe, StatutPublication } from '../api/types';
import { Banniere } from '../composants/Composants';
import { Icone } from '../composants/Icones';
import { Modale } from '../composants/Modale';
import { useRessource } from '../contexte/EcoleContexte';
import { useSession } from '../contexte/SessionContexte';
import { formatTaille } from '../api/fichiers';
import { nomComplet, pluriel } from '../logique/format';

interface Props {
  devoir?: Devoir | null;
  onFermer: () => void;
  onEnregistre: (devoir: Devoir, message: string) => void;
}

const TAILLE_MAX = 10 * 1024 * 1024;

export function FormulaireDevoirModal({ devoir, onFermer, onEnregistre }: Props) {
  const { modeDemo } = useSession();
  const classes = useRessource('classes');
  const matieres = useRessource('matieres');
  const enseignants = useRessource('enseignants');
  const eleves = useRessource('eleves');
  const devoirs = useRessource('devoirs');

  const [titre, setTitre] = useState(devoir?.titre ?? '');
  const [description, setDescription] = useState(devoir?.description ?? '');
  const [classeId, setClasseId] = useState(devoir?.classeId ?? classes.items[0]?.id ?? '');
  const [matiereId, setMatiereId] = useState(devoir?.matiereId ?? matieres.items[0]?.id ?? '');
  const [enseignantId, setEnseignantId] = useState(devoir?.enseignantId ?? '');
  const [dateRemise, setDateRemise] = useState(devoir?.dateRemise ?? '');
  const [statut, setStatut] = useState<StatutPublication>(devoir?.statut ?? 'brouillon');
  const [piecesJointes, setPiecesJointes] = useState<PieceJointe[]>(devoir?.piecesJointes ?? []);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enregistrement, setEnregistrement] = useState(false);
  const [ajoutFichiers, setAjoutFichiers] = useState(false);

  const ajouterFichiers = async (fichiers: FileList | null) => {
    if (!fichiers || fichiers.length === 0) return;
    setErreur(null);
    const liste = Array.from(fichiers);
    const tropGros = liste.find((fichier) => fichier.size > TAILLE_MAX);
    if (tropGros) {
      setErreur(`Le fichier « ${tropGros.name} » dépasse 10 Mo. Choisissez un fichier plus léger.`);
      return;
    }
    setAjoutFichiers(true);
    try {
      const converties = await Promise.all(
        liste.map((fichier) =>
          pieceJointeDepuisFichier(fichier, { conservationFichier: !modeDemo }),
        ),
      );
      setPiecesJointes((actuelles) => [...actuelles, ...converties]);
    } catch {
      setErreur('Impossible de lire le fichier sélectionné. Réessayez.');
    } finally {
      setAjoutFichiers(false);
    }
  };

  const enregistrer = async (evenement: FormEvent) => {
    evenement.preventDefault();
    if (!titre.trim() || !classeId || !matiereId || !dateRemise) {
      setErreur('Le titre, la classe, la matière et la date de remise sont obligatoires.');
      return;
    }
    const elevesDeLaClasse = eleves.items.filter((eleve) => eleve.classeId === classeId);
    const remisesExistantes = new Map((devoir?.remises ?? []).map((remise) => [remise.eleveId, remise]));
    const remises = elevesDeLaClasse.map(
      (eleve) =>
        remisesExistantes.get(eleve.id) ?? { eleveId: eleve.id, statut: 'non_remis' as const },
    );
    const donnees = {
      titre: titre.trim(),
      description: description.trim(),
      classeId,
      matiereId,
      enseignantId: enseignantId || undefined,
      dateRemise,
      statut,
      piecesJointes,
      remises,
    };
    setEnregistrement(true);
    setErreur(null);
    try {
      const resultat = devoir
        ? await devoirs.modifier(devoir.id, donnees)
        : await devoirs.creer(donnees);
      onEnregistre(
        resultat,
        devoir
          ? `Le devoir « ${resultat.titre} » a été mis à jour.`
          : resultat.statut === 'publie'
            ? `Le devoir « ${resultat.titre} » a été créé et publié.`
            : `Le devoir « ${resultat.titre} » a été enregistré en brouillon.`,
      );
    } catch (erreurEnvoi) {
      setErreur(messageErreur(erreurEnvoi));
    } finally {
      setEnregistrement(false);
    }
  };

  return (
    <Modale
      titre={devoir ? 'Modifier le devoir' : 'Nouveau devoir'}
      sousTitre="Rédigez la consigne, joignez des fichiers et choisissez de publier ou de garder en brouillon."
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
          <label htmlFor="devoir-titre">Titre du devoir</label>
          <input
            id="devoir-titre"
            value={titre}
            onChange={(evenement) => setTitre(evenement.target.value)}
            placeholder="Exercices sur les fractions"
            aria-invalid={erreur ? 'true' : undefined}
            required
          />
        </div>
        <div className="champ">
          <label htmlFor="devoir-description">Consigne</label>
          <textarea
            id="devoir-description"
            value={description}
            onChange={(evenement) => setDescription(evenement.target.value)}
            placeholder="Expliquez le travail attendu, les exercices et les consignes de rédaction."
          />
        </div>
        <div className="grille-champs">
          <div className="champ">
            <label htmlFor="devoir-classe">Classe</label>
            <select
              id="devoir-classe"
              value={classeId}
              onChange={(evenement) => setClasseId(evenement.target.value)}
              aria-invalid={erreur ? 'true' : undefined}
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
            <label htmlFor="devoir-matiere">Matière</label>
            <select
              id="devoir-matiere"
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
            <label htmlFor="devoir-enseignant">Enseignant</label>
            <select
              id="devoir-enseignant"
              value={enseignantId}
              onChange={(evenement) => setEnseignantId(evenement.target.value)}
            >
              <option value="">Non précisé</option>
              {enseignants.items.map((enseignant) => (
                <option key={enseignant.id} value={enseignant.id}>
                  {nomComplet(enseignant)}
                </option>
              ))}
            </select>
          </div>
          <div className="champ">
            <label htmlFor="devoir-date">Date de remise</label>
            <input
              id="devoir-date"
              type="date"
              value={dateRemise}
              onChange={(evenement) => setDateRemise(evenement.target.value)}
              aria-invalid={erreur ? 'true' : undefined}
              required
            />
          </div>
          <div className="champ">
            <label htmlFor="devoir-statut">État</label>
            <select
              id="devoir-statut"
              value={statut}
              onChange={(evenement) => setStatut(evenement.target.value as StatutPublication)}
            >
              <option value="brouillon">Brouillon (visible seulement par l’équipe)</option>
              <option value="publie">Publié (visible par les familles)</option>
            </select>
          </div>
        </div>

        <div className="champ">
          <label htmlFor="devoir-fichiers">Pièces jointes</label>
          <input
            id="devoir-fichiers"
            className="champ-fichier"
            type="file"
            multiple
            onChange={(evenement) => {
              void ajouterFichiers(evenement.target.files);
              evenement.target.value = '';
            }}
            disabled={ajoutFichiers}
            aria-describedby="devoir-fichiers-aide"
          />
          <span className="indication" id="devoir-fichiers-aide">
            {ajoutFichiers
              ? 'Ajout des fichiers en cours…'
              : 'PDF, images ou documents, 10 Mo maximum par fichier.'}
          </span>
          {piecesJointes.length > 0 ? (
            <ul className="liste-simple">
              {piecesJointes.map((piece, index) => (
                <li key={`${piece.nom}-${index}`}>
                  <div className="ligne-principale">
                    <strong>{piece.nom}</strong>
                    <span className="texte-secondaire">{formatTaille(piece.taille) || piece.type || 'Fichier'}</span>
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
            <span className="texte-secondaire">
              {pluriel(0, 'pièce jointe', 'pièces jointes')} pour le moment.
            </span>
          )}
        </div>

        <div className="actions-formulaire">
          <button type="button" className="bouton bouton-secondaire" onClick={onFermer}>
            Annuler
          </button>
          <button type="submit" className="bouton" disabled={enregistrement || ajoutFichiers}>
            {enregistrement
              ? 'Enregistrement…'
              : devoir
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
