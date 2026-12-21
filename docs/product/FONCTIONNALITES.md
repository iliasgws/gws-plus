# Greenwood School + — inventaire de tout ce que fait l'application

> Document de référence établi le 22 décembre 2026 à partir des PR #1 à #229
> (fusionnées) et de l'état du code de l'application réelle en version
> `0.11.0-beta.1` (démonstration `0.14.0-eleve`). Les PR #27, #81 et #173,
> fermées sans fusion, n'ont livré aucune fonctionnalité. Les incréments de
> version, les mises à jour de documentation et le rapport de la PR #230
> n'ajoutent pas de comportement à l'application.

Greenwood School + est un client Android natif non officiel pour suivre la vie
scolaire de ses enfants : actualité du jour, cours, devoirs, documents,
messages, demandes administratives, boutique et communauté. L'application
existe en deux modes d'affichage, **Parent** et **Élève**, réglables sur
l'appareil. L'interface est entièrement en français, avec un thème clair et un
thème sombre.

## 1. Application, installation et distribution

- Application Android native en Kotlin et Jetpack Compose, thème Material 3,
  interface « École vivante » avec une famille d'accent par section, police
  Bricolage Grotesque pour les titres et Public Sans pour le texte, chiffres
  tabulaires et rouge stylo réservé aux actions requises (PR #9, PR #32).
- Icône adaptative « arbre, bouclier et + » ; l'icône thématique Android 13+
  reprend le même dessin et s'accorde aux couleurs du fond d'écran (PR #16, PR #119).
- Écran de connexion avec l'illustration de l'école en plein écran, l'icône de
  l'application à côté de « GWS+ », des panneaux à 78 % d'opacité et un
  formulaire qui reste lisible quand le clavier s'ouvre (PR #117, PR #123).
- Distribution directe par les publications GitHub du projet, sans magasin
  d'applications ; l'installation passe par « installer des applications
  inconnues » (PR #47).
- Application non officielle, indépendante de Greenwood School et de Boti
  Education (PR #1, PR #2).

## 2. Premier lancement, connexion et compte

- Au premier lancement, un écran plein écran en verre liquide propose deux
  grandes destinations, **Parent** et **Élève**, avec la note « Modifiable plus
  tard dans Paramètres. ». Un appui surligne le choix, « Se connecter » ouvre la
  confirmation, et seul « Accepter » enregistre le mode. « Refuser » referme la
  confirmation sans rien enregistrer. Le choix n'est jamais redemandé ensuite et
  un utilisateur existant ne voit pas cet écran (PR #174, PR #210).
- Onboarding en trois pages et formulaire de connexion avec numéro de téléphone
  et mot de passe (PR #9).
- Champ téléphone avec préfixe local marocain `0` et exemple
  `06 12 34 56 78` ; les numéros collés aux formats `+212…`, `00212…` ou
  `212…` sont ramenés au format local `0…` avant l'envoi, et le rappel de mot
  de passe suit la même normalisation (PR #214).
- Lien « Mot de passe oublié ? » qui demande à l'école d'envoyer un rappel par
  SMS (PR #9).
- Option « Rester connecté » : cochée, la session est conservée sur l'appareil
  dans un stockage scellé ; décochée, la session vit uniquement en mémoire,
  rien n'est écrit sur disque et un redémarrage impose une nouvelle connexion
  (PR #142).
- Restauration automatique de la session au démarrage ; une expiration ou une
  déconnexion serveur (`disconnect`) ramène à l'écran de connexion depuis
  n'importe quel écran, en vidant la pile de navigation (PR #9).
- Photo de profil : ses liens signés sont renouvelés au chargement de l'accueil,
  au retour après une absence prolongée et au tirer-pour-rafraîchir ; les
  initiales restent affichées pendant le chargement ou en cas d'échec (PR #115).
- Changement d'enfant : la session mémorise les élèves du compte et l'enfant
  consulté ; le choix se fait dans la feuille « Mon compte » (PR #9, PR #102).
- Feuille « Mon compte » ouverte par la pilule de profil : enfant consulté,
  changement d'enfant, accès aux Paramètres et bouton « Se déconnecter » (PR #102).
- Déconnexion protégée par une confirmation « Se déconnecter ? » ; elle purge
  la session, les caches et les médias même si l'appel réseau échoue, puis
  revient à la connexion sans laisser de données du compte à l'écran. Les
  réglages de l'application et le compte communautaire indépendant sont
  conservés (PR #102, PR #142).
- Mode de compte **Parent** ou **Élève** réglable dans Paramètres → « Type de
  compte » ; ce choix est une préférence d'appareil qui survit à la
  déconnexion (PR #174).

## 3. Navigation, interface et gestes

- Mode parent : six onglets en bas — **Actualité**, **Cours**, **Devoirs**,
  **Documents**, **Messages**, **Plus** (PR #41, PR #212). L'onglet **Plus**
  regroupe les sections secondaires : **Actualités**, **Boutique de l'école**,
  **Communauté** et **Discipline** (PR #41, PR #226).
- Mode élève : sept onglets — **Aperçu**, **Devoirs**, **Documents**,
  **Examens**, **Notes**, **Actualités**, **Événements**. Le passage en mode
  élève referme un onglet parent encore ouvert sur l'Aperçu (PR #174, PR #206).
- Chaque onglet conserve sa propre pile de navigation ; ouvrir un détail (post,
  devoir, conversation, quiz, demande, produit, paramètres) garde l'onglet
  parent actif dans la barre basse et le retour Android revient à l'écran
  d'origine (PR #9, PR #35).
- Retour depuis un onglet racine vers l'Actualité ; retour depuis l'Actualité
  quitte l'application. Le tiroir latéral du Registre s'ouvre uniquement par
  le bouton Menu, sans geste de balayage (PR #9, PR #156).
- Menu hamburger du Registre : « Mes demandes » (masqué en mode élève) et
  « Paramètres » ; ces deux entrées ne figurent plus dans le fil (PR #41).
- Retour prédictif Android sur tous les écrans : coins arrondis, réduction et
  fondu pendant le geste, retour à l'état initial si le geste est annulé. Chaque
  écran garde son propre accent pendant l'aperçu, même entre deux sections de
  couleurs différentes (PR #125, PR #128).
- Sortie protégée d'un quiz en cours : le retour système, la flèche d'en-tête
  et un changement d'onglet demandent « Quitter le quiz ? » ; abandonner perd
  les réponses et le score n'est pas enregistré, « Continuer le quiz » laisse la
  partie en cours (PR #36).
- Mise en page adaptative sur tablette et en fenêtre large : barre latérale à
  la place des onglets bas, Registre sur deux colonnes, calendrier des devoirs à
  côté de la liste du jour, plusieurs jours de cours côte à côte, Documents et
  Actualités en plusieurs colonnes, Messages avec liste et conversation côte à
  côte, largeur de lecture limitée pour les détails et formulaires. La
  disposition tient compte de la largeur réelle et de la taille de police (PR #135).
- Interface **Liquid Glass** : cartes, boutons, onglets, interrupteurs,
  dialogues, menus et panneaux IA utilisent de vrais fonds échantillonnés par
  un moteur de rendu (Kyant Backdrop), avec flou, réfraction et ressorts
  d'interaction ; la barre d'onglets avait d'abord reçu une surface de verre
  arrondie avec capsule d'accent et rebond à l'appui. Le verre est plus opaque
  avant Android 12 ; l'effet de lentille demande Android 13+ (PR #154, PR #156).
- Sur un appareil modeste (mémoire vive faible ou 4 Gio et moins), le flou et
  la lentille sont désactivés et remplacés par des surfaces teintées opaques,
  sans changer les destinations ni l'état sélectionné (PR #168).
- Bannières illustrées du **Registre**, des **Cours**, des **Devoirs**, des
  **Documents** et des **Actualités** : l'image défile d'abord avec le contenu,
  puis sa bande inférieure reste épinglée, avec un fondu de 64 dp vers la page.
  Chaque bannière a son propre interrupteur dans Paramètres → Apparence ; le
  choix est mémorisé après déconnexion (PR #118, PR #119).
- Animations de chargement Material 3 Expressive (formes arrondies qui tournent
  et se transforment) sur les boutons, écrans de chargement et gestes de
  tirer-pour-rafraîchir, avec les couleurs de chaque écran ; l'indicateur
  s'affiche sous les bannières activées (PR #132, PR #133).
- Squelettes de premier chargement dessinés à la forme du contenu final sur
  tous les écrans (PR #22).
- Accessibilité : cibles tactiles d'au moins 48 dp, descriptions TalkBack sur
  les commandes, pastilles, aperçus et motifs de jours, contrastes vérifiés dans
  les deux thèmes, textes non tronqués sur les écrans étroits et adaptation à la
  taille de police (PR #22, PR #79, PR #102, PR #110, PR #111, PR #135, PR #208).

## 4. Accueil parent — « L'actualité du jour »

- En-tête avec bouton Menu, pilule de profil et date éditoriale sur sa propre
  ligne ; le vendredi affiche la pilule « Bonne fin de semaine ! » (PR #102).
- Carte focale **« Ce soir »** : les devoirs à préparer pour la prochaine
  rentrée (demain, ou le lundi après le week-end), triés par échéance, avec
  matière, titre entier, enseignant et échéance complète (« à rendre pour
  lundi 5 octobre »). La carte entière ouvre l'onglet Devoirs ; chaque devoir
  affiche son statut (« À faire », « Fait », « Marqué fait pour moi »). Le rouge
  stylo ne marque que ce qui reste à faire (PR #102, PR #84).
- Titre de la carte adapté à l'heure locale : de 18 h à minuit, « Ce soir » ;
  en journée, « X devoir » ou « X devoirs » restants. Les devoirs faits ou
  marqués « fait pour moi » ne sont pas comptés ; une carte entièrement
  terminée affiche « Tout est fait ! » et une carte sans devoir affiche « Pas de
  devoir à rendre aujourd'hui » (PR #129, PR #213).
- 100 formulations françaises tournent toutes les 12 secondes sans répétition
  immédiate, avec un fondu de 450 ms, en journée comme le soir ; la rotation
  s'arrête quand la carte n'est plus active (PR #129).
- Carte **« Dernière actualité »** : la plus récente des actualités, avec
  vignette, titre, date et mention « Vu le … », un lien « Voir tout » vers le
  flux Actualités et un appui qui ouvre le détail du post ; elle est masquée
  quand la même actualité figure déjà dans le fil du jour (PR #28, PR #102).
- Section **« Accès rapides »** : cartes « Emploi du temps » (onglet Cours),
  « Notes » (résultats par matière et moyenne générale) et « Repas invité »
  (réservation du repas d'un jour de cantine, masqué en mode élève) (PR #102, PR #215).
- Brique **« Examens à venir »** : jusqu'à trois examens à venir, avec matière,
  date courte ou mention « prévu pour l'année prochaine » si la date exacte est
  inconnue, leçons concernées et compteur « + n autres examens » (PR #211).
- Section **« Absences et retards »** en mode parent : totaux d'absences
  justifiées et non justifiées, totaux de retards justifiés et non justifiés,
  puis listes individuelles avec date, motif, nombre de séances et séances
  (matière, enseignant, créneau). Seuls les champs vérifiés du serveur sont
  affichés (PR #222).
- Fil chronologique du jour : actualités, devoirs donnés, absences et messages,
  avec un état vide « Un jour tranquille » quand la journée n'a rien produit
  (PR #9, PR #102).
- Appui long sur une carte du fil ou sur « Dernière actualité » : une feuille
  d'aperçu rapide montre le type, le titre, la date, les lignes secondaires, la
  vignette et le corps sans quitter le fil ; une commande « Lire l'actualité »,
  « Ouvrir le devoir » ou « Ouvrir la conversation » referme la feuille puis
  ouvre l'écran correspondant (PR #110).
- Actualisation par tirer-pour-rafraîchir ; une carte de mise à jour
  disponible s'insère en tête quand une version plus récente existe (PR #106, PR #47).
- Dans la carte Message du fil, la date et l'heure du dernier message
  (« Reçu le 30/09/2026 à 09:28 ») sont présentées au-dessus de l'aperçu, dans
  un style distinct, pour ne plus se confondre avec le texte (PR #92).
- Hors connexion ou en échec partiel : le contenu connu reste affiché avec un
  bandeau « Réessayer » ; un échec total affiche « Connexion impossible —
  vérifie ta connexion internet » au-dessus du contenu déjà vu ; l'instantané
  disque affiche « Contenu du dernier affichage — actualisation en cours… »
  jusqu'à la réponse du réseau (PR #146).
- Sur fenêtre large, le Registre passe en deux colonnes (carte « Ce soir » et
  accès rapides d'un côté, dernière actualité de l'autre) (PR #135).

## 5. Actualités

- Onglet dédié accessible depuis **Plus → Actualités** en mode parent (PR #28, PR #41) ; onglet **Actualités** dédié en mode élève (voir § 13).
- Flux paginé (pagination 1-based, `start = taille + 1`, `limit = 10`),
  défilement infini automatique et tirer-pour-rafraîchir ; chaque carte montre
  catégorie, titre, date, auteur, signet orange quand le serveur le signale,
  mention « Vu le … », vignette et accès au détail (PR #28, PR #102).
- Détail d'une actualité chargé par `post_view` : en-tête complet, corps HTML
  mis en forme, galerie d'images, pièces jointes téléchargeables et ouvrables
  dans le lecteur du système, commentaires et sous-commentaires en lecture,
  questionnaire interactif affiché. Un repli sur le cache et le flux
  `admin_nouveautes` prend le relais si `post_view` échoue (PR #28).
- **Images en plein écran** : appui sur la couverture ou une vignette pour
  ouvrir un visualiseur noir plein écran avec zoom par pincement (1× à 8×),
  déplacement borné aux bords de l'image, balayage de la galerie à partir de
  l'image touchée, indicateur « 2 / 5 », fermeture par ✕ ou retour système. Un
  appui long sur une image ouvre d'abord un aperçu agrandi avec « Agrandir »
  (PR #111).
- Bouton **« Copier »** dans le détail : copie titre, catégorie, date, auteur et
  texte de l'annonce dans le presse-papiers avec confirmation « Actualité
  copiée » (PR #149).
- Bouton **« Ouvrir dans ChatGPT »** à côté de « Copier » : construit un prompt
  complet et pré-rempli, sans l'envoyer automatiquement (voir § 16) (PR #151).
- Écriture des commentaires et des réponses de quiz : affichée uniquement quand
  les drapeaux du serveur l'autorisent et que le commutateur de sécurité des
  écritures d'actualités est activé. Ce commutateur est désactivé par défaut et
  aucune commande visible ne permet de l'activer à ce jour ; les zones
  affichent alors « Mode lecture seule — participation aux quiz désactivée » ou
  « L'envoi de commentaires est désactivé (kill switch actif) » (PR #28).

## 6. Emploi du temps — onglet Cours

- Vue semaine navigable avec flèches semaine précédente / suivante (champs
  serveur `last_week` / `next_week`), résumé en puces par jour et créneaux du
  jour choisi : horaire, matière, salle et enseignant (PR #29, PR #51).
- Carte d'avertissement dédiée quand le serveur renvoie un accès restreint ou
  qu'aucun emploi du temps n'est publié (PR #29).
- Descriptions des professeurs : `matiere_intro` sous la matière et
  `cahier_text` aplati sous « Ce qui a été fait en classe » quand la semaine
  renvoyée porte `show_cahier_text` à vrai (PR #204).
- Carte **« Cours partagés par les profs »** en bas de l'écran, qui ouvre
  l'onglet Documents (ressources et documents publiés par les enseignants),
  sans nouvelle vue par jour (PR #224).
- Après 17 h, quand la journée d'aujourd'hui est affichée, un bandeau ambre
  discret propose « Voir le prochain jour » : il sélectionne le prochain jour
  ouvré portant réellement des cours, ou charge la semaine suivante et y choisit
  ce jour, sans rien changer tant que l'utilisateur n'a pas appuyé (PR #225).

## 7. Devoirs

- Calendrier mensuel du lundi au dimanche avec navigation entre les mois,
  raccourci « Aujourd'hui », points de suivi sur les échéances et section du
  jour sélectionné sous la grille ; le détail, les pièces jointes, les
  marquages et le réglage de bannière sont conservés (PR #121, PR #123).
- Jours sans école du Maroc affichés en gris dans les calendriers : week-ends,
  vacances scolaires officielles 2025-2026 et 2026-2027, jours fériés civils à
  date fixe, avec légende « Jours en gris : week-end, vacances scolaires ou jour
  férié. » et motif annoncé aux lecteurs d'écran (PR #208).
- Suivi par jour : pastille verte quand tout le travail du jour est fait,
  rouge quand un devoir reste à faire, orange signet quand le travail est marqué
  « fait pour moi » mais pas encore confirmé par l'école ; si un jour à faire
  sort de l'écran, une pastille à chevron apparaît au bord pour indiquer le côté
  où le retrouver. Un jour entièrement passé devient vert sans interroger le
  serveur et perd la puce « À faire » ; aujourd'hui reste rouge (PR #79, PR #84).
- **Devoirs de l'école et propositions des familles fusionnés** : une
  proposition communautaire qui partage la matière et l'échéance d'un devoir
  officiel confirme celui-ci sous sa carte (« Confirmé par la communauté ») ;
  les autres apparaissent comme lignes « Communauté » avec le même rendu de
  suivi (PR #174).
- Bouton **« Proposer un devoir manquant »** depuis l'onglet Devoirs : visible
  en mode élève uniquement ; il ouvre le formulaire communautaire de proposition
  (matière, titre, description, date de remise facultative, pièces jointes
  multiples de 5 Mo maximum chacune) (PR #95, PR #97, PR #220).
- Alerte rouge non permanente **« Un devoir vient d'être ajouté à une date
  passée »** en haut de l'onglet, en mode parent comme en mode élève, quand un
  devoir officiel nouvellement ajouté porte une échéance déjà passée ; elle se
  ferme et ne réapparaît pas pour les devoirs déjà connus (PR #219).
- Carte de détail d'un devoir : description lisible, échéance, enseignant,
  pièces jointes, état et actions autorisées par le serveur (PR #69).
- **Marquage local « fait pour moi »** : un appui marque un devoir fait pour
  l'utilisateur sans rien envoyer à l'école ; les professeurs et
  l'administration ne le voient pas. Un second appui retire le marquage ; il est
  persisté localement, fonctionne hors ligne et survit à la purge de session
  (PR #84).
- **Marquage officiel « fait »** : bouton « Marquer comme fait » derrière une
  confirmation quand le serveur l'autorise ; l'action est définitive et met à
  jour le fil et le cache (PR #69).
- **Envoi de copies** après le fait, quand le serveur l'autorise : choix d'un ou
  plusieurs fichiers dans le sélecteur système, envoi en base64, copies envoyées
  listées et téléchargeables, alertes du serveur affichées (PR #69).
- Téléchargement des pièces jointes vers le dossier public
  `Downloads/gws-plus`, visible dans les Fichiers du téléphone, ouverture dans
  le lecteur système au toucher ; bouton « Tout télécharger » pour deux pièces
  ou plus avec progression, état final « Tout est téléchargé » ou « Terminé —
  x/y (n échec(s)) », suppression des fichiers entamés en cas d'échec, bouton
  « Re-télécharger » pour forcer une nouvelle copie (PR #70, PR #71, PR #113).
- Appui long sur la carte d'un devoir : copie de toutes ses informations dans
  le presse-papiers — titre, matière, catégorie, enseignant, état, noms des
  pièces jointes et corps du texte — avec confirmation « Informations du devoir
  copiées » et aucun envoi à l'école (PR #86).
- Bouton « Ouvrir dans ChatGPT » dans le détail d'un devoir, à côté de Copier
  (PR #151).

## 8. Documents, Bibliothèque et quiz

- Onglet **Documents** avec recherche et filtre par nature **Tout / Quiz /
  Documents**, cumulable avec la recherche ; les lignes de ressources non-quiz
  restent inertes tant que leur détail n'est pas vérifié (PR #18).
- **Bibliothèque des enseignants** : documents publiés par les professeurs
  rangés par matière et placés devant les exercices, avec date, « Par
  <enseignant> », puce « Bibliothèque » ; chaque fiche se télécharge via l'URL
  signée de son détail et s'ouvre dans le lecteur système. Les deux sources
  chargent en parallèle ; l'échec de la Bibliothèque n'efface pas les
  exercices et s'affiche dans un bandeau non bloquant (PR #44).
- Icône dédiée aux quiz dans la liste des ressources (PR #18, PR #37).
- **Quiz jouable** depuis une ressource de type quiz : écran de départ,
  questions une à une avec décompte, bonne ou mauvaise réponse affichée
  aussitôt, passage automatique, score local puis envoi au serveur à la fin ;
  en cas d'échec d'enregistrement, le score local reste affiché avec
  l'avertissement correspondant. Bouton « Rejouer » quand le serveur l'autorise,
  « Quiz indisponible » quand `can_play` est faux (PR #18, PR #20).
- Sortie protégée pendant un quiz en cours (voir § 3) (PR #36).
- **Lecteur WordCraft — bêta** (désactivé par défaut dans Paramètres →
  Fonctionnalités expérimentales) : ouvre localement dans l'application les
  fichiers Word `.docx`/`.doc`, ODT, RTF, TXT, Markdown, HTML et TeX, avec un
  moteur WASM embarqué et un WebView hors ligne. Taille maximale de 10 Mio par
  fichier, ZIP décompressé limité à 50 Mio et 2 048 entrées, aucune requête
  réseau, aucune donnée envoyée. Les modifications en mémoire ne sont ni
  enregistrées ni exportées ; PDF, tableurs et présentations restent ouverts
  dans une application externe. L'action « Ouvrir avec… » reste toujours
  disponible pour forcer le lecteur externe (PR #158).

## 9. Messagerie et assistant IA

- Liste des fils de conversation avec sujet, aperçu du dernier message et
  date ; carte de contact de l'école avec téléphone (appel direct), Facebook,
  site web et bouton « Écrire » quand le serveur renseigne ces champs (PR #12, PR #75).
- Écran de conversation dédié : bulles, séparateurs de date, heure, accusés de
  lecture (« Vu le … »), pièces jointes téléchargeables et ouvrables, messages
  vocaux lisibles avec lecture/pause et progression. Les messages
  consécutifs identiques renvoyés par le serveur sont masqués à l'affichage (PR #11).
- Écran **Nouveau message** : sujet, catégorie obligatoire parmi les `themes[]`
  du serveur, texte, pièces jointes (limite officielle de 1 Mo par pièce sur
  cette voie), message vocal et envoi (PR #12).
- **Composeur de réponse** : le même composeur est utilisé dans une
  conversation et dans le nouveau message ; le bouton ✨ de l'assistant IA, le
  micro d'enregistrement vocal, les pièces jointes, le sélecteur de catégorie
  et le bouton d'envoi y vivent (PR #12, PR #59).
- Messages vocaux : enregistrement au format m4a après demande de permission
  micro à l'usage, état d'enregistrement avec durée et minuteur, annulation,
  écoute du message envoyé et mise en cache locale pour la lecture ultérieure
  (PR #12, PR #113).
- **Catégories de message** : le bloc de catégories est toujours visible sur
  les deux chemins d'envoi. Pour un nouveau message, choisir une catégorie est
  obligatoire dès que le serveur en propose ; en réponse, la catégorie du fil
  s'affiche au-dessus du composeur et peut être changée, une réponse n'étant
  jamais envoyée avec une catégorie vide. Si le chargement des catégories
  échoue, le dernier lot connu en cache est utilisé, sinon l'envoi est bloqué
  avec « Réessayer » (PR #100).
- Envoi optimiste : le message apparaît immédiatement en bas du fil, marqué en
  cours d'envoi, puis est remplacé par la version du serveur ou marqué « Échec
  de l'envoi » avec « Réessayer » ; un envoi raté n'est jamais silencieux (PR #12).
- Composer toujours actif depuis la suppression de l'interrupteur de la barre
  de titre des Messages (PR #75).
- **Assistant IA** (optionnel, réglé dans Paramètres → Assistant IA) : bouton ✨
  à côté du micro, visible seulement quand l'IA est activée et complètement
  configurée. Le panneau présente l'aperçu du message, un champ « Que
  voulez-vous modifier ? », les actions **Corriger** et **Réécrire**,
  les transformations repliables **Raccourcir**, **Développer**, **Structurer**
  et **Simplifier**, les tons **Amical**, **Professionnel** et **Neutre**, un
  bouton « ✨ Générer », puis le résultat avec **Remplacer**, **Réessayer** et
  **Annuler** ; un badge « Généré par IA » signale le résultat (PR #59, PR #61).
- L'assistant IA envoie le texte choisi à un fournisseur OpenAI-compatible
  configuré par l'utilisateur : OpenRouter, Groq, DeepSeek, Mistral AI,
  Together AI, Fireworks AI, Cerebras ou URL libre, avec modèle et clé API
  personnelle (BYOK). La clé est chiffrée et n'est jamais journalisée ; seul le
  brouillon à transformer quitte l'application, jamais l'école (PR #59, PR #142).

## 10. Demandes administratives

- Écran **Demandes administratives** accessible par le menu du Registre :
  lecture des demandes, de leur statut et des réponses de l'administration ;
  les statuts en attente attirent l'œil et le rouge stylo signale ce qui attend
  une action (PR #9, PR #102).
- La création ou l'envoi d'une nouvelle demande reste désactivée : les champs
  d'écriture n'ont pas été vérifiés (PR #9, PR #102).

## 11. Boutique, repas invité et commandes

- **Boutique de l'école** depuis Plus : catalogue par rubrique avec recherche,
  détail produit avec variantes de taille et stock, quantité, commentaire,
  prix en dirhams et commande directe confirmée avant envoi (PR #41).
- **Mes commandes** : historique des commandes, modification de la quantité ou
  de l'article et suppression tant que la commande est « en-cours » ; deux
  filtres distincts **Boutique** et **Repas invités**, avec états vides séparés
  et classement par `product_id` et `label` (PR #41, PR #223).
- **Repas invité** : la rubrique affiche le planning des menus des prochains
  jours ; l'utilisateur choisit un jour et confirme, la commande part par le
  POST de la boutique avec le jour choisi dans le commentaire. Le libellé
  « Réservé » ne compte que les commandes validées. Raccourci « Repas invité »
  dans les Accès rapides du Registre en mode parent, masqué en mode élève (PR #41, PR #102, PR #174).
- Téléchargement des mises à jour de l'APK et des documents respectent les
  mêmes délais et garde-fous que les autres fichiers (voir § 16).

## 12. Communauté

- Section **Communauté** dans Plus (PR #89). Un serveur communautaire
  est utilisé par défaut (serveur de test sur réseau local
  `http://192.168.1.136:8090`) et son URL se règle dans Paramètres ; une URL
  vide ferme la section (PR #89, PR #174).
- Listes publiques consultables sans compte : suggestions de devoirs,
  problèmes d'emploi du temps, corrections d'emploi du temps et signalements,
  avec pagination « Voir plus », filtres, tris et squelettes de chargement (PR #89).
- **Suggestions de devoirs** : proposition avec matière, titre, description,
  date de remise facultative et plusieurs pièces jointes de 5 Mio maximum
  chacune, visibles depuis Devoirs ; vote « Voter pour » / « Voter contre »
  (±1, remplace le vote précédent), suppression de ses propres contenus,
  pastille « Mien » (PR #89, PR #95, PR #97).
- **Emploi du temps** : problèmes signalés (séance, date, description) et
  corrections proposées, rattachés au problème concerné ; suppression de ses
  propres contenus (PR #89).
- **Signalements d'abus** : menu « Signaler » sur chaque contenu avec motif et
  cible ; liste des contenus signalés et de leur état de modération (PR #89).
- **Annonce d'examen** : formulaire avec matière, titre, date de l'examen et
  leçons concernées, publié comme événement communautaire de catégorie
  « Examens » ; les leçons s'affichent sur la carte de l'examen (PR #205).
- Compte communautaire anonyme créé sur l'appareil à la première écriture,
  avec jeton chiffré et seul identifiant pseudonyme envoyé au serveur ; sans
  donnée personnelle. Une notice de mentions est affichée avant la première
  écriture : « J'ai lu » l'enregistre ou « Refuser » révoque le compte et
  efface les données locales (PR #89).
- Ce compte est **indépendant du compte de l'école** : il vit sur l'appareil,
  survit à la déconnexion de l'école et à la connexion d'un autre compte
  scolaire. Il se supprime uniquement par « Oublier le compte communautaire »
  dans Paramètres, après une confirmation d'irréversibilité, ce qui appelle la
  révocation côté serveur et efface le jeton et l'historique local de votes (PR #89, PR #142).
- Gestion des erreurs : réponse « trop de requêtes » (429) affichée avec le
  délai à attendre puis reprise ; jeton refusé (401) recréé une seule fois ;
  réponses limitées à 10 Ko côté client (PR #89).
- **Droits selon le mode** : en mode parent, la Communauté est en lecture seule
  avec « Signaler » toujours disponible ; proposer, voter, supprimer et
  corriger sont masqués. En mode élève, les écritures restent disponibles (PR #218).
- En mode parent, le raccourci « Proposer un devoir manquant » est masqué dans
  Devoirs ; il reste disponible en mode élève (PR #220).
- Réseau : les variantes de publication appliquent le HTTPS strict, sauf
  quelques hôtes locaux explicitement listés pour le développement ou le
  serveur communautaire par défaut (`10.0.2.2`, `localhost`, `127.0.0.1`,
  `[::1]`, `192.168.1.136`). Les variantes de débogage autorisent le HTTP clair
  pour un serveur communautaire hébergé sur le même réseau local (PR #89, PR #95, PR #142).

## 13. Espace élève (mode Élève) et rubriques du parent

### Mode élève et base locale

- Sept onglets : **Aperçu**, **Devoirs**, **Documents**, **Examens**, **Notes**,
  **Actualités**, **Événements**. Les demandes administratives et « Repas
  invité » sont masqués (PR #174).
- Base locale SQLite `etudiant.db` : devoirs, examens, notes, événements,
  actualités et référentiel `matieres`, rattachés par élève, matière, date et
  source (école ou communauté). Les six onglets alimentés par la base lisent
  uniquement cette base ; l'onglet Documents reprend la vue parent (PR #174).
- Fusion école + communauté avec dédoublonnage : une suggestion communautaire
  qui recoupe un devoir officiel (même matière, même échéance, accents et casse
  ignorés) le confirme au lieu d'être comptée deux fois (PR #174).
- Classement **Jev** via le proxy du serveur communautaire
  (`POST /api/v1/decisions/run`, clé `JEV_API_KEY` côté serveur, jamais dans
  l'APK) pour classer devoirs/examens et catégorie des événements ; repli sur
  le fournisseur IA configuré sous 0,75 de confiance ou pour une date
  illisible, puis heuristique locale sans clé (PR #174).
- Listes **Devoirs**, **Examens** et **Actualités** triées du plus récent au
  plus ancien, les éléments sans date à la fin ; « Prochains événements »
  affiche les trois prochains (PR #217).
- Bascule **Liste / Calendrier** sur Devoirs, Examens, Actualités, Événements
  et Aperçu ; Notes n'a pas de calendrier (PR #174, PR #216).

### Les sept onglets

- **Aperçu** : trois cartes de statistiques (nombre de devoirs à venir, nombre
  d'examens à venir, moyenne estimée sur 20) ; section **Planning de révision**
  construite depuis les leçons notées dans l'emploi du temps (`cahier_text`
  quand `show_cahier_text` est vrai) : 15 min par matière, 30 min maximum par
  matière et par jour, 2 h maximum par jour, le surplus passe au jour suivant,
  avec totaux par jour, minutes par matière et extraits des leçons ; sections
  « Devoirs à venir », « Examens à venir », « Prochains événements » et
  « Dernières notes », chacune avec « Voir tout » ouvrant l'onglet
  correspondant (PR #174, PR #221, PR #209).
- **Calendrier de l'Aperçu** : trois vues — **Examens**, **Devoirs** et
  **Actualités / Événements** — chacune avec ses propres jours marqués ; un
  appui sur un jour affiche le détail des éléments de cette catégorie, ou un
  message d'absence honnête (PR #216).
- **Devoirs** : devoirs de l'école et propositions communautaires fusionnés,
  triés du plus récent au plus ancien, bascule Liste / Calendrier, alerte rouge
  de devoir ajouté à une date passée, bouton « Proposer un devoir manquant »
  (PR #174, PR #206, PR #217, PR #219, PR #220).
- **Documents** : même écran que la vue parent — Bibliothèque par matière,
  ressources, quiz jouables, recherche et filtre Tout / Quiz / Documents (PR #206).
- **Examens** : rassemble les examens de l'école (`examens_v2`), les travaux
  classés « examen » par Jev, les actualités classées « Examens » et les
  annonces communautaires de catégorie « Examens ». Bouton « Annoncer un
  examen » avec matière, date et leçons concernées, ces dernières étant
  enregistrées dans `etudiant.db` v2 et affichées sur les cartes (PR #205).
- **Notes** : lues depuis `examens_dynamic` (`list_examens`, objet `note`),
  regroupées par matière, avec le coefficient de la matière devant chaque note
  et dans l'en-tête quand il est commun, la moyenne par matière et une carte
  « Estimation de la moyenne — Moyenne pondérée par les coefficients »
  (somme des notes × coefficients divisée par le total des coefficients, chaque
  examen compté une seule fois même s'il arrive en double). Pas de calendrier
  dans cet onglet (PR #202, PR #207).
- **Actualités** : annonces de l'école issues de la base locale, triées du plus
  récent au plus ancien, avec bascule Liste / Calendrier et détail par jour (PR #174, PR #217).
- **Événements** : événements de l'école et de la communauté classés par
  catégorie Jev, filtres par catégorie (« Toutes » et catégories), liste ou
  calendrier avec détail du jour (PR #174, PR #216).

### Rubriques ajoutées à la vue parent

- **Notes** : même écran de résultats par matière et moyenne pondérée,
  accessible par l'accès rapide « Notes » du Registre parent (PR #215).
- **Absences et retards** : section sur l'accueil parent (voir § 4) (PR #222).
- **Discipline** : rubrique dans Plus (mode parent). Lit `GET discipline?page=1`
  et affiche les entrées résumées de l'école — libellé, description, score,
  icône et couleur, compteur, score réel, traductions — avec un état vide
  honnête quand aucun détail n'est fourni, un squelette, un bandeau d'erreur
  « Réessayer », un cache mémoire et disque par session, le rafraîchissement au
  retour et le chauffage des sections. Les sous-champs `details.dis[]` et
  `details.comp[]` restent masqués tant que leur forme n'est pas vérifiée (PR #226).
- **Examens à venir** : brique sur l'accueil parent (voir § 4) (PR #211).

## 14. Paramètres

- **Fonctionnalités expérimentales** : interrupteur « Lecteur WordCraft —
  bêta », désactivé par défaut, avec la description des formats, de la limite
  de 10 Mo et de l'absence d'enregistrement des modifications (PR #158).
- **Type de compte** : choix Parent / Élève, avec explication des sept onglets
  en mode élève et des six onglets en mode parent ; préférence d'appareil
  conservée à la déconnexion (PR #174).
- **Apparence** : interrupteurs indépendants pour « Bannière de l'actualité du
  jour », « Bannière des Cours », « Bannière des Devoirs », « Bannière des
  Documents » et « Bannière des Actualités » ; choix mémorisés après
  déconnexion (PR #118, PR #119, PR #212).
- **Actualisation des données** : choix de la durée d'absence avant
  actualisation au retour — jamais, 1, 2, 5 ou 10 minutes, 5 minutes par
  défaut — et interrupteur « Actualiser toutes les sections en arrière-plan »,
  activé par défaut, avec explications. Le choix de durée survit à la
  déconnexion (PR #38, PR #146).
- **Assistants IA et MCP** (affiché seulement si l'application est compilée
  avec l'URL publique du service MCP) : carte « Connecter un assistant IA »
  avec bouton « Gérer les accès MCP » qui ouvre `/account`, bouton « Copier
  l'adresse MCP » (`/mcp`), explication du service gratuit, du chiffrement, du
  contrôle parental et de la compatibilité OAuth/MCP, et mention du caractère
  non officiel (PR #162).
- **Assistant IA** : case à cocher « IA dans le composeur », choix du ton par
  défaut, fournisseur parmi les sept préréglages ou URL libre, modèle et clé
  API masquée ; la clé est chiffrée et seul le texte choisi part chez le
  fournisseur (PR #59, PR #142).
- **Serveur communautaire** : champ d'URL, bouton « Tester la connexion »
  (`GET /health`, états « Serveur joignable » / « Serveur injoignable »),
  action « Oublier le compte communautaire » avec confirmation, explications
  sur le compte anonyme indépendant et son jeton chiffré (PR #89, PR #142).
- **Mises à jour** : carte de mise à jour quand une version plus récente est
  disponible, ligne « Version installée » qui ouvre la page GitHub des
  publications, bouton « Vérifier les mises à jour », option « Participer aux
  bêtas », demande de permission « Alertes de mise à jour » sur Android 13+,
  et texte expliquant la vérification directe sur GitHub sans serveur
  intermédiaire ni donnée personnelle (PR #47, PR #49).
- **Compte** : action « Se déconnecter » avec confirmation et texte expliquant
  que la déconnexion purge session et données affichées mais conserve les
  réglages et le compte communautaire (PR #102).

## 15. Performances, caches et fonctionnement hors ligne

- Chargement du Registre en quatre sources parallèles (devoirs, actualités,
  absences, messages) avec tolérance aux pannes séparées : un endpoint en panne
  ne masque pas les autres, et une annulation (changement de compte ou d'enfant)
  interrompt le chargement (PR #146).
- **Cache mémoire** par session (compte + enfant) : chaque écran s'ouvre
  immédiatement avec la dernière donnée connue, puis se rafraîchit en arrière-
  plan sans clignotement ; changer de compte ou d'enfant invalide tout, et la
  connexion comme la déconnexion vident les caches (PR #22).
- **Cache disque scellé** par section : chaque liste (Cours, Devoirs, Documents,
  Bibliothèque, Demandes, Messages, Actualités, Boutique, Repas invité,
  historique des commandes, contact de l'école, premières pages communautaires)
  et chaque détail déjà ouvert (conversation, actualité, devoir, fiche de
  bibliothèque, produit) garde sa dernière réponse utile pour s'ouvrir hors
  ligne après un redémarrage. Fichiers dans `noBackupFilesDir`, scellés avec la
  clé Keystore, portant la clé de session, écrits atomiquement, purgés à la
  connexion et à la déconnexion, jamais écrits quand « Rester connecté » est
  décoché (PR #146).
- **Instantané disque du Registre** : le dernier écran affiché est relu depuis
  le disque et prérempli avant le réseau, sous le bandeau « Contenu du dernier
  affichage — actualisation en cours… » (PR #146).
- **Honnêteté hors ligne** : une panne totale du Registre lève « Connexion
  impossible — vérifie ta connexion internet » et garde le contenu connu sous
  « Réessayer » ; une panne partielle nomme les sections qui n'ont pas pu être
  actualisées. Les envois de messages, la lecture de quiz et tout contenu plus
  récent que la dernière visite demandent encore le réseau (PR #146).
- **Chauffage global des caches** : dès l'ouverture de l'application et à chaque
  actualisation d'un écran, toutes les sections se rafraîchissent en arrière-
  plan et les médias visibles (images, pièces jointes, messages vocaux) entrent
  dans les caches binaires. L'interrupteur des Paramètres l'active ou le coupe
  immédiatement (PR #22, PR #146).
- **Rafraîchissement au retour au premier plan** : après une absence d'au moins
  la durée choisie (5 minutes par défaut), la réouverture relance en silence le
  chargement de ce qui est affiché sans effacer le contenu connu. Le quiz en
  cours, le composeur et la connexion sont épargnés ; la pagination des
  Actualités garde sa profondeur (PR #38).
- **Cohérence des médias** : les clés de cache des images, pièces jointes et
  messages vocaux reposent sur l'identité stable de la ressource (URL sans sa
  signature jetable) ; une même photo n'est pas retéléchargée d'un écran à
  l'autre. Un chargeur d'images Coil partagé applique ces clés en mémoire et
  sur disque (PR #113).
- **Réessais réseau** : les GET en échec non-JSON sont retentis jusqu'à trois
  fois avec des délais croissants (700 ms puis 1,5 s) ; les POST ne sont jamais
  retentis automatiquement pour éviter un double envoi ; une réponse PHP
  non-JSON est récupérée et un extrait borné s'affiche en cas d'échec (PR #15, PR #26).

## 16. Médias, téléchargements et partage

- Téléchargement des pièces jointes, documents et mises à jour avec délais
  explicites (connexion 20 s, lecture/écriture 60 s), progression, annulation
  et nettoyage des fichiers `.part` ; un transfert qui progresse peut durer,
  seule une pause sans octet échoue (PR #70, PR #153).
- Taille bornée : 100 Mio maximum pour un document, 250 Mio pour un APK, avec
  refus précoce sur l'en-tête `Content-Length` ou plafond de flux si le serveur
  ment ; un fichier en cache déjà valide survit à un remplacement raté (PR #142).
- Dossier public `Downloads/gws-plus` pour les documents téléchargés sur
  Android 10+ (MediaStore `Downloads`), avec registre local indexé par
  identité de média pour éviter les doublons « nom (1).pdf » et les lignes
  bloquées ; sous Android 10 et avant, repli dans le cache privé avec
  FileProvider (PR #70, PR #113).
- Cache local des messages vocaux dans `cacheDir/audio`, plafonné à 48 Mo avec
  éviction des plus anciens, pour réécouter même après expiration des URL
  signées (PR #113).
- Purge des caches de médias (images Coil, pièces jointes privées, staging
  d'envoi, audio, registre public) à la connexion et à la déconnexion ; les
  fichiers déjà téléchargés dans `Downloads/gws-plus` restent sur l'appareil
  (PR #113).
- **Copier** les informations d'un devoir ou d'une actualité dans le
  presse-papiers, avec confirmation visuelle (PR #86, PR #149).
- **Ouvrir dans ChatGPT** depuis le détail d'un devoir ou d'une actualité : un
  appui prépare un prompt complet — profil vérifié de l'école, élément ouvert
  en entier, index paginé de tous les autres devoirs et de toutes les autres
  actualités, et consigne d'interface interactive avec repli Markdown. Un index
  incomplet est explicitement marqué « PARTIEL » et les fichiers non joints
  sont annoncés « NON joints ». L'application tente d'envoyer par
  `ACTION_SEND` / `ACTION_SEND_MULTIPLE` avec autorisations `ClipData`, joint
  les pièces jointes déclarées, les images intégrées au HTML, la couverture et
  la galerie téléchargées (dédupliquées par identité stable) ; sans ChatGPT
  installé, la feuille de partage système prend le relais. Le prompt est
  pré-rempli et jamais envoyé automatiquement (PR #151, PR #142).
- **Lecteur WordCraft** pour les documents locaux (voir § 8) (PR #158).

## 17. Sécurité, confidentialité et sauvegardes

- Jetons de session Boti, jeton communautaire et clé API du fournisseur IA
  chiffrés avec Android Keystore en AES-GCM ; les anciennes valeurs en clair
  sont migrées automatiquement, et une clé Keystore perdue entraîne une
  reconnexion propre plutôt qu'un plantage ou une fuite (PR #142).
- Les fichiers de cache disque et l'instantané du Registre sont scellés avec la
  même clé Keystore et portent la clé de session ; illisibles pour un autre
  compte ou un autre enfant (PR #146).
- Règles de sauvegarde Android (`backup_rules.xml` et
  `data_extraction_rules.xml`) : la session, les documents privés, le registre
  des téléchargements publics et les fichiers de cache (`noBackupFilesDir`)
  sont exclus des sauvegardes et des transferts entre appareils (PR #142).
- Aucun jeton, mot de passe ou paramètre sensible dans les journaux, les
  messages d'erreur ou les extraits de réponse ; le journal de développement des
  images n'affiche jamais l'URL signée brute (PR #15, PR #113).
- L'application n'ajoute que les permissions nécessaires : réseau,
  microphone à la demande pour les vocaux, installation des mises à jour
  (« applications inconnues ») et notifications de mise à jour sur Android 13+
  (PR #9, PR #12, PR #47).
- Politique réseau : les versions de publication n'acceptent que le HTTPS,
  à l'exception des hôtes locaux listés (bouclage et serveur communautaire par
  défaut `192.168.1.136`) ; les versions de débogage autorisent le HTTP clair
  pour un serveur communautaire local (PR #89, PR #95, PR #142).
- Aucune donnée personnelle dans le dépôt ; le protocole a été reconstitué par
  observation et chaque endpoint est marqué vérifié ou non dans la
  documentation (PR #1, PR #5, PR #6).

## 18. Mises à jour intégrées

- Vérification des publications GitHub du projet à chaque ouverture de
  l'application et par « Vérifier les mises à jour » ; l'échec silencieux est
  retenté à la prochaine ouverture, sans jeton ni serveur intermédiaire (PR #47, PR #73).
- Comparaison sémantique des versions (`v` préfixe toléré, bêta antérieure à
  sa stable), sans jamais proposer de rétrogradation ; la version la plus haute
  est choisie parmi les publications, pas l'ordre de la liste (PR #47).
- Canal stable par défaut, canal bêta optionnel « Participer aux bêtas » ;
  changer de canal relance la vérification (PR #47).
- Carte « Mise à jour disponible » en tête du Registre et dans Paramètres avec
  titre, version, résumé des notes et bouton « Mettre à jour » : téléchargement
  direct du lien de l'APK puis lancement de l'installateur système. Si
  l'autorisation d'installer des applications inconnues manque, le réglage
  système s'ouvre avec l'explication ; « Installer » relance l'installateur
  après retour, « Réessayer » relance le téléchargement en cas d'échec, « Voir
  sur GitHub » ouvre la publication (PR #47, PR #113).
- Notification locale quand une version plus récente est détectée, uniquement
  si la permission `POST_NOTIFICATIONS` est accordée sur Android 13+ ; aucune
  notification push quand l'application est fermée (PR #47).
- Toucher le numéro de « Version installée » ouvre la page des publications
  GitHub du projet (PR #49).

## 19. Application de démonstration « GWS+ Élève »

- Application séparée `school.greenwood.plus.eleve`, installable à côté de
  l'application réelle, construite uniquement en variante de débogage par
  `./gradlew :app:assembleEleve` ; `assembleRelease` ne la construit jamais.
  Elle a sa propre version (`0.14.0-eleve`, versionCode 128) qui n'affecte pas
  celle de l'application réelle. Elle ne déclare aucune permission réseau,
  micro, installation ou notification et ne crée jamais le conteneur de session
  (PR #169, PR #170).
- Cinq écrans pour l'élève : **Devoirs**, **Examens**, **Notes**,
  **Calendrier**, **Cours**, avec des données fictives déterministes datées
  autour du jour courant (Léa Martin, 4e B) et un bandeau permanent
  « Démonstration · données fictives · aucun serveur ». Les actualités,
  messages, demandes et la boutique n'existent pas dans cette application (PR
  #169, PR #170).
- Cases à cocher locales « fait » sur chaque devoir de la démonstration, sans
  persistance après fermeture de l'application ; la liste sépare les devoirs
  restants et « Déjà fait » (PR #170).
- Chaque devoir s'ouvre sur sa consigne, son état et ses pièces jointes
  fictives ; une pièce jointe s'ouvre dans un lecteur papier dans l'application
  avec réglage de taille de texte A−/A+. Chaque examen s'ouvre sur sa date, sa
  salle et ses chapitres ; les contrôles passés affichent leur copie corrigée
  (réponses de l'élève en bleu, corrections et remarques en rouge, note
  entourée) et la même copie est accessible depuis la note correspondante (PR #169, PR #170).
- Calendrier mensuel fusionnant devoirs, examens et événements avec pastilles
  et détail du jour ; rétrolien vers les mêmes écrans de détail (PR #169, PR #170).
- Habillage complet en Liquid Glass : scènes échantillonnées, barres flottantes
  de détail et de lecture au-dessus du contenu, liseré spéculaire, transitions
  à ressort, changement de mois glissé, chiffres et jauge de moyenne animés,
  apparition animée des lignes de liste, et couleurs de papier fixes pour que le mode
  sombre n'efface pas l'encre (PR #170).
- Carte de devoir qui se transforme en en-tête de détail par transition
  d'éléments partagés, et geste de retour qui inverse la transformation (PR #172).
- Menu liquide depuis le coin haut-droit : bouton comprimé à l'appui (0,92),
  panneau qui grandit depuis son coin avec ressort amorti, lignes révélées en
  cascade toutes les 45 ms, icône hamburger qui tourne en croix, lumière et
  déformation du verre qui suivent le doigt pendant l'appui et le glissement ;
  le retour Android ou un appui à l'extérieur ferme d'abord le panneau. Le menu
  mène à l'emploi du temps, aux notes, aux examens et à « À propos de la démo »
  (données fictives, aucun serveur), puis à « Fermer » (PR #170, PR #171).

## 20. Services et outils livrés dans le dépôt

- **Serveur MCP hébergé** (`mcp-server/`, Node.js/TypeScript, image Docker) :
  connecte un assistant IA compatible MCP à un compte parent Greenwood School +
  et à un élève confirmé, avec OAuth par code d'autorisation et PKCE S256,
  inscription dynamique de clients publics, jetons hachés, rafraîchissement par
  rotation, révocation, écran de consentement et gestion des accès sur
  `/account`. Les jetons Boti et les sessions sont chiffrés ; la clé Boti
  n'est jamais remise au client MCP (PR #160).
- Outils de lecture MCP : devoirs et détails, emploi du temps, ressources et
  quiz, Bibliothèque et téléchargement de ses PDF, actualités, conversations,
  demandes administratives, contact de l'école, boutique et historique, repas
  invités, et réponse brute des absences dans un scope dédié (les champs des
  absences non vérifiés sont signalés tels quels). Téléchargement d'une pièce
  jointe de devoir par identifiant et index d'origine, avec politiques de
  formats et de tailles (PR #160).
- Actions MCP soumises à une confirmation humaine signée, limitée dans le temps
  et à usage unique : marquage officiel d'un devoir comme fait (sans pièce
  jointe), envoi d'un message texte ou d'une réponse (sans pièce jointe ni
  vocal), tentative de quiz, commande ou suppression de commande boutique,
  création et gestion de rappels chiffrés liés à l'élève et au compte. Aucune
  notification proactive n'est envoyée par le service (PR #160).
- Protocoles MCP moderne et hérité (sessions 2025 liées au jeton OAuth),
  titres, annotations et politiques OAuth par outil, instructions d'agent
  détaillées et prompt `greenwood_agent_guide`. Pages web de connexion, choix
  de l'élève, consentement, gestion des accès et notices en français reprenant
  l'identité visuelle de l'application, sans script et avec une politique de
  sécurité de contenu fermée par défaut (PR #160).
- Limites de débit persistantes par hachage, validation des en-têtes Host et
  Origin, logs minimaux sans paramètres, sauvegardes SQLite chiffrées et
  restauration qui invalide les anciens accès, scripts d'exploitation et tests
  d'intégration (PR #160).
- **Prototype Web Liquid Glass** (`web/`) : démonstration Compose Multiplatform /
  Wasm avec le moteur KMPLiquidGlass, bouton ancré à déformation élastique et
  barre de navigation tactile à lentille, ainsi qu'une compétence d'agent
  réutilisable. Le prototype ne contient aucune donnée scolaire et ne fait pas
  tourner l'application Android (PR #166).
- **Site public** (`site/`, Astro statique) : présente l'application aux
  parents, publie un sous-ensemble choisi de la documentation et propose le
  téléchargement de l'APK depuis GitHub Releases, sans backend, sans formulaire
  et sans traceur personnel (PR #90, PR #123).
- **Intégration continue** : workflow GitHub Actions qui construit l'APK de
  débogage et lance les tests unitaires à chaque poussée, PR ou déclenchement
  manuel, avec APK et rapports de tests en artefacts (PR #201).

## 21. Limites connues et points non vérifiés

- **Demandes administratives** : lecture seule ; la création d'une demande n'est
  pas branchée tant que les champs d'écriture ne sont pas vérifiés (PR #9, PR #102).
- **Commentaires et quiz des actualités** : lecture visible, participation
  désactivée par défaut faute de retour terrain sur des publications ouvertes ;
  les dix posts sondés avaient tous les drapeaux à faux (PR #28).
- **Communauté en mode parent** : lecture seule avec signalement ; les actions
  d'écriture sont réservées au mode élève (PR #218).
- **Notes et emploi du temps de l'élève** : la forme `examens_dynamic` est
  déduite du bundle officiel et non d'un compte parent réel ; la présence des
  coefficients et un retour non vide de `cahier_text` n'ont pas été observés en
  direct. Le planning de révision reste donc vide tant que l'école ne publie
  pas de leçons notées avec `show_cahier_text` à vrai (PR #202, PR #207, PR #204, PR #209).
- **Discipline** : seuls les résumés d'entrées sont affichés ; les tableaux
  `details.dis[]` et `details.comp[]` restent masqués tant que leur forme n'est
  pas vérifiée (PR #226).
- **Absences et retards** : seuls les champs vérifiés sont affichés ; les champs
  non vérifiés de la réponse brute ne sont pas supposés complets (PR #222, PR #160).
- **Lecteur WordCraft — bêta** : interface pensée pour ordinateur, fidélité et
  support GPU mobile à valider sur téléphone réel ; les modifications ne sont
  pas enregistrées ; PDF, XLSX et PPTX restent externes (PR #158).
- **Liquid Glass** : validation visuelle, TalkBack et performances sur téléphone
  réel encore requises ; l'effet de lentille ne fonctionne que sur Android 13+
  et il est désactivé sur les appareils modestes (PR #156, PR #168).
- **Mises en page tablette et mode élève** : plusieurs comportements sont
  couverts par des tests unitaires ou JVM mais n'ont pas tous été validés sur
  appareil réel (PR #135, PR #203, PR #204, PR #205, PR #208, PR #209, PR #211,
  PR #213, PR #214, PR #215, PR #216, PR #218, PR #219, PR #220, PR #221, PR #222, PR #223, PR #225, PR #226).
- **Application de démonstration** : non encore essayée sur téléphone physique
  au moment de ce document ; elle n'est jamais publiée (PR #169, PR #170, PR #171, PR #172).
- **Serveur MCP** : service non prêt pour la production tant que la revue
  sécurité/confidentialité, le contact exploitant, la destination de sauvegarde
  hors site, la garde séparée des clés de restauration et une validation
  humaine/école des notices ne sont pas fournis. Aucune URL publique n'est
  configurée par défaut ; la carte MCP des Paramètres n'apparaît que si
  l'application est compilée avec `GWS_MCP_PUBLIC_URL` (PR #160, PR #162).
- **Mises à jour** : la vérification n'a lieu qu'à l'ouverture de
  l'application ou sur action manuelle ; aucune notification push n'existe
  quand l'application est fermée (PR #47).
- **Serveur communautaire** : l'URL par défaut est un serveur de test sur réseau
  local ; elle doit être configurée pour un usage réel. Le HTTP clair n'est
  autorisé que pour les hôtes locaux listés dans la configuration réseau et,
  en débogage, pour un serveur communautaire local (PR #89, PR #95, PR #174).
- **Photos de profil** : les URL signées expirent ; l'application les renouvelle
  aux moments prévus, avec repli sur les initiales (PR #115).

## 22. PRs sans nouvelle capacité utilisateur

- PR de préparation de version et de publication : #19, #23, #33, #39, #42,
  #45, #48, #50, #67, #74, #77, #87, #93, #96, #97, #103, #112, #114, #116,
  #120, #122, #130, #131, #133, #143, #147, #228.
- PR de documentation, gouvernance et outillage : #1, #2, #3, #5, #6, #7, #13,
  #31, #40, #52, #53, #54, #55, #76, #167, #229.
- PR fermées sans fusion : #24, #27, #81, #173.
- PR de correctif technique sans nouvelle fonctionnalité : #30, #227.
- PR de rapport : #230 (ouverte).
