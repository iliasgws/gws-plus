import { useMemo, useState, type FormEvent } from 'react';
import { messageErreur } from '../api/client';
import type { Absence, Discipline, TypeAbsence } from '../api/types';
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
import { statistiquesAbsences } from '../logique/calculs';
import {
  aujourdhuiIso,
  correspondRecherche,
  formatDateCourte,
  nomComplet,
  pluriel,
} from '../logique/format';

interface FormulaireAbsence {
  eleveId: string;
  type: TypeAbsence;
  date: string;
  duree: string;
  motif: string;
  justifie: boolean;
}

interface FormulaireDiscipline {
  eleveId: string;
  date: string;
  type: string;
  description: string;
  sanction: string;
}

export function AbsencesDiscipline() {
  const { session } = useSession();
  const absences = useRessource('absences');
  const discipline = useRessource('discipline');
  const eleves = useRessource('eleves');
  const classes = useRessource('classes');
  const aujourdhui = aujourdhuiIso();
  const nomUtilisateur = session ? nomComplet(session.utilisateur) : 'Équipe éducative';

  const [onglet, setOnglet] = useState<'absences' | 'discipline'>('absences');
  const [retour, setRetour] = useState<{ message: string; erreur: boolean } | null>(null);
  const [filtreClasse, setFiltreClasse] = useState('');
  const [filtreStatut, setFiltreStatut] = useState<'' | 'a_justifier' | 'justifie'>('');
  const [recherche, setRecherche] = useState('');

  const [modaleAbsence, setModaleAbsence] = useState(false);
  const [absenceEnEdition, setAbsenceEnEdition] = useState<Absence | null>(null);
  const [formulaireAbsence, setFormulaireAbsence] = useState<FormulaireAbsence>({
    eleveId: '',
    type: 'absence',
    date: aujourdhui,
    duree: '',
    motif: '',
    justifie: false,
  });
  const [erreurAbsence, setErreurAbsence] = useState<string | null>(null);
  const [justification, setJustification] = useState<Absence | null>(null);
  const [motifJustification, setMotifJustification] = useState('');
  const [erreurJustification, setErreurJustification] = useState<string | null>(null);

  const [modaleDiscipline, setModaleDiscipline] = useState(false);
  const [disciplineEnEdition, setDisciplineEnEdition] = useState<Discipline | null>(null);
  const [formulaireDiscipline, setFormulaireDiscipline] = useState<FormulaireDiscipline>({
    eleveId: '',
    date: aujourdhui,
    type: 'Observation',
    description: '',
    sanction: '',
  });
  const [erreurDiscipline, setErreurDiscipline] = useState<string | null>(null);
  const [enregistrement, setEnregistrement] = useState(false);

  const nomClasse = (id: string) => classes.items.find((classe) => classe.id === id)?.nom ?? 'Classe';
  const trouverEleve = (id: string) => eleves.items.find((eleve) => eleve.id === id);
  const classeDEleve = (eleveId: string) => trouverEleve(eleveId)?.classeId ?? '';
  const classeAbsence = (absence: Absence) => absence.classeId || classeDEleve(absence.eleveId);
  const classeDiscipline = (incident: Discipline) => incident.classeId || classeDEleve(incident.eleveId);
  const nomEleve = (id: string) => {
    const eleve = trouverEleve(id);
    return eleve ? `${eleve.prenom} ${eleve.nom}` : 'Élève inconnu';
  };

  const absencesFiltrees = useMemo(() => {
    return absences.items
      .filter((absence) => !filtreClasse || classeAbsence(absence) === filtreClasse)
      .filter((absence) => {
        if (filtreStatut === 'a_justifier') return !absence.justifie;
        if (filtreStatut === 'justifie') return absence.justifie;
        return true;
      })
      .filter((absence) =>
        correspondRecherche(recherche, nomEleve(absence.eleveId), absence.motif, absence.duree),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [absences.items, filtreClasse, filtreStatut, recherche, eleves.items]);

  const stats = statistiquesAbsences(absences.items);

  const disciplineFiltrees = useMemo(() => {
    return discipline.items
      .filter((incident) => !filtreClasse || classeDiscipline(incident) === filtreClasse)
      .filter((incident) =>
        correspondRecherche(
          recherche,
          nomEleve(incident.eleveId),
          incident.type,
          incident.description,
          incident.sanction,
          incident.signalePar,
        ),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [discipline.items, filtreClasse, recherche, eleves.items]);

  const ouvrirAbsence = (absence: Absence | null) => {
    setAbsenceEnEdition(absence);
    setFormulaireAbsence(
      absence
        ? {
            eleveId: absence.eleveId,
            type: absence.type,
            date: absence.date,
            duree: absence.duree ?? '',
            motif: absence.motif ?? '',
            justifie: absence.justifie,
          }
        : {
            eleveId: eleves.items[0]?.id ?? '',
            type: 'absence',
            date: aujourdhui,
            duree: '',
            motif: '',
            justifie: false,
          },
    );
    setErreurAbsence(null);
    setModaleAbsence(true);
  };

  const enregistrerAbsence = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setRetour(null);
    if (!formulaireAbsence.eleveId || !formulaireAbsence.date) {
      setErreurAbsence('Choisissez un élève et une date.');
      return;
    }
    if (formulaireAbsence.justifie && !formulaireAbsence.motif.trim()) {
      setErreurAbsence('Indiquez le motif du justificatif.');
      return;
    }
    const eleve = trouverEleve(formulaireAbsence.eleveId);
    if (!eleve) {
      setErreurAbsence('L’élève sélectionné est introuvable.');
      return;
    }
    const donnees = {
      eleveId: eleve.id,
      classeId: eleve.classeId,
      date: formulaireAbsence.date,
      type: formulaireAbsence.type,
      duree: formulaireAbsence.duree.trim() || undefined,
      justifie: formulaireAbsence.justifie,
      motif: formulaireAbsence.motif.trim() || undefined,
      justifiePar: formulaireAbsence.justifie ? nomUtilisateur : undefined,
      dateJustification: formulaireAbsence.justifie ? aujourdhui : undefined,
    };
    setEnregistrement(true);
    setErreurAbsence(null);
    try {
      if (absenceEnEdition) {
        await absences.modifier(absenceEnEdition.id, donnees);
        setRetour({ message: 'L’absence ou le retard a été mis à jour.', erreur: false });
      } else {
        await absences.creer(donnees);
        setRetour({
          message:
            donnees.type === 'retard'
              ? `Le retard de ${nomEleve(eleve.id)} a été enregistré.`
              : `L’absence de ${nomEleve(eleve.id)} a été enregistrée.`,
          erreur: false,
        });
      }
      setModaleAbsence(false);
    } catch (erreur) {
      setErreurAbsence(messageErreur(erreur));
    } finally {
      setEnregistrement(false);
    }
  };

  const ouvrirJustification = (absence: Absence) => {
    setJustification(absence);
    setMotifJustification(absence.motif ?? '');
    setErreurJustification(null);
  };

  const confirmerJustification = async (evenement: FormEvent) => {
    evenement.preventDefault();
    if (!justification) return;
    if (!motifJustification.trim()) {
      setErreurJustification('Indiquez le motif ou la référence du justificatif.');
      return;
    }
    setEnregistrement(true);
    setErreurJustification(null);
    setRetour(null);
    try {
      await absences.modifier(justification.id, {
        justifie: true,
        motif: motifJustification.trim(),
        justifiePar: nomUtilisateur,
        dateJustification: aujourdhui,
      });
      setRetour({
        message: `${
          justification.type === 'retard' ? 'Le retard' : 'L’absence'
        } de ${nomEleve(justification.eleveId)} est ${
          justification.type === 'retard' ? 'justifié' : 'justifiée'
        }.`,
        erreur: false,
      });
      setJustification(null);
    } catch (erreur) {
      setErreurJustification(messageErreur(erreur));
    } finally {
      setEnregistrement(false);
    }
  };

  const supprimerAbsence = async (absence: Absence) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Supprimer cette absence ou ce retard ?')
    ) {
      return;
    }
    setRetour(null);
    try {
      await absences.supprimer(absence.id);
      setRetour({ message: 'L’enregistrement a été supprimé.', erreur: false });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    }
  };

  const ouvrirDiscipline = (incident: Discipline | null) => {
    setDisciplineEnEdition(incident);
    setFormulaireDiscipline(
      incident
        ? {
            eleveId: incident.eleveId,
            date: incident.date,
            type: incident.type,
            description: incident.description,
            sanction: incident.sanction ?? '',
          }
        : {
            eleveId: eleves.items[0]?.id ?? '',
            date: aujourdhui,
            type: 'Observation',
            description: '',
            sanction: '',
          },
    );
    setErreurDiscipline(null);
    setModaleDiscipline(true);
  };

  const enregistrerDiscipline = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setRetour(null);
    if (!formulaireDiscipline.eleveId || !formulaireDiscipline.date) {
      setErreurDiscipline('Choisissez un élève et une date.');
      return;
    }
    if (!formulaireDiscipline.description.trim()) {
      setErreurDiscipline('Décrivez l’incident ou l’observation.');
      return;
    }
    const eleve = trouverEleve(formulaireDiscipline.eleveId);
    if (!eleve) {
      setErreurDiscipline('L’élève sélectionné est introuvable.');
      return;
    }
    const donnees = {
      eleveId: eleve.id,
      classeId: eleve.classeId,
      date: formulaireDiscipline.date,
      type: formulaireDiscipline.type,
      description: formulaireDiscipline.description.trim(),
      sanction: formulaireDiscipline.sanction.trim() || undefined,
      signalePar: disciplineEnEdition?.signalePar ?? nomUtilisateur,
    };
    setEnregistrement(true);
    setErreurDiscipline(null);
    try {
      if (disciplineEnEdition) {
        await discipline.modifier(disciplineEnEdition.id, donnees);
        setRetour({ message: 'L’entrée disciplinaire a été mise à jour.', erreur: false });
      } else {
        await discipline.creer(donnees);
        setRetour({ message: `L’entrée disciplinaire pour ${nomEleve(eleve.id)} a été enregistrée.`, erreur: false });
      }
      setModaleDiscipline(false);
    } catch (erreur) {
      setErreurDiscipline(messageErreur(erreur));
    } finally {
      setEnregistrement(false);
    }
  };

  const supprimerDiscipline = async (incident: Discipline) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Supprimer cette entrée disciplinaire ?')
    ) {
      return;
    }
    setRetour(null);
    try {
      await discipline.supprimer(incident.id);
      setRetour({ message: 'L’entrée disciplinaire a été supprimée.', erreur: false });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    }
  };

  const chargementInitial =
    (absences.chargement && absences.items.length === 0) ||
    (discipline.chargement && discipline.items.length === 0 && onglet === 'discipline');

  return (
    <section className="pile" aria-label="Absences et discipline">
      <PageEntete
        surtitre="Vie scolaire"
        titre="Absences et discipline"
        description="Enregistrez les absences et retards, justifiez-les et consignez les observations disciplinaires."
        actions={
          onglet === 'absences' ? (
            <button
              type="button"
              className="bouton"
              onClick={() => ouvrirAbsence(null)}
              disabled={eleves.items.length === 0}
            >
              <Icone nom="plus" taille={16} />
              Enregistrer une absence
            </button>
          ) : (
            <button
              type="button"
              className="bouton"
              onClick={() => ouvrirDiscipline(null)}
              disabled={eleves.items.length === 0}
            >
              <Icone nom="plus" taille={16} />
              Enregistrer un incident
            </button>
          )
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
        etiquette="Absences et discipline"
        actif={onglet}
        onChange={(id) => {
          setOnglet(id as 'absences' | 'discipline');
          setRecherche('');
        }}
        onglets={[
          { id: 'absences', libelle: 'Absences et retards', compteur: absences.items.length },
          { id: 'discipline', libelle: 'Discipline', compteur: discipline.items.length },
        ]}
      />

      {onglet === 'absences' ? (
        <div role="tabpanel" id="panneau-absences" aria-labelledby="onglet-absences" className="pile">
          {absences.erreur || eleves.erreur ? (
            <ErreurRessource
              erreur={absences.erreur ?? eleves.erreur ?? ''}
              onReessayer={() => {
                void absences.rafraichir();
                void eleves.rafraichir();
              }}
            />
          ) : null}

          {chargementInitial ? (
            <Chargement lignes={4} message="Chargement des absences…" />
          ) : eleves.items.length === 0 ? (
            <EtatVide
              titre="Aucun élève inscrit"
              description="Inscrivez des élèves avant d’enregistrer des absences ou des retards."
            />
          ) : (
            <>
              <div className="grille-stats">
                <div className="carte-stat">
                  <span className="carte-stat-valeur chiffres">{stats.absences}</span>
                  <span className="carte-stat-libelle">Absences</span>
                  <span className="carte-stat-note">{pluriel(stats.retards, 'retard', 'retards')}</span>
                </div>
                <div className={`carte-stat${stats.nonJustifiees > 0 ? ' carte-stat-action' : ''}`}>
                  <span className="carte-stat-valeur chiffres">{stats.nonJustifiees}</span>
                  <span className="carte-stat-libelle">À justifier</span>
                  <span className="carte-stat-note">{pluriel(stats.justifiees, 'justifié', 'justifiés')}</span>
                </div>
                <div className="carte-stat">
                  <span className="carte-stat-valeur chiffres">{stats.total}</span>
                  <span className="carte-stat-libelle">Total enregistré</span>
                  <span className="carte-stat-note">Absences et retards confondus</span>
                </div>
              </div>

              <div className="filtres-rangee">
                <div className="champ">
                  <label htmlFor="filtre-classe-absences">Classe</label>
                  <select
                    id="filtre-classe-absences"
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
                  <label htmlFor="filtre-statut-absences">Justification</label>
                  <select
                    id="filtre-statut-absences"
                    value={filtreStatut}
                    onChange={(evenement) =>
                      setFiltreStatut(evenement.target.value as '' | 'a_justifier' | 'justifie')
                    }
                  >
                    <option value="">Tous les statuts</option>
                    <option value="a_justifier">À justifier</option>
                    <option value="justifie">Justifiés</option>
                  </select>
                </div>
                <div className="champ">
                  <label htmlFor="recherche-absences">Rechercher</label>
                  <input
                    id="recherche-absences"
                    type="search"
                    placeholder="Élève, motif…"
                    value={recherche}
                    onChange={(evenement) => setRecherche(evenement.target.value)}
                  />
                </div>
              </div>

              {absences.items.length === 0 ? (
                <EtatVide
                  titre="Aucune absence ni retard enregistré"
                  description="Utilisez le bouton pour consigner une absence ou un retard."
                />
              ) : absencesFiltrees.length === 0 ? (
                <EtatVide titre="Aucun résultat" description="Modifiez les filtres ou la recherche." />
              ) : (
                <div className="tableau-enveloppe">
                  <table className="tableau">
                    <caption>Absences et retards enregistrés</caption>
                    <thead>
                      <tr>
                        <th scope="col">Élève</th>
                        <th scope="col">Classe</th>
                        <th scope="col">Type</th>
                        <th scope="col">Date</th>
                        <th scope="col">Durée</th>
                        <th scope="col">Justification</th>
                        <th scope="col" className="colonne-actions">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {absencesFiltrees.map((absence) => (
                        <tr key={absence.id}>
                          <td className="cellule-principale">{nomEleve(absence.eleveId)}</td>
                          <td>{nomClasse(classeAbsence(absence))}</td>
                          <td>
                            <Badge variante={absence.type === 'retard' ? 'attente' : 'neutre'}>
                              {absence.type === 'retard' ? 'Retard' : 'Absence'}
                            </Badge>
                          </td>
                          <td className="cellule-nombre">{formatDateCourte(absence.date)}</td>
                          <td>{absence.duree || '—'}</td>
                          <td>
                            {absence.justifie ? (
                              <div className="pile-serre">
                                <Badge variante="succes">Justifié</Badge>
                                {absence.motif ? (
                                  <span className="texte-secondaire">{absence.motif}</span>
                                ) : null}
                              </div>
                            ) : (
                              <div className="pile-serre">
                                <Badge variante="danger">À justifier</Badge>
                                {absence.motif ? (
                                  <span className="texte-secondaire">{absence.motif}</span>
                                ) : null}
                              </div>
                            )}
                          </td>
                          <td className="colonne-actions">
                            <div className="rangee" style={{ justifyContent: 'flex-end' }}>
                              {!absence.justifie ? (
                                <button
                                  type="button"
                                  className="bouton bouton-accent bouton-petit"
                                  onClick={() => ouvrirJustification(absence)}
                                >
                                  <Icone nom="check" taille={14} />
                                  Justifier
                                </button>
                              ) : null}
                              <button
                                type="button"
                                className="bouton bouton-secondaire bouton-petit"
                                onClick={() => ouvrirAbsence(absence)}
                                aria-label={`Modifier l’enregistrement de ${nomEleve(absence.eleveId)}`}
                              >
                                <Icone nom="crayon" taille={14} />
                                Modifier
                              </button>
                              <button
                                type="button"
                                className="bouton bouton-danger bouton-petit"
                                onClick={() => {
                                  void supprimerAbsence(absence);
                                }}
                                aria-label={`Supprimer l’enregistrement de ${nomEleve(absence.eleveId)}`}
                              >
                                <Icone nom="corbeille" taille={14} />
                                Supprimer
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div role="tabpanel" id="panneau-discipline" aria-labelledby="onglet-discipline" className="pile">
          {discipline.erreur || eleves.erreur ? (
            <ErreurRessource
              erreur={discipline.erreur ?? eleves.erreur ?? ''}
              onReessayer={() => {
                void discipline.rafraichir();
                void eleves.rafraichir();
              }}
            />
          ) : null}
          {discipline.chargement && discipline.items.length === 0 ? (
            <Chargement lignes={4} message="Chargement du suivi disciplinaire…" />
          ) : eleves.items.length === 0 ? (
            <EtatVide
              titre="Aucun élève inscrit"
              description="Inscrivez des élèves avant de consigner une observation disciplinaire."
            />
          ) : (
            <>
              <div className="filtres-rangee">
                <div className="champ">
                  <label htmlFor="filtre-classe-discipline">Classe</label>
                  <select
                    id="filtre-classe-discipline"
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
                  <label htmlFor="recherche-discipline">Rechercher</label>
                  <input
                    id="recherche-discipline"
                    type="search"
                    placeholder="Élève, description, sanction…"
                    value={recherche}
                    onChange={(evenement) => setRecherche(evenement.target.value)}
                  />
                </div>
              </div>
              {discipline.items.length === 0 ? (
                <EtatVide
                  titre="Aucun incident disciplinaire"
                  description="Les observations, avertissements et retenues apparaîtront ici."
                />
              ) : disciplineFiltrees.length === 0 ? (
                <EtatVide titre="Aucun résultat" description="Modifiez les filtres ou la recherche." />
              ) : (
                <div className="tableau-enveloppe">
                  <table className="tableau">
                    <caption>Suivi disciplinaire</caption>
                    <thead>
                      <tr>
                        <th scope="col">Élève</th>
                        <th scope="col">Classe</th>
                        <th scope="col">Date</th>
                        <th scope="col">Type</th>
                        <th scope="col">Description</th>
                        <th scope="col">Sanction</th>
                        <th scope="col">Signalé par</th>
                        <th scope="col" className="colonne-actions">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {disciplineFiltrees.map((incident) => (
                        <tr key={incident.id}>
                          <td className="cellule-principale">{nomEleve(incident.eleveId)}</td>
                          <td>{nomClasse(classeDiscipline(incident))}</td>
                          <td className="cellule-nombre">{formatDateCourte(incident.date)}</td>
                          <td>
                            <Badge variante="violet">{incident.type}</Badge>
                          </td>
                          <td>{incident.description}</td>
                          <td>{incident.sanction || '—'}</td>
                          <td>{incident.signalePar || '—'}</td>
                          <td className="colonne-actions">
                            <div className="rangee" style={{ justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="bouton bouton-secondaire bouton-petit"
                                onClick={() => ouvrirDiscipline(incident)}
                                aria-label={`Modifier l’entrée disciplinaire de ${nomEleve(incident.eleveId)}`}
                              >
                                <Icone nom="crayon" taille={14} />
                                Modifier
                              </button>
                              <button
                                type="button"
                                className="bouton bouton-danger bouton-petit"
                                onClick={() => {
                                  void supprimerDiscipline(incident);
                                }}
                                aria-label={`Supprimer l’entrée disciplinaire de ${nomEleve(incident.eleveId)}`}
                              >
                                <Icone nom="corbeille" taille={14} />
                                Supprimer
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {modaleAbsence ? (
        <Modale
          titre={absenceEnEdition ? 'Modifier une absence ou un retard' : 'Enregistrer une absence ou un retard'}
          onFermer={() => setModaleAbsence(false)}
          large
        >
          <form className="formulaire" onSubmit={enregistrerAbsence} noValidate>
            {erreurAbsence ? (
              <Banniere type="erreur">
                <span>{erreurAbsence}</span>
              </Banniere>
            ) : null}
            <div className="grille-champs">
              <div className="champ">
                <label htmlFor="absence-eleve">Élève</label>
                <select
                  id="absence-eleve"
                  value={formulaireAbsence.eleveId}
                  onChange={(evenement) =>
                    setFormulaireAbsence({ ...formulaireAbsence, eleveId: evenement.target.value })
                  }
                  required
                >
                  <option value="">Choisir un élève</option>
                  {eleves.items.map((eleve) => (
                    <option key={eleve.id} value={eleve.id}>
                      {eleve.prenom} {eleve.nom} — {nomClasse(eleve.classeId)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="champ">
                <label htmlFor="absence-type">Type</label>
                <select
                  id="absence-type"
                  value={formulaireAbsence.type}
                  onChange={(evenement) =>
                    setFormulaireAbsence({
                      ...formulaireAbsence,
                      type: evenement.target.value as TypeAbsence,
                    })
                  }
                >
                  <option value="absence">Absence</option>
                  <option value="retard">Retard</option>
                </select>
              </div>
              <div className="champ">
                <label htmlFor="absence-date">Date</label>
                <input
                  id="absence-date"
                  type="date"
                  value={formulaireAbsence.date}
                  onChange={(evenement) =>
                    setFormulaireAbsence({ ...formulaireAbsence, date: evenement.target.value })
                  }
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="absence-duree">Durée</label>
                <input
                  id="absence-duree"
                  value={formulaireAbsence.duree}
                  onChange={(evenement) =>
                    setFormulaireAbsence({ ...formulaireAbsence, duree: evenement.target.value })
                  }
                  placeholder="Journée, 2 heures, 10 min…"
                />
              </div>
            </div>
            <div className="champ">
              <label htmlFor="absence-motif">Motif ou justificatif</label>
              <textarea
                id="absence-motif"
                value={formulaireAbsence.motif}
                onChange={(evenement) =>
                  setFormulaireAbsence({ ...formulaireAbsence, motif: evenement.target.value })
                }
                placeholder="Maladie, rendez-vous médical, raison familiale…"
              />
            </div>
            <label className="case">
              <input
                type="checkbox"
                checked={formulaireAbsence.justifie}
                onChange={(evenement) =>
                  setFormulaireAbsence({ ...formulaireAbsence, justifie: evenement.target.checked })
                }
              />
              <span>Absence ou retard justifié (le motif devient obligatoire)</span>
            </label>
            <div className="actions-formulaire">
              <button type="button" className="bouton bouton-secondaire" onClick={() => setModaleAbsence(false)}>
                Annuler
              </button>
              <button type="submit" className="bouton" disabled={enregistrement}>
                {enregistrement
                  ? 'Enregistrement…'
                  : absenceEnEdition
                    ? 'Enregistrer les modifications'
                    : 'Enregistrer'}
              </button>
            </div>
          </form>
        </Modale>
      ) : null}

      {justification ? (
        <Modale
          titre="Justifier l’absence ou le retard"
          sousTitre={`${nomEleve(justification.eleveId)} — ${formatDateCourte(justification.date)}`}
          onFermer={() => setJustification(null)}
        >
          <form className="formulaire" onSubmit={confirmerJustification} noValidate>
            {erreurJustification ? (
              <Banniere type="erreur">
                <span>{erreurJustification}</span>
              </Banniere>
            ) : null}
            <div className="champ">
              <label htmlFor="motif-justification">Motif du justificatif</label>
              <textarea
                id="motif-justification"
                value={motifJustification}
                onChange={(evenement) => setMotifJustification(evenement.target.value)}
                placeholder="Certificat médical, rendez-vous, raison familiale…"
                aria-invalid={erreurJustification ? 'true' : undefined}
                required
              />
            </div>
            <p className="texte-secondaire">
              Le justificatif sera enregistré au nom de {nomUtilisateur}, à la date du {formatDateCourte(aujourdhui)}.
            </p>
            <div className="actions-formulaire">
              <button type="button" className="bouton bouton-secondaire" onClick={() => setJustification(null)}>
                Annuler
              </button>
              <button type="submit" className="bouton" disabled={enregistrement}>
                {enregistrement ? 'Enregistrement…' : 'Valider le justificatif'}
              </button>
            </div>
          </form>
        </Modale>
      ) : null}

      {modaleDiscipline ? (
        <Modale
          titre={disciplineEnEdition ? 'Modifier une entrée disciplinaire' : 'Enregistrer un incident'}
          onFermer={() => setModaleDiscipline(false)}
          large
        >
          <form className="formulaire" onSubmit={enregistrerDiscipline} noValidate>
            {erreurDiscipline ? (
              <Banniere type="erreur">
                <span>{erreurDiscipline}</span>
              </Banniere>
            ) : null}
            <div className="grille-champs">
              <div className="champ">
                <label htmlFor="discipline-eleve">Élève</label>
                <select
                  id="discipline-eleve"
                  value={formulaireDiscipline.eleveId}
                  onChange={(evenement) =>
                    setFormulaireDiscipline({ ...formulaireDiscipline, eleveId: evenement.target.value })
                  }
                  required
                >
                  <option value="">Choisir un élève</option>
                  {eleves.items.map((eleve) => (
                    <option key={eleve.id} value={eleve.id}>
                      {eleve.prenom} {eleve.nom} — {nomClasse(eleve.classeId)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="champ">
                <label htmlFor="discipline-date">Date</label>
                <input
                  id="discipline-date"
                  type="date"
                  value={formulaireDiscipline.date}
                  onChange={(evenement) =>
                    setFormulaireDiscipline({ ...formulaireDiscipline, date: evenement.target.value })
                  }
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="discipline-type">Type</label>
                <select
                  id="discipline-type"
                  value={formulaireDiscipline.type}
                  onChange={(evenement) =>
                    setFormulaireDiscipline({ ...formulaireDiscipline, type: evenement.target.value })
                  }
                >
                  <option value="Observation">Observation</option>
                  <option value="Avertissement">Avertissement</option>
                  <option value="Retenue">Retenue</option>
                  <option value="Exclusion temporaire">Exclusion temporaire</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>
              <div className="champ">
                <label htmlFor="discipline-sanction">Sanction ou mesure</label>
                <input
                  id="discipline-sanction"
                  value={formulaireDiscipline.sanction}
                  onChange={(evenement) =>
                    setFormulaireDiscipline({ ...formulaireDiscipline, sanction: evenement.target.value })
                  }
                  placeholder="Rappel des règles, convocation…"
                />
              </div>
            </div>
            <div className="champ">
              <label htmlFor="discipline-description">Description</label>
              <textarea
                id="discipline-description"
                value={formulaireDiscipline.description}
                onChange={(evenement) =>
                  setFormulaireDiscipline({ ...formulaireDiscipline, description: evenement.target.value })
                }
                aria-invalid={erreurDiscipline ? 'true' : undefined}
                required
              />
            </div>
            <div className="actions-formulaire">
              <button
                type="button"
                className="bouton bouton-secondaire"
                onClick={() => setModaleDiscipline(false)}
              >
                Annuler
              </button>
              <button type="submit" className="bouton" disabled={enregistrement}>
                {enregistrement
                  ? 'Enregistrement…'
                  : disciplineEnEdition
                    ? 'Enregistrer les modifications'
                    : 'Enregistrer l’incident'}
              </button>
            </div>
          </form>
        </Modale>
      ) : null}
    </section>
  );
}
