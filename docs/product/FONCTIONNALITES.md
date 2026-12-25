# Greenwood School + : tout ce que fait l'application

> Document de référence établi le 22 décembre 2026 à partir des PR 1 à 229
> (fusionnées) et de l'état de l'application réelle en version
> d'essai 0.11.0 bêta 1 (démonstration 0.14.0 élève). Les PR 27, 81 et 173, fermées
> sans fusion, n'ont livré aucune fonctionnalité. Les changements de numéro
> de version, les mises à jour de la documentation et le rapport de la
> PR 230 n'ajoutent aucun comportement à l'application.

Greenwood School + est une application Android non officielle pour suivre la
vie scolaire de ses enfants : actualité du jour, cours, devoirs, documents,
messages, demandes administratives, boutique et communauté. L'application
propose deux modes d'affichage, **Parent** et **Élève**, réglables sur
l'appareil. L'interface est entièrement en français, avec un thème clair et un
thème sombre.

## 1. Application, installation et distribution

- Application Android moderne, avec le thème « École vivante », une couleur
  d'accent propre à chaque section, les polices Bricolage Grotesque pour les
  titres et Public Sans pour le texte, des chiffres alignés et un rouge stylo
  réservé aux actions demandées (PR 9 et 32).
- Icône adaptative « arbre, bouclier et + ». Sur Android 13 et plus récent,
  l'icône thématique reprend le même dessin et s'accorde aux couleurs du fond
  d'écran (PR 16 et 119).
- Écran de connexion avec l'illustration de l'école en plein écran, l'icône de
  l'application à côté de « GWS+ », des panneaux opaques à 78 % et un
  formulaire qui reste lisible quand le clavier s'ouvre (PR 117 et 123).
- Installation directe depuis les publications GitHub du projet, sans magasin
  d'applications. Il faut autoriser l'installation d'applications inconnues
  (PR 47).
- Application non officielle, indépendante de Greenwood School et de Boti
  Education (PR 1 et 2).

## 2. Premier lancement, connexion et compte

- Au premier lancement, un écran plein écran en verre liquide propose deux
  grandes destinations, **Parent** et **Élève**, avec la note « Modifiable plus
  tard dans Paramètres. ». Un appui met le choix en surbrillance, « Se
  connecter » ouvre la confirmation, et seul « Accepter » enregistre le mode.
  « Refuser » referme la confirmation sans rien enregistrer. Le choix n'est
  jamais redemandé ensuite, et un utilisateur déjà inscrit ne voit pas cet
  écran (PR 174 et 210).
- Présentation en trois pages, puis formulaire de connexion avec numéro de
  téléphone et mot de passe (PR 9).
- Le champ téléphone utilise le préfixe local marocain « 0 » et l'exemple
  « 06 12 34 56 78 ». Les numéros collés aux formats « +212… », « 00212… » ou
  « 212… » sont ramenés au format local « 0… » avant l'envoi. Le rappel de mot de
  passe suit la même conversion (PR 214).
- Lien « Mot de passe oublié ? » pour demander à l'école d'envoyer un rappel
  par SMS (PR 9).
- Option « Rester connecté » : lorsqu'elle est cochée, la session est conservée
  sur l'appareil dans un espace protégé ; lorsqu'elle est décochée, la session
  vit uniquement en mémoire, rien n'est écrit sur l'appareil, et un redémarrage
  demande une nouvelle connexion (PR 142).
- Reprise automatique de la session au démarrage. Une expiration ou une
  déconnexion décidée par le serveur ramène à l'écran de connexion depuis
  n'importe quel écran, en vidant l'historique de navigation (PR 9).
- Photo de profil : les liens sécurisés sont renouvelés au chargement de
  l'accueil, au retour après une longue absence et lors du geste de
  tirer-pour-rafraîchir. Les initiales restent affichées pendant le chargement
  ou en cas d'échec (PR 115).
- Changement d'enfant : la session mémorise les élèves du compte et l'enfant
  consulté. Le choix se fait dans la feuille « Mon compte » (PR 9 et 102).
- Feuille « Mon compte », ouverte par la pilule de profil : enfant consulté,
  changement d'enfant, accès aux Paramètres et bouton « Se déconnecter »
  (PR 102).
- Déconnexion protégée par la confirmation « Se déconnecter ? ». Elle efface
  la session, les données conservées et les médias même si l'appel au serveur échoue, puis
  revient à la connexion sans laisser de données du compte à l'écran. Les
  réglages de l'application et le compte communautaire indépendant sont
  conservés (PR 102 et 142).
- Mode de compte **Parent** ou **Élève** réglable dans Paramètres → « Type de
  compte ». Ce choix est une préférence de l'appareil qui survit à la
  déconnexion (PR 174).

## 3. Navigation, interface et gestes

- Mode parent : six onglets en bas, **Actualité**, **Cours**, **Devoirs**,
  **Documents**, **Messages** et **Plus** (PR 41 et 212). L'onglet **Plus**
  regroupe les sections secondaires : **Actualités**, **Boutique de l'école**,
  **Communauté** et **Discipline** (PR 41 et 226).
- Mode élève : sept onglets, **Aperçu**, **Devoirs**, **Documents**,
  **Examens**, **Notes**, **Actualités** et **Événements**. Le passage en mode
  élève referme un onglet parent encore ouvert et affiche l'Aperçu (PR 174 et
  206).
- Chaque onglet conserve son propre historique de navigation. Ouvrir un détail
  (publication, devoir, conversation, quiz, demande, produit ou paramètres)
  garde l'onglet parent actif dans la barre du bas, et le retour Android
  revient à l'écran d'origine (PR 9 et 35).
- Le retour depuis un onglet principal ramène à l'Actualité. Le retour depuis
  l'Actualité quitte l'application. Le tiroir latéral du Registre s'ouvre
  uniquement par le bouton Menu, sans geste de balayage (PR 9 et 156).
- Menu du Registre : « Mes demandes » (masqué en mode élève) et « Paramètres ».
  Ces deux entrées ne figurent plus dans le fil (PR 41).
- Retour prédictif Android sur tous les écrans : coins arrondis, réduction et
  fondu pendant le geste, retour à l'état initial si le geste est annulé.
  Chaque écran garde sa propre couleur d'accent pendant l'aperçu, même entre
  deux sections de couleurs différentes (PR 125 et 128).
- Sortie protégée d'un quiz en cours : le retour système, la flèche d'en-tête
  et un changement d'onglet demandent « Quitter le quiz ? ». Abandonner perd
  les réponses et n'enregistre pas le score. « Continuer le quiz » laisse la
  partie en cours (PR 36).
- Mise en page adaptative sur tablette et en fenêtre large : barre latérale à
  la place des onglets du bas, Registre sur deux colonnes, calendrier des
  devoirs à côté de la liste du jour, plusieurs jours de cours côte à côte,
  Documents et Actualités en plusieurs colonnes, Messages avec la liste et la
  conversation côte à côte, largeur de lecture limitée pour les détails et les
  formulaires. La disposition tient compte de la largeur réelle et de la
  taille de police (PR 135).
