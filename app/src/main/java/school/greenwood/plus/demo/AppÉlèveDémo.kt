package school.greenwood.plus.demo

import androidx.activity.compose.BackHandler
<<<<<<< HEAD
=======
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.AnimatedVisibilityScope
import androidx.compose.animation.ExperimentalSharedTransitionApi
import androidx.compose.animation.SharedTransitionLayout
import androidx.compose.animation.SharedTransitionScope
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
>>>>>>> origin/main
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Grade
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.School
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
<<<<<<< HEAD
=======
import androidx.compose.runtime.CompositionLocalProvider
>>>>>>> origin/main
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
<<<<<<< HEAD
=======
import androidx.compose.runtime.staticCompositionLocalOf
>>>>>>> origin/main
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
<<<<<<< HEAD
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import school.greenwood.plus.ui.Onglet
import school.greenwood.plus.ui.components.BarreOnglets
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.GwsAccent
=======
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.kyant.backdrop.backdrops.rememberLayerBackdrop
import school.greenwood.plus.ui.Onglet
import school.greenwood.plus.ui.components.BarreOnglets
import school.greenwood.plus.ui.components.GlassScene
import school.greenwood.plus.ui.components.GlassSurface
import school.greenwood.plus.ui.components.LocalScreenBackdrop
import school.greenwood.plus.ui.components.backdropSiActif
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.GwsAccent
import school.greenwood.plus.ui.theme.PageShape
>>>>>>> origin/main
import school.greenwood.plus.ui.theme.RegistreTheme

/*
 * GWS+ Élève — démonstration hors ligne.
 *
 * Une application séparée (identifiant school.greenwood.plus.eleve) qui ne
 * montre que ce qui concerne l'élève : ses devoirs, ses examens, ses notes,
 * le calendrier de l'école et son emploi du temps. Aucune actualité, aucun
 * message, aucune demande administrative, aucune boutique — la surface est
 * volontairement réduite.
 *
 * Les cinq onglets sont un état local : pas de NavController, pas de pile
 * de navigation, donc rien à restaurer et aucun retour surprenant.
 */

internal val OngletsDémo = listOf(
    Onglet("devoirs", "Devoirs", Icons.AutoMirrored.Rounded.MenuBook),
    Onglet("examens", "Examens", Icons.Rounded.School),
    Onglet("notes", "Notes", Icons.Rounded.Grade),
    Onglet("calendrier", "Calendrier", Icons.Rounded.CalendarMonth),
    Onglet("cours", "Cours", Icons.Rounded.Schedule),
)

/** Accents de la démonstration : les cinq onglets et la famille d'origine. */
@Composable
internal fun accentsDémo(): Map<String, GwsAccent> {
    val accents = RegistreTheme.colors.accents
    return remember(accents) {
        accents + mapOf(
            "examens" to accents.getValue("actualites"),
            "notes" to accents.getValue("registre"),
            "calendrier" to accents.getValue("messages"),
        )
    }
}

<<<<<<< HEAD
=======
@OptIn(ExperimentalSharedTransitionApi::class)
private val LocalPartageDémo = staticCompositionLocalOf<SharedTransitionScope?> { null }

@OptIn(ExperimentalSharedTransitionApi::class)
private val LocalPortéeDémo = staticCompositionLocalOf<AnimatedVisibilityScope?> { null }

/**
 * Le morphing d'un devoir : la carte de la liste et l'en-tête du détail
 * portent la même clé, donc la première devient la seconde — sans glissement.
 */
@OptIn(ExperimentalSharedTransitionApi::class)
@Composable
internal fun Modifier.morphDevoir(id: String): Modifier {
    val partage = LocalPartageDémo.current ?: return this
    val portée = LocalPortéeDémo.current ?: return this
    return with(partage) {
        this@morphDevoir.sharedBounds(
            sharedContentState = rememberSharedContentState(key = "devoir-$id"),
            animatedVisibilityScope = portée,
        )
    }
}

