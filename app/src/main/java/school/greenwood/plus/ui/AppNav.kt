package school.greenwood.plus.ui

import androidx.compose.animation.Crossfade
import androidx.compose.animation.AnimatedContentScope
import androidx.compose.animation.EnterExitState
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.scaleOut
import androidx.compose.animation.core.tween
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.ui.Alignment
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Folder
import androidx.compose.material.icons.rounded.MoreHoriz
import androidx.compose.material.icons.rounded.Newspaper
import school.greenwood.plus.ui.screens.actualites.ActualitesScreen
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.Grade
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Newspaper
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.QuestionAnswer
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import kotlinx.coroutines.delay
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import kotlinx.coroutines.launch
import androidx.navigation.NavBackStackEntry
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.NavType
import androidx.navigation.NavGraphBuilder
import androidx.navigation.NamedNavArgument
import androidx.navigation.navArgument
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import school.greenwood.plus.AppContainer
import school.greenwood.plus.data.session.ModeCompte
import school.greenwood.plus.data.session.proposerDevoirManquantVisible
import school.greenwood.plus.ui.components.BarreOnglets
import school.greenwood.plus.ui.components.RailOnglets
import school.greenwood.plus.ui.components.DispositionAdaptative
import school.greenwood.plus.ui.components.EmptyState
import school.greenwood.plus.ui.components.GlassScene
import school.greenwood.plus.ui.components.LocalScreenBackdrop
import school.greenwood.plus.ui.components.ShellGlassScene
import school.greenwood.plus.ui.components.backdropSiActif
import com.kyant.backdrop.backdrops.layerBackdrop
import com.kyant.backdrop.backdrops.rememberLayerBackdrop
import school.greenwood.plus.ui.screens.etudiant.ActualitesÉtudiantScreen
import school.greenwood.plus.ui.screens.etudiant.ApercuÉtudiantScreen
import school.greenwood.plus.ui.screens.etudiant.DevoirsÉtudiantScreen
import school.greenwood.plus.ui.screens.etudiant.EvenementsÉtudiantScreen
import school.greenwood.plus.ui.screens.etudiant.ExamensÉtudiantScreen
import school.greenwood.plus.ui.screens.etudiant.NotesÉtudiantScreen
import school.greenwood.plus.ui.screens.ChoixModeScreen
import school.greenwood.plus.ui.screens.LoginScreen
import school.greenwood.plus.ui.screens.OnboardingScreen
import school.greenwood.plus.ui.screens.boutique.BoutiqueHistoriqueScreen
import school.greenwood.plus.ui.screens.boutique.BoutiqueItemScreen
import school.greenwood.plus.ui.screens.boutique.BoutiqueScreen
import school.greenwood.plus.ui.screens.boutique.RepasInviteScreen
import school.greenwood.plus.ui.screens.communaute.CommunauteScreen
import school.greenwood.plus.ui.screens.devoirs.DevoirsScreen
import school.greenwood.plus.ui.screens.devoirs.DevoirDetailScreen
import school.greenwood.plus.ui.screens.discipline.DisciplineScreen
import school.greenwood.plus.ui.screens.demandes.DemandesScreen
import school.greenwood.plus.ui.screens.documents.DocumentsScreen
import school.greenwood.plus.ui.screens.documents.QuizScreen
import school.greenwood.plus.ui.screens.documents.DialogueQuitterQuiz
import school.greenwood.plus.ui.screens.messages.ConversationScreen
import school.greenwood.plus.ui.screens.messages.MessagesScreen
import school.greenwood.plus.ui.screens.messages.NouveauMessageScreen
import school.greenwood.plus.ui.screens.cours.CoursScreen
import school.greenwood.plus.ui.screens.parametres.ParametresScreen
import school.greenwood.plus.ui.screens.plus.PlusScreen
import school.greenwood.plus.ui.screens.registre.PostDetailScreen
import school.greenwood.plus.ui.screens.registre.RegistreScreen
import school.greenwood.plus.ui.theme.FonduCouleur
import school.greenwood.plus.ui.theme.GwsAccent
import school.greenwood.plus.ui.theme.LocalGwsAccent
import school.greenwood.plus.ui.theme.RegistreTheme

