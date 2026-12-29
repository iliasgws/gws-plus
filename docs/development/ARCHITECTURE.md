# Architecture

Un seul module `:app`, sans cadre d'injection de dépendances : un conteneur
manuel, des couches étroites et un seul sens de dépendance.

```
Interface / Compose (écrans, composants, thème « Le registre »)
      ↓
ViewModels (un par écran, état unique, erreurs lisibles)
      ↓
Dépôts (nomment les endpoints, normalisent le JSON brut)
      ↓
BotiClient (enveloppe de session, multipart, erreurs typées)
      ↓
Serveur scolaire configuré (Boti Education par défaut, ou serveur auto-hébergé
compatible /botiapi/, protocole documenté dans docs/api/)
```

## Les couches

### Interface (`ui/`)

Compose + Material 3, thème « Le registre » (`ui/theme/` : encre, papier, sauge,
rouge stylo ; Fraunces / Bricolage Grotesque / Public Sans ; formes 20/12/6 dp).
Les briques partagées (cartes, puces, états vides, erreurs) vivent dans
`ui/components/Components.kt`. Un écran par fichier, un ViewModel par écran.

### ViewModels (`ui/AppViewModels.kt`)

Un `StateFlow` d'état immuable par écran, `viewModelScope` pour les appels
suspendus, et des erreurs converties en message lisible (jamais une pile
d'exception à l'écran). La session expirée n'est pas gérée ici : c'est un
événement global (voir Navigation).

### Dépôts (`data/repo/`)

Chaque domaine a son dépôt : `AuthRepository`, `RegistreRepository`,
`DevoirsRepository`, `DocumentsRepository`, `MessagesRepository`,
`DemandesRepository`, `NouveautesRepository`. Ils contiennent les noms
d'endpoints et appellent `Normalizers`, qui transforme le JSON brut (champs
manquants, structures variables, dates hétérogènes) en modèles propres
(`model/Models.kt`). Toute la tolérance face au désordre du serveur est
concentrée ici : l'interface ne voit jamais de JSON.

### Caches de dernière donnée connue (`data/cache/`)