- Interface à effet de verre liquide **Liquid Glass** : cartes, boutons,
  onglets, interrupteurs,
  fenêtres, menus et panneaux de l'assistant IA utilisent de vrais fonds de
  verre fidèles à ce qui se trouve derrière, avec flou, réfraction et
  rebonds d'interaction. La barre d'onglets avait d'abord reçu une surface de
  verre arrondie avec une capsule d'accent et un rebond à l'appui. Le verre
  est plus opaque avant Android 12, et l'effet de lentille demande Android 13
  ou plus récent (PR 154 et 156).
- Sur un appareil modeste (mémoire vive faible, 4 Go et moins, ou 6 Go et
  moins), le flou, la lentille et les déformations du verre sont désactivés
  et remplacés par des surfaces teintées opaques et des boutons plats, sans
  changer les destinations ni l'état sélectionné (PR 168, PR 241 et issue
  #251). Seuls les appareils de plus de 6 Go gardent le verre complet.
- Bannières illustrées du **Registre**, des **Cours**, des **Devoirs**, des
  **Documents** et des **Actualités** : l'image défile d'abord avec le
  contenu, puis sa bande inférieure reste fixée en haut, avec un fondu
  progressif de 64 points vers la page. Chaque bannière a son propre interrupteur dans
  Paramètres → Apparence. Le choix est mémorisé après déconnexion (PR 118 et
  119).
- Animations de chargement arrondies qui tournent et se transforment sur les
  boutons, les écrans de chargement et le geste de tirer-pour-rafraîchir,
  avec les couleurs de chaque écran. L'indicateur s'affiche sous les bannières
  activées (PR 132 et 133).
- Silhouettes de chargement dessinées à la forme du contenu final sur tous les
  écrans (PR 22).
- Accessibilité : zones tactiles d'au moins 48 points, descriptions pour le
  lecteur d'écran TalkBack sur les commandes, pastilles, aperçus et motifs de
  jours, contrastes vérifiés
  dans les deux thèmes, textes non tronqués sur les écrans étroits et
  adaptation à la taille de police (PR 22, 79, 102, 110, 111, 135 et 208).

## 4. Accueil parent : « L'actualité du jour »

- En-tête avec bouton Menu, pilule de profil et date sur sa propre ligne. Le
  vendredi, une pastille « Bonne fin de semaine ! » s'affiche (PR 102).
- Carte principale **« Ce soir »** : les devoirs à préparer pour la prochaine
  rentrée (demain, ou le lundi après le week-end), triés par échéance, avec
  matière, titre entier, enseignant et échéance complète (« à rendre pour
  lundi 5 octobre »). Un appui sur toute la carte ouvre l'onglet Devoirs.
  Chaque devoir affiche son état : « À faire », « Fait » ou « Marqué fait pour
  moi ». Le rouge stylo ne marque que ce qui reste à faire (PR 102 et 84).
- Titre de la carte adapté à l'heure locale : de 18 h à minuit, « Ce soir » ;
  en journée, « X devoir » ou « X devoirs » restants. Les devoirs faits ou
  marqués « fait pour moi » ne sont pas comptés. Une carte entièrement
  terminée affiche « Tout est fait ! », et une carte sans devoir affiche
  « Pas de devoir à rendre aujourd'hui » (PR 129 et 213).
- 100 formulations françaises tournent toutes les 12 secondes sans répétition
  immédiate, avec un fondu de 450 millisecondes, en journée comme le soir. La rotation
  s'arrête quand la carte n'est plus active (PR 129).
- Carte **« Dernière actualité »** : la plus récente des actualités, avec
  vignette, titre, date et mention « Vu le … », un lien « Voir tout » vers le
  flux Actualités et un appui qui ouvre le détail. Elle est masquée quand la
  même actualité figure déjà dans le fil du jour (PR 28 et 102).
- Section **« Accès rapides »** : cartes « Emploi du temps » (onglet Cours),
  « Notes » (résultats par matière et moyenne générale) et « Repas invité »
  (réservation du repas d'un jour de cantine, masqué en mode élève) (PR 102 et
  215).
- Rubrique **« Examens à venir »** : jusqu'à trois examens à venir, avec
  matière, date courte ou mention « prévu pour l'année prochaine » si la date
  exacte est inconnue, leçons concernées et compteur « + n autres examens »
  (PR 211).
- Section **« Absences et retards »** en mode parent : totaux d'absences
  justifiées et non justifiées, totaux de retards justifiés et non justifiés,
  puis listes individuelles avec date, motif, nombre de séances et détail des
  séances (matière, enseignant, créneau). Seuls les champs vérifiés du serveur
  sont affichés (PR 222).
- Fil chronologique du jour : actualités, devoirs donnés, absences et
  messages, avec l'état vide « Un jour tranquille » quand la journée n'a rien
  produit (PR 9 et 102).
- Appui long sur une carte du fil ou sur « Dernière actualité » : une feuille
  d'aperçu rapide montre le type, le titre, la date, les lignes secondaires,
  la vignette et le corps sans quitter le fil. Une commande « Lire
  l'actualité », « Ouvrir le devoir » ou « Ouvrir la conversation » referme la
  feuille puis ouvre l'écran correspondant (PR 110).
- Actualisation par tirer-pour-rafraîchir. Une carte de mise à jour
  disponible s'insère en tête quand une version plus récente existe (PR 106
  et 47).
- Dans la carte Message du fil, la date et l'heure du dernier message
  (« Reçu le 30/09/2026 à 09:28 ») sont présentées au-dessus de l'aperçu, dans
  un style distinct, pour ne pas se confondre avec le texte (PR 92).
- Hors connexion ou en cas d'échec partiel : le contenu connu reste affiché
  avec un bandeau « Réessayer ». Un échec total affiche « Connexion
  impossible, vérifie ta connexion internet » au-dessus du contenu déjà vu.
  Le dernier affichage est conservé sur l'appareil : il réapparaît avec le
  bandeau « Contenu du dernier affichage, actualisation en cours… » jusqu'à la
  réponse du réseau (PR 146).
- Sur fenêtre large, le Registre passe en deux colonnes : la carte
  « Ce soir » et les accès rapides d'un côté, la dernière actualité de l'autre
  (PR 135).

## 5. Actualités

- Onglet dédié accessible depuis **Plus → Actualités** en mode parent
  (PR 28 et 41). En mode élève, un onglet **Actualités** dédié existe (voir
  § 13).
- Flux chargé progressivement par pages de 10 éléments, avec défilement
  infini automatique et tirer-pour-rafraîchir. Chaque carte montre catégorie,
  titre, date, auteur, signet orange quand le serveur le signale, mention
  « Vu le … », vignette et accès au détail (PR 28 et 102).
- Détail d'une actualité : en-tête complet, texte mis en forme, galerie
  d'images, pièces jointes téléchargeables et ouvrables dans le lecteur du
  système, commentaires et réponses en lecture, questionnaire interactif
  affiché. Si le détail ne se charge pas, l'application reprend ce qu'elle
  connaît déjà et la liste des actualités (PR 28).
- **Images en plein écran** : un appui sur la couverture ou une vignette ouvre
  un visualiseur noir plein écran avec zoom par pincement (de 1× à 8×),
  déplacement borné aux bords de l'image, balayage de la galerie à partir de
  l'image touchée, indicateur « 2 / 5 » et fermeture par la croix ou le retour
  système. Un appui long sur une image ouvre d'abord un aperçu agrandi avec
  « Agrandir » (PR 111).