/*
 * Navigation racine. Trois états pilotés par la session (pas un NavController
 * racine) : onboarding → connexion → registre. Quand le serveur tue la session
 * (« disconnect »), l'état retombe sur la connexion, où que l'on soit.
 *
 * Onglets (docs/product/DESIGN.md §3) : chaque onglet garde sa pile via
 * saveState/restoreState, retour depuis un onglet racine → Registre,
 * retour depuis le Registre → quitter l'app.
 */

val LocalAppContainer = compositionLocalOf<AppContainer> {
    error("AppContainer absent")
}

data class Onglet(
    val route: String,
    val label: String,
    val icone: ImageVector,
)

val Onglets = listOf(
    Onglet("registre", "Actualité", Icons.Rounded.Home),
    Onglet("cours", "Cours", Icons.Rounded.CalendarMonth),
    Onglet("devoirs", "Devoirs", Icons.AutoMirrored.Rounded.MenuBook),
    Onglet("documents", "Documents", Icons.Rounded.Folder),
    Onglet("messages", "Messages", Icons.Rounded.QuestionAnswer),
    Onglet("plus", "Plus", Icons.Rounded.MoreHoriz),
)

/**
 * Mode élève : sept onglets. L'aperçu garde la route « registre » (accueil du
 * jour), les devoirs fusionnent école + communauté, les documents reprennent
 * la vue parent (Bibliothèque rangée par matière et ressources/quiz).
 */
val OngletsÉlève = listOf(
    Onglet("registre", "Aperçu", Icons.Rounded.Home),
    Onglet("devoirs", "Devoirs", Icons.AutoMirrored.Rounded.MenuBook),
    Onglet("documents", "Documents", Icons.Rounded.Folder),
    Onglet("examens", "Examens", Icons.Rounded.School),
    Onglet("notes", "Notes", Icons.Rounded.Grade),
    Onglet("actualites", "Actualités", Icons.Rounded.Newspaper),
    Onglet("evenements", "Événements", Icons.Rounded.Event),
)

/** La barre du bas suit le mode : 6 onglets parent, 7 onglets élève. */
fun ongletsPour(mode: ModeCompte): List<Onglet> =
    if (mode == ModeCompte.Élève) OngletsÉlève else Onglets

/** Les routes racines d'onglet de chaque mode. */
private val RoutesOngletsParent: Set<String> = Onglets.map { it.route }.toSet()
private val RoutesOngletsÉlève: Set<String> = OngletsÉlève.map { it.route }.toSet()

/** Les routes racines valables dans le mode courant. */
internal fun routesOngletsPour(mode: ModeCompte): Set<String> =
    if (mode == ModeCompte.Élève) RoutesOngletsÉlève else RoutesOngletsParent

/**
 * Une route racine de l'autre mode referme la pile sur l'accueil au changement
 * de mode. En mode parent, « actualites » est un écran de détail ouvert depuis
 * Plus ou le Registre : elle n'est donc jamais interdite.
 */
internal fun estRouteOngletInterdite(route: String?, mode: ModeCompte): Boolean = when (mode) {
    ModeCompte.Parent ->
        route != null && route in RoutesOngletsÉlève && route !in RoutesOngletsParent && route != "actualites"
    ModeCompte.Élève ->
        route != null && route in RoutesOngletsParent && route !in RoutesOngletsÉlève
}

/** La route de départ de la coquille, utilisée comme repère de toutes les piles. */
private const val RouteDépart = "registre"

internal enum class ÉcranRacine { Chargement, ChoixMode, Onboarding, Connexion, Registre }

/**
 * Écran racine : un mode jamais choisi mène au choix parent/élève au premier
 * lancement seulement (onboarding pas encore vu). Un utilisateur existant
 * (onboarding déjà vu) ne voit jamais ce choix et garde le mode par défaut,
 * modifiable dans Paramètres ; une fois enregistré, l'écran ne revient plus
 * jamais, même après déconnexion ou changement de compte école.
 */