`MemoireSession<T>` garde la dernière donnée réussie d'un dépôt, estampillée
par la clé de session — le couple `userId`/`eleveId` : changer de compte ou
d'enfant la rend automatiquement introuvable, et `CachesSession.vider()` la
purge à la connexion comme à la déconnexion (issue #21). Un échec réseau
n'écrit jamais le cache ; une liste vide est un état valide. Les ViewModels
préremplissent leur état depuis ces caches avant chaque appel : le contenu
connu s'affiche immédiatement pendant que le réseau se rafraîchit en
arrière-plan (`rafraîchissement`), et un échec laisse le contenu en place sous
une bannière non bloquante. La dernière réponse JSON de chaque section est
aussi scellée sur disque (`CacheDisque`, `SnapshotRegistre`) pour l'ouverture
hors ligne (issue #145).

### Serveur scolaire configurable (`data/api/ServeurScolaire.kt`)

L'adresse de l'API scolaire n'est plus codée en dur dans `BotiApi.kt` ni dans
`MediasPartagés.kt`. La valeur par défaut reste le serveur Boti
(`https://boti.education/p/greenwood/botiapi/`), fournie à la compilation par
la propriété Gradle `gwsSchoolServerUrl` (passée dans
`BuildConfig.GWS_SCHOOL_SERVER_URL`). Les Paramètres permettent aussi de
changer l'adresse à l'exécution (`PréférencesServeurScolaire`, préférence
d'appareil sans secret) : `GestionnaireServeurScolaire` valide l'URL, vide les
requêtes partagées, efface la session, purge les caches mémoire et disque, les
médias binaires et l'instantané du registre, puis applique et enregistre la
nouvelle base. `BotiHttp` construit Retrofit sur une base technique neutre et
un intercepteur (`RéécrireVersServeur`) réécrit chaque requête vers la base
courante en conservant la route plate et la chaîne de requête, y compris un
préfixe de chemin ou un port personnalisé.

Le HTTP en clair exige une autorisation explicite
(`gwsAllowInsecureSchoolServer=true` ou une compilation de debug) et un hôte
privé ou de boucle locale ; la politique réseau de `src/main` conserve HTTPS
pour les autres hôtes. Le détail de la configuration se trouve dans
[`SETUP.md`](SETUP.md).

### BotiClient (`data/api/`)

Une seule interface `BotiApi` (un GET à paramètres, un POST multipart) et
`BotiClient` qui :

- ajoute l'enveloppe de session à chaque appel (`key`, `user_id`, `parent_id`,
  `eleve_id`, `versionCode`, `versionNumber`, `paltform` — sic, la coquille est
  dans le serveur — et `lang`) ;
- décode l'enveloppe de réponse : le serveur répond HTTP 200 même en cas
  d'erreur, donc le branchement se fait sur le JSON — `disconnect: true` →
  purge de la session et événement global, `error: true` → `BotiErreur` avec le
  message du serveur ;
- prend en charge les parties répétées (`files[]`, audio) pour le composeur ;
- lit le corps de réponse sur `Dispatchers.IO` et analyse l'enveloppe sur
  `Dispatchers.Default`, jamais sur le thread principal ;
- regroupe les GET identiques en cours et sert une réponse réussie pendant
  5 secondes ; un POST réussi ou un `disconnect` vide ce partage. Les parcours
  de fraîcheur explicite (messages `fraîche`, détails, session) contournent
  cette fenêtre. Les dépôts exécutent aussi leurs normalisations hors du thread
  principal (`HorsThreadPrincipal.kt`).

### Coûts de chargement (issue #232)

- `ChauffageTout` ne relance pas une passe en cours et attend 60 s après une
  passe complète ; ses téléchargements de médias sont limités à 3 en parallèle.
- Le cache disque scellé compare l'empreinte du contenu et n'écrit pas un
  contenu inchangé ; la clé Keystore est réutilisée localement. Le cache privé
  des pièces jointes est plafonné à 200 Mio avec éviction des plus anciens, à
  côté du cache audio de 48 Mio.
- La Bibliothèque interroge les matières avec au plus 4 requêtes simultanées ;
  le repli `admin_nouveautes` lit le flux en continu et ne retient que la
  description demandée (cache borné à 8 entrées).
- Les contrôles GitHub automatiques sont de nouveau limités à une fois par
  12 h ; le bouton « Vérifier » et le changement de canal restent immédiats.
- L'URL communautaire par défaut n'est active que si un jeton de compte
  communautaire existe ou si une URL a été réglée : aucun appel de fond vers
  l'adresse LAN par défaut sans configuration.

## Session (`data/session/SessionStore.kt`)

DataStore Preferences : `keyToken`, identifiants, liste des élèves, élève
choisi, préférences (retenir, onboarding, composeur, durée d'actualisation au
retour). **Les mots de passe ne sont jamais stockés.** La purge de session est
totale et survit à une désactivation du composeur.

## Veille (`data/session/Veille.kt`)

`VeilleSession` suit l'arrêt et la reprise de l'activité : au retour au premier
plan après au moins la durée réglée dans Paramètres (0 = « jamais »), elle émet
un signal (`retoursPérimés`) que chaque ViewModel de données écoute pour
relancer son `charger` — le contenu connu reste affiché (`rafraîchissement`),
aucun écran n'est remis à zéro. Le quiz en cours, le composeur et la connexion
ne s'y abonnent pas ; Actualités passe par `rafraîchir()` pour garder sa
profondeur de pagination. Au démarrage à froid, aucun arrêt n'est en attente :
`MainActivity.onStart` ne lit pas les préférences et ne lance pas de coroutine
de veille.

## Orchestration du registre (`ui/AppViewModels.kt`)

Le registre charge ses quatre sources en parallèle (issue #145) derrière une
garde en cours d'exécution (`GardeRafraîchissement`) : un geste, un signal ou
un retour au premier plan pendant un chargement rejoint celui déjà en cours. La
session non encore validée dans le processus appelle `acces_check` avant toute
requête Boti ; une session déjà validée charge d'abord les données, puis
renouvelle la session (photos signées) après la fin des requêtes — jamais
pendant. Les données connues (base locale, cache mémoire, instantané scellé)
sont posées avant tout appel réseau. Le rafraîchissement des examens ne
s'annule plus pour repartir et attend la validation ; le chauffage global n'est
déclenché qu'à l'ouverture et au geste pour tirer et rafraîchir, pas au retour
au premier plan. Le contrôle GitHub des mises à jour est unique par portée
d'activité ; le contrôle explicite des Paramètres reste direct. Détail et
procédure de mesure : [`PERFORMANCE.md`](PERFORMANCE.md).

## Médias signés (`data/api/MediaUrls.kt`, `util/Fichiers.kt`)

Les URLs du serveur (visionneuse Google, liens signés) sont résolues
**exactement une fois** puis téléchargées dans l'espace privé de l'application
— aucune permission de stockage. Les liens signés expirent après 15 à
20 minutes : un affichage fraîchement chargé est donc toujours valide.
L'ouverture passe par FileProvider (`file_paths.xml`), jamais par une WebView.

Les URLs relatives du HTML, de la couverture et de la galerie sont résolues par
rapport à la base du serveur scolaire configuré
(`ServeurScolaire.baseActuelle`). `IdentiteMedias` reconnaît les URLs signées
`/view/<jeton>.<timestamp>/…` sur l'hôte par défaut comme sur l'hôte configuré,
y compris avec un préfixe de chemin avant `/view/`, et conserve la même clé de
cache stable pour les caches mémoire, disque, audio et pièces jointes. Un
changement de serveur purge ces médias en même temps que la session.

## Navigation

Contrat complet dans [`NAVIGATION.md`](NAVIGATION.md) : trois états racine
pilotés par la session, six onglets à piles indépendantes et retour prédictif
de bout en bout.

## Tests (`app/src/test/`)

Tout ce qui peut être testé sans Android l'est : analyse des dates, fenêtre
« Ce soir », décodage unique des URLs, enveloppe, normalisateurs de messages
(dédoublonnage, accusés, audio), données du composeur (`themes[]`, réponse du
POST). Le principe : construire le JSON à la main (`buildJsonObject`), appeler
le normaliseur, puis vérifier le modèle obtenu.
