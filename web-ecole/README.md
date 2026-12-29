# Espace web enseignant et administration — Greenwood School

Application web autonome, rangée dans `web-ecole/`, pour les enseignants et
l’administration de Greenwood School (issue #259). Elle reprend le langage
visuel « Le registre » (`docs/product/DESIGN.md`) et parle à l’API REST
`/api/` du serveur scolaire auto-hébergé, ou fonctionne entièrement hors
serveur en mode démonstration.

Aucune donnée réelle d’élève n’est présente dans le dépôt : la démonstration
n’utilise que des données fictives, datées autour du jour courant, avec des
adresses en `.example` (domaine réservé aux exemples).

## Démarrage

Prérequis : Node.js 22 ou supérieur et npm.

```bash
cd web-ecole
npm ci
npm run dev        # développement sur http://localhost:5174
npm run build      # vérification TypeScript + build de production dans dist/
npm run preview    # prévisualisation du build
npm test           # tests Vitest + Testing Library
npm run typecheck  # vérification TypeScript seule
```

Le build produit un site statique dans `web-ecole/dist/`. Il peut être servi
sous n’importe quel chemin (page statique, proxy inverse de l’école) : le
routage par ancre (`#/devoirs`, `#/eleves/…`) ne demande aucune règle de
réécriture serveur. En production, faire pointer `/api` vers le serveur
scolaire.

### Variables d’environnement

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api` | Adresse de base de l’API REST pour le build. |
| `VITE_DEV_API_TARGET` | `http://localhost:3000` | Cible du proxy Vite `/api` en développement. |

Les identifiants ne sont jamais écrits dans le dépôt. En mode serveur, le
jeton éventuel reste dans `sessionStorage` (effacé à la fermeture de
l’onglet et à la déconnexion) ; les cookies de session sont envoyés avec
`credentials: 'include'`.

## Mode démonstration

Depuis l’écran de connexion, deux boutons ouvrent directement la
démonstration sans réseau :

| Rôle | Adresse | Mot de passe |
| --- | --- | --- |
| Enseignant | `enseignant@demo.example` | `demo` |
| Administration | `administration@demo.example` | `demo` |

La démonstration utilise `DemoApi` (`src/api/demo.ts`), qui implémente la
même interface `EcoleApi` que le client REST. Les données fictives vivent
dans `localStorage` (clé `gws-web-ecole-demo-v1`) et se réinitialisent avec
le bouton « Réinitialiser la démonstration » en bas de la barre latérale.
Aucun appel réseau n’est effectué en mode démonstration.

## Écrans et rôles

| Écran | Enseignant | Administration | Fonctions |
| --- | --- | --- | --- |
| Connexion (`#/connexion`) | oui | oui | Formulaire français, erreurs claires, session expirée, deux entrées de démonstration. |
| Tableau de bord (`#/tableau-de-bord`) | oui | oui | Compteurs, cours du jour, devoirs et examens à venir, actualités, absences à justifier ; bloc demandes pour l’administration. |
| Classes (`#/classes`, `#/classes/:id`) | consultation | création et modification | Liste, recherche, fiche classe, effectif, professeur principal, élèves inscrits. |
| Élèves (`#/eleves`, `#/eleves/:id`) | consultation | création et modification | Recherche, filtre par classe, fiche élève, comptes parent et élève, notes et assiduité. |
| Emploi du temps (`#/emploi-du-temps`) | édition | édition | Vue hebdomadaire lundi–samedi, filtre classe ou enseignant, ajout, modification, suppression, détection des conflits de classe, d’enseignant et de salle ; vue par jour sur mobile. |
| Devoirs (`#/devoirs`, `#/devoirs/:id`) | oui | oui | Brouillon ou publication, pièces jointes, suivi des remises par élève (remis, en retard, non remis). |
| Actualités (`#/actualites`) | oui | oui | Rédaction, édition, épinglage, images, pièces jointes, publication, modération des commentaires (approuver, rejeter, supprimer). |
| Messagerie (`#/messagerie`, `#/messagerie/:id`) | oui | oui | Fils, recherche, catégories modifiables, réponse, pièces jointes, création de fil. |
| Notes et examens (`#/notes-examens`) | oui | oui | Saisie et modification de notes avec coefficients, aperçu immédiat de la moyenne pondérée (matière et générale), moyennes par élève et de la classe, planning des examens. |
| Absences et discipline (`#/absences`) | oui | oui | Absences et retards, justification avec motif, enregistrement et suivi disciplinaire. |
| Documents et quiz (`#/documents`) | oui | oui | Documents, bibliothèque (consigne et fichiers), quiz avec questions, réponses et bonne réponse, publication. |
| Demandes (`#/demandes`) | accès refusé | oui | Filtres et statistiques, traitement (nouvelle, en cours, traitée, refusée) et réponse obligatoire pour clôturer ou refuser. |
| Équipe et matières (`#/equipe`) | accès refusé | oui | Comptes enseignants, matières, affectations. |
| Boutique et commandes (`#/boutique`) | accès refusé | oui | Liste des commandes, mise à jour du statut, catalogue des produits. |

Une route réservée à l’administration affiche un message d’accès refusé
clair à un compte enseignant, avec un lien vers le tableau de bord.

## Contrat d’API et hypothèses d’adaptation

Tout le dialogue avec le serveur est isolé dans **`src/api/client.ts`** ;
l’interface (`src/api/types.ts`, `src/api/demo.ts`) ne voit jamais de JSON
brut. Le serveur publie le contrat exact dans
`docs/api/SELF-HOSTED-API.md` (chantier serveur de l’issue #259). Tant que ce
document n’est pas disponible dans la branche, le client applique les
hypothèses suivantes, volontairement regroupées dans ce module pour être
alignées rapidement :

- **Base** : `VITE_API_BASE_URL` ou `/api`. Authentification :
  `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`. Le corps de
  connexion est `{ email, password }` ; la réponse peut contenir
  `token`/`accessToken`/`jeton` et `user`/`utilisateur` ou les champs à plat.
  Le jeton est envoyé en `Authorization: Bearer …` et les cookies sont inclus.
- **Ressources** : `GET` et `POST /<ressource>`, `GET`, `PUT` et `DELETE`
  `/<ressource>/<id>` pour `classes`, `eleves`, `enseignants`, `matieres`,
  `emploi-du-temps`, `devoirs`, `actualites`, `messages`, `notes`, `examens`,
  `absences`, `discipline`, `documents`, `bibliotheque`, `quiz`, `demandes`.
- **Enveloppes** : une liste peut être un tableau nu ou être enveloppée dans
  `data`, `items`, `resultats`, `results`, `elements`, `<ressource>` (avec
  `creneaux` pour l’emploi du temps). Un élément créé ou modifié peut être
  enveloppé dans `data`, `item`, `element`, `resultat`, `<ressource>` ou son
  singulier (`devoir`, `classe`, `eleve`, etc., table `CLES_SINGULIER`). Une
  réponse vide à une création renvoie la charge utile avec un identifiant
  local. Les modifications envoient une charge partielle en `PUT` ; si le
  serveur exige la ressource complète, adapter `modifier` pour fusionner
  l’existant avant l’envoi.
- **Erreurs** : le message est lu dans `error`, `erreur` ou `message`
  (chaîne ou objet `{ message }`), sinon un message français est choisi selon
  le code HTTP. Une réponse 401 hors connexion efface la session et affiche
  « Votre session a expiré. Reconnectez-vous. ». Une panne réseau affiche
  « Connexion impossible. Vérifiez votre réseau ou l’adresse du serveur. ».
- **Pièces jointes** : dès qu’un `File` est présent, le corps passe en
  `multipart/form-data` : champ `donnees` contenant le JSON sans les fichiers,
  puis chaque fichier ajouté sous le champ répété `fichiers`. En démonstration,
  les images et petits fichiers sont conservés en URL de données pour l’aperçu.
- **Champs imbriqués** : la modération des commentaires et la mise à jour des
  remises d’un devoir passent par un `PUT` sur la ressource parente
  (`actualites/<id>` ou `devoirs/<id>`), faute d’endpoints dédiés dans la
  liste fournie. Les normalisateurs (`normaliser*`) acceptent les variantes
  françaises, anglaises et `snake_case` des champs et des statuts.
- **Boutique** : `GET /boutique` accepte `{ produits, commandes }` ou un
  tableau mixte ; la mise à jour d’une commande fait `PUT /boutique/<id>`
  (méthode `cheminCommande` à adapter si un sous-chemin dédié existe).

Pour aligner le client sur `docs/api/SELF-HOSTED-API.md`, modifier en priorité
`src/api/client.ts` : chemins, `CLES_SINGULIER`, `preparerCorps`, messages
d’erreur et normalisateurs. Les écrans n’ont pas à changer.

## Accessibilité et responsive

- HTML sémantique (`header`, `nav`, `main`, `section`, `article`, `table` avec
  légendes, `fieldset`/`legend`), liens d’évitement « Aller au contenu
  principal », titres hiérarchisés et libellés français associés aux champs.
- Navigation clavier : focus visible, menu mobile ouvert par bouton
  `aria-expanded`, fermeture par Échap ou voile, fenêtres modales avec piège
  de focus, fermeture par Échap et retour du focus à l’élément d’origine.
- Messages d’erreur et de succès annoncés (`role="alert"` / `role="status"`),
  informations jamais portées par la couleur seule, respect de
  `prefers-reduced-motion`.
- Mise en page adaptative : barre latérale fixe sur ordinateur, tiroir sur
  mobile, grilles qui passent en une colonne, tableaux à défilement
  horizontal, emploi du temps par jour sur mobile.
- Deux thèmes clair et sombre (jetons de `docs/product/DESIGN.md`), choix
  mémorisé dans `localStorage` (`gws-web-ecole-theme-v1`).
- Polices OFL embarquées : Bricolage Grotesque pour l’affichage et Public
  Sans pour le texte, avec repli sur les polices système. Les licences sont
  dans `public/fonts/`.

## Tests

```bash
cd web-ecole
npm test
```

La suite Vitest + Testing Library compte 40 tests répartis en 5 fichiers :

- `src/api/client.test.ts` : connexion, jeton Bearer, 401 et expiration de
  session, erreurs réseau et serveur en français, normalisation des listes,
  CRUD et multipart, boutique, normalisateurs métier ;
- `src/api/demo.test.ts` : comptes fictifs, refus des mauvais identifiants,
  CRUD local isolé, remises et commandes, persistance et réinitialisation ;
- `src/logique/calculs.test.ts` : moyenne pondérée, moyennes par élève et de
  classe, validation des notes, conflits d’emploi du temps, remises,
  absences, demandes et validation de quiz ;
- `src/logique/format.test.ts` : dates et nombres français, recherche sans
  accents, navigation et droits par rôle ;
- `src/ecrans/ecrans.test.tsx` : connexion et rôles, création d’un devoir
  avec pièce jointe et suivi des remises, aperçu de moyenne et note,
  modération d’actualités, justification d’absence, conflit puis ajout dans
  l’emploi du temps, création de quiz, réponse et catégorie de messagerie,
  traitement d’une demande, statut d’une commande.

Le workflow `.github/workflows/web-ecole.yml` lance `npm ci`, `npm test` et
`npm run build` à chaque modification de `web-ecole/`.

## Structure

```text
web-ecole/
├── index.html
├── package.json, package-lock.json
├── vite.config.ts, tsconfig.json
├── public/
│   ├── favicon.svg
│   └── fonts/                      # licences OFL
└── src/
    ├── main.tsx, App.tsx           # point d’entrée et routes protégées
    ├── api/
    │   ├── types.ts                # modèles métier
    │   ├── client.ts               # client REST et hypothèses d’adaptation
    │   ├── demo.ts                 # mode démonstration hors serveur
    │   └── fichiers.ts             # lecture des fichiers et pièces jointes
    ├── logique/
    │   ├── calculs.ts              # moyennes, conflits, remises, validations
    │   ├── format.ts               # dates, nombres et recherche français
    │   ├── libelles.ts             # libellés et variantes de statuts
    │   └── navigation.ts           # sections, accents et droits par rôle
    ├── contexte/
    │   ├── SessionContexte.tsx     # session, rôles, API active
    │   ├── EcoleContexte.tsx       # cache partagé et CRUD des ressources
    │   └── ThemeContexte.tsx       # thème clair/sombre
    ├── composants/                 # coquille, modale, composants partagés
    ├── ecrans/                     # un écran par fichier
    ├── styles/                     # jetons « Le registre » et styles
    └── test/                       # configuration et utilitaire de rendu
```

## Limites connues

- Le contrat `docs/api/SELF-HOSTED-API.md` du chantier serveur n’était pas
  encore disponible dans la branche au moment de la rédaction : le client
  applique les hypothèses documentées ci-dessus et devra être aligné si les
  chemins, enveloppes ou champs multipart diffèrent.
- Les écritures imbriquées (commentaires, remises) supposent que le serveur
  accepte leur mise à jour via la ressource parente.
- Le mode démonstration conserve les aperçus des images et des petits
  fichiers dans `localStorage` ; les fichiers plus volumineux ne gardent que
  leurs métadonnées, et un dépassement de quota laisse les modifications en
  mémoire pour la session.
- La boutique est une liste simple (commandes et produits) avec mise à jour
  du statut des commandes ; la création de produits et le planning des repas
  invités ne sont pas encore exposés.
- Les bulletins imprimables et l’import CSV/Excel ne font pas partie de cette
  première version de l’espace web.