internal fun écranRacinePour(
    onboardingVu: Boolean?,
    modeChoisi: ModeCompte?,
    authentifié: Boolean,
): ÉcranRacine = when {
    onboardingVu == null -> ÉcranRacine.Chargement
    modeChoisi == null && !onboardingVu -> ÉcranRacine.ChoixMode
    authentifié -> ÉcranRacine.Registre
    !onboardingVu -> ÉcranRacine.Onboarding
    else -> ÉcranRacine.Connexion
}

@Composable
fun AppNav(container: AppContainer) {
    val session by container.session.state.collectAsStateWithLifecycle(initialValue = null)
    val onboardingVu by container.session.onboardingVu.collectAsStateWithLifecycle(initialValue = null)
    val modeChoisi by container.session.modeCompteChoisi.collectAsStateWithLifecycle(initialValue = null)

    val écran = écranRacinePour(
        onboardingVu = onboardingVu,
        modeChoisi = modeChoisi,
        authentifié = session?.isAuthentifie == true,
    )

    val portée = rememberCoroutineScope()
    Crossfade(targetState = écran, animationSpec = tween(250), label = "racine") { é ->
        when (é) {
            ÉcranRacine.Chargement -> Box(Modifier.fillMaxSize().background(RegistreTheme.colors.paper))
            ÉcranRacine.ChoixMode -> GlassScene {
                ChoixModeScreen(
                    onChoisir = { mode -> portée.launch { container.session.définirModeCompte(mode) } },
                )
            }
            ÉcranRacine.Onboarding -> GlassScene {
                OnboardingScreen(
                    onFini = { portée.launch { container.session.marquerOnboardingVu() } },
                )
            }
            ÉcranRacine.Connexion -> GlassScene {
                LoginScreen(
                    onConnecté = { /* l'état de session bascule vers le registre */ },
                    container = container,
                )
            }
            ÉcranRacine.Registre -> Shell(container = container)
        }
    }
}

/**
 * L'accent de l'endroit où l'on se trouve : une seule table fait correspondre
 * route et famille de couleur. Les onglets ont leur famille ; les écrans de
 * détail héritent de celle de leur onglet (post → actualités, quiz →
 * documents, conversation / nouveau-message / demandes → messages).
 */
private fun accentDe(route: String?, couleurs: school.greenwood.plus.ui.theme.GwsColors): GwsAccent =
    when (route) {
        "registre" -> couleurs.accents.getValue("registre")
        "actualites", "post" -> couleurs.accents.getValue("actualites")
        "cours" -> couleurs.accents.getValue("cours")
        "devoirs" -> couleurs.accents.getValue("devoirs")
        "examens" -> couleurs.accents.getValue("examens")
        "notes", "notes-parent" -> couleurs.accents.getValue("notes")
        "evenements" -> couleurs.accents.getValue("evenements")
        "documents" -> couleurs.accents.getValue("documents")
        "messages", "demandes" -> couleurs.accents.getValue("messages")
        "communaute" -> couleurs.accents.getValue("devoirs")
        "parametres" -> couleurs.accents.getValue("registre")
        "plus", "boutique", "boutique-historique", "repas-invite", "discipline" -> couleurs.accents.getValue("plus")
        else -> when {
            route?.startsWith("post/") == true -> couleurs.accents.getValue("actualites")
            route?.startsWith("quiz/") == true -> couleurs.accents.getValue("documents")
            route?.startsWith("conversation/") == true -> couleurs.accents.getValue("messages")
            route == "nouveau-message" -> couleurs.accents.getValue("messages")
            route == "demandes" -> couleurs.accents.getValue("messages")
            route?.startsWith("boutique/") == true -> couleurs.accents.getValue("plus")
            else -> couleurs.accents.getValue("registre")
        }
    }

/**
 * L'onglet actif se lit sur la pile de navigation, pas sur la route exacte
 * (issue #34) : le dernier écran racine d'onglet présent dans la pile est
 * l'onglet qui « possède » la sous-page affichée au-dessus. Un post ouvert
 * depuis le Registre garde le Registre actif ; ouvert depuis Actualités,
 * Actualités — le retour dépile et l'onglet se recalcule tout seul.
 */