@OptIn(ExperimentalSharedTransitionApi::class)
>>>>>>> origin/main
@Composable
fun AppÉlèveDémo() {
    val données = remember { DonneesDémo() }
    val accents = accentsDémo()
    var onglet by rememberSaveable { mutableStateOf("devoirs") }
    val pile = remember { mutableStateListOf<ÉcranDémo>() }
    val écran = pile.lastOrNull()

    // Marques « fait » locales : elles survivent à l'ouverture d'un détail.
    val faitsParDéfaut = remember(données) { données.devoirs.filter { it.fait }.map { it.id }.toSet() }
    val faitsLocaux = remember { mutableStateMapOf<String, Boolean>() }
    fun estFait(id: String): Boolean = faitsLocaux[id] ?: (id in faitsParDéfaut)

    val lirePièce: (PièceJointeDémo, String) -> Unit = { pièce, matière ->
        pile.add(
            ÉcranDémo.Lecture(
                titre = pièce.nom,
                sousTitre = "Pièce jointe · $matière",
                page = pièce.page,
            ),
        )
    }
    val lireCopie: (CopieDémo) -> Unit = { copie ->
        pile.add(
            ÉcranDémo.Lecture(
                titre = copie.titre,
                sousTitre = "Copie corrigée · ${copie.matière}",
                page = copie.page,
                note = copie.note,
                barème = copie.barème,
                appréciation = copie.appréciation,
            ),
        )
    }

    // Le retour ferme d'abord un détail, puis ramène à Devoirs ; depuis
    // Devoirs, il quitte l'application.
    BackHandler(enabled = pile.isNotEmpty()) { pile.removeAt(pile.lastIndex) }
    BackHandler(enabled = pile.isEmpty() && onglet != "devoirs") { onglet = "devoirs" }

<<<<<<< HEAD
    Scaffold(
        containerColor = RegistreTheme.colors.paper,
        bottomBar = {
            if (écran !is ÉcranDémo.Lecture) {
                BarreOnglets(
                    onglets = OngletsDémo,
                    routeSélectionnée = onglet,
                    accents = accents,
                    onOnglet = { route ->
                        // Changer d'onglet referme un détail ou une lecture.
=======
    // Le verre de la barre basse et des barres flottantes échantillonne
    // l'écran enregistré ici : rien ne peut se dessiner sur lui-même.
    val screenBackdrop = rememberLayerBackdrop()

    CompositionLocalProvider(LocalScreenBackdrop provides screenBackdrop) {
        GlassScene(Modifier.fillMaxSize()) {
            SharedTransitionLayout(Modifier.fillMaxSize()) {
            val partage = this
            Box(Modifier.fillMaxSize()) {
            Scaffold(
                containerColor = Color.Transparent,
                bottomBar = {
                    if (écran !is ÉcranDémo.Lecture) {
                        BarreOnglets(
                            onglets = OngletsDémo,
                            routeSélectionnée = onglet,
                            accents = accents,
                            onOnglet = { route ->
                                // Changer d'onglet referme un détail ou une lecture.
                                pile.clear()
                                onglet = route
                            },
                        )
                    }
                },
            ) { padding ->
                AnimatedContent(
                    targetState = DestinationDémo(écran, onglet, pile.size),
                    transitionSpec = {
                        // Un devoir s'ouvre par un morphing partagé : la carte
                        // devient l'en-tête, sans glissement.
                        val morphDévoir = targetState.écran is ÉcranDémo.Devoir ||
                            initialState.écran is ÉcranDémo.Devoir
                        if (morphDévoir) {
                            fadeIn(tween(220)) togetherWith fadeOut(tween(200))
                        } else {
                            // Aller plus profond glisse depuis la droite ; revenir
                            // glisse depuis la gauche ; un changement d'onglet fond.
                            val sens = targetState.profondeur.compareTo(initialState.profondeur)
                            val entrée = when {
                                sens > 0 -> slideInHorizontally(tween(340)) { it / 4 } + fadeIn(tween(220))
                                sens < 0 -> slideInHorizontally(tween(340)) { -it / 4 } + fadeIn(tween(220))
                                else -> fadeIn(tween(220))
                            }
                            val sortie = when {
                                sens > 0 -> fadeOut(tween(150)) + slideOutHorizontally(tween(340)) { -it / 12 }
                                sens < 0 -> fadeOut(tween(150)) + slideOutHorizontally(tween(340)) { it / 12 }
                                else -> fadeOut(tween(140))
                            }
                            (entrée togetherWith sortie).using(SizeTransform(clip = false))
                        }
                    },
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(padding)
                        .statusBarsPadding()
                        .backdropSiActif(screenBackdrop),
                    label = "destination",
                ) { état ->
                    val portée = this
                    CompositionLocalProvider(
                        LocalPartageDémo provides partage,
                        LocalPortéeDémo provides portée,
                    ) {
                    Column(Modifier.fillMaxSize()) {
                        when (val cible = état.écran) {
                            is ÉcranDémo.Lecture -> ÉcranLecture(
                                écran = cible,
                                onRetour = { pile.removeAt(pile.lastIndex) },
                            )

                            is ÉcranDémo.Devoir -> {
                                BandeauDémo()
                                ÉcranDétailDevoir(
                                    données = données,
                                    devoirId = cible.id,
                                    accent = accents.getValue("devoirs"),
                                    fait = estFait(cible.id),
                                    onRetour = { pile.removeAt(pile.lastIndex) },
                                    onLirePièce = { pièce ->
                                        val devoir = données.devoirs.firstOrNull { it.id == cible.id }
                                        lirePièce(pièce, devoir?.matière ?: "Devoir")
                                    },
                                )
                            }

                            is ÉcranDémo.Examen -> {
                                BandeauDémo()
                                ÉcranDétailExamen(
                                    données = données,
                                    examenId = cible.id,
                                    accent = accents.getValue("examens"),
                                    onRetour = { pile.removeAt(pile.lastIndex) },
                                    onLireCopie = lireCopie,
                                )
                            }

                            null -> {
                                BandeauDémo()
                                Box(Modifier.fillMaxSize()) {
                                    when (état.onglet) {
                                        "devoirs" -> ÉcranDevoirsDémo(
                                            données = données,
                                            accent = accents.getValue("devoirs"),
                                            estFait = ::estFait,
                                            onBasculerFait = { id, fait -> faitsLocaux[id] = fait },
                                            onOuvrirDevoir = { id -> pile.add(ÉcranDémo.Devoir(id)) },
                                        )
                                        "examens" -> ÉcranExamensDémo(
                                            données = données,
                                            accent = accents.getValue("examens"),
                                            onOuvrirExamen = { id -> pile.add(ÉcranDémo.Examen(id)) },
                                        )
                                        "notes" -> ÉcranNotesDémo(
                                            données = données,
                                            accent = accents.getValue("notes"),
                                            onOuvrirCopie = { id -> données.copie(id)?.let(lireCopie) },
                                        )
                                        "calendrier" -> ÉcranCalendrierDémo(
                                            données = données,
                                            accents = accents,
                                            onOuvrirDevoir = { id -> pile.add(ÉcranDémo.Devoir(id)) },
                                            onOuvrirExamen = { id -> pile.add(ÉcranDémo.Examen(id)) },
                                        )
                                        "cours" -> ÉcranCoursDémo(données, accents.getValue("cours"))
                                    }
                                }
                            }
                        }
                    }
                    }
                }
            }
            if (écran == null) {
                MenuLiquideDémo(
                    données = données,
                    accents = accents,
                    onAllerÀLOnglet = { route ->
>>>>>>> origin/main
                        pile.clear()
                        onglet = route
                    },
                )
            }
<<<<<<< HEAD
        },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .statusBarsPadding(),
        ) {
            when (écran) {
                is ÉcranDémo.Lecture -> ÉcranLecture(
                    écran = écran,
                    onRetour = { pile.removeAt(pile.lastIndex) },
                )

                is ÉcranDémo.Devoir -> {
                    BandeauDémo()
                    ÉcranDétailDevoir(
                        données = données,
                        devoirId = écran.id,
                        accent = accents.getValue("devoirs"),
                        fait = estFait(écran.id),
                        onRetour = { pile.removeAt(pile.lastIndex) },
                        onLirePièce = { pièce ->
                            val devoir = données.devoirs.firstOrNull { it.id == écran.id }
                            lirePièce(pièce, devoir?.matière ?: "Devoir")
                        },
                    )
                }

                is ÉcranDémo.Examen -> {
                    BandeauDémo()
                    ÉcranDétailExamen(
                        données = données,
                        examenId = écran.id,
                        accent = accents.getValue("examens"),
                        onRetour = { pile.removeAt(pile.lastIndex) },
                        onLireCopie = lireCopie,
                    )
                }

                null -> {
                    BandeauDémo()
                    Box(Modifier.fillMaxSize()) {
                        when (onglet) {
                            "devoirs" -> ÉcranDevoirsDémo(
                                données = données,
                                accent = accents.getValue("devoirs"),
                                estFait = ::estFait,
                                onBasculerFait = { id, fait -> faitsLocaux[id] = fait },
                                onOuvrirDevoir = { id -> pile.add(ÉcranDémo.Devoir(id)) },
                            )
                            "examens" -> ÉcranExamensDémo(
                                données = données,
                                accent = accents.getValue("examens"),
                                onOuvrirExamen = { id -> pile.add(ÉcranDémo.Examen(id)) },
                            )
                            "notes" -> ÉcranNotesDémo(
                                données = données,
                                accent = accents.getValue("notes"),
                                onOuvrirCopie = { id -> données.copie(id)?.let(lireCopie) },
                            )
                            "calendrier" -> ÉcranCalendrierDémo(
                                données = données,
                                accents = accents,
                                onOuvrirDevoir = { id -> pile.add(ÉcranDémo.Devoir(id)) },
                                onOuvrirExamen = { id -> pile.add(ÉcranDémo.Examen(id)) },
                            )
                            "cours" -> ÉcranCoursDémo(données, accents.getValue("cours"))
                        }
                    }
                }
=======
            }
>>>>>>> origin/main
            }
        }
    }
}

<<<<<<< HEAD
=======
/** Ce que l'animation de navigation compare : l'écran, l'onglet et la profondeur. */
private data class DestinationDémo(
    val écran: ÉcranDémo?,
    val onglet: String,
    val profondeur: Int,
)

>>>>>>> origin/main
/** Le rappel permanent : l'application ne parle à aucun serveur. */
@Composable
private fun BandeauDémo() {
    val accent = accentsDémo().getValue("calendrier")
    Surface(
        modifier = Modifier.fillMaxWidth(),
        color = accent.conteneur,
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.Info,
                contentDescription = null,
                tint = accent.surConteneur,
                modifier = Modifier.size(16.dp),
            )
            Text(
                text = "Démonstration · données fictives · aucun serveur",
                style = MaterialTheme.typography.bodySmall,
                color = accent.surConteneur,
            )
        }
    }
}

/**
 * En-tête commun aux cinq écrans : le titre à l'encre, le trait de l'onglet
 * sous le titre, puis une ligne de contexte.
 */
@Composable
internal fun EnTêteDémo(titre: String, sousTitre: String, accent: GwsAccent) {
    Column(Modifier.fillMaxWidth().padding(top = 10.dp)) {
        Text(
            text = titre,
            style = MaterialTheme.typography.displayLarge,
            color = RegistreTheme.colors.ink,
        )
        Box(
            modifier = Modifier
                .padding(top = 6.dp)
                .size(width = 56.dp, height = 5.dp)
                .clip(AnnotationShape)
                .background(accent.conteneur),
        )
        Text(
            text = sousTitre,
            style = MaterialTheme.typography.bodySmall,
            color = RegistreTheme.colors.chalk,
            modifier = Modifier.padding(top = 6.dp),
        )
    }
}

/** Une puce de matière ou de catégorie, teintée par l'onglet. */
@Composable
internal fun PuceDémo(label: String, accent: GwsAccent, modifier: Modifier = Modifier) {
    Surface(
        modifier = modifier,
        shape = AnnotationShape,
        color = accent.conteneur,
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelMedium,
            color = accent.surConteneur,
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 3.dp),
        )
    }
}

<<<<<<< HEAD
/** Une surface de contenu blanche, rayon 24 dp, comme les cartes de l'app. */
@Composable
internal fun CarteDémo(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
=======
/** Une surface de contenu en verre, rayon 24 dp, comme les cartes de l'app. */
@Composable
internal fun CarteDémo(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    GlassSurface(
        modifier = modifier.fillMaxWidth().rimVerre(24.dp),
        shape = PageShape,
>>>>>>> origin/main
        color = RegistreTheme.colors.page,
    ) { content() }
}

<<<<<<< HEAD
=======
/**
 * Le liseré spéculaire du verre : lumière sur le bord haut-gauche, ombre sur
 * le bord bas-droit — la lecture d'Apple, sans shader supplémentaire.
 */
internal fun Modifier.rimVerre(rayon: androidx.compose.ui.unit.Dp, intensité: Float = 1f): Modifier =
    drawWithContent {
        drawContent()
        drawRoundRect(
            brush = Brush.linearGradient(
                colors = listOf(
                    Color.White.copy(alpha = 0.55f * intensité),
                    Color.White.copy(alpha = 0.05f * intensité),
                    Color.Black.copy(alpha = 0.16f * intensité),
                ),
            ),
            cornerRadius = androidx.compose.ui.geometry.CornerRadius(rayon.toPx()),
            style = androidx.compose.ui.graphics.drawscope.Stroke(width = 1.dp.toPx()),
        )
    }

>>>>>>> origin/main
/** Une ligne d'information compacte : glyphe discret + texte. */
@Composable
internal fun LigneInfo(texte: String, icône: androidx.compose.ui.graphics.vector.ImageVector) {
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
        Icon(
            imageVector = icône,
            contentDescription = null,
            tint = RegistreTheme.colors.chalk,
            modifier = Modifier.size(14.dp),
        )
        Text(
            text = texte,
            style = MaterialTheme.typography.bodySmall,
            color = RegistreTheme.colors.chalk,
        )
    }
}

/** Un dégradé horizontal très léger, pour les cartes de synthèse. */
@Composable
internal fun dégradéDoux(accent: GwsAccent): Brush = Brush.horizontalGradient(
    listOf(
        accent.conteneur,
        RegistreTheme.colors.page,
    ),
)

/** Chiffre en gras pour les moyennes et comptes. */
@Composable
internal fun ChiffreFort(texte: String, couleur: androidx.compose.ui.graphics.Color, taille: androidx.compose.ui.unit.TextUnit) {
    Text(
        text = texte,
        style = MaterialTheme.typography.displaySmall.copy(fontWeight = FontWeight.Bold),
        color = couleur,
        fontSize = taille,
    )
}
