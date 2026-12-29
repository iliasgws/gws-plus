import { useMemo, useState } from 'react';
import { messageErreur } from '../api/client';
import type { CommandeBoutique, StatutCommande } from '../api/types';
import {
  Badge,
  Banniere,
  Chargement,
  ErreurRessource,
  EtatVide,
  Onglets,
  PageEntete,
} from '../composants/Composants';
import { useBoutique } from '../contexte/EcoleContexte';
import {
  correspondRecherche,
  formatDateCourte,
  formatMontant,
  pluriel,
} from '../logique/format';
import {
  LIBELLES_COMMANDE,
  VARIANTES_COMMANDE,
} from '../logique/libelles';

const STATUTS_COMMANDE: StatutCommande[] = [
  'en_attente',
  'en_preparation',
  'prete',
  'livree',
  'annulee',
];

export function Boutique() {
  const { boutique, chargement, erreur, rafraichir, modifierCommande } = useBoutique();
  const [onglet, setOnglet] = useState<'commandes' | 'produits'>('commandes');
  const [recherche, setRecherche] = useState('');
  const [filtreStatut, setFiltreStatut] = useState<'' | StatutCommande>('');
  const [retour, setRetour] = useState<{ message: string; erreur: boolean } | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  const commandes = boutique?.commandes ?? [];
  const produits = boutique?.produits ?? [];

  const commandesFiltrees = useMemo(() => {
    return commandes
      .filter((commande) => !filtreStatut || commande.statut === filtreStatut)
      .filter((commande) =>
        correspondRecherche(
          recherche,
          commande.demandeurNom,
          commande.eleveNom,
          commande.commentaire,
          commande.articles.map((article) => article.nom).join(' '),
        ),
      )
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  }, [commandes, filtreStatut, recherche]);

  const produitsFiltres = useMemo(() => {
    return produits.filter((produit) =>
      correspondRecherche(recherche, produit.nom, produit.rubrique),
    );
  }, [produits, recherche]);

  const stats = useMemo(() => {
    return {
      total: commandes.length,
      enAttente: commandes.filter((commande) => commande.statut === 'en_attente').length,
      aPreparer: commandes.filter((commande) => commande.statut === 'en_preparation').length,
      pretes: commandes.filter((commande) => commande.statut === 'prete').length,
      montant: commandes
        .filter((commande) => commande.statut !== 'annulee')
        .reduce((somme, commande) => somme + commande.total, 0),
    };
  }, [commandes]);

  const changerStatut = async (commande: CommandeBoutique, statut: StatutCommande) => {
    setRetour(null);
    setActionId(commande.id);
    try {
      await modifierCommande(commande.id, { statut });
      setRetour({
        message: `La commande de ${commande.demandeurNom} est maintenant « ${LIBELLES_COMMANDE[statut]} ».`,
        erreur: false,
      });
    } catch (erreurEnvoi) {
      setRetour({ message: messageErreur(erreurEnvoi), erreur: true });
    } finally {
      setActionId(null);
    }
  };

  return (
    <section className="pile" aria-label="Boutique et commandes">
      <PageEntete
        surtitre="Administration"
        titre="Boutique et commandes"
        description="Consultez les commandes des familles, suivez leur préparation et l’état des produits."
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

      {erreur ? <ErreurRessource erreur={erreur} onReessayer={() => void rafraichir()} /> : null}

      {chargement && !boutique ? (
        <Chargement lignes={4} message="Chargement de la boutique…" />
      ) : !boutique ? (
        <Banniere type="erreur">
          <span>La boutique n’a pas pu être chargée.</span>
        </Banniere>
      ) : (
        <>
          <div className="grille-stats">
            <div className="carte-stat">
              <span className="carte-stat-valeur chiffres">{stats.total}</span>
              <span className="carte-stat-libelle">Commandes</span>
              <span className="carte-stat-note">{pluriel(produits.length, 'produit', 'produits')} au catalogue</span>
            </div>
            <div className={`carte-stat${stats.enAttente > 0 ? ' carte-stat-action' : ''}`}>
              <span className="carte-stat-valeur chiffres">{stats.enAttente}</span>
              <span className="carte-stat-libelle">En attente</span>
              <span className="carte-stat-note">
                {stats.aPreparer} en préparation · {stats.pretes} prêtes
              </span>
            </div>
            <div className="carte-stat">
              <span className="carte-stat-valeur chiffres">{formatMontant(stats.montant)}</span>
              <span className="carte-stat-libelle">Montant hors annulées</span>
              <span className="carte-stat-note">Toutes commandes confondues</span>
            </div>
          </div>

          <Onglets
            etiquette="Boutique"
            actif={onglet}
            onChange={(id) => {
              setOnglet(id as 'commandes' | 'produits');
              setRecherche('');
            }}
            onglets={[
              { id: 'commandes', libelle: 'Commandes', compteur: commandes.length },
              { id: 'produits', libelle: 'Produits', compteur: produits.length },
            ]}
          />

          {onglet === 'commandes' ? (
            <div role="tabpanel" id="panneau-commandes" aria-labelledby="onglet-commandes" className="pile">
              <div className="filtres-rangee">
                <div className="champ">
                  <label htmlFor="recherche-commandes">Rechercher une commande</label>
                  <input
                    id="recherche-commandes"
                    type="search"
                    placeholder="Famille, élève, article…"
                    value={recherche}
                    onChange={(evenement) => setRecherche(evenement.target.value)}
                  />
                </div>
                <div className="champ">
                  <label htmlFor="filtre-statut-commandes">Statut</label>
                  <select
                    id="filtre-statut-commandes"
                    value={filtreStatut}
                    onChange={(evenement) =>
                      setFiltreStatut(evenement.target.value as '' | StatutCommande)
                    }
                  >
                    <option value="">Tous les statuts</option>
                    {STATUTS_COMMANDE.map((statut) => (
                      <option key={statut} value={statut}>
                        {LIBELLES_COMMANDE[statut]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {commandes.length === 0 ? (
                <EtatVide
                  titre="Aucune commande"
                  description="Les commandes passées par les familles apparaîtront ici."
                />
              ) : commandesFiltrees.length === 0 ? (
                <EtatVide titre="Aucune commande ne correspond" description="Modifiez la recherche ou le statut." />
              ) : (
                <div className="tableau-enveloppe">
                  <table className="tableau">
                    <caption>Commandes de la boutique</caption>
                    <thead>
                      <tr>
                        <th scope="col">Date</th>
                        <th scope="col">Famille / élève</th>
                        <th scope="col">Articles</th>
                        <th scope="col">Total</th>
                        <th scope="col">Statut</th>
                        <th scope="col">Mettre à jour</th>
                      </tr>
                    </thead>
                    <tbody>
                      {commandesFiltrees.map((commande) => (
                        <tr key={commande.id}>
                          <td className="cellule-nombre">{formatDateCourte(commande.date)}</td>
                          <td className="cellule-principale">
                            {commande.demandeurNom}
                            {commande.eleveNom ? (
                              <span className="texte-secondaire" style={{ display: 'block', fontWeight: 400 }}>
                                {commande.eleveNom}
                              </span>
                            ) : null}
                          </td>
                          <td>
                            {commande.articles.length === 0 ? (
                              <span className="texte-secondaire">Aucun article</span>
                            ) : (
                              <ul style={{ listStyle: 'none' }}>
                                {commande.articles.map((article, index) => (
                                  <li key={`${article.nom}-${index}`}>
                                    {article.quantite} × {article.nom}
                                    {article.prixUnitaire > 0
                                      ? ` (${formatMontant(article.prixUnitaire)})`
                                      : ''}
                                  </li>
                                ))}
                              </ul>
                            )}
                            {commande.commentaire ? (
                              <span className="texte-secondaire">Note : {commande.commentaire}</span>
                            ) : null}
                          </td>
                          <td className="cellule-nombre">{formatMontant(commande.total)}</td>
                          <td>
                            <Badge variante={VARIANTES_COMMANDE[commande.statut]}>
                              {LIBELLES_COMMANDE[commande.statut]}
                            </Badge>
                          </td>
                          <td>
                            <label className="sr-only" htmlFor={`commande-statut-${commande.id}`}>
                              Statut de la commande de {commande.demandeurNom}
                            </label>
                            <select
                              id={`commande-statut-${commande.id}`}
                              value={commande.statut}
                              disabled={actionId === commande.id}
                              onChange={(evenement) => {
                                void changerStatut(commande, evenement.target.value as StatutCommande);
                              }}
                            >
                              {STATUTS_COMMANDE.map((statut) => (
                                <option key={statut} value={statut}>
                                  {LIBELLES_COMMANDE[statut]}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : (
            <div role="tabpanel" id="panneau-produits" aria-labelledby="onglet-produits" className="pile">
              <div className="champ" style={{ maxWidth: 420 }}>
                <label htmlFor="recherche-produits">Rechercher un produit</label>
                <input
                  id="recherche-produits"
                  type="search"
                  placeholder="Nom, rubrique…"
                  value={recherche}
                  onChange={(evenement) => setRecherche(evenement.target.value)}
                />
              </div>
              {produits.length === 0 ? (
                <EtatVide titre="Aucun produit" description="Le catalogue de la boutique est vide." />
              ) : produitsFiltres.length === 0 ? (
                <EtatVide titre="Aucun produit ne correspond" description="Modifiez votre recherche." />
              ) : (
                <div className="tableau-enveloppe">
                  <table className="tableau">
                    <caption>Catalogue de la boutique</caption>
                    <thead>
                      <tr>
                        <th scope="col">Produit</th>
                        <th scope="col">Rubrique</th>
                        <th scope="col">Prix</th>
                        <th scope="col">Stock</th>
                        <th scope="col">Disponibilité</th>
                      </tr>
                    </thead>
                    <tbody>
                      {produitsFiltres.map((produit) => (
                        <tr key={produit.id}>
                          <td className="cellule-principale">{produit.nom}</td>
                          <td>
                            <Badge variante="accent">{produit.rubrique}</Badge>
                          </td>
                          <td className="cellule-nombre">{formatMontant(produit.prix)}</td>
                          <td className="cellule-nombre">
                            {produit.stock !== undefined ? produit.stock : '—'}
                          </td>
                          <td>
                            {produit.actif === false ? (
                              <Badge>Indisponible</Badge>
                            ) : produit.stock === 0 ? (
                              <Badge variante="danger">Rupture</Badge>
                            ) : (
                              <Badge variante="succes">Disponible</Badge>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