internal fun ongletActifDe(
    routesPile: List<String?>,
    mode: ModeCompte,
): String? {
    val racines = routesOngletsPour(mode)
    return routesPile.filterNotNull().lastOrNull { it in racines }
}

private val LocalTransitionOnglet = staticCompositionLocalOf<TransitionOnglet?> { null }

/** Durée du glissement horizontal d'un changement d'onglet. */
private const val DureeGlissementOngletMs = 300

/**
 * Sens du changement d'onglet : +1 quand l'onglet d'arrivée est à droite de
 * l'onglet de départ, -1 quand il est à gauche, 0 quand ce n'est pas un
 * changement d'onglet valide du mode courant.
 */
internal fun sensChangementOnglet(
    mode: ModeCompte,
    depart: String?,
    arrivee: String?,
): Int {
    if (depart == null || arrivee == null) return 0
    val onglets = ongletsPour(mode).map { it.route }
    val departIndex = onglets.indexOf(depart)
    val arriveeIndex = onglets.indexOf(arrivee)
    return when {
        departIndex < 0 || arriveeIndex < 0 || departIndex == arriveeIndex -> 0
        arriveeIndex > departIndex -> 1
        else -> -1
    }
}

/**
 * Retient la direction d'un changement d'onglet demandé par l'utilisateur.
 * Le NavHost la lit au début de la transition, même quand l'écran quitté est
 * une sous-page (conversation, post, etc.) dont la route n'est pas un onglet.
 */
@Stable
internal class TransitionOnglet {
    var cible by mutableStateOf<String?>(null)
        private set
    var sens by mutableIntStateOf(0)
        private set

    val actif: Boolean
        get() = sens != 0 && cible != null

    fun préparer(depart: String?, arrivee: String, mode: ModeCompte) {
        val direction = sensChangementOnglet(mode, depart, arrivee)
        sens = direction
        cible = if (direction != 0) arrivee else null
    }

    fun terminer() {
        sens = 0
        cible = null
    }

    fun directionPour(mode: ModeCompte, depart: String?, arrivee: String?): Int {
        if (arrivee == null) return 0
        val direct = sensChangementOnglet(mode, depart, arrivee)
        if (direct != 0) return direct
        val racines = routesOngletsPour(mode)
        return if (depart !in racines && arrivee == cible) sens else 0
    }
}

