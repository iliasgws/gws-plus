import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { messageErreur } from '../api/client';
import type { Creneau, JourSemaine } from '../api/types';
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
import {
  creneauValide,
  detecterConflitsCreneaux,
  heureEnMinutes,
} from '../logique/calculs';
import { nomComplet, pluriel } from '../logique/format';
import { LIBELLES_JOURS } from '../logique/libelles';

const JOURS: JourSemaine[] = [1, 2, 3, 4, 5, 6];
const HEURES_DEFAUT = ['08:00', '09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];

interface FormulaireCreneau {
  jour: JourSemaine;
  debut: string;
  fin: string;
  classeId: string;
  matiereId: string;
  enseignantId: string;
  salle: string;
}

function minutesEnHeure(minutes: number): string {
  const heures = Math.floor(minutes / 60);
  const reste = minutes % 60;
  return `${String(heures).padStart(2, '0')}:${String(reste).padStart(2, '0')}`;
}

function heureSuivante(heure: string): string {
  const minutes = heureEnMinutes(heure);
  if (Number.isNaN(minutes)) return '09:00';
  return minutesEnHeure(Math.min(minutes + 60, 23 * 60 + 59));
}

export function EmploiDuTemps() {
  const classes = useRessource('classes');
  const matieres = useRessource('matieres');
  const enseignants = useRessource('enseignants');
  const creneaux = useRessource('emploi-du-temps');
  const [searchParams] = useSearchParams();
  const classeParam = searchParams.get('classe') ?? '';

  const [filtreClasse, setFiltreClasse] = useState(classeParam);
  const [filtreEnseignant, setFiltreEnseignant] = useState('');
  const [modaleOuverte, setModaleOuverte] = useState(false);
  const [creneauEnEdition, setCreneauEnEdition] = useState<Creneau | null>(null);
  const [formulaire, setFormulaire] = useState<FormulaireCreneau>({
    jour: 1,
    debut: '08:00',
    fin: '09:00',
    classeId: '',
    matiereId: '',
    enseignantId: '',
    salle: '',
  });
  const [erreurFormulaire, setErreurFormulaire] = useState<string | null>(null);
  const [conflits, setConflits] = useState<string[]>([]);
  const [enregistrement, setEnregistrement] = useState(false);
  const [retour, setRetour] = useState<string | null>(null);

  useEffect(() => {
    if (classeParam) setFiltreClasse(classeParam);
  }, [classeParam]);

  const nomClasse = (id: string) => classes.items.find((classe) => classe.id === id)?.nom ?? 'Classe';
  const nomMatiere = (id: string) => matieres.items.find((matiere) => matiere.id === id)?.nom ?? 'Matière';
  const nomEnseignant = (id: string) => {
    const enseignant = enseignants.items.find((element) => element.id === id);
    return enseignant ? nomComplet(enseignant) : 'Enseignant';
  };

  const creneauxFiltres = useMemo(() => {
    return creneaux.items
      .filter((creneau) => !filtreClasse || creneau.classeId === filtreClasse)
      .filter((creneau) => !filtreEnseignant || creneau.enseignantId === filtreEnseignant)
      .sort((a, b) => a.jour - b.jour || a.debut.localeCompare(b.debut));
  }, [creneaux.items, filtreClasse, filtreEnseignant]);

  const heures = useMemo(() => {
    const ensemble = new Set<string>(HEURES_DEFAUT);
    for (const creneau of creneauxFiltres) ensemble.add(creneau.debut);
    return Array.from(ensemble).sort();
  }, [creneauxFiltres]);

  const ouvrirCreation = (jour: JourSemaine = 1, debut = '08:00', salle = '') => {
    setCreneauEnEdition(null);
    setFormulaire({
      jour,
      debut,
      fin: heureSuivante(debut),
      classeId: filtreClasse || classes.items[0]?.id || '',
      matiereId: matieres.items[0]?.id || '',
      enseignantId: filtreEnseignant || enseignants.items[0]?.id || '',
      salle,
    });
    setErreurFormulaire(null);
    setConflits([]);
    setModaleOuverte(true);
  };

  const ouvrirEdition = (creneau: Creneau) => {
    setCreneauEnEdition(creneau);
    setFormulaire({
      jour: creneau.jour,
      debut: creneau.debut,
      fin: creneau.fin,
      classeId: creneau.classeId,
      matiereId: creneau.matiereId,
      enseignantId: creneau.enseignantId,
      salle: creneau.salle ?? '',
    });
    setErreurFormulaire(null);
    setConflits([]);
    setModaleOuverte(true);
  };

  const enregistrer = async (evenement: FormEvent) => {
    evenement.preventDefault();
    setRetour(null);
    const validation = creneauValide(formulaire);
    if (!validation.valide) {
      setErreurFormulaire(validation.message ?? 'Le créneau est incomplet.');
      setConflits([]);
      return;
    }
    const candidat = {
      id: creneauEnEdition?.id ?? '',
      jour: formulaire.jour,
      debut: formulaire.debut,
      fin: formulaire.fin,
      classeId: formulaire.classeId,
      matiereId: formulaire.matiereId,
      enseignantId: formulaire.enseignantId,
      salle: formulaire.salle.trim() || undefined,
    };
    const libelles = {
      classes: Object.fromEntries(classes.items.map((classe) => [classe.id, classe.nom])),
      enseignants: Object.fromEntries(
        enseignants.items.map((enseignant) => [enseignant.id, nomComplet(enseignant)]),
      ),
    };
    const conflitsTrouves = detecterConflitsCreneaux(
      creneaux.items,
      candidat,
      creneauEnEdition?.id,
      libelles,
    );
    if (conflitsTrouves.length > 0) {
      setConflits(conflitsTrouves.map((conflit) => conflit.message));
      setErreurFormulaire('Ce créneau entre en conflit avec un autre cours. Corrigez le jour, l’horaire, la salle ou l’enseignant.');
      return;
    }
    setEnregistrement(true);
    setErreurFormulaire(null);
    setConflits([]);
    const donnees = {
      jour: candidat.jour,
      debut: candidat.debut,
      fin: candidat.fin,
      classeId: candidat.classeId,
      matiereId: candidat.matiereId,
      enseignantId: candidat.enseignantId,
      salle: candidat.salle,
    };
    try {
      if (creneauEnEdition) {
        await creneaux.modifier(creneauEnEdition.id, donnees);
        setRetour(
          `Le créneau de ${LIBELLES_JOURS[donnees.jour]} ${donnees.debut}–${donnees.fin} a été modifié.`,
        );
      } else {
        await creneaux.creer(donnees);
        setRetour(
          `Le créneau de ${LIBELLES_JOURS[donnees.jour]} ${donnees.debut}–${donnees.fin} a été ajouté.`,
        );
      }
      setModaleOuverte(false);
    } catch (erreur) {
      setErreurFormulaire(messageErreur(erreur));
    } finally {
      setEnregistrement(false);
    }
  };

  const supprimer = async () => {
    if (!creneauEnEdition) return;
    if (
      typeof window !== 'undefined' &&
      !window.confirm('Supprimer ce créneau de l’emploi du temps ?')
    ) {
      return;
    }
    setEnregistrement(true);
    try {
      await creneaux.supprimer(creneauEnEdition.id);
      setRetour('Le créneau a été supprimé.');
      setModaleOuverte(false);
    } catch (erreur) {
      setErreurFormulaire(messageErreur(erreur));
    } finally {
      setEnregistrement(false);
    }
  };

  const trouverCellule = (jour: JourSemaine, heure: string) =>
    creneauxFiltres.filter((creneau) => creneau.jour === jour && creneau.debut === heure);

  return (
    <section className="pile" aria-label="Emploi du temps">
      <PageEntete
        surtitre="Vie scolaire"
        titre="Emploi du temps"
        description="Vue hebdomadaire du lundi au samedi. Sélectionnez un cours pour le modifier."
        actions={
          <button
            type="button"
            className="bouton"
            onClick={() => ouvrirCreation(filtreClasse ? 1 : 1, '08:00')}
            disabled={classes.items.length === 0 || matieres.items.length === 0 || enseignants.items.length === 0}
          >
            <Icone nom="plus" taille={16} />
            Nouveau créneau
          </button>
        }
      />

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
          <label htmlFor="edt-classe">Classe</label>
          <select
            id="edt-classe"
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
          <label htmlFor="edt-enseignant">Enseignant</label>
          <select
            id="edt-enseignant"
            value={filtreEnseignant}
            onChange={(evenement) => setFiltreEnseignant(evenement.target.value)}
          >
            <option value="">Tous les enseignants</option>
            {enseignants.items.map((enseignant) => (
              <option key={enseignant.id} value={enseignant.id}>
                {nomComplet(enseignant)}
              </option>
            ))}
          </select>
        </div>
        <p className="texte-secondaire" role="status">
          {pluriel(creneauxFiltres.length, 'créneau affiché', 'créneaux affichés')}
        </p>
      </div>

      {creneaux.erreur || classes.erreur || matieres.erreur || enseignants.erreur ? (
        <ErreurRessource
          erreur={creneaux.erreur ?? classes.erreur ?? matieres.erreur ?? enseignants.erreur ?? ''}
          onReessayer={() => {
            void creneaux.rafraichir();
            void classes.rafraichir();
            void matieres.rafraichir();
            void enseignants.rafraichir();
          }}
        />
      ) : null}

      {creneaux.chargement && creneaux.items.length === 0 ? (
        <Chargement lignes={4} message="Chargement de l’emploi du temps…" />
      ) : classes.items.length === 0 || matieres.items.length === 0 || enseignants.items.length === 0 ? (
        <EtatVide
          titre="L’emploi du temps ne peut pas encore être construit"
          description="L’administration doit d’abord enregistrer au moins une classe, une matière et un enseignant."
        />
      ) : creneaux.items.length === 0 ? (
        <EtatVide
          titre="Aucun créneau enregistré"
          description="Ajoutez le premier cours de la semaine."
          action={
            <button type="button" className="bouton" onClick={() => ouvrirCreation(1, '08:00')}>
              Nouveau créneau
            </button>
          }
        />
      ) : (
        <>
          <div className="grille-edt edt-bureau" role="table" aria-label="Emploi du temps hebdomadaire">
            <div className="edt-colonne-titre" role="columnheader" aria-label="Horaire" />
            {JOURS.map((jour) => (
              <div className="edt-colonne-titre" key={jour} role="columnheader">
                {LIBELLES_JOURS[jour]}
              </div>
            ))}
            {heures.map((heure) => (
              <div key={heure} style={{ display: 'contents' }}>
                <div className="edt-heure" role="rowheader">
                  {heure}
                </div>
                {JOURS.map((jour) => {
                  const cours = trouverCellule(jour, heure);
                  return (
                    <div className="edt-cellule" key={`${jour}-${heure}`} role="cell">
                      {cours.map((creneau) => (
                        <button
                          type="button"
                          key={creneau.id}
                          className="edt-cours"
                          onClick={() => ouvrirEdition(creneau)}
                          aria-label={`Modifier le cours de ${nomMatiere(creneau.matiereId)} pour ${nomClasse(
                            creneau.classeId,
                          )} de ${creneau.debut} à ${creneau.fin}`}
                        >
                          <strong>{nomMatiere(creneau.matiereId)}</strong>
                          <span className="edt-meta">{nomClasse(creneau.classeId)}</span>
                          <span className="edt-meta">
                            {nomEnseignant(creneau.enseignantId)}
                            {creneau.salle ? ` · ${creneau.salle}` : ''}
                          </span>
                        </button>
                      ))}
                      {cours.length === 0 ? (
                        <button
                          type="button"
                          className="bouton bouton-discret bouton-icone"
                          style={{ alignSelf: 'center' }}
                          onClick={() => ouvrirCreation(jour, heure)}
                          aria-label={`Ajouter un créneau le ${LIBELLES_JOURS[jour]} à ${heure}`}
                        >
                          <Icone nom="plus" taille={15} />
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="edt-mobile" aria-label="Emploi du temps par jour">
            {JOURS.map((jour) => {
              const coursDuJour = creneauxFiltres.filter((creneau) => creneau.jour === jour);
              return (
                <section className="carte" key={jour} aria-labelledby={`edt-jour-${jour}`}>
                  <div className="carte-entete">
                    <h2 className="carte-titre" id={`edt-jour-${jour}`}>
                      {LIBELLES_JOURS[jour]}
                    </h2>
                    <button
                      type="button"
                      className="bouton bouton-secondaire bouton-petit"
                      onClick={() => ouvrirCreation(jour, '08:00')}
                      aria-label={`Ajouter un créneau le ${LIBELLES_JOURS[jour]}`}
                    >
                      <Icone nom="plus" taille={14} />
                      Ajouter
                    </button>
                  </div>
                  {coursDuJour.length === 0 ? (
                    <p className="texte-secondaire">Aucun cours ce jour.</p>
                  ) : (
                    <ul className="liste-simple">
                      {coursDuJour.map((creneau) => (
                        <li key={creneau.id}>
                          <button
                            type="button"
                            className="edt-cours"
                            onClick={() => ouvrirEdition(creneau)}
                          >
                            <strong>
                              {creneau.debut} – {creneau.fin} · {nomMatiere(creneau.matiereId)}
                            </strong>
                            <span className="edt-meta">
                              {nomClasse(creneau.classeId)} · {nomEnseignant(creneau.enseignantId)}
                              {creneau.salle ? ` · ${creneau.salle}` : ''}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}

      {modaleOuverte ? (
        <Modale
          titre={creneauEnEdition ? 'Modifier le créneau' : 'Nouveau créneau'}
          sousTitre="Les conflits de classe, d’enseignant ou de salle sont signalés avant l’enregistrement."
          onFermer={() => setModaleOuverte(false)}
          large
        >
          <form className="formulaire" onSubmit={enregistrer} noValidate>
            {erreurFormulaire ? (
              <Banniere type="erreur">
                <span>{erreurFormulaire}</span>
              </Banniere>
            ) : null}
            {conflits.length > 0 ? (
              <Banniere type="erreur">
                <ul>
                  {conflits.map((conflit, index) => (
                    <li key={index}>{conflit}</li>
                  ))}
                </ul>
              </Banniere>
            ) : null}
            <div className="grille-champs-trois">
              <div className="champ">
                <label htmlFor="creneau-jour">Jour</label>
                <select
                  id="creneau-jour"
                  value={formulaire.jour}
                  onChange={(evenement) =>
                    setFormulaire({ ...formulaire, jour: Number(evenement.target.value) as JourSemaine })
                  }
                >
                  {JOURS.map((jour) => (
                    <option key={jour} value={jour}>
                      {LIBELLES_JOURS[jour]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="champ">
                <label htmlFor="creneau-debut">Début</label>
                <input
                  id="creneau-debut"
                  type="time"
                  value={formulaire.debut}
                  onChange={(evenement) => setFormulaire({ ...formulaire, debut: evenement.target.value })}
                  required
                />
              </div>
              <div className="champ">
                <label htmlFor="creneau-fin">Fin</label>
                <input
                  id="creneau-fin"
                  type="time"
                  value={formulaire.fin}
                  onChange={(evenement) => setFormulaire({ ...formulaire, fin: evenement.target.value })}
                  required
                />
              </div>
            </div>
            <div className="grille-champs">
              <div className="champ">
                <label htmlFor="creneau-classe">Classe</label>
                <select
                  id="creneau-classe"
                  value={formulaire.classeId}
                  onChange={(evenement) =>
                    setFormulaire({ ...formulaire, classeId: evenement.target.value })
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
                <label htmlFor="creneau-matiere">Matière</label>
                <select
                  id="creneau-matiere"
                  value={formulaire.matiereId}
                  onChange={(evenement) =>
                    setFormulaire({ ...formulaire, matiereId: evenement.target.value })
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
                <label htmlFor="creneau-enseignant">Enseignant</label>
                <select
                  id="creneau-enseignant"
                  value={formulaire.enseignantId}
                  onChange={(evenement) =>
                    setFormulaire({ ...formulaire, enseignantId: evenement.target.value })
                  }
                  required
                >
                  <option value="">Choisir un enseignant</option>
                  {enseignants.items.map((enseignant) => (
                    <option key={enseignant.id} value={enseignant.id}>
                      {nomComplet(enseignant)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="champ">
                <label htmlFor="creneau-salle">Salle</label>
                <input
                  id="creneau-salle"
                  value={formulaire.salle}
                  onChange={(evenement) => setFormulaire({ ...formulaire, salle: evenement.target.value })}
                  placeholder="Salle 12"
                />
              </div>
            </div>
            <div className="actions-formulaire">
              {creneauEnEdition ? (
                <button
                  type="button"
                  className="bouton bouton-danger"
                  onClick={() => {
                    void supprimer();
                  }}
                  disabled={enregistrement}
                  style={{ marginRight: 'auto' }}
                >
                  <Icone nom="corbeille" taille={15} />
                  Supprimer
                </button>
              ) : null}
              <button type="button" className="bouton bouton-secondaire" onClick={() => setModaleOuverte(false)}>
                Annuler
              </button>
              <button type="submit" className="bouton" disabled={enregistrement}>
                {enregistrement ? 'Enregistrement…' : creneauEnEdition ? 'Enregistrer' : 'Ajouter le créneau'}
              </button>
            </div>
          </form>
        </Modale>
      ) : null}
    </section>
  );
}