- Bouton **« Copier »** dans le détail : copie le titre, la catégorie, la date,
  l'auteur et le texte de l'annonce dans le presse-papiers, avec la
  confirmation « Actualité copiée » (PR 149).
- Bouton **« Ouvrir dans ChatGPT »** à côté de « Copier » : prépare un texte
  complet et pré-rempli, sans l'envoyer automatiquement (voir § 16)
  (PR 151).
- L'écriture des commentaires et des réponses de quiz n'apparaît que lorsque
  le serveur l'autorise et que l'interrupteur de sécurité des écritures
  d'actualités est activé. Cet interrupteur est désactivé par défaut et
  aucune commande visible ne permet de l'activer à ce jour. Les zones
  affichent alors « Mode lecture seule, participation aux quiz désactivée » ou
  « L'envoi de commentaires est désactivé (interrupteur de sécurité actif) »
  (PR 28).

## 6. Emploi du temps : onglet Cours

- Vue de la semaine, avec flèches pour la semaine précédente et la semaine
  suivante, résumé en puces par jour et créneaux du jour choisi : horaire,
  matière, salle et enseignant (PR 29 et 51).
- Carte d'avertissement dédiée quand le serveur renvoie un accès restreint ou
  qu'aucun emploi du temps n'est publié (PR 29).
- Descriptions des professeurs : présentation de la matière sous celle-ci et
  résumé des leçons sous « Ce qui a été fait en classe » quand la semaine
  affichée active cette option (PR 204).
- Carte **« Cours partagés par les profs »** en bas de l'écran, qui ouvre
  l'onglet Documents (ressources et documents publiés par les enseignants),
  sans nouvelle vue par jour (PR 224).
- Après 17 h, quand la journée d'aujourd'hui est affichée, un bandeau ambre
  discret propose « Voir le prochain jour ». Il sélectionne le prochain jour
  ouvert portant réellement des cours, ou charge la semaine suivante et y
  choisit ce jour, sans rien changer tant que l'utilisateur n'a pas appuyé
  (PR 225).

## 7. Devoirs

- Calendrier mensuel du lundi au dimanche, avec navigation entre les mois,
  raccourci « Aujourd'hui », points de suivi sur les échéances et section du
  jour sélectionné sous la grille. Le détail, les pièces jointes, les
  marquages et le réglage de bannière sont conservés (PR 121 et 123).
- Jours sans école du Maroc affichés en gris dans les calendriers : week-ends,
  vacances scolaires officielles 2025-2026 et 2026-2027, jours fériés civils à
  date fixe, avec la légende « Jours en gris : week-end, vacances scolaires
  ou jour férié. » et un motif annoncé aux lecteurs d'écran (PR 208).
- Suivi par jour : pastille verte quand tout le travail du jour est fait,
  rouge quand un devoir reste à faire, signet orange quand le travail est
  marqué « fait pour moi » mais pas encore confirmé par l'école. Si un jour
  restant à faire sort de l'écran, une pastille en chevron apparaît au bord
  pour indiquer de quel côté le retrouver. Un jour entièrement passé devient
  vert sans interroger le serveur et perd la puce « À faire ». Aujourd'hui
  reste rouge (PR 79 et 84).
- **Devoirs de l'école et propositions des familles réunis** : une
  proposition communautaire qui partage la matière et l'échéance d'un devoir
  officiel confirme celui-ci sous sa carte (« Confirmé par la communauté »).
  Les autres apparaissent comme lignes « Communauté » avec le même rendu de
  suivi (PR 174).
- Bouton **« Proposer un devoir manquant »** depuis l'onglet Devoirs, visible
  en mode élève uniquement. Il ouvre le formulaire communautaire de
  proposition : matière, titre, description, date de remise facultative et
  plusieurs pièces jointes de 5 Mo maximum chacune (PR 95, 97 et 220).
- Alerte rouge non permanente **« Un devoir vient d'être ajouté à une date
  passée »** en haut de l'onglet, en mode parent comme en mode élève, quand un
  devoir officiel nouvellement ajouté porte une échéance déjà passée. Elle se
  ferme et ne réapparaît pas pour les devoirs déjà connus (PR 219).
- Carte de détail d'un devoir : description lisible, échéance, enseignant,
  pièces jointes, état et actions autorisées par le serveur (PR 69).
- **Marquage local « fait pour moi »** : un appui marque un devoir fait pour
  l'utilisateur sans rien envoyer à l'école. Les professeurs et
  l'administration ne le voient pas. Un second appui retire le marquage. Il
  est enregistré sur l'appareil, fonctionne hors ligne et survit à l'effacement
  de la session (PR 84).
- **Marquage officiel « fait »** : bouton « Marquer comme fait » derrière une
  confirmation quand le serveur l'autorise. L'action est définitive et met à
  jour le fil et les données enregistrées (PR 69).
- **Envoi de copies** après le fait, quand le serveur l'autorise : choix d'un
  ou plusieurs fichiers dans le sélecteur du système, envoi, copies envoyées
  listées et téléchargeables, alertes du serveur affichées (PR 69).
- Téléchargement des pièces jointes dans un dossier public « gws-plus » des
  téléchargements du téléphone, visible dans les Fichiers, avec ouverture
  dans le lecteur du système au toucher. Bouton « Tout télécharger » à partir
  de deux pièces, avec progression et état final « Tout est téléchargé » ou
  « Terminé : x/y (n échec(s)) », suppression des fichiers entamés en cas
  d'échec et bouton « Re-télécharger » pour forcer une nouvelle copie
  (PR 70, 71 et 113).
- Appui long sur la carte d'un devoir : copie de toutes ses informations dans
  le presse-papiers (titre, matière, catégorie, enseignant, état, noms des
  pièces jointes et corps du texte), avec la confirmation « Informations du
  devoir copiées » et aucun envoi à l'école (PR 86).
- Bouton « Ouvrir dans ChatGPT » dans le détail d'un devoir, à côté de
  « Copier » (PR 151).

## 8. Documents, Bibliothèque et quiz

- Onglet **Documents** avec recherche et filtre par nature **Tout / Quiz /
  Documents**, cumulable avec la recherche. Les lignes des ressources autres
  que les quiz restent sans action tant que leur détail n'est pas vérifié
  (PR 18).
- **Bibliothèque des enseignants** : documents publiés par les professeurs,
  rangés par matière et placés devant les exercices, avec date, mention
  « Par <enseignant> » et puce « Bibliothèque ». Chaque fiche se télécharge
  grâce au lien sécurisé de son détail et s'ouvre dans le lecteur du système.
  Les deux sources chargent en parallèle. Un échec de la Bibliothèque
  n'efface pas les exercices et s'affiche dans un bandeau non bloquant
  (PR 44).
- Icône dédiée aux quiz dans la liste des ressources (PR 18 et 37).
- **Quiz jouable** depuis une ressource de type quiz : écran de départ,
  questions une à une avec décompte, bonne ou mauvaise réponse affichée
  aussitôt, passage automatique, score local puis envoi au serveur à la fin.
  En cas d'échec d'enregistrement, le score local reste affiché avec
  l'avertissement correspondant. Bouton « Rejouer » quand le serveur
  l'autorise, « Quiz indisponible » quand l'école l'interdit (PR 18 et 20).
