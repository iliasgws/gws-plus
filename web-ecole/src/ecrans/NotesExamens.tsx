import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { messageErreur } from '../api/client';
import type { Examen, Note } from '../api/types';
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
import {
  moyenneClasse,
  moyennePonderee,
  moyennesParEleve,
  trierParDate,
  validerNote,
} from '../logique/calculs';
import {
  aujourdhuiIso,
  formatDateCourte,
  formatDateFr,
  formatMoyenne,
  formatNote,
  formatNombre,
  initiales,
  pluriel,
} from '../logique/format';

interface FormulaireExamen {
  titre: string;
  classeId: string;
  matiereId: string;
  date: string;
  heure: string;
  dureeMinutes: string;
  salle: string;
  coefficient: string;
  chapitres: string;
}

const EXAMEN_VIDE: FormulaireExamen = {
  titre: '',
  classeId: '',
  matiereId: '',
  date: '',
  heure: '08:00',
  dureeMinutes: '60',
  salle: '',
  coefficient: '1',
  chapitres: '',
};

export function NotesExamens() {
  const notes = useRessource('notes');
  const classes = useRessource('classes');
  const eleves = useRessource('eleves');
  const matieres = useRessource('matieres');
  const examens = useRessource('examens');

  const [onglet, setOnglet] = useState<'notes' | 'examens'>('notes');
  const [filtreClasse, setFiltreClasse] = useState('');
  const [retour, setRetour] = useState<{ message: string; erreur: boolean } | null>(null);

  // — Notes —
  const [noteEnEdition, setNoteEnEdition] = useState<Note | null>(null);
  const [eleveId, setEleveId] = useState('');
  const [matiereId, setMatiereId] = useState('');
  const [intitule, setIntitule] = useState('');
  const [valeur, setValeur] = useState('');
  const [coefficient, setCoefficient] = useState('1');
  const [dateNote, setDateNote] = useState(aujourdhuiIso());
  const [erreurNote, setErreurNote] = useState<string | null>(null);
  const [enregistrementNote, setEnregistrementNote] = useState(false);

  // — Examens —
  const [modaleExamen, setModaleExamen] = useState(false);
  const [examenEnEdition, setExamenEnEdition] = useState<Examen | null>(null);
  const [formulaireExamen, setFormulaireExamen] = useState<FormulaireExamen>(EXAMEN_VIDE);
  const [erreurExamen, setErreurExamen] = useState<string | null>(null);
  const [enregistrementExamen, setEnregistrementExamen] = useState(false);

  const aujourdhui = aujourdhuiIso();

  useEffect(() => {
    if (!filtreClasse && classes.items.length > 0) setFiltreClasse(classes.items[0].id);
  }, [classes.items, filtreClasse]);

  const elevesClasse = useMemo(() => {
    return eleves.items
      .filter((eleve) => eleve.classeId === filtreClasse)
      .sort((a, b) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`, 'fr'));
  }, [eleves.items, filtreClasse]);

  useEffect(() => {
    if (!eleveId && elevesClasse.length > 0) setEleveId(elevesClasse[0].id);
    if (eleveId && elevesClasse.length > 0 && !elevesClasse.some((eleve) => eleve.id === eleveId)) {
      setEleveId(elevesClasse[0].id);
    }
  }, [elevesClasse, eleveId]);

  useEffect(() => {
    if (!matiereId && matieres.items.length > 0) setMatiereId(matieres.items[0].id);
  }, [matieres.items, matiereId]);

  const nomClasse = (id: string) => classes.items.find((classe) => classe.id === id)?.nom ?? 'Classe';
  const nomMatiere = (id: string) => matieres.items.find((matiere) => matiere.id === id)?.nom ?? 'Matière';
  const eleveParId = (id: string) => eleves.items.find((eleve) => eleve.id === id);
  const classeDeNote = (note: Note) =>
    note.classeId || eleveParId(note.eleveId)?.classeId || '';

  const notesDeLaClasse = useMemo(
    () => notes.items.filter((note) => classeDeNote(note) === filtreClasse),
    [notes.items, filtreClasse, eleves.items],
  );

  const moyennes = useMemo(
    () => moyennesParEleve(notesDeLaClasse, elevesClasse),
    [notesDeLaClasse, elevesClasse],
  );
  const moyenneDeLaClasse = useMemo(
    () => moyenneClasse(notesDeLaClasse, elevesClasse),
    [notesDeLaClasse, elevesClasse],
  );

  const valeurNum = valeur.trim() === '' ? Number.NaN : Number(valeur.replace(',', '.'));
  const coefNum = coefficient.trim() === '' ? Number.NaN : Number(coefficient.replace(',', '.'));
  const validationPreview = validerNote(valeurNum, coefNum);
  const notesDeLEleve = notes.items.filter((note) => note.eleveId === eleveId);
  const apercuGeneral =
    validationPreview.valide && eleveId
      ? moyennePonderee([
          ...notesDeLEleve.map((note) => ({ valeur: note.valeur, coefficient: note.coefficient })),
          { valeur: valeurNum, coefficient: coefNum },
        ])
      : null;
  const apercuMatiere =
    validationPreview.valide && eleveId && matiereId
      ? moyennePonderee([
          ...notesDeLEleve
            .filter((note) => note.matiereId === matiereId)
            .map((note) => ({ valeur: note.valeur, coefficient: note.coefficient })),
          { valeur: valeurNum, coefficient: coefNum },
        ])
      : null;

  const reinitialiserFormulaireNote = () => {
    setNoteEnEdition(null);
    setIntitule('');
    setValeur('');
    setCoefficient('1');
    setDateNote(aujourdhui);
    setErreurNote(null);
  };

  const chargerNote = (note: Note) => {
    setNoteEnEdition(note);
    setFiltreClasse(classeDeNote(note));
    setEleveId(note.eleveId);
    setMatiereId(note.matiereId);
    setIntitule(note.intitule);
    setValeur(String(note.valeur));
    setCoefficient(String(note.coefficient));
    setDateNote(note.date);
    setErreurNote(null);
    setRetour(null);
  };

  const enregistrerNote = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setRetour(null);
    const validation = validerNote(valeurNum, coefNum);
    if (!eleveId || !matiereId || !intitule.trim() || !dateNote) {
      setErreurNote('Choisissez un élève, une matière, un intitulé et une date.');
      return;
    }
    if (!validation.valide) {
      setErreurNote(validation.message ?? 'La note ou le coefficient n’est pas valide.');
      return;
    }
    const eleve = eleveParId(eleveId);
    if (!eleve) {
      setErreurNote('L’élève sélectionné est introuvable.');
      return;
    }
    const donnees = {
      eleveId,
      classeId: eleve.classeId,
      matiereId,
      intitule: intitule.trim(),
      valeur: valeurNum,
      coefficient: coefNum,
      date: dateNote,
    };
    setEnregistrementNote(true);
    setErreurNote(null);
    try {
      if (noteEnEdition) {
        await notes.modifier(noteEnEdition.id, donnees);
        setRetour({ message: 'La note a été mise à jour.', erreur: false });
      } else {
        await notes.creer(donnees);
        setRetour({ message: 'La note a été enregistrée.', erreur: false });
      }
      reinitialiserFormulaireNote();
    } catch (erreur) {
      setErreurNote(messageErreur(erreur));
    } finally {
      setEnregistrementNote(false);
    }
  };

  const supprimerNote = async (note: Note) => {
    if (typeof window !== 'undefined' && !window.confirm('Supprimer cette note ?')) return;
    setRetour(null);
    try {
      await notes.supprimer(note.id);
      if (noteEnEdition?.id === note.id) reinitialiserFormulaireNote();
      setRetour({ message: 'La note a été supprimée.', erreur: false });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    }
  };

  const ouvrirExamen = (examen: Examen | null) => {
    setExamenEnEdition(examen);
    setFormulaireExamen(
      examen
        ? {
            titre: examen.titre,
            classeId: examen.classeId,
            matiereId: examen.matiereId,
            date: examen.date,
            heure: examen.heure,
            dureeMinutes: String(examen.dureeMinutes),
            salle: examen.salle ?? '',
            coefficient: examen.coefficient !== undefined ? String(examen.coefficient) : '1',
            chapitres: examen.chapitres ?? '',
          }
        : {
            ...EXAMEN_VIDE,
            classeId: classes.items[0]?.id ?? '',
            matiereId: matieres.items[0]?.id ?? '',
            date: aujourdhui,
          },
    );
    setErreurExamen(null);
    setModaleExamen(true);
  };

  const enregistrerExamen = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setRetour(null);
    if (
      !formulaireExamen.titre.trim() ||
      !formulaireExamen.classeId ||
      !formulaireExamen.matiereId ||
      !formulaireExamen.date ||
      !formulaireExamen.heure
    ) {
      setErreurExamen('Le titre, la classe, la matière, la date et l’heure sont obligatoires.');
      return;
    }
    const duree = Number(formulaireExamen.dureeMinutes);
    if (!Number.isFinite(duree) || duree <= 0) {
      setErreurExamen('La durée doit être un nombre de minutes positif.');
      return;
    }
    const coeffBrut = formulaireExamen.coefficient.trim();
    const coeff = coeffBrut === '' ? undefined : Number(coeffBrut.replace(',', '.'));
    if (coeff !== undefined && (!Number.isFinite(coeff) || coeff <= 0)) {
      setErreurExamen('Le coefficient doit être un nombre positif.');
      return;
    }
    const donnees = {
      titre: formulaireExamen.titre.trim(),
      classeId: formulaireExamen.classeId,
      matiereId: formulaireExamen.matiereId,
      date: formulaireExamen.date,
      heure: formulaireExamen.heure,
      dureeMinutes: duree,
      salle: formulaireExamen.salle.trim() || undefined,
      coefficient: coeff,
      chapitres: formulaireExamen.chapitres.trim() || undefined,
    };
    setEnregistrementExamen(true);
    setErreurExamen(null);
    try {
      if (examenEnEdition) {
        await examens.modifier(examenEnEdition.id, donnees);
        setRetour({ message: `L’examen « ${donnees.titre} » a été mis à jour.`, erreur: false });
      } else {
        await examens.creer(donnees);
        setRetour({ message: `L’examen « ${donnees.titre} » a été planifié.`, erreur: false });
      }
      setModaleExamen(false);
    } catch (erreur) {
      setErreurExamen(messageErreur(erreur));
    } finally {
      setEnregistrementExamen(false);
    }
  };

  const supprimerExamen = async (examen: Examen) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer l’examen « ${examen.titre} » ?`)
    ) {
      return;
    }
    setRetour(null);
    try {
      await examens.supprimer(examen.id);
      setRetour({ message: `L’examen « ${examen.titre} » a été supprimé.`, erreur: false });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    }
  };

  const examensTries = trierParDate(examens.items, 'asc');
  const examensAVenir = examensTries.filter((examen) => examen.date >= aujourdhui);
  const examensPasses = examensTries.filter((examen) => examen.date < aujourdhui);

  return (
    <section className="pile" aria-label="Notes et examens">
      <PageEntete
        surtitre="Pédagogie"
        titre="Notes et examens"
        description="Saisissez les notes et leurs coefficients, suivez les moyennes pondérées et planifiez les examens."
        actions={
          onglet === 'examens' ? (
            <button
              type="button"
              className="bouton"
              onClick={() => ouvrirExamen(null)}
              disabled={classes.items.length === 0 || matieres.items.length === 0}
            >
              <Icone nom="plus" taille={16} />
              Nouvel examen
            </button>
          ) : null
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

      <Onglets
        etiquette="Notes et examens"
        actif={onglet}
        onChange={(id) => setOnglet(id as 'notes' | 'examens')}
        onglets={[
          { id: 'notes', libelle: 'Notes et moyennes', compteur: notes.items.length },
          { id: 'examens', libelle: 'Planning des examens', compteur: examens.items.length },
        ]}
      />

      {onglet === 'notes' ? (
        <div role="tabpanel" id="panneau-notes" aria-labelledby="onglet-notes" className="pile">
          {notes.erreur || classes.erreur || eleves.erreur || matieres.erreur ? (
            <ErreurRessource
              erreur={notes.erreur ?? classes.erreur ?? eleves.erreur ?? matieres.erreur ?? ''}
              onReessayer={() => {
                void notes.rafraichir();
                void classes.rafraichir();
                void eleves.rafraichir();
                void matieres.rafraichir();
              }}
            />
          ) : null}

          {notes.chargement && notes.items.length === 0 ? (
            <Chargement lignes={4} message="Chargement des notes…" />
          ) : classes.items.length === 0 || eleves.items.length === 0 || matieres.items.length === 0 ? (
            <EtatVide
              titre="Les notes ne peuvent pas encore être saisies"
              description="Une classe, des élèves et des matières sont nécessaires avant la saisie des notes."
              action={
                <Link to="/classes" className="bouton bouton-secondaire bouton-petit">
                  Gérer les classes
                </Link>
              }
            />
          ) : (
            <>
              <div className="filtres-rangee">
                <div className="champ">
                  <label htmlFor="notes-classe">Classe</label>
                  <select
                    id="notes-classe"
                    value={filtreClasse}
                    onChange={(evenement) => {
                      setFiltreClasse(evenement.target.value);
                      setEleveId('');
                      if (noteEnEdition) reinitialiserFormulaireNote();
                    }}
                  >
                    {classes.items.map((classe) => (
                      <option key={classe.id} value={classe.id}>
                        {classe.nom}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="carte-stat" style={{ flex: '1 1 200px' }}>
                  <span className="carte-stat-valeur chiffres">{formatMoyenne(moyenneDeLaClasse)}</span>
                  <span className="carte-stat-libelle">Moyenne pondérée de la classe</span>
                  <span className="carte-stat-note">
                    {pluriel(notesDeLaClasse.length, 'note', 'notes')} pour {pluriel(elevesClasse.length, 'élève', 'élèves')}
                  </span>
                </div>
              </div>

              {elevesClasse.length === 0 ? (
                <EtatVide
                  titre="Aucun élève dans cette classe"
                  description="Inscrivez des élèves dans la classe pour saisir des notes."
                  action={
                    <Link to="/eleves" className="bouton bouton-secondaire bouton-petit">
                      Gérer les élèves
                    </Link>
                  }
                />
              ) : (
                <div className="grille-2">
                  <article className="carte">
                    <div className="carte-entete">
                      <div>
                        <h2 className="carte-titre">
                          {noteEnEdition ? 'Modifier une note' : 'Saisir une note'}
                        </h2>
                        <p className="carte-sous-titre">
                          La moyenne pondérée se met à jour avec le coefficient.
                        </p>
                      </div>
                      {noteEnEdition ? (
                        <button
                          type="button"
                          className="bouton bouton-secondaire bouton-petit"
                          onClick={reinitialiserFormulaireNote}
                        >
                          Annuler la modification
                        </button>
                      ) : null}
                    </div>
                    <form className="formulaire" onSubmit={enregistrerNote} noValidate>
                      {erreurNote ? (
                        <Banniere type="erreur">
                          <span>{erreurNote}</span>
                        </Banniere>
                      ) : null}
                      <div className="grille-champs">
                        <div className="champ">
                          <label htmlFor="note-eleve">Élève</label>
                          <select
                            id="note-eleve"
                            value={eleveId}
                            onChange={(evenement) => setEleveId(evenement.target.value)}
                            required
                          >
                            {elevesClasse.map((eleve) => (
                              <option key={eleve.id} value={eleve.id}>
                                {eleve.prenom} {eleve.nom}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="champ">
                          <label htmlFor="note-matiere">Matière</label>
                          <select
                            id="note-matiere"
                            value={matiereId}
                            onChange={(evenement) => setMatiereId(evenement.target.value)}
                            required
                          >
                            {matieres.items.map((matiere) => (
                              <option key={matiere.id} value={matiere.id}>
                                {matiere.nom}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="champ">
                          <label htmlFor="note-intitule">Intitulé de l’évaluation</label>
                          <input
                            id="note-intitule"
                            value={intitule}
                            onChange={(evenement) => setIntitule(evenement.target.value)}
                            placeholder="Contrôle 1"
                            aria-invalid={erreurNote ? 'true' : undefined}
                            required
                          />
                        </div>
                        <div className="champ">
                          <label htmlFor="note-date">Date</label>
                          <input
                            id="note-date"
                            type="date"
                            value={dateNote}
                            onChange={(evenement) => setDateNote(evenement.target.value)}
                            required
                          />
                        </div>
                        <div className="champ">
                          <label htmlFor="note-valeur">Note sur 20</label>
                          <input
                            id="note-valeur"
                            type="number"
                            min="0"
                            max="20"
                            step="0.25"
                            inputMode="decimal"
                            value={valeur}
                            onChange={(evenement) => setValeur(evenement.target.value)}
                            placeholder="14,5"
                            aria-invalid={valeur !== '' && !validationPreview.valide ? 'true' : undefined}
                            required
                          />
                        </div>
                        <div className="champ">
                          <label htmlFor="note-coefficient">Coefficient</label>
                          <input
                            id="note-coefficient"
                            type="number"
                            min="0.5"
                            max="10"
                            step="0.5"
                            inputMode="decimal"
                            value={coefficient}
                            onChange={(evenement) => setCoefficient(evenement.target.value)}
                            required
                          />
                        </div>
                      </div>

                      <div className="moyenne-carte" aria-live="polite">
                        <div className="pile-serre">
                          <strong>Aperçu de la moyenne pondérée</strong>
                          <span className="texte-secondaire" style={{ color: 'inherit', opacity: 0.85 }}>
                            {validationPreview.valide && eleveId
                              ? `${eleveParId(eleveId)?.prenom ?? 'Élève'} · ${nomMatiere(matiereId)}`
                              : 'Saisissez une note entre 0 et 20 et un coefficient positif.'}
                          </span>
                        </div>
                        <div className="rangee" style={{ gap: 18 }}>
                          <div className="pile-serre" style={{ alignItems: 'flex-end' }}>
                            <span className="texte-secondaire" style={{ color: 'inherit', opacity: 0.85 }}>
                              Matière
                            </span>
                            <span className="moyenne-valeur">{formatMoyenne(apercuMatiere)}</span>
                          </div>
                          <div className="pile-serre" style={{ alignItems: 'flex-end' }}>
                            <span className="texte-secondaire" style={{ color: 'inherit', opacity: 0.85 }}>
                              Générale
                            </span>
                            <span className="moyenne-valeur">{formatMoyenne(apercuGeneral)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="actions-formulaire">
                        <button type="submit" className="bouton" disabled={enregistrementNote}>
                          {enregistrementNote
                            ? 'Enregistrement…'
                            : noteEnEdition
                              ? 'Enregistrer la note'
                              : 'Ajouter la note'}
                        </button>
                      </div>
                    </form>
                  </article>

                  <article className="carte">
                    <div className="carte-entete">
                      <div>
                        <h2 className="carte-titre">Moyennes pondérées par élève</h2>
                        <p className="carte-sous-titre">Classe de {nomClasse(filtreClasse)}</p>
                      </div>
                    </div>
                    <div className="tableau-enveloppe">
                      <table className="tableau">
                        <caption>Moyennes pondérées de la classe {nomClasse(filtreClasse)}</caption>
                        <thead>
                          <tr>
                            <th scope="col">Élève</th>
                            <th scope="col">Notes</th>
                            <th scope="col">Total coef.</th>
                            <th scope="col">Moyenne</th>
                          </tr>
                        </thead>
                        <tbody>
                          {moyennes.map((element) => {
                            const eleve = eleveParId(element.eleveId);
                            return (
                              <tr key={element.eleveId}>
                                <td className="cellule-principale">
                                  <Link to={`/eleves/${element.eleveId}`} className="rangee" style={{ gap: 8 }}>
                                    <span className="avatar" aria-hidden="true">
                                      {initiales(eleve?.prenom, eleve?.nom)}
                                    </span>
                                    <span>{eleve ? `${eleve.prenom} ${eleve.nom}` : 'Élève inconnu'}</span>
                                  </Link>
                                </td>
                                <td className="cellule-nombre">{element.nombreNotes}</td>
                                <td className="cellule-nombre">{formatNombre(element.totalCoefficients, 1)}</td>
                                <td className="cellule-nombre">
                                  <strong>{formatMoyenne(element.moyenne)}</strong>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </article>
                </div>
              )}

              <article className="carte">
                <div className="carte-entete">
                  <div>
                    <h2 className="carte-titre">Notes saisies — {nomClasse(filtreClasse)}</h2>
                    <p className="carte-sous-titre">
                      {pluriel(notesDeLaClasse.length, 'note enregistrée', 'notes enregistrées')}
                    </p>
                  </div>
                </div>
                {notesDeLaClasse.length === 0 ? (
                  <EtatVide
                    titre="Aucune note dans cette classe"
                    description="Utilisez le formulaire pour ajouter la première note."
                  />
                ) : (
                  <div className="tableau-enveloppe">
                    <table className="tableau">
                      <caption>Notes des élèves de la classe {nomClasse(filtreClasse)}</caption>
                      <thead>
                        <tr>
                          <th scope="col">Élève</th>
                          <th scope="col">Matière</th>
                          <th scope="col">Évaluation</th>
                          <th scope="col">Note</th>
                          <th scope="col">Coef.</th>
                          <th scope="col">Date</th>
                          <th scope="col" className="colonne-actions">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...notesDeLaClasse]
                          .sort((a, b) => b.date.localeCompare(a.date))
                          .map((note) => {
                            const eleve = eleveParId(note.eleveId);
                            return (
                              <tr key={note.id}>
                                <td className="cellule-principale">
                                  {eleve ? `${eleve.prenom} ${eleve.nom}` : 'Élève inconnu'}
                                </td>
                                <td>{nomMatiere(note.matiereId)}</td>
                                <td>{note.intitule}</td>
                                <td className="cellule-nombre">
                                  <Badge variante={note.valeur >= 10 ? 'succes' : 'danger'}>
                                    {formatNote(note.valeur)} / 20
                                  </Badge>
                                </td>
                                <td className="cellule-nombre">{formatNombre(note.coefficient, 1)}</td>
                                <td className="cellule-nombre">{formatDateCourte(note.date)}</td>
                                <td className="colonne-actions">
                                  <div className="rangee" style={{ justifyContent: 'flex-end' }}>
                                    <button
                                      type="button"
                                      className="bouton bouton-secondaire bouton-petit"
                                      onClick={() => chargerNote(note)}
                                      aria-label={`Modifier la note de ${eleve ? `${eleve.prenom} ${eleve.nom}` : 'l’élève'} en ${nomMatiere(note.matiereId)}`}
                                    >
                                      <Icone nom="crayon" taille={15} />
                                      Modifier
                                    </button>
                                    <button
                                      type="button"
                                      className="bouton bouton-danger bouton-petit"
                                      onClick={() => {
                                        void supprimerNote(note);
                                      }}
                                      aria-label={`Supprimer la note de ${eleve ? `${eleve.prenom} ${eleve.nom}` : 'l’élève'}`}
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
              </article>
            </>
          )}
        </div>
      ) : (
        <div role="tabpanel" id="panneau-examens" aria-labelledby="onglet-examens" className="pile">
          {examens.erreur ? (
            <ErreurRessource erreur={examens.erreur} onReessayer={() => void examens.rafraichir()} />
          ) : null}
          {examens.chargement && examens.items.length === 0 ? (
            <Chargement lignes={4} message="Chargement des examens…" />
          ) : examens.items.length === 0 ? (
            <EtatVide
              titre="Aucun examen planifié"
              description="Planifiez un contrôle pour prévenir les élèves et les familles."
              action={
                <button
                  type="button"
                  className="bouton"
                  onClick={() => ouvrirExamen(null)}
                  disabled={classes.items.length === 0 || matieres.items.length === 0}
                >
                  Nouvel examen
                </button>
              }
            />
          ) : (
            <>
              {examensAVenir.length > 0 ? (
                <article className="carte">
                  <div className="carte-entete">
                    <div>
                      <h2 className="carte-titre">Examens à venir</h2>
                      <p className="carte-sous-titre">
                        {pluriel(examensAVenir.length, 'examen planifié', 'examens planifiés')}
                      </p>
                    </div>
                  </div>
                  <div className="tableau-enveloppe">
                    <table className="tableau">
                      <caption>Planning des examens à venir</caption>
                      <thead>
                        <tr>
                          <th scope="col">Date</th>
                          <th scope="col">Heure</th>
                          <th scope="col">Examen</th>
                          <th scope="col">Classe</th>
                          <th scope="col">Matière</th>
                          <th scope="col">Durée</th>
                          <th scope="col">Salle</th>
                          <th scope="col">Coef.</th>
                          <th scope="col" className="colonne-actions">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {examensAVenir.map((examen) => (
                          <tr key={examen.id}>
                            <td className="cellule-nombre">{formatDateFr(examen.date)}</td>
                            <td className="cellule-nombre">{examen.heure}</td>
                            <td className="cellule-principale">
                              {examen.titre}
                              {examen.chapitres ? (
                                <span className="texte-secondaire" style={{ display: 'block', fontWeight: 400 }}>
                                  {examen.chapitres}
                                </span>
                              ) : null}
                            </td>
                            <td>
                              <Link to={`/classes/${examen.classeId}`}>{nomClasse(examen.classeId)}</Link>
                            </td>
                            <td>{nomMatiere(examen.matiereId)}</td>
                            <td className="cellule-nombre">{examen.dureeMinutes} min</td>
                            <td>{examen.salle || '—'}</td>
                            <td className="cellule-nombre">
                              {examen.coefficient !== undefined ? formatNombre(examen.coefficient, 1) : '—'}
                            </td>
                            <td className="colonne-actions">
                              <div className="rangee" style={{ justifyContent: 'flex-end' }}>
                                <button
                                  type="button"
                                  className="bouton bouton-secondaire bouton-petit"
                                  onClick={() => ouvrirExamen(examen)}
                                >
                                  <Icone nom="crayon" taille={15} />
                                  Modifier
                                </button>
                                <button
                                  type="button"
                                  className="bouton bouton-danger bouton-petit"
                                  onClick={() => {
                                    void supprimerExamen(examen);
                                  }}
                                >
                                  <Icone nom="corbeille" taille={15} />
                                  Supprimer
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              ) : null}

              {examensPasses.length > 0 ? (
                <article className="carte">
                  <div className="carte-entete">
                    <div>
                      <h2 className="carte-titre">Examens passés</h2>
                      <p className="carte-sous-titre">
                        {pluriel(examensPasses.length, 'examen passé', 'examens passés')}
                      </p>
                    </div>
                  </div>
                  <div className="tableau-enveloppe">
                    <table className="tableau">
                      <caption>Examens passés</caption>
                      <thead>
                        <tr>
                          <th scope="col">Date</th>
                          <th scope="col">Examen</th>
                          <th scope="col">Classe</th>
                          <th scope="col">Matière</th>
                          <th scope="col" className="colonne-actions">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {examensPasses.map((examen) => (
                          <tr key={examen.id}>
                            <td className="cellule-nombre">{formatDateCourte(examen.date)}</td>
                            <td className="cellule-principale">{examen.titre}</td>
                            <td>{nomClasse(examen.classeId)}</td>
                            <td>{nomMatiere(examen.matiereId)}</td>
                            <td className="colonne-actions">
                              <button
                                type="button"
                                className="bouton bouton-secondaire bouton-petit"
                                onClick={() => ouvrirExamen(examen)}
                              >
                                <Icone nom="crayon" taille={15} />
                                Modifier
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              ) : null}
            </>
          )}
        </div>
      )}

      {modaleExamen ? (
        <Modale
          titre={examenEnEdition ? 'Modifier l’examen' : 'Nouvel examen'}
          sousTitre="L’examen apparaît dans le planning et sur le tableau de bord."
          onFermer={() => setModaleExamen(false)}
          large
        >
          <form className="formulaire" onSubmit={enregistrerExamen} noValidate>
            {erreurExamen ? (
              <Banniere type="erreur">
                <span>{erreurExamen}</span>
              </Banniere>
            ) : null}
            <div className="champ">
              <label htmlFor="examen-titre">Titre de l’examen</label>
              <input
                id="examen-titre"
                value={formulaireExamen.titre}
                onChange={(evenement) =>
                  setFormulaireExamen({ ...formulaireExamen, titre: evenement.target.value })
                }
                placeholder="Devoir surveillé — Fractions"
                aria-invalid={erreurExamen ? 'true' : undefined}
                required
              />
            </div>
            <div className="grille-champs">
              <div className="champ">
                <label htmlFor="examen-classe">Classe</label>
                <select
                  id="examen-classe"
                  value={formulaireExamen.classeId}
                  onChange={(evenement) =>
                    setFormulaireExamen({ ...formulaireExamen, classeId: evenement.target.value })
                  }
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
                <label htmlFor="examen-matiere">Matière</label>
                <select
                  id="examen-matiere"
                  value={formulaireExamen.matiereId}
                  onChange={(evenement) =>
                    setFormulaireExamen({ ...formulaireExamen, matiereId: evenement.target.value })
                  }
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
                <label htmlFor="examen-date">Date</label>
                <input
                  id="examen-date"
                  type="date"
                  value={formulaireExamen.date}
                  onChange={(evenement) =>
                    setFormulaireExamen({ ...formulaireExamen, date: evenement.target.value })
                  }
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="examen-heure">Heure de début</label>
                <input
                  id="examen-heure"
                  type="time"
                  value={formulaireExamen.heure}
                  onChange={(evenement) =>
                    setFormulaireExamen({ ...formulaireExamen, heure: evenement.target.value })
                  }
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="examen-duree">Durée (minutes)</label>
                <input
                  id="examen-duree"
                  type="number"
                  min="15"
                  step="5"
                  value={formulaireExamen.dureeMinutes}
                  onChange={(evenement) =>
                    setFormulaireExamen({ ...formulaireExamen, dureeMinutes: evenement.target.value })
                  }
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="examen-salle">Salle</label>
                <input
                  id="examen-salle"
                  value={formulaireExamen.salle}
                  onChange={(evenement) =>
                    setFormulaireExamen({ ...formulaireExamen, salle: evenement.target.value })
                  }
                  placeholder="Salle 12"
                />
              </div>
              <div className="champ">
                <label htmlFor="examen-coefficient">Coefficient</label>
                <input
                  id="examen-coefficient"
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={formulaireExamen.coefficient}
                  onChange={(evenement) =>
                    setFormulaireExamen({ ...formulaireExamen, coefficient: evenement.target.value })
                  }
                />
              </div>
            </div>
            <div className="champ">
              <label htmlFor="examen-chapitres">Chapitres ou consignes</label>
              <textarea
                id="examen-chapitres"
                value={formulaireExamen.chapitres}
                onChange={(evenement) =>
                  setFormulaireExamen({ ...formulaireExamen, chapitres: evenement.target.value })
                }
                placeholder="Chapitres 1 et 2, calculatrice autorisée…"
              />
            </div>
            <div className="actions-formulaire">
              <button
                type="button"
                className="bouton bouton-secondaire"
                onClick={() => setModaleExamen(false)}
              >
                Annuler
              </button>
              <button type="submit" className="bouton" disabled={enregistrementExamen}>
                {enregistrementExamen
                  ? 'Enregistrement…'
                  : examenEnEdition
                    ? 'Enregistrer les modifications'
                    : 'Planifier l’examen'}
              </button>
            </div>
          </form>
        </Modale>
      ) : null}
    </section>
  );
}
