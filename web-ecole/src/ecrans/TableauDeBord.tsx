import { Link } from 'react-router-dom';
import type { Actualite, Devoir } from '../api/types';
import {
  Banniere,
  Chargement,
  EtatVide,
  PageEntete,
} from '../composants/Composants';
import { useRessource } from '../contexte/EcoleContexte';
import { useSession } from '../contexte/SessionContexte';
import {
  moyenneClasse,
  statistiquesAbsences,
  statistiquesDemandes,
  trierParDate,
} from '../logique/calculs';
import {
  aujourdhuiIso,
  formatDateCourte,
  formatDateFr,
  formatJourEtDate,
  formatMoyenne,
  jourSemaineDeDate,
  nomComplet,
  pluriel,
} from '../logique/format';
import { LIBELLES_JOURS, LIBELLES_PUBLICATION } from '../logique/libelles';

function BlocDemandesAdmin() {
  const { items: demandes, chargement, erreur, rafraichir } = useRessource('demandes');
  const stats = statistiquesDemandes(demandes);
  if (chargement && demandes.length === 0) {
    return <Chargement lignes={2} message="Chargement des demandes…" />;
  }
  if (erreur) {
    return (
      <Banniere type="erreur">
        <span>{erreur}</span>{' '}
        <button type="button" className="lien-bouton" onClick={() => void rafraichir()}>
          Réessayer
        </button>
      </Banniere>
    );
  }
  return (
    <div className="pile">
      <div className="grille-stats">
        <Link
          to="/demandes"
          className={`carte-stat${stats.nouvelles > 0 ? ' carte-stat-action' : ''}`}
        >
          <span className="carte-stat-valeur">{stats.nouvelles}</span>
          <span className="carte-stat-libelle">Demandes nouvelles</span>
          <span className="carte-stat-note">{pluriel(stats.enCours, 'demande en cours', 'demandes en cours')}</span>
        </Link>
        <Link to="/demandes" className="carte-stat">
          <span className="carte-stat-valeur">{stats.traitees}</span>
          <span className="carte-stat-libelle">Demandes traitées</span>
          <span className="carte-stat-note">{pluriel(stats.total, 'demande au total', 'demandes au total')}</span>
        </Link>
      </div>
      <ul className="liste-simple">
        {trierParDate(demandes, 'desc')
          .slice(0, 3)
          .map((demande) => (
            <li key={demande.id}>
              <div className="ligne-principale">
                <Link to="/demandes">{demande.sujet}</Link>
                <span className="texte-secondaire">
                  {demande.demandeurNom} — {demande.categorie}
                </span>
              </div>
              <span
                className={`badge ${
                  demande.statut === 'nouvelle'
                    ? 'badge-danger'
                    : demande.statut === 'en_cours'
                      ? 'badge-attente'
                      : 'badge-succes'
                }`}
              >
                {demande.statut === 'nouvelle'
                  ? 'Nouvelle'
                  : demande.statut === 'en_cours'
                    ? 'En cours'
                    : demande.statut === 'traitee'
                      ? 'Traitée'
                      : 'Refusée'}
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}

export function TableauDeBord() {
  const { session, estAdmin } = useSession();
  const classes = useRessource('classes');
  const eleves = useRessource('eleves');
  const devoirs = useRessource('devoirs');
  const actualites = useRessource('actualites');
  const absences = useRessource('absences');
  const notes = useRessource('notes');
  const examens = useRessource('examens');
  const creneaux = useRessource('emploi-du-temps');
  const messages = useRessource('messages');
  const matieres = useRessource('matieres');
  const enseignants = useRessource('enseignants');

  const utilisateur = session?.utilisateur;
  const aujourdhui = aujourdhuiIso();
  const jourCourant = jourSemaineDeDate(aujourdhui);
  const jourScolaire = jourCourant >= 1 && jourCourant <= 6 ? jourCourant : 0;

  const chargementInitial =
    (classes.chargement && classes.items.length === 0) ||
    (eleves.chargement && eleves.items.length === 0);

  if (chargementInitial) {
    return (
      <section className="pile" aria-label="Tableau de bord">
        <PageEntete
          surtitre={formatJourEtDate(aujourdhui)}
          titre={utilisateur ? `Bonjour, ${utilisateur.prenom}` : 'Tableau de bord'}
          description="Chargement de la vue d’ensemble de l’école…"
        />
        <Chargement lignes={4} />
      </section>
    );
  }

  const erreurs = [
    classes.erreur,
    eleves.erreur,
    devoirs.erreur,
    actualites.erreur,
    absences.erreur,
    notes.erreur,
    examens.erreur,
    creneaux.erreur,
    messages.erreur,
    matieres.erreur,
    enseignants.erreur,
  ].filter((message): message is string => Boolean(message));

  const rechargerTout = () => {
    void classes.rafraichir();
    void eleves.rafraichir();
    void devoirs.rafraichir();
    void actualites.rafraichir();
    void absences.rafraichir();
    void notes.rafraichir();
    void examens.rafraichir();
    void creneaux.rafraichir();
    void messages.rafraichir();
    void matieres.rafraichir();
    void enseignants.rafraichir();
  };

  const devoirsPublies = devoirs.items.filter((devoir) => devoir.statut === 'publie');
  const devoirsBrouillons = devoirs.items.filter((devoir) => devoir.statut === 'brouillon');
  const devoirsAVenir: Devoir[] = devoirsPublies
    .filter((devoir) => devoir.dateRemise >= aujourdhui)
    .sort((a, b) => a.dateRemise.localeCompare(b.dateRemise));

  const actualitesPubliees = trierParDate(
    actualites.items.filter((actualite) => actualite.statut === 'publie'),
    'desc',
  );
  const commentairesEnAttente = actualites.items.reduce(
    (total, actualite) =>
      total + actualite.commentaires.filter((commentaire) => commentaire.statut === 'en_attente').length,
    0,
  );

  const statsAbsences = statistiquesAbsences(absences.items);
  const absencesNonJustifiees = absences.items.filter((absence) => !absence.justifie);

  const examensAVenir = trierParDate(
    examens.items.filter((examen) => examen.date >= aujourdhui),
    'asc',
  );

  const creneauxDuJour = creneaux.items
    .filter((creneau) => jourScolaire > 0 && creneau.jour === jourScolaire)
    .sort((a, b) => a.debut.localeCompare(b.debut));

  const messagesNonLus = messages.items.filter((fil) => fil.nonLu).length;

  const moyenneGenerale = moyenneClasse(notes.items, eleves.items);

  const nomClasse = (id: string) => classes.items.find((classe) => classe.id === id)?.nom ?? '—';
  const nomMatiere = (id: string) =>
    matieres.items.find((matiere) => matiere.id === id)?.nom ?? 'Matière';
  const nomEnseignant = (id: string) => {
    const enseignant = enseignants.items.find((element) => element.id === id);
    return enseignant ? nomComplet(enseignant) : '';
  };

  return (
    <section className="pile" aria-label="Tableau de bord">
      <PageEntete
        surtitre={formatJourEtDate(aujourdhui)}
        titre={utilisateur ? `Bonjour, ${nomComplet(utilisateur)}` : 'Tableau de bord'}
        description={
          estAdmin
            ? 'Vue d’ensemble de l’école, des demandes et de la vie scolaire.'
            : 'Vue d’ensemble de vos classes, devoirs, notes et messages.'
        }
        actions={
          <>
            <Link to="/emploi-du-temps" className="bouton bouton-secondaire">
              Emploi du temps
            </Link>
            <Link to="/devoirs" className="bouton">
              Gérer les devoirs
            </Link>
          </>
        }
      />

      {erreurs.length > 0 ? (
        <Banniere type="erreur">
          <div className="rangee rangee-espacee">
            <span>Certaines données n’ont pas pu être chargées : {erreurs[0]}</span>
            <button type="button" className="bouton bouton-secondaire bouton-petit" onClick={rechargerTout}>
              Réessayer
            </button>
          </div>
        </Banniere>
      ) : null}

      <div className="grille-stats">
        <Link to="/classes" className="carte-stat">
          <span className="carte-stat-valeur chiffres">{classes.items.length}</span>
          <span className="carte-stat-libelle">Classes</span>
          <span className="carte-stat-note">{pluriel(eleves.items.length, 'élève inscrit', 'élèves inscrits')}</span>
        </Link>
        <Link to="/devoirs" className="carte-stat">
          <span className="carte-stat-valeur chiffres">{devoirsPublies.length}</span>
          <span className="carte-stat-libelle">Devoirs publiés</span>
          <span className="carte-stat-note">{pluriel(devoirsBrouillons.length, 'brouillon', 'brouillons')}</span>
        </Link>
        <Link to="/actualites" className="carte-stat">
          <span className="carte-stat-valeur chiffres">{actualitesPubliees.length}</span>
          <span className="carte-stat-libelle">Actualités publiées</span>
          <span className="carte-stat-note">
            {commentairesEnAttente > 0
              ? `${pluriel(commentairesEnAttente, 'commentaire à modérer', 'commentaires à modérer')}`
              : 'Aucun commentaire en attente'}
          </span>
        </Link>
        <Link
          to="/absences"
          className={`carte-stat${statsAbsences.nonJustifiees > 0 ? ' carte-stat-action' : ''}`}
        >
          <span className="carte-stat-valeur chiffres">{statsAbsences.nonJustifiees}</span>
          <span className="carte-stat-libelle">À justifier</span>
          <span className="carte-stat-note">
            {pluriel(statsAbsences.absences, 'absence', 'absences')} · {pluriel(statsAbsences.retards, 'retard', 'retards')}
          </span>
        </Link>
        <Link to="/notes-examens" className="carte-stat">
          <span className="carte-stat-valeur chiffres">{formatMoyenne(moyenneGenerale)}</span>
          <span className="carte-stat-libelle">Moyenne de l’école</span>
          <span className="carte-stat-note">{pluriel(notes.items.length, 'note saisie', 'notes saisies')}</span>
        </Link>
        <Link to="/notes-examens" className="carte-stat">
          <span className="carte-stat-valeur chiffres">{examensAVenir.length}</span>
          <span className="carte-stat-libelle">Examens à venir</span>
          <span className="carte-stat-note">
            {examensAVenir[0] ? `Prochain : ${formatDateCourte(examensAVenir[0].date)}` : 'Aucun examen planifié'}
          </span>
        </Link>
        <Link to="/messagerie" className="carte-stat">
          <span className="carte-stat-valeur chiffres">{messagesNonLus}</span>
          <span className="carte-stat-libelle">Fils non lus</span>
          <span className="carte-stat-note">{pluriel(messages.items.length, 'conversation', 'conversations')}</span>
        </Link>
      </div>

      {estAdmin ? <BlocDemandesAdmin /> : null}

      <div className="grille-2">
        <article className="carte">
          <div className="carte-entete">
            <div>
              <h2 className="carte-titre">Aujourd’hui — {jourScolaire > 0 ? LIBELLES_JOURS[jourScolaire] : 'dimanche'}</h2>
              <p className="carte-sous-titre">{formatDateFr(aujourdhui)}</p>
            </div>
            <Link to="/emploi-du-temps" className="bouton bouton-secondaire bouton-petit">
              Semaine
            </Link>
          </div>
          {creneauxDuJour.length === 0 ? (
            <EtatVide
              titre="Aucun cours planifié aujourd’hui"
              description={
                jourScolaire === 0
                  ? 'C’est dimanche : profitez-en pour préparer la semaine.'
                  : 'Consultez l’emploi du temps de la semaine pour les prochains créneaux.'
              }
            />
          ) : (
            <ul className="liste-simple">
              {creneauxDuJour.map((creneau) => (
                <li key={creneau.id}>
                  <div className="ligne-principale">
                    <strong>
                      {creneau.debut} – {creneau.fin} · {nomClasse(creneau.classeId)}
                    </strong>
                    <span className="texte-secondaire">
                      {nomMatiere(creneau.matiereId)}
                      {creneau.enseignantId ? ` · ${nomEnseignant(creneau.enseignantId)}` : ''}
                      {creneau.salle ? ` · ${creneau.salle}` : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="carte">
          <div className="carte-entete">
            <div>
              <h2 className="carte-titre">Devoirs à venir</h2>
              <p className="carte-sous-titre">{pluriel(devoirsAVenir.length, 'devoir publié', 'devoirs publiés')}</p>
            </div>
            <Link to="/devoirs" className="bouton bouton-secondaire bouton-petit">
              Tout voir
            </Link>
          </div>
          {devoirsAVenir.length === 0 ? (
            <EtatVide titre="Aucun devoir à venir" description="Publiez un devoir depuis la section Devoirs." />
          ) : (
            <ul className="liste-simple">
              {devoirsAVenir.slice(0, 4).map((devoir: Devoir) => (
                <li key={devoir.id}>
                  <div className="ligne-principale">
                    <Link to={`/devoirs/${devoir.id}`}>{devoir.titre}</Link>
                    <span className="texte-secondaire">
                      {nomClasse(devoir.classeId)} · {nomMatiere(devoir.matiereId)} · à rendre le{' '}
                      {formatDateCourte(devoir.dateRemise)}
                    </span>
                  </div>
                  <span className="badge badge-accent">{LIBELLES_PUBLICATION[devoir.statut]}</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="carte">
          <div className="carte-entete">
            <div>
              <h2 className="carte-titre">Dernières actualités</h2>
              <p className="carte-sous-titre">
                {commentairesEnAttente > 0
                  ? `${pluriel(commentairesEnAttente, 'commentaire en attente', 'commentaires en attente')}`
                  : 'Aucun commentaire à modérer'}
              </p>
            </div>
            <Link to="/actualites" className="bouton bouton-secondaire bouton-petit">
              Tout voir
            </Link>
          </div>
          {actualitesPubliees.length === 0 ? (
            <EtatVide titre="Aucune actualité publiée" description="Rédigez une actualité pour les familles." />
          ) : (
            <ul className="liste-simple">
              {actualitesPubliees.slice(0, 3).map((actualite: Actualite) => (
                <li key={actualite.id}>
                  <div className="ligne-principale">
                    <Link to="/actualites">{actualite.titre}</Link>
                    <span className="texte-secondaire">
                      {formatDateFr(actualite.date)}
                      {actualite.auteurNom ? ` · ${actualite.auteurNom}` : ''}
                    </span>
                  </div>
                  {actualite.epingle ? <span className="badge badge-attente">Épinglée</span> : null}
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="carte">
          <div className="carte-entete">
            <div>
              <h2 className="carte-titre">Absences à justifier</h2>
              <p className="carte-sous-titre">
                {pluriel(statsAbsences.nonJustifiees, 'élément non justifié', 'éléments non justifiés')}
              </p>
            </div>
            <Link to="/absences" className="bouton bouton-secondaire bouton-petit">
              Gérer
            </Link>
          </div>
          {absencesNonJustifiees.length === 0 ? (
            <EtatVide titre="Tout est justifié" description="Aucune absence ni retard en attente de justificatif." />
          ) : (
            <ul className="liste-simple">
              {absencesNonJustifiees.slice(0, 4).map((absence) => {
                const eleve = eleves.items.find((candidat) => candidat.id === absence.eleveId);
                return (
                  <li key={absence.id}>
                    <div className="ligne-principale">
                      <strong>{eleve ? nomComplet(eleve) : 'Élève inconnu'}</strong>
                      <span className="texte-secondaire">
                        {absence.type === 'retard' ? 'Retard' : 'Absence'} du {formatDateCourte(absence.date)}
                        {absence.duree ? ` · ${absence.duree}` : ''}
                      </span>
                    </div>
                    <span className="badge badge-danger">À justifier</span>
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        <article className="carte">
          <div className="carte-entete">
            <div>
              <h2 className="carte-titre">Examens à venir</h2>
              <p className="carte-sous-titre">Prochains contrôles planifiés</p>
            </div>
            <Link to="/notes-examens" className="bouton bouton-secondaire bouton-petit">
              Planning
            </Link>
          </div>
          {examensAVenir.length === 0 ? (
            <EtatVide titre="Aucun examen planifié" description="Ajoutez un examen depuis Notes et examens." />
          ) : (
            <ul className="liste-simple">
              {examensAVenir.slice(0, 4).map((examen) => (
                <li key={examen.id}>
                  <div className="ligne-principale">
                    <strong>{examen.titre}</strong>
                    <span className="texte-secondaire">
                      {formatDateFr(examen.date)} à {examen.heure} · {nomClasse(examen.classeId)} ·{' '}
                      {nomMatiere(examen.matiereId)}
                      {examen.salle ? ` · ${examen.salle}` : ''}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>
    </section>
  );
}