- Sortie protégée pendant un quiz en cours (voir § 3) (PR 36).
- **Lecteur WordCraft, en bêta** (désactivé par défaut dans Paramètres →
  Fonctionnalités expérimentales) : ouvre directement dans l'application les
  fichiers Word (DOCX et DOC), ODT, RTF, texte brut, Markdown, HTML et TeX, grâce
  à un moteur de lecture intégré qui fonctionne hors ligne. Taille maximale de
  10 Mo par fichier, contenu décompressé limité à 50 Mo et 2 048 entrées,
  aucune requête réseau et aucune donnée envoyée. Les modifications en mémoire
  ne sont ni enregistrées ni exportées. Les PDF, tableurs et présentations
  restent ouverts dans une application externe. L'action « Ouvrir avec… »
  reste toujours disponible pour forcer le lecteur externe (PR 158).

## 9. Messagerie et assistant IA

- Liste des conversations avec sujet, aperçu du dernier message et date.
  Carte de contact de l'école avec téléphone (appel direct), Facebook, site
  web et bouton « Écrire » quand le serveur renseigne ces informations
  (PR 12 et 75).
- Écran de conversation dédié : bulles, séparateurs de date, heure, accusés
  de lecture (« Vu le … »), pièces jointes téléchargeables et ouvrables,
  messages vocaux lisibles avec lecture, pause et progression. Les messages
  consécutifs identiques renvoyés par le serveur sont masqués à l'affichage
  (PR 11).
- Écran **Nouveau message** : sujet, catégorie obligatoire parmi celles
  proposées par le serveur, texte, pièces jointes (limite officielle de 1 Mo
  par pièce sur ce chemin), message vocal et envoi (PR 12).
- **Zone de rédaction** commune : la même zone sert dans une conversation et
  dans un nouveau message. Le bouton ✨ de l'assistant IA, le micro
  d'enregistrement vocal, les pièces jointes, le sélecteur de catégorie et le
  bouton d'envoi s'y trouvent (PR 12 et 59).
- Messages vocaux : enregistrement après demande de permission du micro au
  moment de l'usage, état d'enregistrement avec durée et minuteur, annulation,
  écoute du message envoyé et conservation locale pour une lecture ultérieure
  (PR 12 et 113).
- **Catégories de message** : le bloc de catégories reste toujours visible
  sur les deux chemins d'envoi. Pour un nouveau message, choisir une catégorie
  est obligatoire dès que le serveur en propose. En réponse, la catégorie de
  la conversation s'affiche au-dessus de la zone de rédaction et peut être
  changée. Une réponse n'est jamais envoyée avec une catégorie vide. Si le
  chargement des catégories échoue, le dernier lot connu est utilisé ;
  sinon, l'envoi est bloqué avec « Réessayer » (PR 100).
- Envoi immédiat à l'écran : le message apparaît tout de suite en bas de la
  conversation, marqué en cours d'envoi, puis il est remplacé par la version
  du serveur ou marqué « Échec de l'envoi » avec « Réessayer ». Un envoi raté
  n'est jamais silencieux (PR 12).
- La zone de rédaction reste toujours active depuis la suppression de
  l'interrupteur de la barre de titre des Messages (PR 75).
- **Assistant IA** (optionnel, réglé dans Paramètres → Assistant IA) : bouton
  ✨ à côté du micro, visible seulement quand l'IA est activée et
  entièrement configurée. Le panneau présente l'aperçu du message, un champ
  « Que voulez-vous modifier ? », les actions **Corriger** et **Réécrire**,
  les transformations repliables **Raccourcir**, **Développer**,
  **Structurer** et **Simplifier**, les tons **Amical**, **Professionnel** et
  **Neutre**, un bouton « ✨ Générer », puis le résultat avec **Remplacer**,
  **Réessayer** et **Annuler**. Un badge « Généré par IA » signale le
  résultat (PR 59 et 61).
- L'assistant IA envoie le texte choisi à un fournisseur compatible avec le
  standard OpenAI, configuré par l'utilisateur : OpenRouter, Groq, DeepSeek,
  Mistral AI, Together AI, Fireworks AI, Cerebras ou une adresse libre, avec
  le modèle et la clé personnelle de l'utilisateur. La clé est chiffrée et
  n'est jamais inscrite dans les journaux. Seul le brouillon à transformer
  quitte l'application, jamais l'école (PR 59 et 142).

## 10. Demandes administratives

- Écran **Demandes administratives** accessible par le menu du Registre :
  lecture des demandes, de leur statut et des réponses de l'administration.
  Les statuts en attente attirent l'œil, et le rouge stylo signale ce qui
  attend une action (PR 9 et 102).
- La création ou l'envoi d'une nouvelle demande reste désactivé : les champs
  d'écriture n'ont pas été vérifiés (PR 9 et 102).

## 11. Boutique, repas invité et commandes

- **Boutique de l'école** depuis Plus : catalogue par rubrique avec
  recherche, détail produit avec variantes de taille et stock, quantité,
  commentaire, prix en dirhams et commande directe confirmée avant envoi
  (PR 41).
- **Mes commandes** : historique des commandes, modification de la quantité
  ou de l'article et suppression tant que la commande est « en-cours ».
  Deux filtres distincts **Boutique** et **Repas invités**, avec des états
  vides séparés et un classement par produit puis par libellé (PR 41 et 223).
- **Repas invité** : la rubrique affiche le planning des menus des prochains
  jours. L'utilisateur choisit un jour et confirme, et la commande part par
  la boutique avec le jour choisi dans le commentaire. La mention « Réservé »
  ne compte que les commandes validées. Le raccourci « Repas invité » figure
  dans les Accès rapides du Registre en mode parent et reste masqué en mode
  élève (PR 41, 102 et 174).
- Le téléchargement des mises à jour de l'application et des documents suit
  les mêmes délais et protections que les autres fichiers (voir § 16).

## 12. Communauté

- Section **Communauté** dans Plus (PR 89). Un serveur communautaire est
  utilisé par défaut, un serveur d'essai sur le réseau local, et son adresse se
  règle dans Paramètres. Une adresse vide ferme la section (PR 89 et 174).
- Listes publiques consultables sans compte : suggestions de devoirs,
  problèmes d'emploi du temps, corrections d'emploi du temps et signalements,
  avec pagination « Voir plus », filtres, tris et silhouettes de chargement
  (PR 89).
- **Suggestions de devoirs** : proposition avec matière, titre, description,
  date de remise facultative et plusieurs pièces jointes de 5 Mo maximum
  chacune, visibles depuis Devoirs. Vote « Voter pour » ou « Voter contre »
  (±1, remplace le vote précédent), suppression de ses propres contenus et
  pastille « Mien » (PR 89, 95 et 97).
- **Emploi du temps** : problèmes signalés (séance, date, description) et
  corrections proposées, rattachés au problème concerné, avec suppression de
  ses propres contenus (PR 89).
- **Signalements d'abus** : menu « Signaler » sur chaque contenu, avec motif
  et cible, puis liste des contenus signalés et de leur état de modération
  (PR 89).
- **Annonce d'examen** : formulaire avec matière, titre, date de l'examen et
  leçons concernées, publié comme événement communautaire de catégorie
  « Examens ». Les leçons s'affichent sur la carte de l'examen (PR 205).
