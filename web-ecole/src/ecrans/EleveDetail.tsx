import { Link, useParams } from 'react-router-dom';
import {
  Banniere,
  Chargement,
  EtatVide,
  PageEntete,
} from '../composants/Composants';
import { useRessource } from '../contexte/EcoleContexte';
import {
  moyenneEleve,
} from '../logique/calculs';
import {
  formatDateCourte,
  formatDateFr,
  formatMoyenne,
  initiales,
  pluriel,
} from '../logique/format';

export function EleveDetail() {
  const { id } = useParams<{ id: string }>();
  const eleves = useRessource('eleves');
  const classes = useRessource('classes');
  const notes = useRessource('notes');
  const absences = useRessource('absences');
  const discipline = useRessource('discipline');
  const matieres = useRessource('matieres');

  const eleve = eleves.items.find((element) => element.id === id);

  if (eleves.chargement && eleves.items.length === 0) {
    return (
      <section className="pile" aria-label="Fiche élève">
        <Chargement message="Chargement de la fiche élève…" />
      </section>
    );
  }

  if (!eleve) {
    return (
      <section className="pile" aria-label="Fiche élève">
        <PageEntete surtitre="Élèves" titre="Élève introuvable" />
        <EtatVide
          titre="Cet élève n’existe pas ou sa fiche a été supprimée"
          description="Revenez à la liste des élèves pour choisir un autre élève."
          action={
            <Link to="/eleves" className="bouton">
              Retour aux élèves
            </Link>
          }
        />
      </section>
    );
  }

  const classe = classes.items.find((element) => element.id === eleve.classeId);
  const notesEleve = notes.items.filter((note) => note.eleveId === eleve.id);
  const absencesEleve = absences.items.filter((absence) => absence.eleveId === eleve.id);
  const disciplineEleve = discipline.items.filter((element) => element.eleveId === eleve.id);
  const moyenne = moyenneEleve(notes.items, eleve.id);
  const nonJustifiees = absencesEleve.filter((absence) => !absence.justifie).length;
  const nomMatiere = (matiereId: string) =>
    matieres.items.find((matiere) => matiere.id === matiereId)?.nom ?? 'Matière';

  return (
    <section className="pile" aria-label={`Fiche de ${eleve.prenom} ${eleve.nom}`}>
      <PageEntete
        surtitre="Vie scolaire · Élèves"
        titre={`${eleve.prenom} ${eleve.nom}`}
        description={classe ? `Classe de ${classe.nom}` : 'Classe non renseignée'}
        actions={
          <Link to="/eleves" className="bouton bouton-secondaire">
            Retour aux élèves
          </Link>
        }
      />

      {eleves.erreur ? (
        <Banniere type="erreur">
          <span>{eleves.erreur}</span>
        </Banniere>
      ) : null}

      <div className="grille-2">
        <article className="carte">
          <div className="rangee">
            <span className="avatar avatar-grand" aria-hidden="true">
              {initiales(eleve.prenom, eleve.nom)}
            </span>
            <div className="pile-serre">
              <h2 className="carte-titre">
                {eleve.prenom} {eleve.nom}
              </h2>
              <span className="texte-secondaire">{classe ? classe.nom : 'Sans classe'}</span>
            </div>
          </div>
          <dl className="detail-ligne">
            <dt>Date de naissance</dt>
            <dd>{eleve.dateNaissance ? formatDateFr(eleve.dateNaissance) : 'Non renseignée'}</dd>
            <dt>Responsable légal</dt>
            <dd>{eleve.parentNom || 'Non renseigné'}</dd>
            <dt>Téléphone</dt>
            <dd>{eleve.telephone || 'Non renseigné'}</dd>
            <dt>Classe</dt>
            <dd>
              {classe ? <Link to={`/classes/${classe.id}`}>{classe.nom}</Link> : 'Non inscrit dans une classe'}
            </dd>
          </dl>
        </article>

        <article className="carte">
          <h2 className="carte-titre">Comptes d’accès</h2>
          <dl className="detail-ligne">
            <dt>Compte parent</dt>
            <dd>
              {eleve.parentEmail ? (
                <span className="rangee">
                  <span>{eleve.parentEmail}</span>
                  <span className="badge badge-succes">Configuré</span>
                </span>
              ) : (
                <span className="rangee">
                  <span>Non renseigné</span>
                  <span className="badge">Non configuré</span>
                </span>
              )}
            </dd>
            <dt>Compte élève</dt>
            <dd>
              {eleve.eleveEmail ? (
                <span className="rangee">
                  <span>{eleve.eleveEmail}</span>
                  <span className="badge badge-succes">Configuré</span>
                </span>
              ) : (
                <span className="rangee">
                  <span>Non renseigné</span>
                  <span className="badge">Non configuré</span>
                </span>
              )}
            </dd>
          </dl>
          <p className="texte-secondaire">
            Les comptes sont gérés par l’administration. Aucun mot de passe n’est affiché dans cet espace.
          </p>
        </article>

        <article className="carte">
          <div className="carte-entete">
            <h2 className="carte-titre">Scolarité</h2>
            <Link to="/notes-examens" className="bouton bouton-secondaire bouton-petit">
              Notes et examens
            </Link>
          </div>
          <div className="moyenne-carte">
            <span>Moyenne pondérée</span>
            <span className="moyenne-valeur">{formatMoyenne(moyenne)}</span>
          </div>
          {notesEleve.length === 0 ? (
            <p className="texte-secondaire">Aucune note saisie pour cet élève.</p>
          ) : (
            <ul className="liste-simple">
              {notesEleve.map((note) => (
                <li key={note.id}>
                  <div className="ligne-principale">
                    <strong>{note.intitule}</strong>
                    <span className="texte-secondaire">
                      {nomMatiere(note.matiereId)} · coefficient {note.coefficient} · {formatDateCourte(note.date)}
                    </span>
                  </div>
                  <span className="badge badge-accent chiffres">{note.valeur} / 20</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="carte">
          <div className="carte-entete">
            <h2 className="carte-titre">Assiduité et discipline</h2>
            <Link to="/absences" className="bouton bouton-secondaire bouton-petit">
              Absences et discipline
            </Link>
          </div>
          <div className="rangee">
            <span className="badge badge-danger">
              {pluriel(nonJustifiees, 'élément non justifié', 'éléments non justifiés')}
            </span>
            <span className="badge">
              {pluriel(absencesEleve.length, 'absence ou retard', 'absences et retards')}
            </span>
            <span className="badge badge-violet">
              {pluriel(disciplineEleve.length, 'incident disciplinaire', 'incidents disciplinaires')}
            </span>
          </div>
          {absencesEleve.length === 0 ? (
            <p className="texte-secondaire">Aucune absence ni retard enregistré.</p>
          ) : (
            <ul className="liste-simple">
              {absencesEleve.slice(0, 5).map((absence) => (
                <li key={absence.id}>
                  <div className="ligne-principale">
                    <strong>
                      {absence.type === 'retard' ? 'Retard' : 'Absence'} du {formatDateCourte(absence.date)}
                    </strong>
                    <span className="texte-secondaire">
                      {absence.duree ? `${absence.duree} · ` : ''}
                      {absence.justifie ? `Justifié${absence.motif ? ` : ${absence.motif}` : ''}` : 'Non justifié'}
                    </span>
                  </div>
                  {!absence.justifie ? <span className="badge badge-danger">À justifier</span> : null}
                </li>
              ))}
            </ul>
          )}
          {disciplineEleve.length > 0 ? (
            <>
              <hr className="separateur" />
              <ul className="liste-simple">
                {disciplineEleve.map((incident) => (
                  <li key={incident.id}>
                    <div className="ligne-principale">
                      <strong>
                        {incident.type} — {formatDateCourte(incident.date)}
                      </strong>
                      <span className="texte-secondaire">{incident.description}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </article>
      </div>
    </section>
  );
}
