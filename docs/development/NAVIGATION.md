# Navigation — le contrat

La navigation est la priorité principale du projet : un geste de retour au
comportement identique partout et des piles qui ne se mélangent jamais.

## Trois états racine

`AppNav.kt` ne pilote pas un `NavController` racine mais un `Crossfade` sur
l'état de session (DataStore) :

```
Chargement → Onboarding (premier lancement) → Connexion → Registre (la coquille)
```

Quand le serveur invalide la session (`disconnect: true`), l'état retombe sur
la connexion, **où que l'on soit** : `SessionStore` émet un événement, la
structure principale vide sa pile et la racine bascule.

## La coquille : six onglets, six piles

`Shell` : un `Scaffold` et une barre basse (Registre, Cours, Devoirs, Documents,
Messages, **Plus**) autour d'un `NavHost`. Chaque onglet garde sa pile via
`saveState`/`restoreState` (`allerÀLOnglet`) :

- retour depuis un onglet racine → Registre ;
- retour depuis le Registre → quitter l'application ;
- aucune racine n'est poussée sur une pile de détail (`allerDétail` ne dépile
  rien).

Les détails (publication, demandes, conversation, nouveau message, boutique,
historique de boutique) sont poussés sur la pile de leur onglet avec
`launchSingleTop`.

## L'onglet Plus et le tiroir du Registre (2026-09-21)

- **Plus** est un onglet racine comme les autres ; ses sections (Actualités,
  Boutique) sont poussées **sur la pile de Plus** par `allerDétail`. En mode
  parent, Actualités n'est plus un onglet : sa route reste dans le `NavHost`,
  n'est jamais redirigée vers l'accueil, l'onglet actif reste Plus (lecture de
  pile) ou Registre quand l'écran est ouvert depuis le Registre, et le retour
  Android revient à l'écran précédent. En mode élève, Actualités reste un
  onglet racine. La teinte reste ambre (table `accentDe`) : le contrat
  accent-par-route s'applique sans changement.
- **Le menu du haut** : un hamburger dans l'en-tête du Registre ouvre un
  `ModalNavigationDrawer` avec Mes demandes et Paramètres. Le tiroir se ferme
  avant la navigation ; les routes `demandes` et `parametres` sont poussées sur
  la pile du Registre, sans changement. La liste du Registre ne porte plus que
  du contenu (les lignes Demandes et Paramètres en bas de liste ont disparu).

## L'onglet actif et les sous-pages (issue #34)

La barre basse ne se fonde pas sur la route exacte : `ongletActifDe` (AppNav.kt)
lit la pile complète (`NavController.currentBackStack`, StateFlow public) et
retient le **dernier écran racine d'onglet** qu'elle contient, selon les racines
du mode courant (`routesOngletsPour(mode)`). C'est l'onglet qui porte la
sous-page affichée au-dessus :

- publication ouverte depuis le Registre → l'onglet Registre reste actif ;
- publication ouverte depuis Actualités → l'onglet Actualités reste actif en
  mode élève ;
- en mode parent, Actualités ouverte depuis Plus garde Plus actif, et depuis le
  Registre garde Registre actif (`actualites` n'est alors pas une racine) ;
- changement de mode : `estRouteOngletInterdite` referme les racines de l'autre
  mode sur l'accueil, sans toucher aux détails légitimes ;
- retour arrière → la pile est recalculée et l'onglet d'origine se remet en
  surbrillance, sans état mémorisé à réinitialiser.

La couleur d'accent de l'écran (voir `accentDe`) reste, elle, statique : le
détail d'une actualité porte toujours la teinte Actualités, même ouvert depuis
le Registre — la pile pilote la sélection, la table pilote la teinte.

## Sortie d'un quiz en jeu (issue #17)

Un quiz lancé (phase `Jeu`) protège sa sortie : ses réponses seraient perdues
et le score ne serait pas enregistré. Trois chemins mènent à la même
confirmation (`DialogueQuitterQuiz`) :

- geste ou bouton de retour système → `BackHandler` dans `QuizScreen` (actif
  uniquement pendant `Jeu`) ;
- flèche d'en-tête de l'écran de quiz → même état de confirmation ;
- changement d'onglet dans la barre basse → la structure principale observe le
  signal `container.quizEnJeu` (piloté par le `QuizViewModel` : levé à
  `démarrer`, baissé au résultat, au rechargement et dans `onCleared`) et met
  l'onglet demandé en attente le temps du dialogue.

Après confirmation, le quiz est dépilé **sans** sauvegarde d'état
(`popBackStack(…, saveState = false)` — le ViewModel est détruit et l'on ne
revient jamais sur une partie abandonnée), puis l'onglet demandé est suivi via
`allerÀLOnglet`. Les phases `Départ` et `Résultat` restent librement
quittables, sans risque de perte.

## Retour prédictif

`enableOnBackInvokedCallback` dans le manifeste, edge-to-edge partout : le
geste système prédit le retour sur tous les écrans. **À ne pas régresser** :
c'est le point de vigilance principal des revues.

## Adaptive tablet layout (issue #134)

The shell changes its navigation presentation at 840 readable dp of allocated
width: the tab rail and bottom bar call the same `allerÀLOnglet` callback and
share quiz-exit confirmation. Width changes never navigate or recreate a second
controller. Readable width is actual pane width divided by font scale (minimum
1), so enlarged text falls back to fewer columns.

Messages uses a 320-dp list beside the conversation at 760 readable dp of content
width. The selected conversation remains a real back-stack destination, including
when opened from the Registre. Selecting a different sidebar conversation replaces
that detail entry, keeping its original caller below it; back returns there.
The right-hand conversation stays at the same composition call site during a
width change, preserving its ViewModel and draft. Compact windows show only the
conversation. Post, homework and quiz details, the new-message form and settings
are centered at a maximum width of 840 dp.

## Rounded destination exits (issue #124)

All shell destinations use the shared `écran` wrapper in `AppNav.kt`. Its
paper background is clipped from 0 to 28 dp by the destination's
`AnimatedContentScope.transition`, while NavHost's pop exit scales to 0.92
and fades over 240 ms. **Predictive back has separate callbacks**:
`predictivePopExitTransition` explicitly uses linear 240 ms scale/fade specs
matching the corner animation, and `predictivePopEnterTransition` is `None`
so the previous page stays opaque. Configuring only `popExitTransition`
leaves the predictive default (scale without fade) active. Navigation Compose
seeks the predictive animations and reverses them on cancellation; linear
easing avoids an artificial slow-start threshold. Forward exits also round
while retaining their existing fade; forward entrance motion is unchanged.
No additional back callback or manual pop is introduced. The bottom tab bar
stays outside the animated surface; dialogs and quiz exit confirmation retain
their own back handling.

Each `écran` also provides `LocalGwsAccent` from its own back-stack entry's
route (#127). During predictive back the controller's current route still
belongs to the outgoing screen, so a shared shell accent cannot theme both
visible destinations correctly. The per-entry provider keeps the preview's
accent correct on drag, cancellation and completion, including child dialogs;
the shell-level provider remains available for UI outside destinations.

## Composeur et clavier

Les écrans avec composeur (conversation, nouveau message) appliquent
`imePadding()` : le clavier repousse le contenu et la barre d'envoi reste
visible au-dessus de la zone de saisie.