- Compte communautaire anonyme créé sur l'appareil à la première écriture,
  avec une clé d'accès chiffrée et seul un identifiant pseudonyme envoyé au serveur,
  sans donnée personnelle. Une notice de mentions s'affiche avant la première
  écriture : « J'ai lu » l'enregistre, ou « Refuser » révoque le compte et
  efface les données locales (PR 89).
- Ce compte est **indépendant du compte de l'école**. Il vit sur l'appareil,
  survit à la déconnexion de l'école et à la connexion d'un autre compte
  scolaire. Il se supprime uniquement par « Oublier le compte communautaire »
  dans Paramètres, après une confirmation d'irréversibilité. Cette action
  révoque l'accès côté serveur et efface la clé d'accès et l'historique local des
  votes (PR 89 et 142).
- Gestion des erreurs : un message « trop de requêtes » s'affiche avec le
  délai à attendre puis la demande reprend. Une clé d'accès refusée est recréée une
  seule fois. Les réponses sont limitées à 10 Ko (PR 89).
- **Droits selon le mode** : en mode parent, la Communauté est en lecture
  seule, avec « Signaler » toujours disponible ; proposer, voter, supprimer et
  corriger sont masqués. En mode élève, les écritures restent disponibles
  (PR 218).
- En mode parent, le raccourci « Proposer un devoir manquant » est masqué
  dans Devoirs. Il reste disponible en mode élève (PR 220).
- Réseau : les versions publiées appliquent les connexions sécurisées, sauf
  pour quelques adresses locales explicitement prévues pour le développement
  ou pour le serveur communautaire par défaut. Les versions de test autorisent
  les connexions non chiffrées vers un serveur communautaire hébergé sur le
  même réseau local (PR 89, 95 et 142).

## 13. Espace élève (mode Élève) et rubriques du parent

### Mode élève et données locales

- Sept onglets : **Aperçu**, **Devoirs**, **Documents**, **Examens**,
  **Notes**, **Actualités** et **Événements**. Les demandes administratives et
  « Repas invité » sont masqués (PR 174).
- Données locales de l'élève : devoirs, examens, notes, événements, actualités
  et liste des matières, rattachés par élève, matière, date et source (école ou
  communauté). Les six onglets concernés lisent uniquement ces données
  enregistrées dans l'application. L'onglet Documents reprend la vue parent (PR 174).
- Fusion école et communauté avec suppression des doublons : une suggestion
  communautaire qui recoupe un devoir officiel (même matière, même échéance,
  accents et majuscules ignorés) le confirme au lieu d'être comptée deux fois
  (PR 174).
- Classement **Jev** par l'intermédiaire du serveur communautaire, qui garde
  la clé de ce service sans jamais la mettre dans l'application, pour classer
  les devoirs et les examens et déterminer la catégorie des événements.
  En cas de confiance inférieure à 0,75 ou de date illisible, un fournisseur
  d'IA configuré prend le relais, puis une méthode locale simple fonctionne
  sans clé (PR 174).
- Listes **Devoirs**, **Examens** et **Actualités** triées du plus récent au
  plus ancien, les éléments sans date à la fin. « Prochains événements »
  affiche les trois prochains (PR 217).
- Bascule **Liste / Calendrier** sur Devoirs, Examens, Actualités, Événements
  et Aperçu. Notes n'a pas de calendrier (PR 174 et 216).

### Les sept onglets

- **Aperçu** : trois cartes de statistiques (nombre de devoirs à venir,
  nombre d'examens à venir, moyenne estimée sur 20) et section **Planning de
  révision** construite depuis les leçons notées dans l'emploi du temps :
  15 min par matière, 30 min maximum par matière et par jour, 2 h maximum par
  jour, le surplus passe au jour suivant, avec totaux par jour, minutes par
  matière et extraits des leçons. Sections « Devoirs à venir », « Examens à
  venir », « Prochains événements » et « Dernières notes », chacune avec
  « Voir tout » qui ouvre l'onglet correspondant (PR 174, 221 et 209).
- **Calendrier de l'Aperçu** : trois vues, **Examens**, **Devoirs** et
  **Actualités / Événements**, chacune avec ses propres jours marqués. Un
  appui sur un jour affiche le détail des éléments de cette catégorie, ou un
  message clair quand il n'y a rien (PR 216).
- **Devoirs** : devoirs de l'école et propositions communautaires réunis,
  triés du plus récent au plus ancien, bascule Liste / Calendrier, alerte
  rouge de devoir ajouté à une date passée et bouton « Proposer un devoir
  manquant » (PR 174, 206, 217, 219 et 220).
- **Documents** : même écran que la vue parent, avec Bibliothèque par
  matière, ressources, quiz jouables, recherche et filtre Tout / Quiz /
  Documents (PR 206).
- **Examens** : rassemble les examens de l'école, les travaux classés
  « examen » par Jev, les actualités classées « Examens » et les annonces
  communautaires de catégorie « Examens ». Bouton « Annoncer un examen » avec
  matière, date et leçons concernées. Ces leçons sont enregistrées dans la
  base locale et affichées sur les cartes (PR 205).
- **Notes** : lues depuis les résultats détaillés fournis par l'école,
  regroupées par matière, avec le coefficient de la matière devant chaque
  note et dans l'en-tête quand il est commun, la moyenne par matière et une
  carte « Estimation de la moyenne, moyenne pondérée par les coefficients »
  (somme des notes multipliées par les coefficients divisée par le total des
  coefficients, chaque examen compté une seule fois même s'il arrive en
  double). Pas de calendrier dans cet onglet (PR 202 et 207).
- **Actualités** : annonces de l'école issues de la base locale, triées du
  plus récent au plus ancien, avec bascule Liste / Calendrier et détail par
  jour (PR 174 et 217).
- **Événements** : événements de l'école et de la communauté classés par
  catégorie Jev, filtres par catégorie (« Toutes » et chaque catégorie),
  liste ou calendrier avec détail du jour (PR 174 et 216).

### Rubriques ajoutées à la vue parent

- **Notes** : même écran de résultats par matière et moyenne pondérée,
  accessible par l'accès rapide « Notes » du Registre parent (PR 215).
- **Absences et retards** : section sur l'accueil parent (voir § 4) (PR 222).
- **Discipline** : rubrique dans Plus (mode parent). Elle affiche les entrées
  résumées de l'école (libellé, description, score, icône et couleur,
  compteur, score réel, traductions), avec un état vide clair quand aucun
  détail n'est fourni, une silhouette de chargement, un bandeau d'erreur
  « Réessayer », une conservation temporaire et sur l'appareil propre à chaque
  session, l'actualisation au retour dans l'application et le chargement
  anticipé des sections. Les sous-détails restent masqués tant que leur forme
  n'est pas vérifiée (PR 226).
- **Examens à venir** : rubrique sur l'accueil parent (voir § 4) (PR 211).

## 14. Paramètres

- **Fonctionnalités expérimentales** : interrupteur « Lecteur WordCraft, en
  bêta », désactivé par défaut, avec la description des formats, de la limite
  de 10 Mo et de l'absence d'enregistrement des modifications (PR 158).
- **Type de compte** : choix Parent ou Élève, avec l'explication des sept
  onglets en mode élève et des six onglets en mode parent. Ce choix est une
  préférence de l'appareil conservée à la déconnexion (PR 174).