/** La coquille : barre basse 6 onglets à accents + piles d'onglets. */
@Composable
fun Shell(container: AppContainer) {
    val navController = rememberNavController()
    val destinationCourante by navController.currentBackStackEntryAsState()
    val routeCourante = destinationCourante?.destination?.route

    // L'onglet actif suit la pile : une sous-page (post, quiz, conversation…)
    // laisse son onglet parent actif dans la barre basse (issue #34). La règle
    // suit le mode : en parent, « actualites » est un détail, pas un onglet.
    val stack by navController.currentBackStack.collectAsStateWithLifecycle(initialValue = emptyList())
    val modeCompte by container.session.modeCompte.collectAsStateWithLifecycle(initialValue = ModeCompte.Parent)
    val ongletsActifs = ongletsPour(modeCompte)
    val ongletActif = ongletActifDe(stack.map { it.destination?.route }, modeCompte) ?: RouteDépart
    val transitionOnglet = remember { TransitionOnglet() }
    val naviguerOnglet: (String) -> Unit = { route ->
        transitionOnglet.préparer(ongletActif, route, modeCompte)
        navController.allerÀLOnglet(route)
    }

    // La direction ne vaut que pour la transition en cours. On l'efface après
    // la durée du glissement pour que le retour suivant retrouve ses coins
    // arrondis (issue #124).
    LaunchedEffect(transitionOnglet.cible) {
        val cible = transitionOnglet.cible ?: return@LaunchedEffect
        delay(DureeGlissementOngletMs.toLong() + 60L)
        if (transitionOnglet.cible == cible) transitionOnglet.terminer()
    }

    // Mode parent (6 onglets) ou élève (7 onglets) — la barre et les gardes
    // suivent ce choix, réglable dans Paramètres. Un onglet de l'autre mode
    // encore ouvert est refermé sur l'accueil — jamais de racine interdite.
    LaunchedEffect(modeCompte, routeCourante) {
        if (estRouteOngletInterdite(routeCourante, modeCompte)) {
            naviguerOnglet(RouteDépart)
        }
    }

    // Un quiz en cours protège sa sortie (issue #17) : changer d'onglet pendant
    // la partie demande confirmation — l'onglet demandé est mis en attente le
    // temps du dialogue, abandon confirmé → le quiz est dépilé sans sauvegarde
    // (le ViewModel meurt, son signal retombe) puis l'onglet est suivi.
    val quizEnJeu by container.quizEnJeu.collectAsStateWithLifecycle()
    var ongletEnAttente by remember { mutableStateOf<String?>(null) }

    // L'accent de la coquille suit l'écran courant, en fondu. Les destinations
    // fournissent leur propre accent, y compris pendant un aperçu prédictif.
    val couleurs = RegistreTheme.colors
    val cible = accentDe(routeCourante, couleurs)
    val accentAnimé = GwsAccent(
        teinte = animateColorAsState(cible.teinte, animationSpec = FonduCouleur, label = "accentTeinte").value,
        conteneur = animateColorAsState(cible.conteneur, animationSpec = FonduCouleur, label = "accentConteneur").value,
        surConteneur = animateColorAsState(cible.surConteneur, animationSpec = FonduCouleur, label = "accentSurConteneur").value,
    )

    // Session expirée en plein usage : l'état racine renvoie à la connexion ;
    // ici on dépille pour ne rien laisser sous un onglet fantôme.
    LaunchedEffect(Unit) {
        container.session.events.collect {
            navController.popBackStack(
                navController.graph.findStartDestination().id,
                inclusive = false,
            )
        }
    }

    val screenBackdrop = rememberLayerBackdrop()
    CompositionLocalProvider(
        LocalGwsAccent provides accentAnimé,
        LocalScreenBackdrop provides screenBackdrop,
        LocalTransitionOnglet provides transitionOnglet,
    ) {
        DispositionAdaptative { largeur ->
        val rail = largeur >= 840.dp
        val choisirOnglet: (String) -> Unit = { route ->
            if (quizEnJeu) ongletEnAttente = route
            else naviguerOnglet(route)
        }
        ShellGlassScene(Modifier.fillMaxSize(), backdrop = screenBackdrop) {
        Scaffold(
            containerColor = androidx.compose.ui.graphics.Color.Transparent,
            bottomBar = {
                if (!rail) BarreOnglets(
                    onglets = ongletsActifs,
                    routeSélectionnée = ongletActif,
                    accents = couleurs.accents,
                    onOnglet = choisirOnglet,
                )
            },
        ) { padding ->
        Row(Modifier.fillMaxSize()) {
        if (rail) RailOnglets(Onglets, ongletActif, couleurs.accents, choisirOnglet)
        NavHost(
            navController = navController,
            startDestination = RouteDépart,
            modifier = Modifier
                .weight(1f).fillMaxSize()
                .backdropSiActif(screenBackdrop)
                .background(RegistreTheme.colors.paper),
            enterTransition = {
                val sens = transitionOnglet.directionPour(
                    modeCompte,
                    initialState.destination.route,
                    targetState.destination.route,
                )
                if (sens != 0) {
                    slideInHorizontally(
                        animationSpec = tween(DureeGlissementOngletMs, easing = FastOutSlowInEasing),
                    ) { largeur -> if (sens > 0) largeur else -largeur }
                } else {
                    fadeIn(tween(180)) + slideInVertically(tween(220)) { it / 24 }
                }
            },
            exitTransition = {
                val sens = transitionOnglet.directionPour(
                    modeCompte,
                    initialState.destination.route,
                    targetState.destination.route,
                )
                if (sens != 0) {
                    slideOutHorizontally(
                        animationSpec = tween(DureeGlissementOngletMs, easing = FastOutSlowInEasing),
                    ) { largeur -> if (sens > 0) -largeur else largeur }
                } else {
                    fadeOut(tween(140))
                }
            },
            popEnterTransition = { fadeIn(tween(180)) },
            popExitTransition = { fadeOut(tween(240)) + scaleOut(tween(240), targetScale = 0.92f) },
            // Predictive gestures have separate defaults; popExitTransition alone
            // only customizes non-predictive back. Keep the revealed page opaque.
            predictivePopEnterTransition = { EnterTransition.None },
            predictivePopExitTransition = {
                fadeOut(tween(240, easing = LinearEasing)) +
                    scaleOut(tween(240, easing = LinearEasing), targetScale = 0.92f)
            },
        ) {
            écran("registre") {
                if (modeCompte == ModeCompte.Élève) {
                    ApercuÉtudiantScreen(
                        container = container,
                        padding = padding,
                        ouvrirParametres = { navController.allerDétail("parametres") },
                        ouvrirDevoirs = { naviguerOnglet("devoirs") },
                        ouvrirExamens = { naviguerOnglet("examens") },
                        ouvrirNotes = { naviguerOnglet("notes") },
                    )
                } else RegistreScreen(
                    container = container,
                    padding = padding,
                    modeÉlève = modeCompte == ModeCompte.Élève,
                    ouvrirDemandes = { navController.allerDétail("demandes") },
                    ouvrirParamètres = { navController.allerDétail("parametres") },
                    ouvrirRepas = { navController.allerDétail("repas-invite") },
                    ouvrirPost = { id -> navController.allerDétail("post/$id") },
                    ouvrirEmploi = { naviguerOnglet("cours") },
                    // « Notes » ouvre l'écran des notes en détail : le parent
                    // y accède depuis l'accueil sans onglet dédié, et le retour
                    // Android revient sur le Registre.
                    ouvrirNotes = { navController.allerDétail("notes-parent") },
                    ouvrirDevoirs = { naviguerOnglet("devoirs") },
                    // « Voir tout » ouvre le flux des actualités en détail :
                    // retour Android = de retour sur le Registre (pile inchangée).
                    ouvrirActualités = { navController.allerDétail("actualites") },
                    ouvrirDevoir = { id -> navController.allerDétail("devoir/$id") },
                    ouvrirConversation = { id -> navController.allerDétail("conversation/$id") },
                )
            }
            écran("actualites") {
                if (modeCompte == ModeCompte.Élève) {
                    ActualitesÉtudiantScreen(container = container, padding = padding, ouvrirParametres = { navController.allerDétail("parametres") })
                } else ActualitesScreen(
                    container = container,
                    padding = padding,
                    ouvrirPost = { id -> navController.allerDétail("post/$id") },
                )
            }
            écran("examens") { ExamensÉtudiantScreen(container = container, padding = padding, ouvrirParametres = { navController.allerDétail("parametres") }) }
            écran("notes") { NotesÉtudiantScreen(container = container, padding = padding, ouvrirParametres = { navController.allerDétail("parametres") }) }
            écran("notes-parent") { NotesÉtudiantScreen(container = container, padding = padding, ouvrirParametres = { navController.allerDétail("parametres") }) }
            écran("evenements") { EvenementsÉtudiantScreen(container = container, padding = padding, ouvrirParametres = { navController.allerDétail("parametres") }) }
            écran("plus") {
                PlusScreen(
                    padding = padding,
                    ouvrirActualités = { navController.allerDétail("actualites") },
                    ouvrirBoutique = { navController.allerDétail("boutique") },
                    ouvrirCommunauté = { navController.allerDétail("communaute") },
                    ouvrirDiscipline = { navController.allerDétail("discipline") },
                )
            }
            écran("boutique") {
                BoutiqueScreen(
                    container = container,
                    padding = padding,
                    ouvrirProduit = { id -> navController.allerDétail("boutique/$id") },
                    ouvrirHistorique = { navController.allerDétail("boutique-historique") },
                )
            }
            écran(
                route = "boutique/{produitId}?commande={commandeId}",
                arguments = listOf(
                    navArgument("produitId") { type = NavType.StringType },
                    navArgument("commandeId") {
                        type = NavType.StringType
                        nullable = true
                        defaultValue = null
                    },
                ),
            ) { entrée ->
                BoutiqueItemScreen(
                    container = container,
                    padding = padding,
                    produitId = entrée.arguments?.getString("produitId") ?: "",
                    commandeId = entrée.arguments?.getString("commandeId"),
                    retour = { navController.popBackStack() },
                )
            }
            écran("boutique-historique") {
                BoutiqueHistoriqueScreen(
                    container = container,
                    padding = padding,
                    ouvrirModifier = { produitId, commandeId ->
                        navController.allerDétail("boutique/$produitId?commande=$commandeId")
                    },
                    retour = { navController.popBackStack() },
                )
            }
            écran("repas-invite") {
                RepasInviteScreen(
                    container = container,
                    padding = padding,
                    retour = { navController.popBackStack() },
                )
            }
            écran("cours") {
                CoursScreen(
                    container = container,
                    padding = padding,
                    onOuvrirRessources = { naviguerOnglet("documents") },
                )
            }
            écran("devoirs") {
                if (modeCompte == ModeCompte.Élève) {
                    DevoirsÉtudiantScreen(
                        container = container,
                        padding = padding,
                        ouvrirParametres = { navController.allerDétail("parametres") },
                        onProposerDevoirManquant = { navController.allerDétail("communaute/proposer-devoir") },
                    )
                } else DevoirsScreen(
                    container = container,
                    padding = padding,
                    onOuvrirDevoir = { id -> navController.navigate("devoir/$id") },
                    afficherProposerDevoirManquant = proposerDevoirManquantVisible(modeCompte),
                    onProposerDevoirManquant = {
                        navController.allerDétail("communaute/proposer-devoir?demande=${java.util.UUID.randomUUID()}")
                    },
                )
            }
            écran("devoir/{devoirId}") { entrée ->
                DevoirDetailScreen(
                    container = container,
                    padding = padding,
                    devoirId = entrée.arguments?.getString("devoirId") ?: "",
                    retour = { navController.popBackStack() },
                )
            }
            écran("documents") {
                DocumentsScreen(
                    container = container,
                    padding = padding,
                    onOuvrirQuiz = { id -> navController.allerDétail("quiz/$id") },
                )
            }
            écran("quiz/{quizId}") { entrée ->
                QuizScreen(
                    container = container,
                    padding = padding,
                    quizId = entrée.arguments?.getString("quizId") ?: "",
                    retour = { navController.popBackStack() },
                )
            }
            écran("messages") {
                DispositionAdaptative { largeurMessages ->
                val deuxPanneaux = largeurMessages >= 760.dp
                Row(Modifier.fillMaxSize()) {
                Box(if (deuxPanneaux) Modifier.width(320.dp) else Modifier.weight(1f)) {
                MessagesScreen(
                    container = container,
                    padding = padding,
                    onOuvrirConversation = { id -> navController.allerDétail("conversation/$id") },
                    onNouveauMessage = { navController.allerDétail("nouveau-message") },
                )
                }
                if (deuxPanneaux) Box(Modifier.weight(1f).fillMaxSize(), contentAlignment = Alignment.Center) {
                    EmptyState(
                        titre = "Vos échanges avec l'école",
                        message = "Choisissez une conversation pour la lire ici.",
                    )
                }
                }
                }
            }
            écran("conversation/{conversationId}") { entrée ->
                val id = entrée.arguments?.getString("conversationId") ?: ""
                DispositionAdaptative { largeurConversation ->
                val deuxPanneaux = largeurConversation >= 760.dp
                Row(Modifier.fillMaxSize()) {
                if (deuxPanneaux) Box(Modifier.width(320.dp)) {
                    MessagesScreen(
                        container = container,
                        padding = padding,
                        onOuvrirConversation = { autreId ->
                            if (autreId != id) navController.navigate("conversation/$autreId") {
                                popUpTo(entrée.destination.id) { inclusive = true }
                                launchSingleTop = true
                            }
                        },
                        onNouveauMessage = { navController.allerDétail("nouveau-message") },
                        conversationSélectionnée = id,
                    )
                }
                Box(Modifier.weight(1f)) {
                ConversationScreen(
                    container = container,
                    padding = padding,
                    conversationId = id,
                    retour = { navController.popBackStack() },
                )
                }
                }
                }
            }
            écran("nouveau-message") {
                NouveauMessageScreen(
                    container = container,
                    padding = padding,
                    retour = { navController.popBackStack() },
                    onEnvoyé = { navController.popBackStack() },
                )
            }
            écran("demandes") {
                DemandesScreen(
                    container = container,
                    padding = padding,
                    retour = { navController.popBackStack() },
                )
            }
            écran("discipline") {
                DisciplineScreen(
                    container = container,
                    padding = padding,
                    retour = { navController.popBackStack() },
                )
            }
            écran("communaute") {
                CommunauteScreen(
                    container = container,
                    padding = padding,
                    retour = { navController.popBackStack() },
                )
            }
            écran(
                route = "communaute/proposer-devoir?demande={demande}",
                arguments = listOf(
                    navArgument("demande") {
                        type = NavType.StringType
                        nullable = true
                        defaultValue = null
                    },
                ),
            ) { entrée ->
                CommunauteScreen(
                    container = container,
                    padding = padding,
                    retour = { navController.popBackStack() },
                    demandeCréationDevoir = entrée.arguments?.getString("demande"),
                )
            }
            écran("post/{postId}") { entrée ->
                PostDetailScreen(
                    container = container,
                    padding = padding,
                    postId = entrée.arguments?.getString("postId") ?: "",
                    retour = { navController.popBackStack() },
                )
            }
            écran("parametres") {
                ParametresScreen(
                    container = container,
                    padding = padding,
                    retour = { navController.popBackStack() },
                )
            }
        }
        }
        }

        // Sortie d'un quiz en jeu confirmée : on dépille le quiz sans
        // sauvegarde puis l'onglet demandé est suivi (le modèle de piles
        // d'onglets est inchangé — allerÀLOnglet reste le seul chemin).
        ongletEnAttente?.let { cible ->
            DialogueQuitterQuiz(
                onContinuer = { ongletEnAttente = null },
                onQuitter = {
                    ongletEnAttente = null
                    navController.popBackStack("quiz/{quizId}", inclusive = true, saveState = false)
                    naviguerOnglet(cible)
                },
            )
        }
        }
    }
    }
}

