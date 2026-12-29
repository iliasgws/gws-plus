# GWS+ — Document de conception

Le client Android natif qui remplace l'enveloppe Capacitor de Boti Education.
Base réelle : chaque écran de l'application correspond à un appel d'API et à
une interface ; le protocole est déjà cartographié dans `greenwood-school-re`
(100 points d'accès, authentification, notifications push, médias). Ce
document fixe la direction visuelle, la navigation et le périmètre
fonctionnel avant la première ligne de Kotlin.

## 1. Ce que c'est, pour qui

Des parents d'élèves, dans des moments très courts : après une notification,
au petit-déjeuner, en attendant la sortie des classes. Ils viennent vérifier
deux choses (« Y a-t-il du nouveau ? » et « Quels devoirs ce soir ? »), pas
flâner. L'application doit être lisible en dix secondes, d'une seule main, et
ne jamais rendre la navigation anxiogène.

Le ton est calme et précis, un peu scolaire sans être mièvre. L'application
d'origine est perçue comme « horrible » parce qu'elle multiplie les
sollicitations (badges, fenêtres modales, diapositives publicitaires via
`showSLides`) ; GWS+ gagne en sobriété en les retirant.

## 2. Direction visuelle : « École vivante »

Depuis l'issue #155, les surfaces partagées adoptent un rendu Liquid Glass
Android avec Kyant Backdrop : fonds réellement échantillonnés, contours
continus et interactions à ressort. Les couleurs, la hiérarchie de lecture et
les contrats de navigation ci-dessous restent la base ; voir
[`../development/LIQUID-GLASS.md`](../development/LIQUID-GLASS.md) pour les
couches de rendu, les limites selon Android et les vérifications requises.

L'école est un lieu vivant : la cour, les affiches, les cahiers de matières
couverts de couleurs. GWS+ reprend cette énergie avec un crème chaud comme
papier de base, une famille d'accent par onglet (comme les couvertures de
cahiers par matière), des rayons généreux et des ressorts sous les doigts,
sans jamais sacrifier la lecture : les surfaces de texte restent neutres et
calmes, et la couleur vit dans les accents.

**Le repère visuel principal** : chaque onglet a sa couleur, et l'écran se
teinte au passage d'une matière à l'autre. La barre basse, les puces, le
surligneur sous le titre et la carte focale répondent tous à l'accent de
l'endroit où l'on se trouve. Une seule chose reste mise en avant par écran :
la carte « Ce soir » au Registre, plus grande, plus dense et plus haute dans
la pile.

