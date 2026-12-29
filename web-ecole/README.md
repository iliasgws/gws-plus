# Espace web enseignant et administration — Greenwood School

Application web autonome, rangée dans `web-ecole/`, pour les enseignants et
l’administration de Greenwood School (issue #259). Elle reprend le langage
visuel « Le registre » (`docs/product/DESIGN.md`) et parle à l’API REST
`/api/` du serveur scolaire auto-hébergé selon le contrat
[`../docs/api/SELF-HOSTED-API.md`](../docs/api/SELF-HOSTED-API.md), ou
fonctionne entièrement hors serveur en mode démonstration.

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
clair à un compte enseignant, avec un lien vers le tableau de bord. Le rôle
serveur `vie_scolaire` ouvre l’espace d’administration côté web ; le serveur
contrôle ensuite les écritures autorisées par ressource.

## Contrat d’API et adaptations

Le dialogue avec le serveur est isolé dans **`web-ecole/src/api/client.ts`**
et suit le contrat publié dans
[`../docs/api/SELF-HOSTED-API.md`](../docs/api/SELF-HOSTED-API.md).
L’interface ne voit jamais de JSON brut : les normalisateurs traduisent les
réponses vers les modèles de `src/api/types.ts`, et `construireCharge`
produit les corps attendus.

- **Authentification** : `POST /auth/login` avec `{ login, password }`
  (e-mail ou téléphone), réponse `{ data: { token, expires_at, user,
  permissions } }`. Le jeton est envoyé en `Authorization: Bearer …` et le
  cookie HttpOnly `gws_session` est transmis (`credentials: 'include'`).
  `POST /auth/logout`, `GET /auth/me`. Le rôle serveur `vie_scolaire` est
  rattaché à l’administration côté web ; le serveur reste seul juge des
  écritures autorisées par ressource.
- **CRUD** : `GET` et `POST /<ressource>`, `GET`, `PATCH` et `DELETE
  /<ressource>/<id>`. Les réponses sont `{ data: … }` ou `{ data: [...],
  total }` ; une suppression répond `204`. Les mises à jour sont partielles
  (`PATCH`).
- **Erreurs** : le message français de `{ error: code, message }` est
  affiché en priorité, sinon un message français par statut HTTP. Un `401`
  hors connexion efface la session et affiche « Votre session a expiré.
  Reconnectez-vous. ». Une panne réseau affiche un message dédié.
- **Médias** : chaque fichier est d’abord téléversé sur `POST /medias`
  (multipart, champ `file`, 25 Mio maximum), puis son identifiant est
  transmis (`media_ids`, `images_media_ids`, `media_id` ou
  `fichiers[].media_id`). Les URLs signées reçues sont conservées dans
  `PieceJointe.url`. En démonstration, les images et petits fichiers sont
  gardés en URL de données pour l’aperçu.

Adaptations entre les modèles de l’interface et le contrat serveur (toutes
dans `construireCharge` et les normalisateurs) :

| Ressource | Adaptation |
| --- | --- |
| `classes` | `nom`, `niveau`, `annee_scolaire` ; `salle` et professeur principal restent des champs de démonstration. |
| `eleves` | Comptes lus dans `parents[]` et `login` ; le formulaire écrit `nom`, `prenom`, `date_naissance`, `classe_id`, `login`. La création de comptes parents n’est pas exposée par `/api/eleves`. |
| `enseignants` | `matiereIds` → `matiere_id` (première matière cochée) ; `motDePasse` → `password` (obligatoire à la création, jamais conservé en démonstration). |
| `emploi-du-temps` | `debut`/`fin` → `heure_debut`/`heure_fin`, identifiants en `snake_case`. |
| `devoirs` | `piecesJointes` → `media_ids` ; `statut` → `publie` ; les remises viennent de `soumissions[]` (lecture seule côté serveur). |
| `actualites` | `contenu` → `description`, `statut` → `visible`, images → `images_media_ids`, pièces jointes → `media_ids` ; commentaires modérés via `PATCH`/`DELETE /actualites/:id/commentaires/:cid`. |
| `messages` | Catégorie résolue (ou créée) via `/messages/themes` puis `theme_id` ; réponse via `POST /messages/:id/reponses` avec `media_ids` ; nouveau fil avec `parent_id` et `eleve_id`. |
| `notes`, `examens` | `intitule`/`valeur` → `titre`/`note` ; `heure` → `heure_debut`, `chapitres` → `description`. |
| `absences`, `discipline` | `eleve_id`, `date`, `type`, `justifie`, `justification_motif` ; discipline : `label` et `description` ; classe déduite de l’élève à l’affichage. |
| `documents`, `bibliotheque` | Document : un média (`media_id`) ; bibliothèque : `fichiers[].media_id` ; `statut` → `visible`. |
| `quiz` | `titre`/`description` → `label`/`presentation` ; questions `question`, `bonne_reponse` (texte), `reponses[].correct` ; `statut` → `visible`. |
| `demandes` | Réponse et statut envoyés ensemble à `POST /demandes/:id/reponses` ; le message famille est reconstruit depuis `reponses[]` si besoin. |
| `boutique` | `GET /boutique` → `data.produits` et `data.commandes` ; statuts `en_cours`/`validee`/`annulee` ↔ `en-cours`/`validee`/`annulee` ; `PATCH /boutique/commandes/:id`. |

Pour faire évoluer l’adaptation, modifier en priorité `src/api/client.ts` :
`construireCharge` pour les corps envoyés, les normalisateurs pour les
réponses, et les méthodes dédiées (`repondreMessage`, `modererCommentaire`,
`repondreDemande`, `modifierCommande`). Les écrans n’ont pas à changer.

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

La suite Vitest + Testing Library compte 43 tests répartis en 5 fichiers :

- `src/api/client.test.ts` : connexion `{ login, password }` et réponse
  `{ data }`, rôle `vie_scolaire`, jeton Bearer, 401 et expiration de
  session, messages d’erreur français, normalisation des listes, CRUD
  `PATCH`, téléversement `/medias` puis `media_ids`, boutique et statut de
  commande, réponses de messagerie, modération de commentaire, réponse à une
  demande, normalisateurs métier ;
- `src/api/demo.test.ts` : comptes fictifs, refus des mauvais identifiants,
  CRUD local isolé, remises et commandes, réponses/modération/demandes,
  suppression du mot de passe enseignant, persistance et réinitialisation ;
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
    │   ├── client.ts               # client REST et adaptations au contrat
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

- Le client a été aligné sur `docs/api/SELF-HOSTED-API.md` et le code
  `serveur/` ; aucun test de bout en bout contre une instance PostgreSQL du
  serveur n’a été exécuté dans ce chantier web.
- Champs de confort du mode démonstration non stockés par le serveur réel :
  salle et professeur principal des classes, durée d’absence, date, sanction
  et auteur des entrées de discipline, coefficient d’examen, classe et points
  d’un quiz. La discipline serveur se limite à `label` et `description`.
- Les remises de devoirs sont en lecture seule en mode serveur (les élèves
  les mettent à jour dans l’application) ; la démonstration permet de les
  simuler.
- Un document serveur porte un seul média : le premier fichier choisi est
  téléversé ; la bibliothèque accepte plusieurs fichiers.
- La création d’un fil de messagerie côté serveur exige un élève rattaché à
  un parent (`parent_id`) ; les catégories inconnues sont créées via
  `/messages/themes`.
- La création de comptes parents n’est pas exposée par l’API `/api/eleves` ;
  seuls les comptes parents déjà rattachés sont affichés.
- Le mode démonstration conserve les aperçus des images et des petits
  fichiers dans `localStorage` ; les fichiers plus volumineux ne gardent que
  leurs métadonnées, et un dépassement de quota laisse les modifications en
  mémoire pour la session.
- La boutique est une liste simple (commandes et produits) avec mise à jour
  du statut des commandes ; la création de produits et le planning des repas
  invités ne sont pas exposés.
- Les bulletins imprimables, l’import CSV/Excel et la vérification sur
  appareil réel ne font pas partie de cette première version de l’espace web.