/** A paper surface driven by NavHost's seekable transition, including cancellation. */
private fun NavGraphBuilder.écran(
    route: String,
    arguments: List<NamedNavArgument> = emptyList(),
    content: @Composable AnimatedContentScope.(NavBackStackEntry) -> Unit,
) {
    composable(route = route, arguments = arguments) { entrée ->
        val glissementOnglet = LocalTransitionOnglet.current?.actif == true
        val arrondi by transition.animateFloat(
            transitionSpec = { tween(240, easing = LinearEasing) },
            label = "coinsRetour",
        ) { état -> if (état == EnterExitState.PostExit && !glissementOnglet) 28f else 0f }
        // Both entries can be visible during predictive back. The preview must
        // use its own route, not Shell's still-current outgoing destination.
        CompositionLocalProvider(
            LocalGwsAccent provides accentDe(entrée.destination.route, RegistreTheme.colors),
        ) {
            GlassScene(
                Modifier.fillMaxSize()
                    .graphicsLayer {
                        shape = RoundedCornerShape(arrondi.dp)
                        clip = true
                    }
                    .background(RegistreTheme.colors.paper),
            ) {
                val lecture = route.startsWith("post/") || route.startsWith("devoir/") ||
                    route.startsWith("quiz/") || route == "nouveau-message" || route == "parametres"
                Box(if (lecture) Modifier.widthIn(max = 840.dp).fillMaxSize() else Modifier.fillMaxSize()) {
                    content(entrée)
                }
            }
        }
    }
}

/**
 * Le geste d'onglet du docs/product/DESIGN.md §3 : on ne dépille rien, chaque onglet
 * garde sa pile (saveState/restoreState), jamais de racine poussée sur une
 * pile de détail.
 */
private fun NavHostController.allerÀLOnglet(route: String) {
    navigate(route) {
        popUpTo(graph.findStartDestination().id) { saveState = true }
        launchSingleTop = true
        restoreState = true
    }
}

private fun NavHostController.allerDétail(route: String) {
    navigate(route) { launchSingleTop = true }
}