**La règle couleur essentielle** : la famille d'accent d'onglet et le rouge
stylo de correction. Les accents habillent et célèbrent ; le `redPen` est
réservé aux éléments qui réclament une action du parent (demande à signer,
absence non justifiée, échec d'envoi). Le rouge ne décore jamais : s'il est
visible, il y a quelque chose à faire.

### Palette (clair / sombre)

Neutres — l'encre et le papier :

| Jeton | Clair | Sombre | Rôle |
| --- | --- | --- | --- |
| `ink` | `#1F3324` | `#E9F0E6` | Vert encre : titres, texte principal, éléments actifs |
| `paper` | `#F7F1E5` | `#141B15` | Fond de l'application (crème chaud / vert-charbon) |
| `page` | `#FFFFFF` | `#1D271E` | Surfaces (cartes, feuilles) |
| `sage` | `#EBE6D7` | `#262F24` | Conteneurs passifs, puces neutres, séparateurs |
| `redPen` | `#B3382A` | `#F0917F` | Action requise uniquement — jamais décoratif |
| `chalk` | `#5E6B5C` | `#9AAB97` | Texte secondaire, horodatages, états vides |
| `signetVif` | `#E27A0F` | `#FFA94F` | Orange du signet des actualités |

Familles d'accent par onglet — `GwsAccent(teinte, conteneur, surConteneur)` :
la teinte écrit sur carte, le conteneur est le fond doux et `surConteneur`
est le texte sur le conteneur. Clés = routes : `registre` (vert), `actualites`
(ambre), `cours` (bleu), `devoirs` (violet), `documents` (ocre), `messages`
(corail — aussi Demandes), `plus` (sarcelle — l'onglet Plus et la Boutique).
Valeurs exactes dans `ui/theme/Color.kt` ; chaque paire est vérifiée à
≥ 4,5:1 pour le texte et ≥ 3:1 pour les glyphes, en clair et en sombre.

Règles :

- `redPen` n'apparaît jamais en fond de grande surface, jamais dans la barre
  basse, jamais hors action requise. Le **corail** (`#C13B69`, ~350°) est
  distinct du **rouge stylo** (`#B3382A`, ~8°) : ils ne cohabitent jamais
  dans un même composant.
- La seule surface teintée pleine de l'accueil reste la carte « Ce soir »
  (conteneur de l'accent vert, liseré teinté).
- L'accent se propage par `CompositionLocal` (`LocalGwsAccent`, fondu animé
  au changement d'écran — la table route → accent vit dans `AppNav.accentDe`).

### Typographie

- **Affichage : Bricolage Grotesque** (variable, intégrée). Un grotesque de
  caractère pour les titres d'écran, la date du registre et les grands
  compteurs — l'énergie de l'affiche d'école, sans arrondir en boule.
- **Texte et interface : Public Sans** (intégrée). Sans lisible, chiffres
  tabulaires.
- **Tout chiffre qui s'aligne ou change passe par `tabulaire()`** — dates,
  tranches horaires, comptes, scores, minuteurs.
- Hiérarchie par écarts francs : titre d'écran 30sp/700 Bricolage, titre de
  carte 17sp/600 Public Sans, corps 15sp/400, annotations 13sp. Jamais deux
  niveaux adjacents à 1sp d'écart.

### Forme

Le rayon encode le rang, plus généreux qu'avant — l'école vit :

- **Pages** (cartes de contenu) : rayon 24dp — le plus doux.
- **Champs, boutons, bulles** : rayon 16dp.
- **Annotations** (puces, statuts, monogrammes) : rayon 10dp.
- **Pilule** : capsule pleine, réservée à la sélection de la barre basse.

### Mouvement

Le ressort est la voix par défaut (`Mouvement.kt` : `RessortVif` rebondit
pour la sélection, `RessortDoux` pose les apparitions, `FonduCouleur` fond
les couleurs). La chorégraphie d'entrée reste légère : cascade d'ouverture
(`EntréeCascade`, décalage 40 ms, plafond 400 ms) sur les listes, une seule
fois par écran. La barre basse sélectionne en ressort ; l'accent d'écran fond
en 220 ms. Aucune animation n'est déclenchée sans raison.

## 3. Navigation et geste de retour — priorité n°1

Le défaut qui motive ce projet : dans l'application d'origine, ouvrir la
section Devoirs puis utiliser le geste de retour Android casse la navigation.
Avec Compose et Navigation-Compose, le retour prédictif d'Android 15 est
disponible ; le contrat est fixé ici pour ne pas le perdre :

- **Barre basse à 6 destinations** : Registre (accueil), Cours (emploi du
  temps), Devoirs, Documents, Messages, Plus — modifié en trois étapes par
  décision explicite de l'utilisateur (Actualités 2026-09-20, Cours
  2026-09-20, Plus 2026-09-21 : Actualités quitte la barre pour l'écran
  « Plus », qui héberge les sections secondaires — Actualités et Boutique de
  l'école) ; l'administration reste joignable depuis Messages — toujours pas
  de 7ᵉ onglet.
- **Le menu du haut** (hamburger, en-tête du Registre) : un tiroir avec les
  gestes hors flux du jour — Mes demandes et Paramètres. La liste du Registre
  ne porte plus que du contenu.
- Chaque onglet garde **sa propre pile** ; basculer d'onglet ne dépile rien
  (`saveState`/`restoreState`), le geste de retour depuis un onglet racine
  retourne au Registre, et depuis le Registre il quitte l'application
  (comportement système attendu).
- Les écrans de détail **poussent** sur la pile de l'onglet courant ; le
  geste de retour dépile proprement vers l'écran précédent, avec une
  transition prédictive (la carte suit le doigt).
- Aucune destination racine n'est poussée sur une pile de détail : on ne
  piège jamais l'utilisateur sous un onglet où il n'a rien ouvert.
- `android:enableOnBackInvokedCallback="true"` dès le premier commit, pour
  l'animation système du geste.

## 4. Écrans

Chaque écran s'appuie sur les points d'accès réels (inventaire complet :
[`../api/ENDPOINTS.md`](../api/ENDPOINTS.md), formes observées dans
[`../api/ENDPOINT-MAP.md`](../api/ENDPOINT-MAP.md)).

### Connexion

Téléphone et mot de passe (POST `login`, multipart, `rememberMe`). Un champ
« Retenir », sans case « privacy » visible. L'inscription et l'oubli renvoient
vers l'école : l'application ne crée pas de compte (POST `forgot-password`
pour le rappel). Premier lancement : un écran d'accueil sobre de trois pages,
sans carrousel infini.

### Registre (accueil)

L'actualisation se fait par le geste — **tirer vers le bas**
(`PullToRefreshBox`), comme sur les autres écrans de listes ; aucun bouton
d'actualisation nulle part dans l'application, et l'en-tête ne porte que le
menu et la pilule de l'élève.

Un appui long sur une carte ouvre un **aperçu rapide** (`FeuilleApercu`,
feuille modale) : le contenu réel de la carte (type, titre, date, corps,
vignette) sans quitter le fil ; le toucher extérieur ou le retour Android
ferme la feuille, et son action éventuelle la ferme avant de naviguer.

Flux chronologique du jour : entrées d'actualité (GET `nouveautes`, détail
`post_view`, épinglés `pinned_posts`), devoirs donnés aujourd'hui (GET
`devoirs`), absences (GET `absences`) et messages récents (GET `messages`).
Élément focal : la carte « Ce soir ». Les diapositives promotionnelles du
serveur (`showSLides`) sont ignorées — c'est notre application. Sémantique
des dates vérifiée par sonde le 18/09/2026 : dans les réponses `devoirs`,
`date_remise` est la date de rendu (échéance) et `date`/`publication` la date
de don (publication) — la carte « Ce soir » filtre sur `date_remise`.

### Devoirs

Liste par jour (GET `devoirs` et filtre client sur `date_remise` —
`devoirs_date_v2` en POST est l'envoi de travail, pas un sélecteur de date),
pièce jointe téléchargeable (média signé, PDF ouvert nativement — pas de
visionneuse `pdf.js` dans une WebView).

### Documents

Arborescence plate et recherche (GET `ressources_v2`, `bibliotheque` —
`objects` est le flux des objets trouvés, pas l'espace Documents), filtre par
nature — Tout / Quiz / Documents (issue #17) —, vignettes par URLs signées
`media.boti.education`, téléchargement dans le système de fichiers.
Les quiz s'ouvrent et se jouent : GET `quiz` vérifié par sonde en lecture
seule (19/09/2026), décompte par question, bonne réponse affichée aussitôt
(le serveur porte les drapeaux), score enregistré à la fin par le POST du
flux officiel — lu dans le paquet de l'application et validé en réel le
19/09/2026 (le serveur calcule le score et enregistre la partie lui-même) ;
en cas d'échec, le score local reste affiché. Une fiche de la Bibliothèque
ouvre une feuille de détail (`ressource_details`, vérifié le 22/09/2026 —
issue #239) : titre, matière, date, enseignant, texte de consigne
(`description`, rendu depuis le HTML) et liste complète des pièces jointes
signées (`files[]`), chacune téléchargeable, avec « Tout télécharger » dès
deux fichiers. Le détail déjà ouvert reste affiché hors connexion depuis le
cache scellé.

### Messages et contact avec l'administration

Fil avec l'administration (GET `messages`, POST `nouveau-message`,
`contact`), lisible comme une conversation plutôt que comme un formulaire.

### Demandes administratives

Liste des demandes avec leur statut (GET `demandes`), création guidée
(GET/POST `nouvelle-demande`), suivi du statut animé à l'arrivée d'une
réponse.

### Sélecteur d'enfant

Les comptes parents peuvent avoir plusieurs élèves (champ `eleves` du login,
POST `pick_enfants`). Changer d'enfant rafraîchit tout le registre avec une
transition fondue, et un avatar en tête de l'accueil rappelle l'enfant
consulté.

### Plus (menu des sections secondaires)

Deux cartes portant l'accent de leur destination — Actualités en ambre,
Boutique en sarcelle — comme des couvertures de cahiers côte à côte. Le
détail d'actualité ouvert depuis Actualités garde l'onglet Plus actif (pile)
et la teinte ambre (route) : le contrat accent-par-route est inchangé.

### Repas invité (le planning de cantine, même route `shop`)

La rubrique « Repas invité » ne porte pas de produits : le serveur y place le
planning des menus (`cantines[]` — jour, disponibilité teintée par le serveur,
prix, « Réserver » / « Réservé 1/1 »). Deux accès y mènent : une carte
« Cantine » du Registre et la rubrique dans la Boutique — même écran ; on
choisit un jour et on confirme. Le POST est celui de la Boutique (produit 25,
vérifié) ; le jour choisi part dans le commentaire de la commande — le libellé
« Réservé » du serveur ne compte que les commandes validées.

### Boutique de l'école (GET/POST `shop` — sondé le 21/09/2026)

Catalogue par rubrique (puces de filtre et recherche locale), détail de
produit (variantes = tailles avec stock et prix propres, quantité sous le
doigt, commentaire facultatif), historique des commandes (état serveur,
articles modifiables ou supprimables tant que la commande est « en-cours »),
séparé en deux suivis « Boutique » et « Repas invités » (issue #197) à partir
des champs réels `product_id` et `label` des articles — l'historique serveur
ne porte pas de rubrique. Faits de sonde qui déterminent le périmètre : le
POST d'un produit **crée la commande immédiatement** (alerte « Commande
passée avec succès », état « en-cours ») — le panier serveur (`cart=true`)
reste vide dans ce déploiement et n'est pas exposé. La confirmation est donc
demandée avant chaque envoi ; la modification d'une commande repasse par le
détail (`product=…&commande=…`, préremplissage `{size, qte, comment}`). Un
produit fermé à la commande (`can_add_to_cart` faux) s'affiche sans bouton.

## 5. Architecture (bref)

- **Kotlin + Jetpack Compose + Material 3**, un module `:app` au début ; pas
  de découpage prématuré en plusieurs modules.
- **Thème** : `MaterialTheme` personnalisé (couleurs ci-dessus, typographie
  Bricolage Grotesque + Public Sans, formes à trois rangs), jetons étendus
  (`redPen` sémantique) via `CompositionLocal`.
- **Réseau** : OkHttp/Retrofit ; `keyToken` et `user_id` injectés par un
  intercepteur ; gestion des réponses `"disconnect": true` → retour à la
  connexion. Les bizarreries du serveur sont assumées : `paltform` (sic) est
  envoyé tel quel, jamais « corrigé ».
- **État** : un ViewModel par écran, un dépôt par domaine.
- **Persistance** : DataStore pour la session et les préférences, cache Room
  seulement si le mode hors ligne devient nécessaire (pas en v1).

## 6. Hors périmètre

- Les routes `admin_*`, `prof_*`, `collaborateur_*`, `encadrant_*` : rôles
  autres que parent, non concernés.
- Paiements (GET `paiements`, `online_paiements`), cantine (le bloc `cantines`
  de la boutique, masqué par `showCantinePlanning: false` chez Greenwood),
  trajets et portefeuille élève : éventuellement en v2, pas au lancement.
- Toute redistribution du code ou des ressources de l'application d'origine :
  GWS+ est une implémentation propre du protocole, rien d'autre.

## 7. Question ouverte : notifications push

POST `device_token` enregistre un jeton FCM envoyé par le client. Un client
tiers enregistre-t-il le jeton de son propre projet Firebase ? Si le serveur
stocke le jeton sans vérifier l'émetteur, les notifications fonctionnent tels
quels ; sinon, repli v1 : actualisation en arrière-plan et notification
locale. À tester dès la première version, avant de promettre le temps réel.