- **Apparence** : interrupteurs indépendants pour « Bannière de l'actualité
  du jour », « Bannière des Cours », « Bannière des Devoirs », « Bannière des
  Documents » et « Bannière des Actualités ». Les choix sont mémorisés après
  déconnexion (PR 118, 119 et 212).
- **Actualisation des données** : choix de la durée d'absence avant
  actualisation au retour (jamais, 1, 2, 5 ou 10 minutes, 5 minutes par
  défaut) et interrupteur « Actualiser toutes les sections en arrière-plan »,
  activé par défaut, avec des explications. Le choix de durée survit à la
  déconnexion (PR 38 et 146).
- **Assistants IA et MCP** (affiché seulement si l'application a été préparée
  avec l'adresse publique du service) : MCP est un standard qui permet à un
  assistant IA de se connecter à des services en ligne. La carte « Connecter
  un assistant IA » propose le bouton « Gérer les accès MCP » qui ouvre la
  page de gestion des accès, le bouton « Copier l'adresse MCP » et une
  explication du service gratuit, du chiffrement, du contrôle parental, de la
  compatibilité avec les assistants IA et du caractère non officiel
  (PR 162).
- **Assistant IA** : case à cocher « IA dans le composeur », choix du ton par
  défaut, fournisseur parmi les sept préréglages ou adresse libre, modèle et
  clé personnelle masquée. La clé est chiffrée, et seul le texte choisi part
  chez le fournisseur (PR 59 et 142).
- **Serveur communautaire** : champ d'adresse, bouton « Tester la connexion »
  avec les états « Serveur joignable » et « Serveur injoignable », action
  « Oublier le compte communautaire » avec confirmation, et explication du
  compte anonyme indépendant et de sa clé d'accès chiffrée (PR 89 et 142).
- **Mises à jour** : carte de mise à jour quand une version plus récente est
  disponible, ligne « Version installée » qui ouvre la page GitHub des
  publications, bouton « Vérifier les mises à jour », option « Participer aux
  bêtas », demande de permission « Alertes de mise à jour » sur Android 13 ou
  plus récent, et texte expliquant la vérification directe sur GitHub sans
  serveur intermédiaire ni donnée personnelle (PR 47 et 49).
- **Compte** : action « Se déconnecter » avec confirmation et texte expliquant
  que la déconnexion efface la session et les données affichées, mais conserve
  les réglages et le compte communautaire (PR 102).

## 15. Performances, conservation des données et fonctionnement hors ligne

- Chargement du Registre depuis quatre sources en parallèle (devoirs,
  actualités, absences et messages), avec une tolérance aux pannes séparée :
  une source en panne ne masque pas les autres, et un changement de compte ou
  d'enfant interrompt le chargement en cours (PR 146).
- **Conservation temporaire par session** (compte et enfant) : chaque écran
  s'ouvre immédiatement avec la dernière donnée connue, puis se rafraîchit en
  arrière-plan sans clignotement. Changer de compte ou d'enfant efface tout,
  et la connexion comme la déconnexion vident les données conservées
  (PR 22).
- **Données enregistrées sur l'appareil, protégées par section** : chaque
  liste (Cours, Devoirs, Documents, Bibliothèque, Demandes, Messages,
  Actualités, Boutique, Repas invité, historique des commandes, contact de
  l'école, premières pages communautaires) et chaque détail déjà ouvert
  (conversation, actualité, devoir, fiche de bibliothèque, produit) garde sa
  dernière réponse utile pour s'ouvrir hors ligne après un redémarrage. Ces
  fichiers restent dans un espace privé de l'application, sont chiffrés avec
  la clé sécurisée d'Android et liés à la session. Ils sont écrits d'un seul
  tenant, jamais à moitié, effacés à la connexion et à la déconnexion, et
  jamais écrits quand « Rester connecté » est décoché (PR 146).
- **Dernier affichage du Registre** : le dernier écran affiché est relu
  depuis l'appareil et prérempli avant la réponse du réseau, sous le bandeau
  « Contenu du dernier affichage, actualisation en cours… » (PR 146).
- **Comportement hors ligne** : une panne totale du Registre affiche « Connexion
  impossible, vérifie ta connexion internet » et garde le contenu connu sous
  « Réessayer ». Une panne partielle nomme les sections qui n'ont pas pu être
  actualisées. L'envoi de messages, la lecture de quiz et tout contenu plus
  récent que la dernière visite demandent encore le réseau (PR 146).
- **Chargement anticipé de toutes les sections** : dès l'ouverture de
  l'application et à chaque actualisation d'un écran, toutes les sections se
  rafraîchissent en arrière-plan et les médias visibles (images, pièces
  jointes, messages vocaux) sont conservés pour être réutilisés hors ligne. L'interrupteur
  des Paramètres l'active ou le coupe immédiatement (PR 22 et 146).
- **Actualisation au retour dans l'application** : après une absence d'au
  moins la durée choisie (5 minutes par défaut), la réouverture relance en
  silence le chargement de ce qui est affiché, sans effacer le contenu connu.
  Le quiz en cours, la zone de rédaction et la connexion sont épargnés. La
  pagination des Actualités garde sa profondeur (PR 38).
- **Cohérence des médias** : les clés de conservation des images, pièces jointes et
  messages vocaux reposent sur l'identité stable de la ressource (adresse
  sans sa signature temporaire). Une même photo n'est pas retéléchargée d'un
  écran à l'autre. Un chargeur d'images partagé applique ces clés en mémoire
  et sur l'appareil (PR 113).
- **Nouvelles tentatives réseau** : les chargements en échec qui ne
  renvoient pas une réponse normale sont retentis jusqu'à trois fois avec des
  délais croissants (700 millisecondes puis 1,5 seconde). Les envois ne sont jamais retentis
  automatiquement pour éviter un double envoi. Une réponse inattendue du
  serveur est récupérée et un extrait limité s'affiche en cas d'échec
  (PR 15 et 26).

## 16. Médias, téléchargements et partage

- Téléchargement des pièces jointes, documents et mises à jour avec des
  délais explicites (connexion 20 secondes, lecture et écriture 60 secondes), progression,
  annulation et nettoyage des fichiers incomplets. Un transfert qui progresse
  peut durer aussi longtemps que nécessaire, seule une pause sans aucun octet
  échoue (PR 70 et 153).
- Taille limitée : 100 Mo maximum pour un document, 250 Mo pour une mise à
  jour de l'application, avec refus immédiat si la taille annoncée dépasse la
  limite ou plafond du flux si le serveur ment. Un fichier déjà valable sur
  l'appareil survit à un remplacement raté (PR 142).
- Dossier public « gws-plus » dans les téléchargements du téléphone sur
  Android 10 et plus récent, avec une liste locale indexée par identité de
  média pour éviter les doublons du type « nom (1).pdf » et les lignes
  bloquées. Sous Android 10 et avant, repli dans un espace privé de
  l'application, partagé avec le lecteur du système (PR 70 et 113).
- Conservation locale des messages vocaux dans un espace privé de
  l'application, plafonnée à 48 Mo avec suppression des plus anciens, pour
  réécouter même après l'expiration des liens sécurisés (PR 113).
- Effacement des médias conservés (images, pièces jointes privées, fichiers
  en attente d'envoi, audio, liste des téléchargements publics) à la connexion
  et à la déconnexion. Les fichiers déjà téléchargés dans le dossier public
  restent sur l'appareil (PR 113).
- **Copier** les informations d'un devoir ou d'une actualité dans le
  presse-papiers, avec confirmation visuelle (PR 86 et 149).
- **Ouvrir dans ChatGPT** depuis le détail d'un devoir ou d'une actualité : un
  appui prépare un texte complet avec le profil vérifié de l'école, l'élément
  ouvert en entier, la liste paginée de tous les autres devoirs et de toutes
  les autres actualités, et une consigne d'interface interactive avec repli
  en Markdown. Une liste incomplète est explicitement marquée « PARTIEL » et
  les fichiers non joints sont annoncés « NON joints ». L'application
  transmet le message à ChatGPT avec les autorisations nécessaires, joint les
  pièces jointes déclarées, les images intégrées au texte, la couverture et
  la galerie téléchargées (sans doublon), et utilise la feuille de partage du
  système si ChatGPT n'est pas installé. Le texte est pré-rempli et jamais
  envoyé automatiquement (PR 151 et 142).
- **Lecteur WordCraft** pour les documents locaux (voir § 8) (PR 158).

## 17. Sécurité, confidentialité et sauvegardes

- Les clés d'accès de session Boti, la clé d'accès communautaire et la clé
  personnelle du fournisseur IA sont chiffrées par le mécanisme sécurisé
  intégré à Android.
  Les anciennes valeurs en clair sont converties automatiquement. Une clé
  perdue entraîne une reconnexion propre plutôt qu'un plantage ou une fuite
  (PR 142).
- Les fichiers conservés sur l'appareil et le dernier affichage du Registre
  sont protégés par le même mécanisme et liés à la session. Ils sont
  illisibles pour un autre compte ou un autre enfant (PR 146).
- Règles de sauvegarde Android : la session, les documents privés, la liste
  des téléchargements publics et les fichiers temporaires sont exclus des
  sauvegardes et des transferts entre appareils (PR 142).
- Aucune clé d'accès, aucun mot de passe ni paramètre sensible dans les journaux, les
  messages d'erreur ou les extraits de réponse. Le journal de développement des
  images n'affiche jamais l'adresse sécurisée brute (PR 15 et 113).
- L'application ne demande que les permissions nécessaires : réseau,
  microphone à la demande pour les messages vocaux, installation des mises à
  jour (« applications inconnues ») et notifications de mise à jour sur
  Android 13 ou plus récent (PR 9, 12 et 47).
- Politique réseau : les versions publiées n'acceptent que les connexions
  sécurisées, à l'exception de quelques adresses locales réservées au
  développement et du serveur communautaire par défaut. Les versions de test
  autorisent les connexions non chiffrées vers un serveur communautaire local
  (PR 89, 95 et 142).
- Aucune donnée personnelle n'est enregistrée dans le projet. Le fonctionnement de l'école a été
  reconstitué par observation, et chaque service est marqué comme vérifié ou
  non dans la documentation (PR 1, 5 et 6).

## 18. Mises à jour intégrées

- Vérification des publications GitHub du projet à chaque ouverture de
  l'application et par « Vérifier les mises à jour ». Un échec silencieux est
  retenté à la prochaine ouverture, sans identification ni serveur intermédiaire
  (PR 47 et 73).
- Comparaison naturelle des numéros de version (un préfixe « v » est toléré,
  une bêta précède sa version stable), sans jamais proposer de retour à une
  version antérieure. La version la plus récente est choisie parmi les
  publications, et non selon l'ordre de la liste (PR 47).
- Par défaut, seules les versions stables sont proposées. L'option
  « Participer aux bêtas » ajoute les versions bêta et relance la
  vérification (PR 47).
- Carte « Mise à jour disponible » en tête du Registre et dans Paramètres,
  avec titre, version, résumé des notes et bouton « Mettre à jour » :
  téléchargement direct de l'application puis lancement de l'installateur du
  système. Si l'autorisation d'installer des applications inconnues manque,
  le réglage du système s'ouvre avec l'explication. « Installer » relance
  l'installateur après le retour, « Réessayer » relance le téléchargement en
  cas d'échec et « Voir sur GitHub » ouvre la publication (PR 47 et 113).
- Notification locale quand une version plus récente est détectée, uniquement
  si la permission de notification est accordée sur Android 13 ou plus
  récent. Aucune notification n'arrive quand l'application est fermée
  (PR 47).
- Toucher la ligne « Version installée » ouvre la page des publications GitHub
  du projet (PR 49).

## 19. Application de démonstration « GWS+ Élève »

- Application séparée « GWS+ Élève », installable à côté de l'application
  réelle, disponible uniquement en version d'essai interne ; la version définitive ne la
  contient jamais. Elle a sa
  propre version, 0.14.0 pour l'élève, qui n'affecte pas celle de l'application
  réelle. Elle ne déclare aucune permission réseau,
  micro, installation ou notification et ne crée jamais de session (PR 169 et
  170).
- Cinq écrans pour l'élève : **Devoirs**, **Examens**, **Notes**,
  **Calendrier** et **Cours**, avec des données fictives stables datées autour
  du jour courant (Léa Martin, 4e B) et un bandeau permanent « Démonstration ·
  données fictives · aucun serveur ». Les actualités, messages, demandes et la
  boutique n'existent pas dans cette application (PR 169 et 170).
- Cases à cocher locales « fait » sur chaque devoir de la démonstration, sans
  conservation après fermeture de l'application. La liste sépare les devoirs
  restants et « Déjà fait » (PR 170).
- Chaque devoir s'ouvre sur sa consigne, son état et ses pièces jointes
  fictives. Une pièce jointe s'ouvre dans un lecteur papier intégré à
  l'application, avec réglage de la taille du texte A−/A+. Chaque examen
  s'ouvre sur sa date, sa salle et ses chapitres. Les contrôles passés
  affichent leur copie corrigée (réponses de l'élève en bleu, corrections et
  remarques en rouge, note entourée), et la même copie est accessible depuis
  la note correspondante (PR 169 et 170).
- Calendrier mensuel réunissant devoirs, examens et événements, avec pastilles
  et détail du jour, et liens vers les mêmes écrans de détail (PR 169 et
  170).
- Habillage complet en Liquid Glass : fonds de verre fidèles, barres
  flottantes de détail et de lecture au-dessus du contenu, liseré brillant,
  transitions à ressort, changement de mois par glissement, chiffres et jauge
  de moyenne animés, apparition animée des lignes de liste et couleurs de
  papier fixes pour que le mode sombre n'efface pas l'encre (PR 170).
- Carte de devoir qui se transforme en en-tête de détail par transition
  d'éléments partagés, et geste de retour qui inverse la transformation
  (PR 172).
- Menu liquide depuis le coin supérieur droit : bouton légèrement comprimé
  à l'appui (92 %), panneau qui grandit depuis son coin avec un ressort
  amorti, lignes révélées en cascade toutes les 45 millisecondes, icône à
  trois barres qui se transforme en croix, lumière et déformation du verre qui
  suivent le doigt pendant l'appui et le glissement. Le retour Android ou un appui à l'extérieur ferme d'abord le
  panneau. Le menu mène à l'emploi du temps, aux notes, aux examens et à
  « À propos de la démo » (données fictives, aucun serveur), puis à
  « Fermer » (PR 170 et 171).

## 20. Services et outils complémentaires

- **Service MCP en ligne** : connecte un assistant IA compatible MCP à un
  compte parent Greenwood School + et à un élève confirmé, avec une connexion
  autorisée par l'utilisateur, l'autorisation progressive des applications qui se
  connectent, des clés d'accès protégées, un renouvellement automatique, la
  révocation, un écran de consentement et la gestion des accès sur une page
  dédiée. Les clés d'accès Boti et les sessions sont chiffrées, et la clé Boti n'est
  jamais remise à l'assistant (PR 160).
- Outils de lecture MCP : devoirs et détails, emploi du temps, ressources et
  quiz, Bibliothèque et téléchargement de ses PDF, actualités, conversations,
  demandes administratives, contact de l'école, boutique et historique, repas
  invités, et réponse brute des absences dans un espace dédié (les champs des
  absences non vérifiés sont signalés tels quels). Téléchargement d'une pièce
  jointe de devoir par son identifiant et son rang d'origine, avec des règles
  de formats et de tailles (PR 160).
- Actions MCP soumises à une confirmation humaine signée, limitée dans le
  temps et à usage unique : marquage officiel d'un devoir comme fait (sans
  pièce jointe), envoi d'un message texte ou d'une réponse (sans pièce jointe
  ni vocal), tentative de quiz, commande ou suppression de commande boutique,
  création et gestion de rappels chiffrés liés à l'élève et au compte.
  Aucune notification proactive n'est envoyée par le service (PR 160).
- Le service accepte les versions récentes et anciennes du standard MCP ;
  chaque session reste liée à l'autorisation donnée par l'utilisateur. Chaque
  outil indique son nom, son rôle, s'il modifie des données et la permission
  requise, avec des instructions détaillées et un guide d'utilisation pour
  l'assistant. Pages
  web de connexion, choix de l'élève,
  consentement, gestion des accès et notices en français reprenant
  l'identité visuelle de l'application, sans script et avec une politique de
  sécurité stricte (PR 160).
- Limitation durable du nombre de requêtes, contrôle de l'origine des demandes,
  journaux minimaux sans paramètres, sauvegardes chiffrées des données et
  restauration qui invalide les anciens accès, outils d'exploitation et
  tests automatisés complets (PR 160).
- **Prototype web Liquid Glass** : démonstration web avec un bouton ancré à
  déformation élastique, une barre de navigation tactile à lentille et une
  compétence réutilisable pour les assistants. Le prototype ne contient
  aucune donnée scolaire et ne fait pas tourner l'application Android
  (PR 166).
- **Site public** : présente l'application aux parents, publie un ensemble
  choisi de la documentation et propose le téléchargement de l'application
  depuis les publications GitHub du projet, sans serveur, sans formulaire et sans traceur
  personnel (PR 90 et 123).
- **Vérification automatique** : un contrôle GitHub construit l'application
  de test et lance les tests unitaires à chaque envoi, demande de fusion ou
  déclenchement manuel, avec l'application et les rapports de tests
  conservés (PR 201).

## 21. Limites connues et points non vérifiés

- **Demandes administratives** : lecture seule. La création d'une demande
  n'est pas branchée tant que les champs d'écriture ne sont pas vérifiés
  (PR 9 et 102).
- **Commentaires et quiz des actualités** : lecture visible, participation
  désactivée par défaut faute de retour d'expérience sur des publications
  ouvertes. Les dix publications examinées n'offraient aucune autorisation
  (PR 28).
- **Communauté en mode parent** : lecture seule avec signalement. Les actions
  d'écriture sont réservées au mode élève (PR 218).
- **Notes et emploi du temps de l'élève** : la forme des résultats détaillés
  est déduite des documents officiels de l'école, et non d'un compte parent
  réel. La présence des coefficients et un contenu non vide des leçons n'ont
  pas été observés en direct. Le planning de révision reste donc vide tant
  que l'école ne publie pas de leçons notées avec l'option d'affichage
  correspondante activée (PR 202, 207, 204 et 209).
- **Discipline** : seuls les résumés d'entrées sont affichés. Les sous-détails
  restent masqués tant que leur forme n'est pas vérifiée (PR 226).
- **Absences et retards** : seuls les champs vérifiés sont affichés. Les
  champs non vérifiés de la réponse brute ne sont pas supposés complets
  (PR 222 et 160).
- **Lecteur WordCraft, en bêta** : interface pensée pour ordinateur, fidélité
  et prise en charge graphique à valider sur téléphone réel. Les modifications
  ne sont pas enregistrées. Les PDF, XLSX et PPTX restent externes (PR 158).
- **Liquid Glass** : validation visuelle, TalkBack et performances sur
  téléphone réel encore requises. L'effet de lentille ne fonctionne que sur
  Android 13 ou plus récent et il est désactivé, ainsi que toute déformation,
  sur les appareils de 6 Go ou moins (PR 156, PR 168 et issue #251).
- **Mises en page pour tablette et mode élève** : plusieurs comportements sont
  couverts par des tests automatiques, mais pas tous validés sur appareil
  réel (PR 135, 203, 204, 205, 208, 209, 211, 213, 214, 215, 216, 218, 219,
  220, 221, 222, 223, 225 et 226).
- **Application de démonstration** : pas encore essayée sur téléphone
  physique au moment de ce document. Elle n'est jamais publiée (PR 169, 170,
  171 et 172).
- **Service MCP** : service pas encore prêt pour un usage public tant que la
  revue de sécurité et de confidentialité, le contact de l'exploitant, la
  destination de sauvegarde externe, une protection séparée des clés de
  restauration et une validation humaine et scolaire des notices ne sont pas
  fournis. Aucune adresse publique n'est configurée par défaut, et la carte
  MCP des Paramètres n'apparaît que si l'application a été préparée avec une
  adresse publique (PR 160 et 162).
- **Mises à jour** : la vérification n'a lieu qu'à l'ouverture de
  l'application ou sur action manuelle. Aucune notification n'existe quand
  l'application est fermée (PR 47).
- **Serveur communautaire** : l'adresse par défaut est un serveur d'essai sur
  le réseau local. Elle doit être configurée pour un usage réel. Les
  connexions non chiffrées ne sont autorisées que pour quelques adresses
  locales prédéfinies et, en test, pour un serveur communautaire local
  (PR 89, 95 et 174).
- **Photos de profil** : les liens sécurisés expirent. L'application les
  renouvelle aux moments prévus, avec repli sur les initiales (PR 115).

## 22. PR sans nouvelle capacité pour l'utilisateur

- PR de préparation de version et de publication : 19, 23, 33, 39, 42, 45,
  48, 50, 67, 74, 77, 87, 93, 96, 97, 103, 112, 114, 116, 120, 122, 130,
  131, 133, 143, 147 et 228.
- PR de documentation, de gouvernance et d'outillage : 1, 2, 3, 5, 6, 7, 13,
  31, 40, 52, 53, 54, 55, 76, 167 et 229.
- PR fermées sans fusion : 24, 27, 81 et 173.
- PR de correctif technique sans nouvelle fonctionnalité : 30 et 227.
- PR de rapport : 230 (ouverte).
