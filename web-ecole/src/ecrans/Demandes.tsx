import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { messageErreur } from '../api/client';
import type { Demande, StatutDemande } from '../api/types';
import {
  Badge,
  Banniere,
  Chargement,
  ErreurRessource,
  EtatVide,
  PageEntete,
} from '../composants/Composants';
import { Icone } from '../composants/Icones';
import { useRessource } from '../contexte/EcoleContexte';
import { useSession } from '../contexte/SessionContexte';
import { statistiquesDemandes } from '../logique/calculs';
import {
  correspondRecherche,
  formatDateCourte,
  formatDateFr,
  pluriel,
} from '../logique/format';
import {
  LIBELLES_DEMANDE,
  VARIANTES_DEMANDE,
} from '../logique/libelles';

export function Demandes() {
  const { api } = useSession();
  const demandes = useRessource('demandes');
  const classes = useRessource('classes');
  const eleves = useRessource('eleves');
  const [filtreStatut, setFiltreStatut] = useState<'' | StatutDemande>('');
  const [recherche, setRecherche] = useState('');
  const [selectionId, setSelectionId] = useState<string | null>(null);
  const [statut, setStatut] = useState<StatutDemande>('nouvelle');
  const [reponse, setReponse] = useState('');
  const [erreur, setErreur] = useState<string | null>(null);
  const [retour, setRetour] = useState<{ message: string; erreur: boolean } | null>(null);
  const [enregistrement, setEnregistrement] = useState(false);

  const stats = statistiquesDemandes(demandes.items);

  const nomClasse = (id: string | undefined) =>
    id ? classes.items.find((classe) => classe.id === id)?.nom ?? 'Classe' : '';
  const nomEleve = (id: string | undefined) => {
    if (!id) return '';
    const eleve = eleves.items.find((element) => element.id === id);
    return eleve ? `${eleve.prenom} ${eleve.nom}` : '';
  };

  const filtrees = useMemo(() => {
    const priorite = (valeur: StatutDemande) =>
      valeur === 'nouvelle' ? 0 : valeur === 'en_cours' ? 1 : valeur === 'traitee' ? 2 : 3;
    return demandes.items
      .filter((demande) => !filtreStatut || demande.statut === filtreStatut)
      .filter((demande) =>
        correspondRecherche(
          recherche,
          demande.sujet,
          demande.demandeurNom,
          demande.demandeurEmail,
          demande.categorie,
          demande.contenu,
          nomEleve(demande.eleveId),
        ),
      )
      .sort(
        (a, b) =>
          priorite(a.statut) - priorite(b.statut) || (b.date ?? '').localeCompare(a.date ?? ''),
      );
  }, [demandes.items, filtreStatut, recherche, eleves.items]);

  const selection = selectionId
    ? demandes.items.find((demande) => demande.id === selectionId) ?? null
    : null;

  useEffect(() => {
    if (!selection) return;
    setStatut(selection.statut);
    setReponse(selection.reponse ?? '');
    setErreur(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionId]);

  useEffect(() => {
    if (!selectionId && demandes.items.length > 0 && !demandes.chargement) {
      const premiere = demandes.items.find((demande) => demande.statut === 'nouvelle');
      setSelectionId(premiere?.id ?? demandes.items[0].id);
    }
  }, [selectionId, demandes.items, demandes.chargement]);

  const enregistrer = async (evenement: FormEvent) => {
    evenement.preventDefault();
    if (!selection) return;
    setRetour(null);
    if ((statut === 'traitee' || statut === 'refusee') && !reponse.trim()) {
      setErreur('Rédigez une réponse avant de clôturer ou de refuser la demande.');
      return;
    }
    setEnregistrement(true);
    setErreur(null);
    try {
      if (reponse.trim()) {
        await api.repondreDemande(selection.id, reponse.trim(), statut);
      } else {
        await demandes.modifier(selection.id, { statut });
      }
      await demandes.rafraichir();
      setRetour({
        message: `La demande « ${selection.sujet} » a été mise à jour (${LIBELLES_DEMANDE[statut].toLowerCase()}).`,
        erreur: false,
      });
    } catch (erreurEnvoi) {
      setErreur(messageErreur(erreurEnvoi));
    } finally {
      setEnregistrement(false);
    }
  };

  const supprimer = async (demande: Demande) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Supprimer la demande « ${demande.sujet} » ?`)
    ) {
      return;
    }
    setRetour(null);
    try {
      await demandes.supprimer(demande.id);
      setSelectionId(null);
      setRetour({ message: 'La demande a été supprimée.', erreur: false });
    } catch (erreur) {
      setRetour({ message: messageErreur(erreur), erreur: true });
    }
  };

  const selectionnerFiltre = (valeur: '' | StatutDemande) => {
    setFiltreStatut(valeur);
    setSelectionId(null);
  };

  return (
    <section className="pile" aria-label="Demandes administratives">
      <PageEntete
        surtitre="Administration"
        titre="Demandes"
        description="Prenez en charge les demandes des familles, répondez-leur et suivez leur traitement."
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

      <div className="grille-stats">
        <button
          type="button"
          className={`carte-stat${stats.nouvelles > 0 ? ' carte-stat-action' : ''}`}
          onClick={() => selectionnerFiltre(filtreStatut === 'nouvelle' ? '' : 'nouvelle')}
          aria-pressed={filtreStatut === 'nouvelle'}
          style={{ textAlign: 'left' }}
        >
          <span className="carte-stat-valeur chiffres">{stats.nouvelles}</span>
          <span className="carte-stat-libelle">Nouvelles</span>
          <span className="carte-stat-note">À prendre en charge</span>
        </button>
        <button
          type="button"
          className="carte-stat"
          onClick={() => selectionnerFiltre(filtreStatut === 'en_cours' ? '' : 'en_cours')}
          aria-pressed={filtreStatut === 'en_cours'}
          style={{ textAlign: 'left' }}
        >
          <span className="carte-stat-valeur chiffres">{stats.enCours}</span>
          <span className="carte-stat-libelle">En cours</span>
          <span className="carte-stat-note">En traitement</span>
        </button>
        <button
          type="button"
          className="carte-stat"
          onClick={() => selectionnerFiltre(filtreStatut === 'traitee' ? '' : 'traitee')}
          aria-pressed={filtreStatut === 'traitee'}
          style={{ textAlign: 'left' }}
        >
          <span className="carte-stat-valeur chiffres">{stats.traitees}</span>
          <span className="carte-stat-libelle">Traitées</span>
          <span className="carte-stat-note">Réponses envoyées</span>
        </button>
        <button
          type="button"
          className="carte-stat"
          onClick={() => selectionnerFiltre(filtreStatut === 'refusee' ? '' : 'refusee')}
          aria-pressed={filtreStatut === 'refusee'}
          style={{ textAlign: 'left' }}
        >
          <span className="carte-stat-valeur chiffres">{stats.refusees}</span>
          <span className="carte-stat-libelle">Refusées</span>
          <span className="carte-stat-note">{pluriel(stats.total, 'demande au total', 'demandes au total')}</span>
        </button>
      </div>

      <div className="filtres-rangee">
        <div className="champ">
          <label htmlFor="recherche-demandes">Rechercher une demande</label>
          <input
            id="recherche-demandes"
            type="search"
            placeholder="Sujet, demandeur, contenu…"
            value={recherche}
            onChange={(evenement) => setRecherche(evenement.target.value)}
          />
        </div>
        <div className="champ">
          <label htmlFor="filtre-statut-demandes">Statut</label>
          <select
            id="filtre-statut-demandes"
            value={filtreStatut}
            onChange={(evenement) => selectionnerFiltre(evenement.target.value as '' | StatutDemande)}
          >
            <option value="">Tous les statuts</option>
            <option value="nouvelle">Nouvelles</option>
            <option value="en_cours">En cours</option>
            <option value="traitee">Traitées</option>
            <option value="refusee">Refusées</option>
          </select>
        </div>
      </div>

      {demandes.erreur ? (
        <ErreurRessource erreur={demandes.erreur} onReessayer={() => void demandes.rafraichir()} />
      ) : null}

      {demandes.chargement && demandes.items.length === 0 ? (
        <Chargement lignes={4} message="Chargement des demandes…" />
      ) : demandes.items.length === 0 ? (
        <EtatVide
          titre="Aucune demande"
          description="Les demandes envoyées par les familles apparaîtront ici."
        />
      ) : filtrees.length === 0 ? (
        <EtatVide titre="Aucune demande ne correspond" description="Modifiez le filtre ou la recherche." />
      ) : (
        <div className="disposition-detail">
          <aside
            className={`pile messagerie-liste${selection ? ' messagerie-liste-masquee-mobile' : ''}`}
            aria-label="Liste des demandes"
          >
            <p className="texte-secondaire" role="status">
              {pluriel(filtrees.length, 'demande affichée', 'demandes affichées')}
            </p>
            <div className="liste-fils">
              {filtrees.map((demande) => (
                <button
                  type="button"
                  key={demande.id}
                  className="fil-carte"
                  aria-current={demande.id === selectionId ? 'true' : undefined}
                  onClick={() => {
                    setSelectionId(demande.id);
                    setRetour(null);
                  }}
                >
                  <div className="fil-carte-entete">
                    <strong>{demande.sujet}</strong>
                    <Badge variante={VARIANTES_DEMANDE[demande.statut]}>
                      {LIBELLES_DEMANDE[demande.statut]}
                    </Badge>
                  </div>
                  <span className="texte-secondaire">
                    {demande.demandeurNom} · {demande.categorie}
                  </span>
                  <span className="texte-secondaire chiffres">{formatDateCourte(demande.date)}</span>
                </button>
              ))}
            </div>
          </aside>

          <div className="pile">
            {!selection ? (
              <div className="carte">
                <EtatVide
                  titre="Sélectionnez une demande"
                  description="Choisissez une demande dans la liste pour la traiter et répondre au demandeur."
                />
              </div>
            ) : (
              <>
                <article className="carte">
                  <div className="carte-entete">
                    <div className="pile-serre">
                      <h2 className="carte-titre">{selection.sujet}</h2>
                      <p className="carte-sous-titre">
                        {selection.demandeurNom}
                        {selection.demandeurEmail ? ` · ${selection.demandeurEmail}` : ''}
                      </p>
                    </div>
                    <div className="rangee">
                      <Badge variante="accent">{selection.categorie}</Badge>
                      <Badge variante={VARIANTES_DEMANDE[selection.statut]}>
                        {LIBELLES_DEMANDE[selection.statut]}
                      </Badge>
                    </div>
                  </div>
                  <dl className="detail-ligne">
                    <dt>Date de la demande</dt>
                    <dd>{formatDateFr(selection.date)}</dd>
                    <dt>Catégorie</dt>
                    <dd>{selection.categorie}</dd>
                    {selection.eleveId || selection.classeId ? (
                      <>
                        <dt>Élève concerné</dt>
                        <dd>
                          {nomEleve(selection.eleveId) ? (
                            <Link to={`/eleves/${selection.eleveId}`}>{nomEleve(selection.eleveId)}</Link>
                          ) : (
                            'Non précisé'
                          )}
                          {selection.classeId ? ` — ${nomClasse(selection.classeId)}` : ''}
                        </dd>
                      </>
                    ) : null}
                    <dt>Demandeur</dt>
                    <dd>{selection.demandeurNom}</dd>
                    {selection.demandeurEmail ? (
                      <>
                        <dt>E-mail</dt>
                        <dd>{selection.demandeurEmail}</dd>
                      </>
                    ) : null}
                  </dl>
                  <hr className="separateur" />
                  <h3>Message de la famille</h3>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{selection.contenu || 'Aucun message complémentaire.'}</p>
                  {selection.reponse ? (
                    <>
                      <hr className="separateur" />
                      <div className="pile-serre">
                        <h3>Réponse enregistrée</h3>
                        <p style={{ whiteSpace: 'pre-wrap' }}>{selection.reponse}</p>
                        {selection.dateReponse ? (
                          <span className="texte-secondaire">
                            Réponse du {formatDateFr(selection.dateReponse)}
                          </span>
                        ) : null}
                      </div>
                    </>
                  ) : null}
                </article>

                <article className="carte">
                  <h2 className="carte-titre">Traiter la demande</h2>
                  <form className="formulaire" onSubmit={enregistrer} noValidate>
                    {erreur ? (
                      <Banniere type="erreur">
                        <span>{erreur}</span>
                      </Banniere>
                    ) : null}
                    <div className="champ" style={{ maxWidth: 300 }}>
                      <label htmlFor="demande-statut">Statut du traitement</label>
                      <select
                        id="demande-statut"
                        value={statut}
                        onChange={(evenement) => setStatut(evenement.target.value as StatutDemande)}
                      >
                        <option value="nouvelle">Nouvelle</option>
                        <option value="en_cours">En cours</option>
                        <option value="traitee">Traitée</option>
                        <option value="refusee">Refusée</option>
                      </select>
                    </div>
                    <div className="champ">
                      <label htmlFor="demande-reponse">Réponse au demandeur</label>
                      <textarea
                        id="demande-reponse"
                        value={reponse}
                        onChange={(evenement) => setReponse(evenement.target.value)}
                        placeholder="Rédigez la réponse qui sera transmise à la famille."
                        aria-invalid={erreur ? 'true' : undefined}
                        required={statut === 'traitee' || statut === 'refusee'}
                      />
                      <span className="indication">
                        Une réponse est obligatoire pour passer la demande en « Traitée » ou « Refusée ».
                      </span>
                    </div>
                    <div className="actions-formulaire">
                      <button
                        type="button"
                        className="bouton bouton-danger"
                        onClick={() => {
                          void supprimer(selection);
                        }}
                        style={{ marginRight: 'auto' }}
                      >
                        <Icone nom="corbeille" taille={15} />
                        Supprimer
                      </button>
                      <button type="submit" className="bouton" disabled={enregistrement}>
                        {enregistrement ? 'Enregistrement…' : 'Enregistrer le traitement'}
                      </button>
                    </div>
                  </form>
                </article>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
