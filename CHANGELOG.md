# Changelog

Toutes les évolutions notables de Greenwood School + sont présentées ici.
Le format suit [Keep a Changelog](https://keepachangelog.com/) ; chaque
version correspond à une [publication GitHub](https://github.com/iliasgws/gws-plus/releases).

## [Non publié]

### Ajouté

- Espace web enseignant et administration (`web-ecole/`, issue #259) :
  application React/TypeScript responsive reprenant le langage visuel
  « Le registre », mode de démonstration hors serveur avec données fictives,
  client d'API REST `/api/` aligné sur `docs/api/SELF-HOSTED-API.md` et écrans
  pour les classes, les élèves, l'emploi du temps, les devoirs, les actualités,
  la messagerie, les notes et examens, les absences et la discipline, les
  documents, la bibliothèque, les quiz, les demandes et la boutique.
- Serveur scolaire auto-hébergé (`serveur/`, issue #259, chantier 1) : service
  Node.js/TypeScript et PostgreSQL avec migrations SQL, jeu de démonstration
  fictif, façade `/p/<slug>/botiapi/` compatible avec l'application Android,
  API REST `/api/` avec sessions révocables et rôles, stockage privé des
  fichiers, médias locaux signés (15 à 20 minutes), Docker Compose, tests
  d'intégration et documentation (`docs/development/SCHOOL-SERVER.md`,
  `docs/api/SELF-HOSTED-API.md`).
- Serveur scolaire configurable côté clients (issue #259) : l'application
  Android lit l'adresse de l'API par la propriété de compilation
  `gwsSchoolServerUrl` (Boti Education par défaut) et par le réglage
  Paramètres → « Serveur de l'école ». Changer de serveur efface
  systématiquement la session, les caches de données, les médias et
  l'instantané du registre. Les médias signés et les URLs relatives sont
  résolus sur l'hôte configuré avec la même identité de cache stable.
- Serveur MCP hébergé : `BOTI_BASE_URL` accepte un serveur auto-hébergé en
  HTTPS, ou en HTTP clair uniquement avec `BOTI_ALLOW_INSECURE_HTTP=true` et
  un hôte privé ou de boucle locale. Les téléchargements de médias autorisent
  l'hôte scolaire configuré pour les chemins signés `/view/`, sans élargir
  l'autorisation d'adresses privées aux autres hôtes.

### Modifié

- Fin des adresses Boti codées en dur dans `BotiApi.kt` et
  `MediasPartagés.kt` ; les routes plates `/botiapi/` et tous les écrans,
  caches hors ligne et tests existants sont conservés.

## [0.12.0] — 2026-12-29

Version stable qui suit la préversion 0.12.0-beta.1. Elle est publiée après
accord explicite de l'utilisateur. Voir la section bêta ci-dessous pour le
détail.

## [0.12.0-beta.1] — 2026-12-29

### Préversion (bêta)

- Regroupe les changements depuis la version 0.11.0 : absences repliées,
  classification IA côté serveur, serveur communautaire verrouillé, détail
  des fiches Documents, en-têtes et pieds en verre au-dessus du contenu, et
  accélération des données et du rendu.

### Modifié

- Accueil (mode parent) : la section « Absences et retards » garde une seule
  carte de synthèse, marquée « Total enregistré » pour préciser que les
  décomptes ne concernent ni la journée ni la semaine en cours. Un chevron
  dans l'en-tête déplie les listes détaillées à la demande, et les cartes de
  détail apparaissent ensemble en s'agrandissant depuis derrière la carte de
  synthèse (issue #194).
- Classification IA de l'espace élève désormais **entièrement côté serveur**
  communautaire : l'application appelle `POST /ia/classer` par lots bornés et
  reçoit les décisions finales (type, catégorie, confiance, origine, date).
  Jev, le seuil de confiance, l'heuristique de repli, l'extraction des dates et
  le cache mémoire vivent sur le serveur ; l'application ne porte plus de clé,
  de LLM de repli ni d'heuristique locale pour le classement.
- Serveur communautaire verrouillé sur `http://192.168.1.136:8090` : le champ
  d'URL disparaît des Paramètres et une ancienne valeur enregistrée est
  ignorée ; la communauté et la classification utilisent toujours cette
  adresse fixe.

### Corrigé

- Onglet Documents : une fiche de la Bibliothèque s'ouvre désormais sur une
  feuille de détail qui affiche le texte de consigne (`description`) et toutes
  les pièces jointes signées (`files[]`), avec téléchargement par fichier et
  « Tout télécharger » dès deux fichiers. Auparavant, seul le premier fichier
  était téléchargé et le texte était ignoré.
- La classification IA est mise en cache localement par session et par contenu
  (empreinte SHA-256) : seuls les contenus absents du cache partent au serveur,
  en lots parallèles et annulables.
- Verre liquide : les en-têtes et pieds de page en verre sont désormais peints
  sur un panneau de verre dépoli placé explicitement au-dessus du contenu
  défilant. Le texte de la page ne traverse plus les titres, la recherche, les
  catégories ni le composeur (issue #235).

### Performances

- Accélération de la couche de données : décodage JSON hors du thread
  principal, requêtes et chauffage dédupliqués, caches disque inchangés non
  réécrits, médias bornés et repli des actualités allégé.
- Regroupement des actualisations de l'accueil et des examens, lancement des
  données avant `acces_check` sur une session déjà validée, contrôle des mises
  à jour exécuté une seule fois par ouverture et construction des dépendances
  non critiques à la demande.
- Allègement du rendu du verre sur les appareils intermédiaires et modestes
  (surfaces teintées sans couche graphique, boutons et interrupteurs sans
  échantillonnage du fond), décodage des illustrations WebP hors du thread
  principal, composition paresseuse de Paramètres et du panneau IA, et
  suppression des recompositions pendant le zoom des images.

## [0.11.0] — 2026-12-25

Version stable qui suit les préversions 0.11.0-beta.1 et 0.11.0-beta.2. Elle
est publiée après accord explicite de l'utilisateur. Elle regroupe les
nouveautés de la vague du 20 décembre 2026 et le correctif de navigation
« Actualités » en mode parent. Voir les sections bêta ci-dessous pour le
détail.

## [0.11.0-beta.2] — 2026-12-25

### Préversion (bêta)

- Corrige l'ouverture d'« Actualités » depuis « Plus » ou le Registre en mode
  parent.

### Corrigé

- En mode parent, « Actualités », ouvert depuis Plus ou depuis le Registre,
  reste un écran de détail : la barre garde l'onglet d'origine (Plus ou
  Registre) actif et le retour Android revient à l'écran précédent, sans
  renvoyer vers l'accueil. En mode élève, « Actualités » reste un onglet.

## [0.11.0-beta.1] — 2026-12-20

### Préversion (bêta)

- Fusion des modes élève et parent, de Liquid Glass, de la communauté en
  lecture seule, des notes, examens, absences, discipline, calendriers et des
  améliorations de la vague du 20 décembre.

### Ajouté

- Une seconde application de démonstration, « GWS+ Élève », s'installe à côté
  de l'application réelle (`school.greenwood.plus.eleve`) et fonctionne
  entièrement hors ligne, sans aucune permission réseau. Elle ne montre à
  l'élève que cinq écrans — Devoirs, Examens, Notes, Calendrier et Cours —
  remplis de données fictives calculées autour du jour courant. Les actualités,
  les messages, les demandes administratives et la boutique n'existent pas dans
  cette version. Elle se construit avec `./gradlew :app:assembleEleve` et n'est
  jamais publiée : `assembleRelease` reste réservé à l'application réelle.
  Chaque devoir s'ouvre sur sa consigne et ses pièces jointes fictives, chaque
  examen sur ses chapitres, et les contrôles passés montrent la copie corrigée
  — réponses de l'élève, corrections en rouge et note. Une préversion en
  brouillon, `v0.11.0-eleve`, porte l'APK de démonstration ; elle n'apparaît
  pas dans la liste publique et ne peut jamais être proposée comme mise à jour
  de l'application réelle. La démonstration porte sa propre version
  (`0.11.0-eleve`, versionCode 125) : elle évolue sans changer le versionCode
  ni le versionName de l'application réelle.
- Prototype Web Compose/Wasm dans `web/` (#165), avec le vrai moteur
  KMPLiquidGlass, le fond fourni, un bouton ancré à déformation élastique et
  une barre de navigation tactile à lentille mobile, réfraction chromatique et
  flou arrière léger.
- Composants réutilisables, documentation et compétence d'agent dédiée ; les
  clics et les glissements partagent la compression et le rebond du sélecteur.

- La démonstration « GWS+ Élève » (`school.greenwood.plus.eleve`, version
  `0.14.0-eleve`) s'installe à côté de l'application réelle et fonctionne
  entièrement hors ligne, sans aucune permission réseau. Elle ne montre à
  l'élève que cinq écrans — Devoirs, Examens, Notes, Calendrier et Cours —
  remplis de données fictives calculées autour du jour courant. Chaque devoir
  s'ouvre sur sa consigne et ses pièces jointes fictives ; chaque examen sur
  ses chapitres, et les contrôles passés montrent la copie corrigée (réponses
  en bleu, corrections en rouge, note). L'interface reprend le Liquid Glass de
  la bêta : cartes en verre, barre d'onglets et barres de lecture flottantes
  au-dessus du contenu, liseré spéculaire, transitions à ressort, chiffres et
  jauges animés. Un menu liquide s'ouvre depuis le coin supérieur droit : le
  bouton se comprime à l'appui, le panneau grandit depuis son coin avec un
  ressort amorti, ses lignes se révèlent en cascade et l'icône se replie en
  croix. Une lumière suit le doigt et le verre se déforme pendant l'appui et le
  glissement. Elle se construit avec `./gradlew :app:assembleEleve` et n'est
  jamais publiée : `assembleRelease` reste réservé à l'application réelle. La
  démonstration porte sa propre version, réglée dans `androidComponents` ; la
  mettre à jour ne change ni le versionCode ni le versionName de l'application
  réelle.

### Changé

- La barre des six onglets adopte une surface arrondie translucide à reflet
  lumineux, liseré discret et capsule d'accent dégradée. Un appui comprime
  brièvement le contenu de l'onglet avant le rebond ; les libellés, les
  accents, les zones tactiles et la navigation Android sont conservés. Cet
  effet visuel ne réalise pas encore le flou ni la réfraction du fond.

### Corrigé

- Sur un téléphone modeste (mémoire vive limitée ou 4 Gio et moins), le rendu
  Liquid Glass coupe le flou et la lentille : chaque carte, bouton et onglet
  garde une teinte opaque lisible au lieu d’une couche hors écran et d’un
  shader par surface. Les appareils puissants conservent le rendu complet.

## [0.10.4-beta.2] — 2026-10-26

### Préversion (bêta)

### Corrigé

- La bêta précédente, construite depuis une branche basée sur la version stable 0.10.0, n’incluait pas les changements visuels et expérimentaux du train 0.10.3. Cette version cumulative réintègre l’interface Liquid Glass de la PR #156 et le lecteur WordCraft de la PR #158, tout en conservant l’accès MCP de la PR #160 et les réglages de la PR #162.

## [0.10.4-beta.1] — 2026-10-25

### Préversion (bêta)

### Ajouté

- Le serveur MCP hébergé (#159) propose des outils de lecture pour les
  principales sections scolaires, le téléchargement borné des PDF de la
  Bibliothèque et des actions de messages, quiz et boutique soumises chacune à
  confirmation, lie chaque autorisation à l’élève confirmé par le
  parent, chiffre les secrets de session et permet de consulter ou révoquer les
  accès depuis `/account`. Un lien peut apparaître dans Paramètres
  lorsque `GWS_MCP_PUBLIC_URL` est configuré. Le service reste à valider et
  nécessite une revue sécurité/confidentialité avant déploiement. Il transmet
  aussi aux agents connectés des instructions détaillées (ce qu’est le portail,
  l’enchaînement des outils, les cas où leur usage est pertinent ou non),
  signale les données scolaires comme non fiables, clarifie l’identité OAuth
  affichée et renouvelle
  une session expirée lors d’une lecture. Les connexions et les principaux
  points d’entrée OAuth sont limités par des seuils persistants sans stocker
  directement les adresses IP ; l’hôte et l’origine des requêtes sont aussi
  contrôlés. Des rappels chiffrés, liés à l’élève et au compte
  MCP, peuvent être programmés après confirmation puis consultés, annulés ou
  terminés depuis les outils MCP ; aucune notification proactive n’est envoyée.
  Le serveur MCP accepte aussi les clients des deux générations de protocole ;
  les sessions héritées sont liées au compte OAuth, et chaque confirmation
  d’action est signée, limitée dans le temps et utilisable une seule fois.
  Les outils exposent un titre, des annotations (lecture seule, destructif,
  idempotent) et leur politique OAuth ; le serveur annonce `offline_access`
  dans les métadonnées du serveur d’autorisation et l’accepte à `/authorize`,
  tout en le retirant des métadonnées de ressource qui ne listent que les
  scopes de l’API scolaire, afin que les clients comme ChatGPT conservent un
  jeton de rafraîchissement sans le traiter comme une permission de ressource.
  Les absences et retards sont accessibles avec un scope dédié, en conservant
  la réponse source sans supposer la forme des éléments non vérifiés.
  Le marquage officiel d’un devoir comme fait est proposé sous le scope
  `homework:write`, après une confirmation montrant le titre, la matière et
  l’échéance ; aucune pièce jointe ni copie n’est envoyée par ce chemin.
  Les pages web du serveur (connexion, choix de l’élève, autorisation,
  gestion des accès) reprennent l’identité de l’écran de connexion de
  l’application : illustration de l’école en fond, icône et « GWS+ », panneaux
  de verre dépoli avec reflet et liseré, polices Bricolage Grotesque et Public
  Sans, apparence claire ou sombre selon le système. Aucun script n’y est
  chargé et la politique de sécurité de contenu reste fermée par défaut.
- Paramètres présente le serveur MCP hébergé dans une carte Liquid Glass
  lorsque son URL publique est configurée : gestion des accès, copie de
  l'adresse MCP, compatibilité expliquée et transparence sur le caractère
  non officiel du service (#161). La bannière promotionnelle dédiée reste à
  intégrer dès que son fichier sera disponible.

## [0.10.3-beta.1] — 2026-10-20

### Préversion (bêta)

### Corrigé

- Le bouton « + » « Proposer un devoir manquant » rouvre toujours le
  formulaire de proposition après un retour arrière : chaque appui porte une
  nouvelle demande, sans rouvrir le formulaire après une simple rotation ou un
  changement d'onglet (issue #196).

### Ajouté

- Cours : après 17 h, quand la journée d'aujourd'hui est affichée, un bandeau
  ambre discret propose « Voir le prochain jour ». Le bouton sélectionne le
  prochain jour ouvré portant réellement des cours, ou charge la semaine
  suivante et y choisit ce jour ; rien ne change tant que l'utilisateur n'a
  pas appuyé. Le bandeau disparaît pour toute autre date et avant 17 h.
- Calendriers (onglet Devoirs et espace élève) : les jours off au Maroc
  s'affichent en gris — week-ends, vacances scolaires officielles
  2025-2026 et 2026-2027, et jours fériés civils à date fixe — avec leur
  motif annoncé aux lecteurs d'écran et une légende sous la grille.
- Boutique : « Mes commandes » sépare désormais le suivi des commandes de la
  boutique de celui des repas invités (deux filtres « Boutique » et « Repas
  invités », états vides distincts) ; le classement s'appuie sur les champs
  serveur réels `product_id` et `label` de l'historique (issue #197).
- Paramètres → Fonctionnalités expérimentales : « Lecteur WordCraft — bêta »,
  désactivé par défaut. Aperçu local de Word, ODT, RTF et textes dans l’app,
  sans téléversement ; moteur embarqué, limite de 10 Mo et ouverture externe
  toujours disponible. PDF, Excel et PowerPoint restent externes.
- Présentation expérimentale : les modifications dans le lecteur ne sont pas
  enregistrées ; compatibilité et mise en page variables selon l’appareil.

### Changé

- Communauté : en mode parent, l'écran Communauté est en lecture seule —
  les listes restent consultables et le menu « Signaler » reste disponible,
  mais les propositions (devoir, problème d'emploi du temps, correction),
  les votes et la suppression sont masqués (issue #193).

### Ajouté

- Parents : la rubrique « Discipline » revient dans l'onglet Plus. Elle lit
  `GET discipline?page=1` et affiche les entrées résumées de l'école
  (libellé, description, score, icône et couleur, compteur, score réel,
  traductions). Un état vide honnête s'affiche quand aucun détail n'est
  fourni ; les sous-éléments de `details` restent masqués tant que leur forme
  n'est pas vérifiée. Cache mémoire et disque par session, rafraîchissement
  au retour et au chauffage des sections.
- Modes élève et parent : un type de compte réglable dans Paramètres →
  « Type de compte » (préférence d'appareil, conservée à la déconnexion).
  Le mode élève affiche sept onglets — Aperçu, Devoirs, Documents, Examens,
  Notes, Actualités, Événements — et masque les demandes administratives et
  « Repas invité » ; le mode parent garde la vue complète à six onglets.
- Espace élève : nouvel onglet Documents (issue #189), identique à la vue
  parent — la Bibliothèque des cours rangée par matière, les ressources et
  les quiz, avec la recherche et le filtre Tout / Quiz / Documents.
- Devoirs : l'onglet fusionne les devoirs officiels de l'école et les
  propositions des familles (serveur communautaire). Une proposition qui
  recoupe un devoir officiel (même matière, même échéance, accents et casse
  ignorés) le confirme sous sa carte (« Confirmé par la communauté ») ; les
  autres restent affichées comme lignes « Communauté ».
- Devoirs (vues parent et élève) : un devoir nouvellement ajouté avec une
  date déjà passée reste affiché, et une alerte rouge non permanente
  « Un devoir vient d'être ajouté à une date passée » apparaît en haut de
  l'onglet Devoirs. Elle peut être fermée et ne réapparaît pas pour les
  devoirs déjà connus (issue #188).
- Premier lancement : tant qu'aucun type de compte n'est enregistré, un
  écran plein écran en verre liquide propose deux grandes destinations,
  Parent et Élève (barre d'onglets en verre agrandie), avec la note
  « Modifiable plus tard dans Paramètres. ». Un appui enregistre le mode et
  passe directement à la suite ; l'écran ne réapparaît jamais une fois le
  mode enregistré, et le réglage reste disponible dans Paramètres.
- Accueil (mode parent) : une section « Absences et retards » affiche les
  décomptes vérifiés de `GET absences` (total des absences avec justifiées
  et non justifiées, total des retards avec justifiés et non justifiés) puis
  les listes individuelles : absences justifiées, absences non justifiées et
  retards (`actions` où `retard` est vrai), avec date, motif de
  justification, nombre de séances et séances (matière, enseignant, séance).
  Les seuls champs vérifiés sont affichés (issue #194).
- Emploi du temps : une carte « Cours partagés par les profs » tout en bas
  de l'écran ouvre l'onglet Documents (ressources et documents publiés par
  les enseignants), sans nouvelle vue par jour (issue #192).
- Accueil (parent) : la section « Accès rapides » comporte une entrée
  « Notes » qui ouvre les résultats par matière et la moyenne générale
  (issue #179).
- Connexion : le champ téléphone propose le préfixe local marocain `0`
  (format `06 12 34 56 78`) au lieu du format international. Un numéro collé
  avec `+212`, `00212` ou `212` est ramené au format local `0…` avant
  l'envoi à l'API (issue #176).
  « Modifiable plus tard dans Paramètres. ». Le bouton de validation est
  « Se connecter » et la confirmation « Accepter » (ou « Refuser »). Un appui
  enregistre le mode et passe directement à la suite ; l'écran ne réapparaît
  jamais une fois le mode enregistré, et un utilisateur existant ne le voit
  pas. Le réglage reste disponible dans Paramètres.

### Modifié

- Devoirs : le raccourci « Proposer un devoir manquant » est masqué en mode
  parent. Il reste disponible dans l'espace élève.

### Ajouté (espace élève)

- Mode élève à sept onglets : Aperçu, Devoirs, Documents, Examens, Notes,
  Actualités, Événements. Chaque onglet propose une bascule Liste / Calendrier
  (grille mensuelle, jours marqués, sélection d'un jour), sauf Documents qui
  reprend la vue parent. Le mode parent à six onglets reste inchangé.
- Base locale SQLite de l'élève (`etudiant.db`) : devoirs, examens, notes,
  événements, actualités et référentiel `matieres`, rattachés par élève,
  matière, date et source (école / communauté). Les six onglets alimentés par
  la base lisent uniquement cette base ; l'onglet Documents reprend la vue
  parent. La fusion école + communauté y dédoublonne les suggestions qui
  confirment un devoir officiel.
- IA de classement : Jev (`POST /api/v1/decisions/run`) via proxy du serveur
  communautaire (clé `JEV_API_KEY` côté serveur, jamais dans l'APK) pour
  devoir/examen et la catégorie des événements ; repli LLM (réglages IA) sous
  0,75 de confiance ou pour une date illisible ; heuristique locale sans clé.
- Serveur communautaire par défaut : `http://192.168.1.136:8090` (LXC 195),
  avec événements communautaires (`GET/POST /evenements`) et proxy
  `POST /ia/decisions`. Trois devoirs et trois événements d'exemple y sont
  publiés.
- Emploi du temps (issue #190) : les créneaux lisent `cahier_text` (description
  HTML du professeur sur ce qui a été fait en classe, champ du bundle
  officiel) et l'affichent directement dans chaque carte de cours, quand la
  semaine renvoyée porte `show_cahier_text` à vrai ; `matiere_intro` est
  affichée sous la matière.
- Vue élève (issue #191) : un planning de révision est proposé dans l'Aperçu à
  partir des leçons notées dans l'emploi du temps — 15 min par matière,
  30 min maximum par matière, 2 h maximum par jour (le surplus passe au jour
  suivant).
- Espace élève : les listes Devoirs, Examens et Actualités sont triées du plus
  récent au plus ancien ; « Prochains événements » sur l'Aperçu affiche aussi
  le plus récent en premier.
- Examens à venir (issue #181) : la rubrique Examens rassemble les examens de
  l'école (`examens_v2`), les devoirs classés « examen » par l'IA, les
  actualités classées « Examens » et les annonces d'examens de la communauté
  (`GET /evenements`, catégorie « Examens »). Les élèves publient une annonce
  avec la matière, la date et les leçons concernées (`POST /evenements`,
  champs réels `titre`, `description`, `categorie`, `date`), et les leçons
  s'affichent sur la carte de l'examen (`etudiant.db` v2).
- Accueil parent (issue #180) : une brique « Examens à venir » affiche les
  examens issus de l'issue #181, avec leur date ou la mention « prévu pour
  l'année prochaine » quand la date exacte n'est pas connue.
- Accueil élève (issue #184) : les briques « Devoirs à venir », « Examens à
  venir » et « Dernières notes » de l'Aperçu portent une commande « Voir
  tout » qui ouvre l'onglet correspondant, comme « Dernière actualité » sur
  l'accueil parent.
- Calendrier de l'aperçu élève (issue #187) : trois vues — Examens, Devoirs
  et Actualités / Événements — chacune avec ses propres jours marqués ; un
  clic sur un jour affiche le détail des éléments de cette catégorie.

### Changé

- Accueil, carte « Ce soir » : sans devoir à rendre aujourd'hui, le message
  devient « Pas de devoir à rendre aujourd'hui » ; la ligne « à rendre
  pour … » passe en gras, en bas de la carte.
### Modifié

- Renommage de l'écran « Le registre du jour » en « L'actualité du jour »
  (premier écran de l'onboarding), avec le libellé de l'onglet parent
  (« Actualité ») et les textes associés (bannière dans Paramètres, message
  d'erreur, description du mode parent) (issue #177).

### Corrigé (espace élève)

- **Notes** (issue #185) : les notes enregistrées côté école s'affichent.
  L'onglet lit désormais l'endpoint parent `examens_dynamic` (blocs
  `list_examens`, objet `note`) au lieu de `note_matieres`, réservé aux
  enseignants. Le calendrier dédié aux notes et sa bascule Liste / Calendrier
  sont retirés ; les autres onglets gardent le leur.
- **Notes : coefficients et moyenne** (issue #186) : le coefficient de la
  matière est lu depuis la réponse de l'école (champ de l'examen, de la note
  ou de la matière, y compris imbriqué, avec repli à 1). Il s'affiche devant
  chaque note et dans l'en-tête de la matière quand il est commun. La carte
  de moyenne devient « Estimation de la moyenne » : moyenne pondérée
  (somme des notes × coefficients divisée par le total des coefficients),
  chaque examen compté une seule fois même s'il arrive en double.

## [0.10.2-beta.5] — 2026-10-20

### Préversion (bêta)

Même certificat `4ff056a3…` que les bêtas 1 à 4 : mise à jour directe,
sans désinstallation.

### Changé

- Messages, conversations et nouveau message : en-têtes transparents fixes,
  contenu défilant derrière les commandes et le composeur, sans bandes opaques.
- Verre très givré dans la messagerie et « Mon compte » : flou de fond de
  32 dp sur les appareils compatibles, sans flouter le texte ni les icônes.
- Composeur fixe au-dessus du clavier, avec sa hauteur réservée dans le
  contenu défilant ; catégories, pièces jointes, vocal et panneau IA conservés.
- « Mon compte » : feuille en verre arrondi avec ouverture et fermeture
  souples combinant expansion et transformation de la courbure.

## [0.10.2-beta.4] — 2026-10-20

### Préversion (bêta)

Même certificat `4ff056a3…` que les bêtas 1 à 3 : mise à jour directe,
sans désinstallation.

### Corrigé

- Registre : suppression du geste de balayage du menu latéral ; le bouton
  Menu, le retour Android et l’actualisation par glissement restent disponibles.
- Boutons, icônes et profil : étirement du modèle Kyant appliqué à toute la
  commande, contenu compris, et non au seul fond de verre.
- Onglets : suppression de la recoloration adaptative ; retour aux couleurs
  stables du thème, sans lecture de pixels en arrière-plan.
- Demandes : en-tête transparent fixe au-dessus de la liste, sans bande opaque.
- Documents : recherche et filtres fixes en haut ; contenu défilant derrière
  les commandes et les onglets, sans bande de pied de page opaque.

## [0.10.2-beta.3] — 2026-10-20

### Préversion (bêta)

Même certificat `4ff056a3…` que les bêtas 1 et 2 : mise à jour directe,
sans désinstallation.

### Corrigé

- Dialogue : le fond dégradé du verre est découpé sur la forme arrondie —
  plus de coins blancs carrés autour de la bulle.
- Devoirs : la bascule « fait pour moi » redevient un cercle de verre net
  de 40 dp, ni débordant ni rogné par la carte.

### Changé

- Barre d’onglets : disparition de l’aberration chromatique, flou porté à
  6 dp, et adaptation automatique des icônes/libellés au fond — ils passent
  au clair dès qu’un contenu sombre touche leur zone, même partiellement.
- Pilule profil : bénéficie du même étirement au glisser que les boutons
  de verre.

## [0.10.2-beta.2] — 2026-10-19

### Préversion (bêta)

Même certificat `4ff056a3…` que la 0.10.2-beta.1 : cette mise à jour s’installe
au-dessus de la bêta 1 sans désinstallation. Les versions signées autrement
nécessitent toujours une désinstallation préalable, avec perte de la session
et des caches locaux.

### Corrigé

- Verre nettement moins givré : flou des commandes réduit à 0,75 dp,
  teinte des commandes flottantes à 16 %, réfraction renforcée et légère
  aberration chromatique sur les appareils compatibles. Les cartes de lecture
  restent suffisamment opaques pour préserver la lisibilité.
- Boutique : suppression des bandes opaques au-dessus et au-dessous de la
  grille. Recherche, rubriques et historique restent visibles et échantillonnent
  les produits qui défilent derrière eux ; la dernière ligne peut toujours
  être dégagée au-dessus des onglets.
- Retour des actualités, devoirs et produits : commandes fixes au-dessus du
  contenu défilant, sans panneau d’en-tête opaque. Les piles et le retour
  prédictif Android restent inchangés.
- Visualiseur d’images : croix blanche lisible sur un bouton sombre transparent,
  avec le même flou réduit, réfraction renforcée et aberration chromatique.
  Le bouton reste fixe au-dessus des images et échantillonne le visualiseur
  lui-même, jamais un fond clair provenant d’une autre fenêtre.

## [0.10.2-beta.1] — 2026-10-19

### Préversion (bêta)

Exception de signature explicitement autorisée par l’utilisateur : cette bêta
utilise le certificat local `4ff056a3…`, différent du certificat historique
`775498f7…` et de celui de la 0.10.1-beta.5 (`5680e661…`). Elle ne s’installe
pas au-dessus de ces versions : il faut désinstaller l’application précédente,
ce qui supprime sa session et ses caches locaux. Cette branche part
de la version stable 0.10.0 ; elle n’intègre pas les changements non fusionnés
des bêtas 0.10.1 (Copier, ChatGPT et correctif des délais de téléchargement).

### Modifié

- Interface Liquid Glass (#155) : cartes, actions, barre à six onglets,
  interrupteurs, dialogues et menus utilisent de vrais fonds échantillonnés
  avec Kyant Backdrop ; les accents de chaque section sont conservés. Le choix
  du délai d’actualisation se déploie avec un ressort et se referme par Retour.
  Les surfaces restent plus opaques avant Android 12 ; l’effet de lentille
  nécessite Android 13. Les actions scolaires, les piles de navigation et la
  confirmation de sortie du quiz sont conservées. Validation sur téléphone
  encore requise avant fusion ou publication stable.

### Corrigé

- Tout téléchargement de fichier expirait devant un serveur ou un lien lent
  (#152) : le chemin privé — pièces jointes de messages, documents de la
  Bibliothèque, mises à jour et préchargement — utilisait les délais par
  défaut d'OkHttp (10 s de lecture). Tous les téléchargements portent
  désormais la même recette que les devoirs : connexion 20 s,
  lecture/écriture 60 s. Un transfert qui progresse, aussi lent soit-il, a
  le temps de finir ; seule une pause sans octet reste un échec — net,
  sans fichier entamé.

## [0.10.1-beta.4] — 2026-10-10

### Préversion (bêta)

### Ajouté

- ChatGPT : les images d'une actualité partent vraiment (#150) — à côté des
  pièces jointes déclarées par l'école, les images intégrées au texte
  (`<img>`), la couverture et la galerie sont téléchargées et jointes au
  partage, sans jamais envoyer deux fois la même photo. Ce qui n'a pas pu
  être joint (téléchargement, URL, limite) est annoncé « NON joints » dans
  le prompt. Le message demande aussi fortement une interface interactive
  (quiz, cartes mémoire, tableaux) avec repli Markdown, sans en promettre
  le rendu.

## [0.10.1-beta.3] — 2026-10-10

### Préversion (bêta)

### Ajouté

- ChatGPT : le partage « Ouvrir dans ChatGPT » devient un vrai prompt (#150) —
  profil vérifié de l'école, élément ouvert en entier, index complet des autres
  devoirs (métadonnées seulement) et de toutes les actualités (titres
  seulement), plus les pièces jointes téléchargées et jointes au partage.
  L'index tronqué pour la taille est annoncé « PARTIEL » dans le prompt, jamais
  présenté comme complet ; ChatGPT reçoit pour consigne de demander
  l'élément complet dans GWS Plus plutôt que d'inventer à partir des titres.

## [0.10.1-beta.2] — 2026-10-10

### Préversion (bêta)

### Ajouté

- Détails de devoir et d'actualité : bouton **« Ouvrir dans ChatGPT »** à côté
  de « Copier » (#150) — le même texte part en prompt pré-rempli dans l'app
  ChatGPT Android, jamais envoyé. Sans ChatGPT installé, la feuille de partage
  système prend le relais avec un message ; « Copier » reste inchangé.

## [0.10.1-beta.1] — 2026-10-10

### Préversion (bêta)

### Ajouté

- Actualités : bouton **Copier** dans le détail d'une note d'information (#148) —
  titre, catégorie, date, auteur et texte de l'annonce (HTML retiré) partent
  d'un seul geste dans le presse-papiers, avec la confirmation « Actualité
  copiée ». Le bouton reste inactif tant que l'annonce n'est pas chargée.

### Ajouté

- Le connecteur MCP (#159, #164) reçoit une identité officielle (titre et icône
  de l’application), des instructions d’agent réorganisées et un outil de
  téléchargement borné des pièces jointes de devoirs, avec vérification des
  formats et protections réseau. Les pages présentent les notices techniques
  de confidentialité et d’utilisation. Des contrôles OAuth automatisés, une
  surveillance du service et des sauvegardes SQLite chiffrées avec restauration
  contrôlée complètent l’exploitation ; la restauration invalide les anciens
  accès. La destination de sauvegarde externe et le contact de l’exploitant
  restent à définir.

- Le serveur MCP hébergé (#159) propose des outils de lecture pour les
  principales sections scolaires, le téléchargement borné des PDF de la
  Bibliothèque et des actions de messages, quiz et boutique soumises chacune à
  confirmation, lie chaque autorisation à l’élève confirmé par le
  parent, chiffre les secrets de session et permet de consulter ou révoquer les
  accès depuis `/account`. Un lien peut apparaître dans Paramètres
  lorsque `GWS_MCP_PUBLIC_URL` est configuré. Le service reste à valider et
  nécessite une revue sécurité/confidentialité avant déploiement. Il transmet
  aussi aux agents connectés des instructions détaillées (ce qu’est le portail,
  l’enchaînement des outils, les cas où leur usage est pertinent ou non),
  signale les données scolaires comme non fiables, clarifie l’identité OAuth
  affichée et renouvelle
  une session expirée lors d’une lecture. Les connexions et les principaux
  points d’entrée OAuth sont limités par des seuils persistants sans stocker
  directement les adresses IP ; l’hôte et l’origine des requêtes sont aussi
  contrôlés. Des rappels chiffrés, liés à l’élève et au compte
  MCP, peuvent être programmés après confirmation puis consultés, annulés ou
  terminés depuis les outils MCP ; aucune notification proactive n’est envoyée.
  Le serveur MCP accepte aussi les clients des deux générations de protocole ;
  les sessions héritées sont liées au compte OAuth, et chaque confirmation
  d’action est signée, limitée dans le temps et utilisable une seule fois.
  Les outils exposent un titre, des annotations (lecture seule, destructif,
  idempotent) et leur politique OAuth ; le serveur annonce `offline_access`
  dans les métadonnées du serveur d’autorisation et l’accepte à `/authorize`,
  tout en le retirant des métadonnées de ressource qui ne listent que les
  scopes de l’API scolaire, afin que les clients comme ChatGPT conservent un
  jeton de rafraîchissement sans le traiter comme une permission de ressource.
  Les absences et retards sont accessibles avec un scope dédié, en conservant
  la réponse source sans supposer la forme des éléments non vérifiés.
  Le marquage officiel d’un devoir comme fait est proposé sous le scope
  `homework:write`, après une confirmation montrant le titre, la matière et
  l’échéance ; aucune pièce jointe ni copie n’est envoyée par ce chemin.
  Les pages web du serveur (connexion, choix de l’élève, autorisation,
  gestion des accès) reprennent l’identité de l’écran de connexion de
  l’application : illustration de l’école en fond, icône et « GWS+ », panneaux
  de verre dépoli avec reflet et liseré, polices Bricolage Grotesque et Public
  Sans, apparence claire ou sombre selon le système. Aucun script n’y est
  chargé et la politique de sécurité de contenu reste fermée par défaut.

### Corrigé

- L’autorisation MCP ne reste plus bloquée après « Autoriser » dans les
  navigateurs qui contrôlent la redirection du formulaire : la page de
  consentement autorise uniquement l’origine de retour enregistrée du client.
  Les formulaires de connexion conservent leur restriction au serveur.

## [0.10.0] — 2026-10-10

Version stable après les bêtas 0.9.14-beta.1 à 0.9.14-beta.3 et
0.10.0-beta.1 à 0.10.0-beta.2, acceptée par l'utilisateur avec sa demande
de publication stable et de fusion du PR #146. Elle regroupe le
chargement parallèle des sources du Registre (#145), l'instantané disque
du dernier écran affiché, l'honnêteté hors ligne (panne annoncée, jamais
un contenu effacé), le chauffage global des caches avec son réglage dans
Paramètres, et l'ouverture hors ligne de toutes les sections et des
écrans déjà ouverts. Voir les sections bêta ci-dessous pour le détail.

## [0.10.0-beta.2] — 2026-10-10

### Préversion (bêta)

### Ajouté

- L'application s'ouvre hors connexion (#145) : chaque section conserve sur
  disque sa dernière réponse utile — Cours, Devoirs, Documents,
  Bibliothèque, Demandes, Messages, Actualités, Boutique, Repas invité,
  Historique des commandes, contact de l'école et listes communautaires —
  ainsi que les écrans déjà ouverts (fil de discussion, actualité, devoir,
  fiche de bibliothèque, produit). Après un redémarrage sans réseau, tous
  les onglets s'ouvrent remplis avec le contenu déjà vu, et le contenu neuf
  reste — comme toujours — soumis au réseau avec son « Réessayer ». Les
  fichiers sont chiffrés au Keystore, hors des sauvegardes Android, limités
  au compte et à l'enfant actuels, purgés à la connexion comme à la
  déconnexion ; rien n'est écrit quand « Rester connecté » est décoché.
  Le chauffage global couvre aussi la Boutique, le Repas invité,
  l'historique, le contact et les listes communautaires.

## [0.10.0-beta.1] — 2026-10-10

### Préversion (bêta)

### Ajouté

- Le chauffage global des caches : dès l'ouverture de l'application (et à
  chaque actualisation d'un écran), toutes les sections — Cours, Devoirs,
  Documents, Bibliothèque, Demandes, Messages, Actualités — se rafraîchissent
  en arrière-plan, et leurs images, pièces jointes et messages vocaux déjà
  visibles entrent dans les caches binaires. Chaque onglet s'ouvre donc déjà
  rempli, même s'il n'a jamais été ouvert. Un interrupteur dans Paramètres
  (« Actualiser toutes les sections en arrière-plan ») coupe ou réactive le
  chauffage immédiatement — activé par défaut.

## [0.9.14-beta.3] — 2026-10-10

### Préversion (bêta)

### Corrigé

- Hors ligne, le Registre disait qu'il était à jour : les quatre sources
  échouant ensemble rendaient un registre vide que l'application prenait pour
  un succès — le contenu connu disparaissait (« 0 devoir ») sans aucun
  avertissement (#145). Désormais un échec total affiche « Connexion
  impossible — vérifie ta connexion internet » avec « Réessayer » par-dessus
  le contenu déjà affiché, et une source qui tombe seule conserve ses
  entrées connues tout en signalant les sections non actualisées.

## [0.9.14-beta.2] — 2026-10-10

### Préversion (bêta)

### Ajouté

- Le Registre retrouve instantanément le dernier écran affiché au
  redémarrage de l'application (#145) : le contenu est relu d'un instantané
  disque chiffré (Keystore), hors des sauvegardes Android, purgé à la
  connexion comme à la déconnexion et strictement limité au compte et à
  l'enfant actuels. Tant que le réseau n'a pas répondu, un bandeau explicite
  annonce « Contenu du dernier affichage — actualisation en cours… » : rien
  n'est présenté comme frais tant qu'il n'est pas rafraîchi.

## [0.9.14-beta.1] — 2026-10-09

### Préversion (bêta)

### Changé

- L’espace disponible sur tablette est utilisé pour afficher le Registre en
  deux colonnes, avec les devoirs à venir et la dernière actualité côte à côte (#134).
- Le calendrier des Devoirs reste accessible à côté de la liste du jour ;
  le mois consulté est conservé lorsque la fenêtre change de largeur.
- Les Cours affichent plusieurs journées côte à côte ; les Documents et
  Actualités passent en plusieurs colonnes selon la place disponible.
- Les Messages affichent la liste des fils et la conversation sélectionnée
  côte à côte sur les fenêtres larges, avec une bordure sur le fil actif.
- Une navigation latérale remplace la barre basse sur les fenêtres larges.
  Les détails et formulaires gardent une largeur de lecture confortable.
- Les dispositions suivent la largeur de la fenêtre et la taille de police,
  avec une présentation compacte en écran partagé étroit.
- Le Registre charge ses quatre sources (devoirs, actualités, absences,
  messages) en parallèle au lieu de les appeler l'une après l'autre : le
  contenu complet apparaît au rythme de la requête la plus lente, pas de la
  somme des quatre (#145). Un endpoint en panne ne masque plus les autres
  sections, et une annulation (changement de compte ou d'enfant) interrompt
  le chargement au lieu d'afficher un registre à moitié vide.
- La validation de session (`acces_check`) garde sa place en tête : les
  requêtes de données attendent sa clé rafraîchie, sans course.

## [0.9.13] — 2026-10-08

Version stable après la bêta 0.9.13-beta.2 (renforcement de sécurité,
issues #136–#141), acceptée par l'utilisateur avec sa demande de
publication stable. Cette version conserve le contenu de la bêta ; seuls
le numéro de version et la documentation de publication évoluent.
Voir la section 0.9.13-beta.2 ci-dessous pour le détail.

## [0.9.13-beta.2] — 2026-10-08

### Préversion (bêta)

### Sécurité

- Les jetons de session Boti et communautaire ainsi que la clé du fournisseur
  IA sont chiffrés avec Android Keystore (AES-GCM) ; les anciennes valeurs en
  clair sont migrées automatiquement au démarrage (#138).
- La session école, ses clés et les documents privés — ainsi que le registre
  des téléchargements publics — sont exclus des sauvegardes et transferts
  Android, sur Android 12+ comme sur les sauvegardes historiques (#137).
- Les téléchargements de documents (100 Mo) et d'APK (250 Mo) sont bornés,
  y compris lorsque le serveur ment ou omet la taille ; un fichier déjà en
  cache survit à un remplacement raté (#141).

### Ajouté

- « Rester connecté » : décocher la case n'écrit plus rien de la session sur
  disque — la session vit en mémoire et un redémarrage de l'application impose
  une nouvelle connexion. La signification de la case est expliquée sur
  l'écran de connexion (#140).
- Paramètres → compte communautaire : « Oublier le compte communautaire »
  supprime le jeton et l'historique local de votes après confirmation, avec
  avertissement d'irréversibilité (#139). La déconnexion de l'école conserve
  le compte communautaire, indépendant par conception.

### Documentation

- La politique de signature des APK est documentée (#136) : la release
  conserve le certificat historique tant que le plan de migration n'existe
  pas — le changer casserait les mises à jour sans désinstallation.

## [0.9.12] — 2026-10-06

Version stable après la bêta 0.9.12-beta.2, acceptée par l'utilisateur
avec sa demande de publication stable.

### Changé

- Les chargements utilisent l'animation officielle Material 3 Expressive :
  des formes arrondies qui tournent et se transforment, avec les couleurs
  de chaque écran en thème clair comme sombre.
- L'actualisation par glissement utilise le même composant natif ; la forme
  se transforme au fil du geste puis s'anime pendant le chargement.

### Corrigé

- L'indicateur d'actualisation reste visible sous les bannières activées
  dans le Registre, les Cours, les Devoirs, les Documents et les Actualités.
- Cette version conserve les fonctionnalités de la bêta 2 ; seuls le numéro
  de version et la documentation de publication évoluent.

## [0.9.12-beta.2] — 2026-10-06

### Préversion (bêta)

### Corrigé

- L'indicateur d'actualisation apparaît plus bas, sous la bannière lorsqu'elle
  est activée, dans le Registre, les Cours, les Devoirs, les Documents et les
  Actualités. L'illustration ne masque plus l'animation ; sans bannière,
  l'indicateur conserve sa position habituelle.

## [0.9.12-beta.1] — 2026-10-06

### Préversion (bêta)

Basée sur la stable 0.9.11. S'installe au-dessus de celle-ci sans désinstallation.

### Changé

- Les indicateurs de chargement utilisent l'animation officielle Material 3
  Expressive : des formes arrondies qui tournent et se transforment, comme dans
  Metrolist. Le composant AndroidX est utilisé directement, avec les couleurs
  de Greenwood School + en thème clair comme sombre.
- Les boutons, chargements intégrés et gestes d'actualisation partagent cette
  animation. Pendant le geste, la forme suit la progression du glissement.
  Les squelettes de premier chargement conservent la structure du contenu.

## [0.9.11] — 2026-10-06

Version stable après la bêta 0.9.11-beta.3, acceptée par l'utilisateur
avec sa demande de publication stable.

### Changé

- La carte des devoirs du Registre adapte son titre à l'heure locale :
  formulations du soir de 18 h à minuit, compteur de devoirs restants en journée.
- Chaque période dispose de 100 formulations françaises, choisies au hasard
  toutes les 12 secondes sans répétition immédiate, avec un fondu de 450 ms.
  Le titre de journée conserve le nombre de devoirs ; le soir, le compteur
  reste visible dans le sous-titre. La rotation s'arrête quand la carte n'est
  plus active.

### Corrigé

- Les devoirs faits ou marqués « fait pour moi » sont exclus du compteur,
  qui suit les changements de statut. Une carte entièrement terminée affiche
  « Tout est fait ! » (#126).
- Cette version conserve les fonctionnalités de la bêta 3 ; seuls le numéro
  de version et la documentation de publication évoluent.

## [0.9.11-beta.3] — 2026-10-06

### Préversion (bêta)

### Changé

- En journée, la carte des devoirs varie aussi parmi 100 formulations
  françaises, choisies aléatoirement toutes les 12 secondes sans répétition
  immédiate, avec le même fondu de 450 ms. Chaque titre commence par le nombre
  de devoirs restants (« 1 devoir », « 2 devoirs »…) ; le compteur suit les
  changements de statut. La rotation s'arrête lorsque la carte n'est plus active.

## [0.9.11-beta.2] — 2026-10-06

### Préversion (bêta)

Basée sur la stable 0.9.10 et les corrections de la bêta 0.9.11-beta.1.

### Changé

- Le titre du soir varie parmi 100 formulations françaises courtes, choisies
  aléatoirement toutes les 12 secondes sans répétition immédiate, avec un fondu
  de 450 ms. La rotation s'arrête en journée et en arrière-plan ; le compteur
  des devoirs restants et l'échéance restent visibles.

## [0.9.11-beta.1] — 2026-10-06

### Préversion (bêta)

Basée sur la dernière version stable 0.9.10, avec les corrections de couleur
des aperçus du retour prédictif. S'installe au-dessus de la 0.9.10 sans
désinstallation.

### Corrigé

- La carte des devoirs du Registre affiche « Ce soir » uniquement de 18 h à
  minuit (heure locale). En journée, son titre indique « X devoir » ou
  « X devoirs » restant à faire, sans compter les devoirs faits ou marqués
  « fait pour moi ». Le compteur reste visible le soir et suit les changements
  de statut ; une carte entièrement terminée indique « Tout est fait ! » (#126).

## [0.9.10] — 2026-10-05

Version stable après la bêta 0.9.10-beta.3, acceptée par l'utilisateur
avec sa demande de fusion et de publication stable.

### Changé

- Les écrans des menus, onglets et détails prennent des coins arrondis,
  se réduisent légèrement et s'estompent pendant le geste de retour Android.
- Les coins, la réduction et l'opacité suivent une progression linéaire ;
  l'écran précédent reste opaque et annuler le geste restaure l'écran courant.

### Corrigé

- Chaque écran conserve sa propre couleur pendant l'aperçu du retour prédictif,
  y compris entre des sections aux accents différents (#127).
- Cette version conserve les fonctionnalités de la bêta 3 ; seuls le numéro
  de version et la documentation de publication évoluent.

## [0.9.10-beta.3] — 2026-10-05

### Préversion (bêta)

### Corrigé

- Pendant le retour prédictif entre des sections de couleurs différentes,
  chaque écran conserve son propre accent : la page précédente en aperçu
  n'hérite plus de la couleur de la page quittée. La couleur reste correcte
  lorsque le geste est annulé ou validé (#127).

## [0.9.10-beta.2] — 2026-10-05

### Préversion (bêta)

### Corrigé

- Le fondu s'applique maintenant pendant le geste de retour prédictif, et
  pas seulement après un retour classique. Les coins arrondis, la réduction
  et l'opacité suivent une progression linéaire, sans seuil ajouté ; l'écran
  précédent reste opaque pendant le geste (#124).

## [0.9.10-beta.1] — 2026-10-05

### Préversion (bêta)

### Changé

- Les écrans des menus, onglets et détails prennent des coins arrondis,
  se réduisent légèrement et s'estompent pendant le geste de retour Android
  pour révéler l'écran précédent. Annuler le geste restaure l'écran en douceur
  sans modifier la pile de navigation (#124).

## [0.9.9] — 2026-10-05

Version stable après la bêta 0.9.9-beta.1, installée et confirmée sur appareil
par l'utilisateur : calendrier des devoirs et navigation par retour Android.

### Changé

- Les devoirs se consultent dans un calendrier mensuel du lundi au dimanche,
  avec navigation entre les mois, raccourci « Aujourd'hui » et points de suivi.
- Les devoirs et propositions des familles du jour sélectionné s'affichent
  sous le calendrier, dans une seule page défilante. Les détails, pièces
  jointes, marquages « fait pour moi » et réglages de bannière sont conservés.
- Cette version conserve les fonctionnalités de la bêta ; seuls le numéro
  de version et la documentation de publication évoluent.

## [0.9.9-beta.1] — 2026-10-05

### Préversion (bêta)

### Changé

- Les devoirs se consultent dans un calendrier mensuel : sélection d'un jour,
  points de suivi sur les échéances, navigation entre les mois et raccourci
  « Aujourd'hui ». Les devoirs et propositions des familles du jour choisi
  s'affichent sous le calendrier, dans une seule page défilante.
- La bannière des Devoirs et son réglage dans Apparence sont conservés.

## [0.9.8] — 2026-10-04

Version stable après dix bêtas, avec la bêta 0.9.8-beta.10 installée et
confirmée sur appareil par l'utilisateur.

### Ajouté

- Bannières illustrées du Registre, des Cours, des Devoirs, des Documents et
  des Actualités : défilement puis épinglage, fondu inférieur de 64 dp et
  interrupteurs indépendants mémorisés dans Paramètres → Apparence.

### Changé

- L'icône thématique Android 13+ (Monet) reprend l'arbre, le bouclier et le
  « + » de Greenwood School et s'accorde aux couleurs du fond d'écran.
- Cette version conserve les fonctionnalités de la dernière bêta ; seuls
  le numéro de version et la documentation de publication évoluent.

## [0.9.8-beta.10] — 2026-10-04

### Préversion (bêta)

### Changé

- L'icône thématique Android 13+ (Monet) reprend désormais l'arbre, le
  bouclier et le « + » de Greenwood School ; ses couleurs s'accordent au
  fond d'écran lorsque les icônes thématiques sont activées dans le lanceur.
- Cette bêta inclut les fonctionnalités des bêtas 0.9.8 précédentes :
  bannières illustrées du Registre, des Cours, des Devoirs, des Documents et
  des Actualités, défilement puis épinglage, fondu de 64 dp et interrupteurs
  indépendants mémorisés dans Paramètres → Apparence.

## [0.9.8-beta.9] — 2026-10-03

### Préversion (bêta)

### Ajouté

- Devoirs, Documents et Actualités affichent chacun l'illustration fournie,
  avec le même défilement puis épinglage et le fondu de 64 dp.
- Chaque bannière dispose de son propre interrupteur mémorisé dans
  Paramètres → Apparence, indépendamment du Registre et des Cours.
- Les en-têtes, filtres et contenus partagent le défilement ; les actions
  des devoirs, les téléchargements, les quiz et la pagination des actualités
  restent disponibles.

## [0.9.8-beta.8] — 2026-10-03

### Préversion (bêta)

### Ajouté

- L'onglet Cours affiche l'illustration de l'emploi du temps avec le même
  défilement, épinglage et fondu que le Registre. Le contenu passe derrière
  la bande réduite et la barre d'état reste visible.
- « Bannière des Cours » dans Paramètres → Apparence est un interrupteur
  indépendant de « Bannière du Registre ». Les deux choix sont mémorisés.

## [0.9.8-beta.7] — 2026-10-03

### Préversion (bêta)

### Ajouté

- Une bannière illustrée en haut du Registre, derrière la barre d'état
  visible : elle défile d'abord avec le contenu, puis sa courte bande
  inférieure reste épinglée pendant que le flux passe derrière.
- Un fondu inférieur de 64 dp adoucit la transition vers la page.
- Le guide `docs/development/REGISTRE-BANNER.md` détaille le défilement,
  le seuil d'épinglage, les couches, le fondu et la gestion de la barre d'état.
- Un interrupteur « Bannière du Registre » dans Paramètres → Apparence
  permet de masquer l'illustration. Le choix est mémorisé, y compris après
  une déconnexion ; la bannière est activée par défaut.

## [0.9.7] — 2026-10-03

Version stable après trois bêtas, avec le rendu de la dernière bêta confirmé
par l'utilisateur.

### Changé

- L'écran de connexion affiche l'icône à côté du titre « GWS+ » sur une
  illustration de l'école en plein écran.
- Les panneaux du titre et du formulaire sont à 78 % d'opacité : le fond
  reste visible, tandis que les textes et les contrôles restent opaques.
- Le fond reste fixe à l'ouverture du clavier et le formulaire reste défilable.

## [0.9.6] — 2026-10-03

Correctif stable après la bêta 0.9.6-beta.1, confirmé sur appareil : la
photo de profil retrouve un lien valide au chargement du Registre et lors
de son actualisation. Les initiales restent visibles pendant le chargement
ou en cas d'échec de l'image. Le détail figure dans la section de bêta
ci-dessous.

## [0.9.6-beta.1] — 2026-10-03

### Préversion (bêta)

Correctif de la photo de profil après la version 0.9.5.

### Corrigé

- **Photo de profil** : les liens signés des avatars sont renouvelés au
  chargement du Registre, au retour après une absence prolongée et en tirant
  pour actualiser. La photo ne reste plus liée à l'URL expirée conservée lors
  de la connexion ; les initiales restent visibles pendant le chargement ou
  si l'image échoue.

## [0.9.7-beta.1] — 2026-10-03

### Préversion (bêta)

### Changé

- L'écran de connexion affiche l'icône de l'application à côté du titre « GWS+ ».

## Non publié

## [0.9.8-beta.6] — 2026-10-03

### Préversion (bêta)

### Changé

- Le fondu inférieur de la bannière est élargi de 32 à 64 dp pour une
  transition plus douce vers la page. Le défilement puis l'épinglage sont
  conservés.

## [0.9.8-beta.5] — 2026-10-03

### Préversion (bêta)

### Corrigé

- La bannière démarre entièrement visible, défile avec le Registre, puis
  se fixe lorsqu'il ne reste que sa courte bande inférieure. Le fondu est
  conservé et le contenu continue de défiler derrière cette bande.

## [0.9.8-beta.4] — 2026-10-03

### Préversion (bêta)

### Changé

- La bannière démarre réduite à une courte bande de sa partie inférieure,
  fixée en haut de l'écran. Son bord inférieur reste fondu dans la page et
  le contenu du Registre défile derrière elle, comme dans l'aperçu fourni.

## [0.9.8-beta.3] — 2026-10-03

### Préversion (bêta)

### Corrigé

- La bannière défile avec le Registre et disparaît en remontant le contenu.
  Le fondu inférieur est conservé et les icônes de la barre d'état s'adaptent
  au fond lorsque l'image disparaît.

## [0.9.8-beta.2] — 2026-10-03

### Préversion (bêta)

### Changé

- La bannière reste fixée en arrière-plan du Registre et se fond dans la
  couleur de la page à son bord inférieur. Le contenu peut défiler vers le
  haut devant l'image, sans être bloqué sous la bannière ; la barre d'état
  reste visible et dégagée.

## [0.9.8-beta.1] — 2026-10-03

### Préversion (bêta)

### Ajouté

- Une bannière illustrée de l'école apparaît en haut du Registre et se
  prolonge derrière la barre d'état. L'heure et les icônes système restent
  visibles ; la bannière n'ouvre pas le visualiseur plein écran.

## [0.9.7-beta.3] — 2026-10-03

### Préversion (bêta)

### Changé

- Les panneaux du titre et du formulaire de connexion passent à 78 %
  d'opacité pour laisser davantage apparaître l'illustration, sans atténuer
  les textes ni les contrôles.

## [0.9.7-beta.2] — 2026-10-03

### Préversion (bêta)

### Changé

- L'écran de connexion utilise l'illustration de l'école en arrière-plan plein
  écran. Le titre et le formulaire restent lisibles sur leurs panneaux ; le
  fond reste fixe à l'ouverture du clavier.

## [0.9.5] — 2026-10-03

Stable après deux bêtas : le Registre s'actualise en tirant vers le bas —
le bouton « Actualiser » de l'en-tête a disparu — et un appui long sur une
carte ouvre un aperçu de son contenu sans quitter le fil. S'y ajoutent deux
évolutions livrées après la dernière bêta, détaillées ci-dessous : les
images d'actualités en plein écran et la cohérence des caches de médias.

### Ajouté

- **Images des actualités en plein écran** (issue #109) : un appui simple
  sur la couverture ou une vignette ouvre un visualiseur plein écran —
  pincement pour zoomer, glissement d'une image à l'autre avec indicateur
  « 2 / 5 », fermeture par le bouton ou par le retour système. Un appui long
  sur une image affiche d'abord un aperçu rapide avec « Agrandir ». Le reste
  de la carte continue d'ouvrir l'article, et le Registre reste inchangé.

### Corrigé

- **Médias** (issue #108) : les images, les pièces jointes et les messages
  vocaux sont enfin mis en cache comme il se doit. Une même actualité
  affichée sur le Registre, dans Actualités puis dans son détail ne se
  re-télécharge plus : les clés de cache portent sur la ressource (URL sans
  sa signature, qui change à chaque réponse du serveur) et non sur l'URL
  brute. Une pièce jointe déjà téléchargée s'ouvre localement au lieu de
  relancer un GET, les écritures sont atomiques (plus de fichier tronqué),
  et « Downloads/gws-plus » ne reçoit plus de copies en double — un bouton
  « Re-télécharger » reste disponible sur le détail d'un devoir pour
  forcer une nouvelle copie. Les messages vocaux se conservent en cache
  local (48 Mo au plus, effacement des plus anciens) pour se relancer même
  après expiration des URL signées. Tous ces caches sont purgés à la
  connexion et à la déconnexion : un compte ne retrouve jamais les médias du
  précédent.

## [0.9.5-beta.2] — 2026-10-03

### Préversion (bêta)

### Ajouté

- Sur l'accueil (Registre), un **appui long sur une carte** ouvre un
  aperçu immédiat de son contenu — type, titre, date, détails, corps, et
  vignette pour les actualités — sans quitter le fil : la feuille se
  referme au toucher extérieur ou au retour Android.
- Quand l'entrée le permet, l'aperçu propose une action — « Lire
  l'actualité », « Ouvrir le devoir » ou « Ouvrir la conversation » — qui
  referme la feuille avant d'ouvrir l'écran demandé.

## [0.9.5-beta.1] — 2026-10-03

### Préversion (bêta)

### Changé

- Les devoirs se consultent dans un calendrier mensuel : sélection d'un jour,
  points de suivi sur les échéances, navigation entre les mois et raccourci
  « Aujourd'hui ». Les devoirs et propositions des familles du jour choisi
  s'affichent sous le calendrier, dans une seule page défilante.
- L'écran de connexion affiche l'icône de l'application à côté du titre « GWS+ ».
- L'accueil (Registre) s'actualise en tirant vers le bas : le bouton
  « Actualiser » de l'en-tête a disparu, comme sur les autres écrans de
  l'app. Le geste rafraîchit le registre et contrôle en silence les mises à
  jour de l'application ; le contenu affiché ne bouge pas pendant
  l'opération, et un échec laisse le flux en place sous le bandeau
  « Réessayer ».

## [0.9.4] — 2026-10-02

Stable après huit bêtas : le Registre refondu (en-tête et date éditoriale,
carte « Ce soir » avec échéance complète, dernière actualité compacte,
accès rapides), les **catégories de message** au composeur — toujours
visibles, obligatoires sur les deux chemins d'envoi — et la **déconnexion**
depuis le profil (« Mon compte »). Le détail de chaque étape figure dans
les sections de bêta ci-dessous.

## [0.9.4-beta.4] — 2026-09-30

### Préversion (bêta)

### Ajouté

- Le formulaire communautaire accepte plusieurs pièces jointes de 5 Mo
  maximum chacune, consultables depuis les propositions dans « Devoirs ».
- Les propositions communautaires apparaissent dans l'onglet « Devoirs » à
  leur date de remise ; le formulaire utilise un calendrier pour choisir
  l'échéance.

### Corrigé

- Le formulaire « Proposer un devoir manquant » ne se rouvre plus après une
  rotation de l'écran ou un changement d'onglet ; après l'envoi, la liste
  « Devoirs » se met à jour sans relancer une requête complète.

## [0.9.4-beta.5] — 2026-10-02

### Préversion (bêta)

### Corrigé

- **Catégories de message** (issue #99) : le composeur propose les genres
  de message sur les **deux chemins d'envoi**. Au nouveau message, la
  catégorie est toujours visible (un échec du serveur affiche « Réessayer »
  au lieu de masquer le bloc) et le choix devient obligatoire. Dans une
  conversation, la catégorie du fil s'affiche au-dessus du composeur et peut
  être changée : une réponse ne part plus jamais sans catégorie.

## [0.9.4-beta.6] — 2026-10-02

### Préversion (bêta)

### Modifié

- **Registre (accueil)** (issue #101) : refonte premium de l'écran. La date
  occupe sa propre ligne sous la barre de commandes (menu, actualisation en
  cours, élève consulté), la carte « Ce soir » affiche l'échéance complète
  (« à rendre pour lundi 5 octobre »), le titre entier et l'enseignant, se
  dispose en colonne sur les petits écrans et ouvre l'onglet « Devoirs » d'un
  geste ; « Dernière actualité » gagne un « Voir tout » et une vignette à
  ratio fixe avec repli si l'image manque ; « Emploi du temps » et « Repas
  invité » sont regroupés sous « Accès rapides » ; la barre du bas garde ses
  six destinations et resserre sa typographie sur les écrans de 320 dp.

## [0.9.4-beta.7] — 2026-10-02

### Préversion (bêta)

### Modifié

- **Registre (accueil)** (issue #101) : passe de finition et de densité.
  « Dernière actualité » adopte une carte horizontale compacte (vignette de
  104 dp à gauche, titre entier sur quatre lignes, date et « Vu » toujours
  lisibles) ; la variante verticale ne survient que sous 300 dp utiles ou à
  grosse police et borne son image à 152 dp. La carte « Ce soir » gagne un
  dégradé très discret et un liseré de 1 dp, et chaque devoir affiche son
  statut en bas, étiqueté (« À faire » annoncé comme action requise, « Fait »
  ou « Marqué fait pour moi »). La pilule profil se resserre, le surligneur
  de la date disparaît quand la pilule du jour porte déjà la couleur, et les
  espacements de l'accueil passent à 12 dp pour faire remonter « Accès
  rapides » sur les écrans compacts.

## [0.9.4-beta.8] — 2026-10-02

### Préversion (bêta)

### Ajouté

- **Se déconnecter** (issue #101) : la pilule profil ouvre la feuille
  « Mon compte » — l'élève consulté, le basculement d'enfant, l'accès aux
  Paramètres, puis « Se déconnecter » en bas, après un séparateur. Un
  dialogue de confirmation (« Se déconnecter ? ») protège des appuis
  accidentels et bloque les boutons pendant l'appel ; la confirmation
  réutilise la déconnexion existante (`logout` en best effort) et purge les
  caches et la session **même si le réseau échoue**, ce qui ramène à l'écran
  de connexion sans laisser de donnée du compte à l'écran. Le même raccourci
  se trouve dans les Paramètres, section « Compte ».

## [0.9.4-beta.2] — 2026-09-30

### Préversion (bêta)

### Ajouté

- **Proposer un devoir manquant** depuis l'onglet « Devoirs » : le bouton
  ouvre directement le formulaire de la communauté, qui partage la proposition
  avec les familles via le serveur communautaire.

### Corrigé

- **Serveur communautaire sur le réseau local** (issue #94) : les variantes
  debug autorisent le HTTP pour tester un serveur hébergé sur le même Wi-Fi.
  Les variantes release restent limitées au HTTPS. L'URL LAN doit inclure
  explicitement `http://`.

## [0.9.4-beta.1] — 2026-09-30

### Préversion (bêta)

### Corrigé

- **Serveur communautaire sur le réseau local** (issue #94) : les variantes
  debug autorisent le HTTP pour tester un serveur hébergé sur le même Wi-Fi.
  Les variantes release restent limitées au HTTPS. L'URL LAN doit inclure
  explicitement `http://`.

## [0.9.3] — 2026-09-30

Stable après trois bêtas : la section « Communauté » de l'école et la date
des messages au Registre enfin distincte du texte.

### Ajouté

- **Section « Communauté »** (issue #88) : un nouvel espace, accessible
  depuis « Plus », qui rejoint un serveur communautaire choisi dans
  Paramètres (aucune URL n'est fournie par défaut : sans réglage, la
  section affiche « serveur non configuré »). Trois listes publiques
  sont lisibles par tout le monde — suggestions de devoirs, problèmes
  et corrections d'emploi du temps, signalements — avec pagination,
  tris et filtres. Un compte anonyme créé sur l'appareil (jeton, aucune
  donnée personnelle) permet de proposer du contenu, voter (±1, remplace
  le vote précédent), signaler un abus et supprimer ses propres
  publications. La notice de mentions du serveur s'affiche une fois
  avec « J'ai lu » / « Refuser » (refuser révoque le compte et efface
  tout). Les appels limités (429 « trop de requêtes ») sont annoncés
  avec le délai d'attente, et un jeton refusé (401) est recréé une seule
  fois. Le réglage d'URL propose un test de connexion et la révocation
  du compte.

### Corrigé

- **Registre : la date d'un message se lit comme une métadonnée**
  (issue #91) : dans la carte « Message », l'horodatage du dernier message
  s'affichait dans le même style et la même couleur que l'aperçu du texte
  (13 sp en craie, à 2 dp d'écart) et se rattachait à la phrase tronquée,
  comme si la date en faisait partie. L'horodatage remonte au-dessus de
  l'aperçu avec le libellé « Reçu le 30/09/2026 à 09:28 », en encre pleine
  et en annotation tabulaire (13 sp, graisse 500) : il se détache d'un coup
  d'œil dans les deux thèmes tout en restant lisible (contraste ≥ 4,5:1 sur
  la carte). L'aperçu du message et sa troncature sur deux lignes sont
  inchangés.

## [0.9.2] — 2026-09-27

Mise à jour de préparation : aucun changement fonctionnel, la version
annonce simplement le chantier à venir.

### Ajouté

- **Préparation de l'implémentation du serveur communautaire** : simple
  bump de version (versionCode 64) ouvrant la voie au futur serveur
  communautaire. Aucune évolution visible dans l'application, l'interface
  ni le protocole se comportent exactement comme en 0.9.1.

## [0.9.1] — 2026-09-26

Stable après deux bêtas : le bouton « copier » d'un devoir.

### Ajouté

- **Bouton « copier » d'un devoir** (issue #85, PR #86) : en haut de la
  page d'un devoir, un bouton copie dans le presse-papiers toutes ses
  informations — titre, matière, catégorie, enseignant(e), état « fait »
  (école, « fait pour moi » local, à faire), noms des pièces jointes et
  corps du texte — avec un toast de confirmation. Rien n'est envoyé à
  l'école.

## [0.9.0] — 2026-09-26

Stable après cinq bêtas : le marquage « fait pour moi » des devoirs.

### Ajouté

- **Marquage « fait pour moi » des devoirs** (issue #82) : un second
  marquage, purement local — un clic sur la rondeur de la carte (ou le
  bouton du détail) marque le devoir fait **pour vous**, sans rien envoyer
  à l'école : les professeurs et l'administration ne le voient pas. Un
  second clic retire le marquage. Persisté localement (DataStore) :
  fonctionne hors-ligne, survit à une purge de session.

### Modifié

- **Couleurs du suivi** (issues #78 + #82) : la rondeur de la carte et le
  point de suivi du jour sont orange signet quand le travail est fait
  pour vous mais pas encore pour l'école, vert Greenwood quand le fait
  officiel du serveur le confirme, rouge stylo dès qu'un devoir reste à
  faire. La pastille hors écran ne signale que les jours rouges.
- **Jours et devoirs passés** : un jour entièrement passé s'affiche vert
  sans vérifier le serveur, et ses devoirs perdent la puce rouge
  « À faire » — le travail est derrière, plus rien à faire. Aujourd'hui
  reste rouge : il faut encore rendre le travail.

## [0.8.6] — 2026-09-26

Stable après une bêta : le suivi des devoirs d'un coup d'œil.

### Ajouté

- **Point de suivi des devoirs par jour** (issue #78, PR #79) : un point à
  côté du nom du jour dans l'onglet Devoirs — vert Greenwood quand tout le
  travail du jour est marqué fait, rouge stylo dès qu'un devoir reste à
  faire. Si le jour se trouve hors de la rangée d'onglets, une petite
  pastille rouge avec chevron apparaît au bord pour indiquer de quel côté
  le trouver.

## [0.8.5] — 2026-09-26

Stable après une bêta : le composeur devient permanent.

### Modifié

- **Le composeur est toujours disponible** : l'interrupteur de la barre de
  titre de l'onglet Messages (icône « réglages ») est supprimé, avec tout
  son état persistant — l'écriture à l'administration est désormais
  permanente, comme l'envoi lui-même depuis sa validation.

## [0.8.4] — 2026-09-26

Stable après trois bêtas : le détail des devoirs enfin complet — pièces
jointes réellement affichées, marquage « fait » confirmé, envoi de copie
(issue #68, PRs #69, #70, #71) — plus les corrections du correctif
mises à jour (issue #72, PR #73).

### Ajouté

- **Panneau de détail d'un devoir** (issue #60, PR #69) : ouvrir un devoir
  depuis la liste ouvre son détail — description lisible, échéance,
  enseignant, pièces jointes. Le détail interroge sa propre réponse du
  serveur (GET `devoirs&devoir=<id>`, comme la page officielle) : seule
  celle-ci porte les pièces jointes et les droits.
- **Marquage « fait » avec confirmation** (issue #68) : bouton « Marquer
  comme fait » (quand le serveur le permet, `can_set_done`) derrière une
  boîte de confirmation — l'action est définitive. La liste se met à jour
  au retour (puce « Travail fait »).
- **Envoi de copie après le fait** (issue #68) : une fois le devoir marqué
  fait (`can_add_files`), la section « Envoyez vos devoirs faits » permet
  de joindre un fichier (sélecteur système) puis de l'envoyer en base64,
  le fil exact du bundle officiel. Copies envoyées listées et
  téléchargeables ; alerte du serveur affichée.

### Corrigé

- **Les pièces jointes s'affichent dans le détail** (#68) : elles n'existaient
  que dans la réponse détail du serveur, jamais dans la liste — le bouton
  « Tout télécharger » (2+ pièces) s'affiche à nouveau.
- **Les téléchargements vont dans « Downloads/gws-plus »** (PR #70) : le
  dossier public de l'app, visible dans les Fichiers du téléphone — le cache
  privé d'avant était introuvable. Délais explicites (20 s connexion / 60 s
  lecture), lot qui se termine toujours, échecs signalés (« Terminé — x/y
  (n échecs) »), pièce entamée supprimée en cas d'échec.
- **Le lot « Tout télécharger » se termine à l'écran** (PR #71) : le bouton
  restait bloqué sur « Téléchargement… (x/x) » après le dernier fichier.
- **La case « Participer aux bêtas » reste cochée après une installation**
  (issue #72, PR #73) : le réglage était bien sauvegardé mais n'était plus
  affiché après une mise à jour.
- **Le contrôle des mises à jour se fait à chaque ouverture** (issue #72,
  PR #73) : plus de limite « une fois par 12 h » ; le bouton ↻ du Registre
  vérifie aussi les mises à jour en silence.

## [0.8.3] — 2026-09-26

Stable après huit bêtas essayées sur appareil réel : l'assistant IA du
composeur (issues #56, #58) et une série de correctifs repérés pendant
ces essais (#62 à #66), publiés en préversions avant la fusion.

### Ajouté

- **Assistant IA dans le composeur** (issue #56, PR #59) : bouton ✨ à côté
  du micro, panneau Writing-Tools repensé en feuille basse compacte —
  aperçu du message, champ « Que voulez-vous modifier ? » encadré,
  actions Corriger / Réécrire, Raccourcir / Développer / Structurer /
  Simplifier dépliables, tons Amical / Professionnel / Neutre, bouton
  « ✨ Générer », accent du ✨ partout. Réglages dans les Paramètres :
  activation (case à cocher), ton par défaut, fournisseur OpenAI-compatible
  (OpenRouter, Groq, DeepSeek, Mistral AI, Together AI, Fireworks AI,
  Cerebras — ou URL libre), modèle et clé API BYOK, jamais loguée.
- **Badge « Généré par IA »** (issue #58, PR #61) : composant réutilisable
  (icône carré « AI » + étincelle, badge avec libellé), posé sous les
  résultats du panneau IA.

### Modifié

- **Composeur recomposé en deux rangées** (#65) : texte aligné en haut à
  gauche (1→6 lignes, défilement interne), ⤢ en haut à droite ouvrant un
  éditeur plein écran qui conserve les quatre contrôles, barre d'outils
  épinglée en bas. Zéro animation.
- **Le composeur colle au clavier** (#66) : le vide sous la carte quand le
  clavier s'ouvre est corrigé (insets du Scaffold consommés avant
  imePadding).
- Le clavier se masque à l'ouverture du panneau IA ; le bouton ✨ est
  visible dès l'activation de l'IA, avec un guide vers les Paramètres si
  le réglage est incomplet (#62, #63).

### Modifié (fonctionnement)

- **Le composeur gagne de l'espace et un éditeur plein écran** : champ de
  saisie plus haut (4 lignes visibles, jusqu'à 10, puis défilement interne)
  et bouton ⤢ au-dessus du champ qui ouvre un éditeur plein écran
  (« Terminer » pour revenir) — tout en changements d'état instantanés,
  sans animation.
- **Le panneau IA repensé après l'essai réel** : feuille basse compacte
  (~250 dp fermée, dépliable par poignée), aperçu du message en cours,
  champ « Que voulez-vous modifier ? » encadré, actions claires
  (Corriger / Réécrire, puis Raccourcir / Développer / Structurer /
  Simplifier dépliés), tons Amical / Professionnel / Neutre, bouton
  principal « ✨ Générer », accent rose du ✨ partout dans le panneau.
  Le clavier se masque à l'ouverture ; le réglage « IA dans le composeur »
  porte une vraie case à cocher.

### Ajouté

- **Badge « Généré par IA »** (issue #58) : composant réutilisable
  (`ui/components/BadgeIA.kt`) — icône compacte (carré arrondi « AI » +
  étincelle, redessinée d'après le SVG de référence) et badge complet avec
  libellé « Généré par IA », teintés par le thème. Posé sous les résultats
  du panneau IA du composeur ; consommé par la future synthèse de
  conversation (#57).
- **Assistant IA dans le composeur** (issue #56) : un bouton ✨ à côté du
  micro ouvre un panneau inspiré des Writing Tools d'Apple — champ
  « Décrivez votre modification », actions Relire / Réécrire, tons
  Amical / Professionnel / Concis et transformations Résumé / Points clés /
  Tableau / Liste. Le résultat s'affiche dans le panneau avant de remplacer
  le texte. La fonction se règle dans les Paramètres : activation, ton par
  défaut, fournisseur OpenAI-compatible (presets OpenRouter, Groq, DeepSeek,
  Mistral AI, Together AI, Fireworks AI, Cerebras — ou URL libre), modèle et
  clé API (BYOK). La clé reste dans l'app et n'est jamais loguée.

## [0.8.2] — 2026-09-22

Stable après la bêta 1 : la correction de la navigation entre semaines de
l'emploi du temps, essayée sur un appareil réel en préversion avant la
fusion.

### Corrigé

- **Emploi du temps : les flèches ←/→ chargent enfin les semaines voisines**.
  Le paramètre envoyé au serveur (`date=`) était une supposition jamais
  vérifiée — le serveur l'ignorait et renvoyait toujours la semaine courante,
  d'où l'impression que rien ne se chargeait. L'app envoie désormais les
  champs attendus (`last_week=`/`next_week=` avec la valeur publiée par le
  serveur, comme l'application officielle), vérifiés en sonde read-only.

## [0.8.1] — 2026-09-22

Stable après la bêta 1 : premier essai de bout en bout du système de mise
à jour — et surtout la première version que la 0.8.0 propose d'elle-même
par la carte « Mise à jour disponible ».

### Ajouté

- Dans les Paramètres, toucher le numéro de « Version installée » ouvre la
  page GitHub des publications.

## [0.8.0] — 2026-09-22

Stable : les mises à jour intégrées (issue #46) — l'app se tient désormais
à jour toute seule, depuis les publications GitHub du projet.

### Ajouté

- **Mises à jour intégrées** (issue #46) : l'app vérifie seule les nouvelles
  versions sur les publications GitHub du projet (au plus une fois par 12 h,
  sans jeton ni serveur intermédiaire). Une carte « Mise à jour disponible »
  s'affiche en tête du Registre avec la version, le résumé des notes et un
  bouton unique « Mettre à jour » — téléchargement via le lien direct GitHub
  puis installateur du système. Une notification locale peut prévenir à la
  sortie d'une version (permission demandée dans les Paramètres), qui
  propose aussi le canal bêta en option (« Participer aux bêtas ») et un
  contrôle manuel « Vérifier les mises à jour ».

## [0.7.1] — 2026-09-22

Stable après la bêta 1 : la Bibliothèque des enseignants, publiée d'abord
en préversion depuis la branche `bibliotheque-documents` (PR #44) pour être
essayée avant la fusion.

### Ajouté

- **Bibliothèque des enseignants dans l'onglet Documents** (issue #43, sonde
  API du 22/09/2026) : les documents mis en ligne par les professeurs
  apparaissent désormais, rangés par matière devant les exercices, avec
  leur date et « Par <enseignant> ». Chaque fiche se télécharge (le détail
  `ressource_details` porte l'URL signée) et s'ouvre dans le lecteur du
  système. Un échec sur la Bibliothèque n'efface plus les exercices — il
  est signalé par un bandeau non bloquant.

## [0.7.0] — 2026-09-21

Stable après deux bêtas essayées sur appareil réel : la Boutique de
l'école et ses repas invités (bêta 1 et 2), l'onglet Plus et le menu du
haut du Registre.

### Ajouté

- **Boutique de l'école** (sonde API du 21/09/2026) : catalogue par rubrique
  avec recherche, détail produit (variantes-tailles avec stock, quantité,
  commentaire), commande directe confirmée avant envoi, historique des
  commandes avec modification et suppression tant que la commande est
  « en-cours ». Le panier serveur n'existe pas dans ce déploiement — le
  POST passe la commande immédiatement.
- **Repas invité** : la rubrique « Repas invité » de la Boutique affiche le
  planning des menus (`cantines[]`) au lieu d'un vide, et un raccourci
  « Repas invité » arrive depuis le Registre (section Cantine). On tape un
  jour, on confirme : la commande passe par le POST vérifié de la boutique
  et le jour choisi part dans le commentaire. Le libellé « Réservé » du
  planning ne compte que les commandes validées.
- **Onglet « Plus »** dans la barre basse : les sections secondaires s'y
  rangent — l'Actualités (qui quitte la barre) et la Boutique, chacune sur
  la carte à l'accent de sa destination (ambre, sarcelle).
- **Menu du haut** du Registre (hamburger) : Mes demandes et Paramètres
  quittent le bas de la liste du registre pour le tiroir.

## [0.6.1] — 2026-09-21

Stable après quatre bêtas essayées sur appareil réel : le correctif de
l'onglet actif (bêta 1), la sortie protégée des quiz (bêta 2), l'icône
dédiée des quiz (bêta 3), le rafraîchissement au retour et le panneau
Paramètres (bêta 4).

### Ajouté

- **Rafraîchissement au retour au premier plan** : après une absence d'au
  moins la durée choisie (5 minutes par défaut), la réouverture de l'app
  relance en silence la charge réseau de tout ce qui est déjà affiché — les
  écrans gardent leur contenu connu et son indicateur « rafraîchissement »,
  sans remise à zéro, comme un tirer-pour-rafraîchir invisible. Le quiz en
  jeu, le composeur (brouillon intact) et la connexion ne se rafraîchissent
  pas ; la pagination des Actualités garde sa profondeur.
- **Panneau Paramètres** (atteint depuis une ligne discrète du Registre,
  sous la ligne Demandes) : choisir la durée d'absence qui déclenche
  l'actualisation au retour — jamais, 1, 2, 5 ou 10 minutes. Le réglage
  survit à la déconnexion.
- **Sortie protégée d'un quiz en cours** (issue #17) : pendant la partie,
  le geste de retour système, la flèche d'en-tête et tout changement d'onglet
  en barre basse demandent confirmation — abandonner perd les réponses (score
  non enregistré), « Continuer le quiz » reste en jeu ; les écrans de départ
  et de résultat restent librement quittables

### Modifié

- **Icône dédiée pour les quiz dans les ressources** (issue #17) : dans la
  liste du Documents, le badge du type affiche l'icône « quiz » — une fiche
  avec « ? », même famille Material Rounded que le reste de l'app — au lieu
  du monogramme « Q » ; les autres types de ressources gardent leur
  monogramme

### Corrigé

- **Onglet actif conservé sous une sous-page** (issue #34) : ouvrir une
  actualité, un quiz, une conversation ou une demande ne désélectionne plus la
  barre basse — l'onglet parent reste actif, calculé depuis la pile de
  navigation, et le retour arrière remet l'onglet d'origine sans
  réinitialisation

## [0.6.1-bêta 4] — 2026-09-21

Préversion : le rafraîchissement au retour et le panneau Paramètres se
publient en bêta depuis la branche `veille-retour-premier-plan` (non
fusionnée) pour être essayés sur un appareil réel avant la fusion.

### Ajouté

- **Rafraîchissement au retour au premier plan** : après une absence d'au
  moins la durée choisie (5 minutes par défaut), la réouverture de l'app
  relance en silence la charge réseau de tout ce qui est déjà affiché — les
  écrans gardent leur contenu connu et son indicateur « rafraîchissement »,
  sans remise à zéro, comme un tirer-pour-rafraîchir invisible. Le quiz en
  jeu, le composeur (brouillon intact) et la connexion ne se rafraîchissent
  pas ; la pagination des Actualités garde sa profondeur.
- **Panneau Paramètres** (atteint depuis une ligne discrète du Registre,
  sous la ligne Demandes) : choisir la durée d'absence qui déclenche
  l'actualisation au retour — jamais, 1, 2, 5 ou 10 minutes. Le réglage
  survit à la déconnexion.

## [0.6.1-bêta 3] — 2026-09-21

Préversion : l'icône des quiz se publie en bêta depuis la branche
`quiz-icon-documents` (PR #37, non fusionnée) pour être essayée sur un
appareil réel avant la fusion.

### Modifié

- **Icône dédiée pour les quiz dans les ressources** (issue #17) : dans la
  liste du Documents, le badge du type affiche l'icône « quiz » — une fiche
  avec « ? », même famille Material Rounded que le reste de l'app — au lieu
  du monogramme « Q » ; les autres types de ressources gardent leur
  monogramme

## [0.6.1-bêta 2] — 2026-09-21

Préversion : la sortie protégée des quiz se publie en bêta depuis la branche
`quiz-confirmation-sortie` (PR #36, non fusionnée) pour être essayée sur un
appareil réel avant la fusion.

### Ajouté

- **Sortie protégée d'un quiz en cours** (issue #17) : pendant la partie,
  le geste de retour système, la flèche d'en-tête et tout changement d'onglet
  en barre basse demandent confirmation — abandonner perd les réponses (score
  non enregistré), « Continuer le quiz » reste en jeu ; les écrans de départ
  et de résultat restent librement quittables

## [0.6.1-bêta 1] — 2026-09-20

Préversion : le correctif de l'onglet actif se publie en bêta depuis la
branche `issue-34-onglet-actif` (PR #35, non fusionnée) pour être essayé sur
un appareil réel avant la fusion.

### Corrigé

- **Onglet actif conservé sous une sous-page** (issue #34) : ouvrir une
  actualité, un quiz, une conversation ou une demande ne désélectionne plus la
  barre basse — l'onglet parent reste actif, calculé depuis la pile de
  navigation, et le retour arrière remet l'onglet d'origine sans
  réinitialisation

## [0.6.0] — 2026-09-20

Stable après trois bêtas essayées sur appareil réel : l'onglet Actualités
(bêta 1), l'onglet Emploi du temps (bêta 2), le correctif du plantage et le
restylage « École vivante » (bêta 3).

### Ajouté

- **Onglet dédié Actualités** : 6 onglets en barre inférieure dans l'ordre
  Registre, Actualités, Cours, Devoirs, Documents, Messages
- **Détail d'une actualité (GET `post_view`)** : consultation complète — en-tête
  (catégorie, signet, titre, date, auteur), corps riche, galerie d'images,
  pièces jointes téléchargeables, commentaires imbriqués, quiz interactif ;
  agit comme accusé de lecture côté serveur, avec repli sur le cache et le
  flux `admin_nouveautes`
- **Kill switch de sécurité pour l'écriture** : les POST d'écriture sur les
  actualités (commentaires, réponses de quiz) sont désactivés par défaut via
  une préférence DataStore `ecritureNouveautesActivée`
- **Carte « Dernière actualité » sur le Registre** : la nouvelle la plus récente
  sous l'en-tête (masquée si déjà dans le fil du jour)
- **Pagination 1-based et défilement infini** du flux d'actualités, pull-to-refresh
- **Onglet Emploi du temps** (GET `cours_v2`) : navigation ←/→ entre semaines,
  résumé de la semaine en puces de jours et créneaux du jour choisi (horaire,
  matière, salle, enseignant)
- **Carte « Emploi du temps » sur le Registre** : lien discret vers l'onglet
- **Parsage défensif des créneaux** : la forme intérieure des `seances[]` n'ayant
  jamais été observée (sondage du 2026-09-20), les champs plausibles sont tentés
  (matiere/heure_debut/salle/prof…) et toute forme méconnaissable se replie sur
  son premier champ texte — l'onglet reste utilisable même si le serveur change
  de forme ; l'avertissement `restricted` du serveur s'affiche en carte dédiée

### Changé

- **Restylage « École vivante »** : une
  famille d'accent par onglet (vert, ambre, bleu, violet, ocre, corail) qui
  teinte barre basse, puces, surligneurs de titres, carte focale et états
  vides, en clair comme en sombre ; fond crème chaud le jour, vert-charbon la
  nuit ; affichage en Bricolage Grotesque (le serif Fraunces quitte l'app) ;
  rayons plus généreux (24/16/10) ; chiffres tabulaires sur dates, horaires
  et comptes ; ressorts sous les sélections ; profondeur tonale des surfaces
  (marches `surfaceContainer*` distinctes) ; fond système et icônes de barres
  accordés au thème
- **Barre basse à accents** : libellés sur une ligne (les libellés «
  Actualités », « Documents », « Messages » se coupaient en deux lignes),
  capsule de sélection colorée par onglet, sélection animée en ressort — le
  contrat de navigation (piles par onglet, geste retour) est inchangé

### Corrigé

- **Plantage à l'ouverture d'une actualité** (constaté sur appareil réel,
  2026-09-20) : le squelette du détail de post imbriquait son propre
  défilement vertical dans celui de l'écran — contraintes de hauteur infinie,
  arrêt immédiat de l'app dès l'arrivée sur l'onglet Actualités ou la carte
  « Dernière actualité » ; le squelette défile désormais avec son écran

## [0.6.0-bêta 1] — 2026-09-20

Préversion : l'onglet Actualités et le détail des posts se publient en bêta
depuis la branche `nouveautes-onglet` (PR #28, non fusionnée) pour être essayés
sur un appareil réel avant la fusion.

### Ajouté

- **Onglet dédié Actualités** : 5 onglets en barre inférieure dans l'ordre Registre,
  Actualités, Devoirs, Documents, Messages
- **Pagination 1-based & défilement infini** : chargement paginé (`start = taille + 1`, `limit = 10`),
  pull-to-refresh (`start = 0, limit = max(taille, 10)`) et défilement infini automatique
  à l'approche des 3 derniers éléments
- **Détail d'une actualité (`post_view`)** :
  - Consultation via GET `post_view?post=<id>` agissant comme accusé de lecture côté serveur
  - Repli transparent vers le cache et le flux streaming `admin_nouveautes`
  - Affichage riche : en-tête avec catégorie, signet (`#fc942d`), titre, date, auteur
  - Galerie d'images et téléchargement/ouverture native des pièces jointes
  - Section commentaires (avec sous-commentaires imbriqués et formulaire de réponse)
  - Questionnaire interactif (quiz rattaché au post avec alerte de fin)
- **Kill switch de sécurité pour l'écriture** : les requêtes POST d'écriture sur les
  actualités (commentaires et réponses de quiz) sont désactivées par défaut via une
  préférence DataStore `ecritureNouveautesActivée`
- **Carte « Dernière actualité » sur le Registre** : mise en valeur de la nouvelle la plus
  récente sous l'en-tête du registre (masquée si elle figure déjà dans le fil du jour)
- **Squelettes et cache de session** : squelettes de chargement dédiés (`SqueletteActualites`,
  `SquelettePostDetail`) et cache mémoire isolé par session

### Corrigé

- Pièces jointes multiples : correction d'une troncature qui ne conservait que le premier fichier
  lorsque plusieurs liens étaient séparés par des virgules

## [0.4.1] — 2026-09-20

### Corrigé

- Le serveur renvoie parfois, à la place du JSON attendu, un débogage PHP en
  clair autour de la charge utile (un `print_r` d'objet — vu sur `messages`
  le 20/09/2026 : « Models\Inscription Object (…) ») : le JSON embarqué est
  désormais récupéré et servi comme un corps net, au lieu d'un mur d'erreur
- Les GET frappés par une réponse non JSON sont relancés jusqu'à trois fois
  à délais croissants (700 ms puis 1,5 s) au lieu d'une seule — le POST
  n'est jamais relancé, un envoi doublé serait pire qu'un échec affiché

## [0.4.0] — 2026-09-19

### Ajouté

- **Skeleton screens** (issue #21) : à la première ouverture de chaque
  section, la page se dessine déjà en blocs pulsés à la forme du contenu
  à venir — registre (carte « Ce soir » et entrées du jour), devoirs,
  documents, messages, demandes, conversation (bulles et composeur) et
  quiz — au lieu d'un anneau de chargement au centre d'un écran vide
- **Cache de dernière donnée connue** (issue #21) : registre, devoirs,
  documents, demandes et messages s'affichent immédiatement à la
  réouverture de l'app ou d'une section, pendant que le réseau rafraîchit
  en arrière-plan — sans clignotement, les listes sont remplacées d'un seul
  mouvement. Le cache est isolé par session (compte **et** enfant choisi :
  changer l'un ou l'autre invalide tout) et purgé à la connexion comme à la
  déconnexion ; aucun nouvel espace disque, un démarrage à froid part des
  squelettes

### Modifié

- Les erreurs réseau ne sont plus jamais masquées (issue #21) : le contenu
  connu reste affiché sous une bannière discrète avec « Réessayer » ; le
  mur d'erreur plein écran n'apparaît qu'à la première charge, quand
  aucune donnée n'est disponible
- Détail d'une actualité : la zone du corps pulse pendant la récupération
  du texte (le message d'indisponibilité est conservé en repli)

### Corrigé

- Registre : la date d'en-tête (« jeudi 18 septembre ») passe sur deux
  lignes au lieu d'être tronquée sur les petits écrans (issue #21) ; les
  autres emplacements de dates ont été audités — aucun autre risque de
  coupure

## [0.3.0] — 2026-09-19

### Ajouté

- **Accès aux quiz** (issue #17) : les quiz de l'espace documents
  s'ouvrent désormais — carte de départ, questions une à une avec décompte,
  bonne ou mauvaise réponse affichée aussitôt, score enregistré à la fin
  par le POST `quiz` du flux officiel (en cas d'échec, le score local
  reste affiché et signalé), « Rejouer » quand le serveur l'autorise
- **Filtre par nature** dans l'onglet Documents : Tout / Quiz / Documents,
  cumulable avec la recherche

### Modifié

- Les lignes de ressources de type quiz sont désormais cliquables (elles
  étaient inertes) ; les autres types le restent en attendant la
  vérification de `ressource_details`

## [0.2.2] — 2026-09-19

### Modifié

- **Nouvelle icône d'application** : le visuel « arbre et + » sur bouclier
  bleu remplace le monogramme du registre. Icône adaptative (visuel centré
  sur un dégradé bleu dérivé des bords du dessin, calibré pour ne jamais
  rogner la croix, quel que soit le masque du lanceur) ; l'icône thématique
  Android 13+ conserve le monogramme à l'encre

## [0.2.1] — 2026-09-19

### Corrigé

- Onglet Messages : quand le serveur répond autre chose que du JSON (page
  HTML d'interception, corps vide), l'erreur affiche désormais un court
  extrait de la réponse — la capture d'écran dit ce qui s'est passé (issue #14)
- Relance automatique unique sur les réponses illisibles : les pages HTML
  transitoires se résorbent sans action
- Pression réseau réduite sur `GET messages` (grosse réponse) : cache TTL de
  45 s partagé entre Registre, Messages et Nouveau message ; « Réessayer »
  force un rafraîchissement ; en cas d'échec, une liste en cache reste
  affichée au lieu d'un mur d'erreur

## [0.2.0] — 2026-09-19

### Ajouté

- **Le composeur** (issue #10) : répondre dans un fil, ouvrir un nouveau fil
  (sujet + catégorie parmi les `themes[]` du serveur), pièces jointes via le
  sélecteur système (1 Mo max sur la voie « nouveau message »), messages
  vocaux (enregistrement m4a, permission micro à l'usage, lecture en ligne)
- Envoi optimiste : l'élément en attente s'affiche au bas du fil, remplacé
  par la version serveur à la confirmation, marqué **Échec → Réessayer**
  sinon — un envoi raté n'est jamais silencieux
- Interrupteur du composeur dans l'onglet Messages (actif par défaut,
  puisque l'envoi réel a été validé)
- Écran de conversation dédié (issue #10, PR #11) : bulles, séparateurs de
  date, accusés de lecture, lecture des pièces jointes et des messages vocaux

### Corrigé

- Le clavier masquait le composeur — `imePadding()` sur les écrans de saisie
- La carte « Joindre l'administration » s'affichait vide quand le serveur ne
  renseignait aucun champ
- Champ « Sujet » étiqueté clairement
- Dédoublonnage des messages double-envoyés par le serveur, lecture des
  accusés (`vu_le`) et de l'audio

### Notes de protocole

- Champs du POST `nouveau-message` lus depuis le bundle officiel 2.4.14,
  documentés dans `docs/api/ENDPOINT-MAP.md`, puis validés par un envoi réel

## [0.1.0] — 2026-09-18

### Ajouté

- Première application : thème « Le registre », session + couche réseau pour
  l'API Boti, navigation 4 onglets à piles indépendantes avec retour
  prédictif, connexion/onboarding
- Écrans Registre (avec « Ce soir »), Devoirs (par échéance, pièces jointes),
  Documents, Messages (lecture seule), Demandes, détail d'actualité
- Changement d'élève local
- 28 tests unitaires

### Notes

- Publiée comme [`v0.1.0-debug`](https://github.com/iliasgws/gws-plus/releases/tag/v0.1.0-debug)
  (APK de debug, pré-release)
- `v0.2.0-test` (2026-09-19) a servi de bêta au composeur avant cette 0.2.0
