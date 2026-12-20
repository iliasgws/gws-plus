package school.greenwood.plus.ui.screens.etudiant

import android.os.Build
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.ViewList
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import school.greenwood.plus.AppContainer
import school.greenwood.plus.logic.JourRévision
import school.greenwood.plus.model.ActualitéÉtudiante
import school.greenwood.plus.model.NoteÉtudiante
import school.greenwood.plus.model.SourceDonnée
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.ÉvénementÉtudiant
import school.greenwood.plus.logic.formatCoefficient
import school.greenwood.plus.ui.ÉtudiantViewModel
import school.greenwood.plus.ui.components.GlassSurface
import school.greenwood.plus.ui.components.GlassIconButton
import school.greenwood.plus.ui.components.GlassTextButton
import school.greenwood.plus.ui.components.LocalGlassScene
import school.greenwood.plus.ui.components.LocalScreenBackdrop
import school.greenwood.plus.ui.components.WithGlassScene
import school.greenwood.plus.ui.components.glassPolicy
import school.greenwood.plus.ui.components.Puce
import school.greenwood.plus.ui.screens.devoirs.joursDuMois
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.ControlShape
import school.greenwood.plus.ui.theme.PiluleShape
import school.greenwood.plus.ui.theme.RegistreTheme
<<<<<<< HEAD
import school.greenwood.plus.util.frenchLongDay
=======
import school.greenwood.plus.logic.motifJourOff
>>>>>>> origin/main
import school.greenwood.plus.util.frenchShort
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale

/* Composants partagés des six onglets de l'espace élève. Le verre suit le
 * langage liquid glass de la branche (GlassSurface pour les surfaces, accent
 * par onglet) ; rien ici n'est spécifique à un onglet. */

enum class VueÉtudiant(val libellé: String) { Liste("Liste"), Calendrier("Calendrier") }

/** Une seule instance de VM pour tous les onglets élève (portée activité). */
@Composable
fun vmÉtudiant(container: AppContainer): ÉtudiantViewModel {
    val activité = LocalContext.current as? androidx.activity.ComponentActivity
    return if (activité != null) {
        viewModel(viewModelStoreOwner = activité) { ÉtudiantViewModel(container) }
    } else {
        viewModel { ÉtudiantViewModel(container) }
    }
}

/**
 * Bascule Liste / Calendrier : contrôle segmenté en verre liquide. Le fond
 * est un vrai [GlassSurface] (réfraction + flou + teinte) et la capsule de
 * sélection glisse d'un côté à l'autre avec un ressort. NOTE : ne pas
 * réutiliser [LiquidBottomTabs] ici — deux instances de la barre d'onglets
 * dans la même scène de verre (la bascule + la barre du bas) provoquent un
 * débordement de pile du RenderThread Android (crash natif SIGSEGV).
 */
@Composable
fun BasculeVue(
    vue: VueÉtudiant,
    onChange: (VueÉtudiant) -> Unit,
    modifier: Modifier = Modifier,
) {
    val options = VueÉtudiant.entries
    val index = options.indexOf(vue).coerceAtLeast(0)
    GlassSurface(modifier = modifier.fillMaxWidth(), shape = PiluleShape) {
        BoxWithConstraints(modifier = Modifier.fillMaxWidth().padding(4.dp)) {
            val demi = maxWidth / 2
            val décalage by animateDpAsState(
                targetValue = demi * index,
                animationSpec = spring(dampingRatio = 0.78f, stiffness = Spring.StiffnessMediumLow),
                label = "curseurVue",
            )
            Box(
                modifier = Modifier
                    .offset(x = décalage)
                    .width(demi)
                    .height(40.dp)
                    .clip(PiluleShape)
                    .background(RegistreTheme.accent.conteneur),
            )
            Row(modifier = Modifier.fillMaxWidth()) {
                options.forEachIndexed { i, option ->
                    val actif = i == index
                    val teinte by animateColorAsState(
                        targetValue = if (actif) RegistreTheme.accent.teinte else RegistreTheme.colors.chalk,
                        label = "teinteVue",
                    )
                    Row(
                        modifier = Modifier
                            .weight(1f)
                            .height(40.dp)
                            .clip(PiluleShape)
                            .clickable(role = Role.Tab) { onChange(option) },
                        horizontalArrangement = Arrangement.Center,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Icon(
                            imageVector = if (option == VueÉtudiant.Liste) Icons.Rounded.ViewList else Icons.Rounded.CalendarMonth,
                            contentDescription = null,
                            tint = teinte,
                            modifier = Modifier.size(18.dp),
                        )
                        Spacer(Modifier.size(6.dp))
                        Text(
                            text = option.libellé,
                            style = MaterialTheme.typography.labelLarge,
                            color = teinte,
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun EnTêteÉtudiant(
    titre: String,
    sousTitre: String,
    vue: VueÉtudiant,
    onVue: ((VueÉtudiant) -> Unit)?,
    ouvrirParametres: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = titre,
                style = MaterialTheme.typography.displayLarge,
                color = RegistreTheme.colors.ink,
                modifier = Modifier.weight(1f),
            )
            // Accès permanent aux Paramètres depuis chaque onglet élève
            // (type de compte, serveur communautaire, déconnexion…).
            GlassIconButton(onClick = ouvrirParametres) {
                Icon(
                    imageVector = Icons.Rounded.Settings,
                    contentDescription = "Paramètres",
                    tint = RegistreTheme.colors.ink,
                )
            }
        }
        Box(
            modifier = Modifier
                .padding(top = 6.dp)
                .size(width = 56.dp, height = 5.dp)
                .clip(AnnotationShape)
                .background(RegistreTheme.accent.conteneur),
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = sousTitre,
            style = MaterialTheme.typography.bodySmall,
            color = RegistreTheme.colors.chalk,
        )
        if (onVue != null) {
            Spacer(Modifier.height(12.dp))
            BasculeVue(vue = vue, onChange = onVue)
        }
    }
}

/**
 * Calendrier mensuel partagé : grille lundi-first (même calcul que
 * CalendrierDevoirs), jours marqués d'un point quand ils portent au moins un
 * élément, jour sélectionné en pastille. [onMois] laisse l'écran garder le
 * mois courant si besoin.
 */
@Composable
fun CalendrierMois(
    mois: YearMonth,
    onMois: (YearMonth) -> Unit,
    marques: Map<LocalDate, Int>,
    jourChoisi: LocalDate?,
    onJour: (LocalDate) -> Unit,
    modifier: Modifier = Modifier,
    aujourdhui: LocalDate = LocalDate.now(),
) {
    Column(modifier = modifier.fillMaxWidth()) {
        GlassSurface(modifier = Modifier.fillMaxWidth(), shape = ControlShape) {
            Column(Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                // Contrôles du mois au-dessus du texte (mois précédent / suivant
                // puis le libellé « décembre 2026 » en dessous).
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    GlassTextButton(onClick = { onMois(mois.minusMonths(1)) }) {
                        Icon(Icons.Rounded.ChevronLeft, "Mois précédent", tint = RegistreTheme.colors.ink)
                    }
                    GlassTextButton(onClick = { onMois(mois.plusMonths(1)) }) {
                        Icon(Icons.Rounded.ChevronRight, "Mois suivant", tint = RegistreTheme.colors.ink)
                    }
                }
                Text(
                    text = mois.format(DateTimeFormatter.ofPattern("MMMM yyyy", Locale.FRENCH))
                        .replaceFirstChar { it.titlecase(Locale.FRENCH) },
                    style = MaterialTheme.typography.titleLarge,
                    color = RegistreTheme.colors.ink,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
                Row(Modifier.fillMaxWidth()) {
                    listOf("L", "M", "M", "J", "V", "S", "D").forEach { lettre ->
                        Box(Modifier.weight(1f).height(22.dp), contentAlignment = Alignment.Center) {
                            Text(
                                text = lettre,
                                style = MaterialTheme.typography.labelSmall,
                                color = RegistreTheme.colors.chalk,
                            )
                        }
                    }
                }
                joursDuMois(mois).chunked(7).forEach { semaine ->
                    Row(Modifier.fillMaxWidth()) {
                        semaine.forEach { jour ->
                            Box(
                                modifier = Modifier.weight(1f).height(42.dp),
                                contentAlignment = Alignment.Center,
                            ) {
                                if (jour != null) {
                                    val nombre = marques[jour] ?: 0
                                    val choisi = jour == jourChoisi
                                    val motifOff = motifJourOff(jour)
                                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                        Box(
                                            modifier = Modifier
                                                .size(30.dp)
                                                .clip(CircleShape)
                                                .background(
                                                    when {
                                                        choisi -> RegistreTheme.accent.teinte
                                                        jour == aujourdhui -> RegistreTheme.colors.sage
                                                        motifOff != null -> RegistreTheme.colors.sage.copy(alpha = 0.5f)
                                                        else -> Color.Transparent
                                                    },
                                                )
                                                .clickable { onJour(jour) },
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            Text(
                                                text = jour.dayOfMonth.toString(),
                                                style = MaterialTheme.typography.labelMedium,
                                                color = when {
                                                    choisi -> RegistreTheme.colors.page
                                                    motifOff != null -> RegistreTheme.colors.chalk
                                                    else -> RegistreTheme.colors.ink
                                                },
                                            )
                                        }
                                        Box(
                                            modifier = Modifier
                                                .padding(top = 1.dp)
                                                .size(if (nombre > 0) 5.dp else 1.dp)
                                                .clip(CircleShape)
                                                .background(
                                                    if (nombre > 0) RegistreTheme.accent.teinte
                                                    else Color.Transparent,
                                                ),
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
                Text(
                    text = "Jours en gris : week-end, vacances scolaires ou jour férié.",
                    style = MaterialTheme.typography.labelSmall,
                    color = RegistreTheme.colors.chalk,
                    modifier = Modifier.padding(horizontal = 4.dp, vertical = 2.dp),
                )
            }
        }
    }
}

/** Carte d'un devoir ou d'un examen (même dessin, accent de l'onglet). */
@Composable
fun CarteTravailÉtudiant(travail: TravailÉtudiant, modifier: Modifier = Modifier) {
    GlassSurface(modifier = modifier.fillMaxWidth(), shape = MaterialTheme.shapes.large) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth(),
            ) {
                if (travail.matière.isNotBlank()) Puce(travail.matière, accent = RegistreTheme.accent)
                if (travail.source == SourceDonnée.Communaute) Puce("Communauté") else Puce("École")
                Spacer(Modifier.weight(1f))
                travail.date?.let {
                    Text(
                        text = it.frenchShort(),
                        style = MaterialTheme.typography.labelMedium,
                        color = if (travail.type == school.greenwood.plus.model.TypeTravail.Devoir && it >= LocalDate.now())
                            RegistreTheme.colors.redPen else RegistreTheme.colors.chalk,
                    )
                }
            }
            Text(
                text = travail.titre,
                style = MaterialTheme.typography.titleMedium,
                color = RegistreTheme.colors.ink,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            travail.description?.takeIf { it.isNotBlank() }?.let {
                Text(
                    text = it,
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            travail.lecons?.takeIf { it.isNotBlank() }?.let {
                Text(
                    text = "Leçons concernées : $it",
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                    maxLines = 3,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            if (travail.confirmeCommunaute > 0) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Puce("Confirmé par la communauté", accent = RegistreTheme.accent)
                    Text(
                        text = "${travail.confirmeCommunaute} proposition(s)",
                        style = MaterialTheme.typography.labelSmall,
                        color = RegistreTheme.colors.chalk,
                    )
                }
                travail.noteCommunaute?.takeIf { it.isNotBlank() }?.let {
                    Text(
                        text = it,
                        style = MaterialTheme.typography.bodySmall,
                        color = RegistreTheme.colors.chalk,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
            if (travail.origine == "Jev" || travail.origine == "Llm") {
                Text(
                    text = if (travail.origine == "Jev") "Classé par Jev" else "Classé par IA",
                    style = MaterialTheme.typography.labelSmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
        }
    }
}

@Composable
fun CarteNoteÉtudiante(note: NoteÉtudiante, modifier: Modifier = Modifier) {
    GlassSurface(modifier = modifier.fillMaxWidth(), shape = MaterialTheme.shapes.large) {
        Row(
            modifier = Modifier.padding(14.dp).fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    text = note.titre,
                    style = MaterialTheme.typography.titleMedium,
                    color = RegistreTheme.colors.ink,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                )
                note.appréciation?.takeIf { it.isNotBlank() }?.let {
                    Text(
                        text = it,
                        style = MaterialTheme.typography.bodySmall,
                        color = RegistreTheme.colors.chalk,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
                Text(
                    text = listOfNotNull(
                        note.date?.frenchShort(),
                        if (note.source == SourceDonnée.Communaute) "Communauté" else "École",
                    ).joinToString(" · "),
                    style = MaterialTheme.typography.labelSmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "Coef " + formatCoefficient(note.coefficient),
                    style = MaterialTheme.typography.labelMedium,
                    color = RegistreTheme.colors.chalk,
                )
                Text(
                    text = note.valeur?.let { v ->
                        String.format(Locale.FRENCH, "%.1f", v) + "/" + note.barème.toInt()
                    } ?: "—",
                    style = MaterialTheme.typography.titleLarge,
                    color = RegistreTheme.accent.teinte,
                )
            }
        }
    }
}

@Composable
fun CarteÉvénementÉtudiant(événement: ÉvénementÉtudiant, modifier: Modifier = Modifier) {
    GlassSurface(modifier = modifier.fillMaxWidth(), shape = MaterialTheme.shapes.large) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Puce(événement.catégorie.libellé, accent = RegistreTheme.accent)
                if (événement.source == SourceDonnée.Communaute) Puce("Communauté") else Puce("École")
                Spacer(Modifier.weight(1f))
                événement.date?.let {
                    Text(
                        text = it.frenchShort(),
                        style = MaterialTheme.typography.labelMedium,
                        color = RegistreTheme.colors.chalk,
                    )
                }
            }
            Text(
                text = événement.titre,
                style = MaterialTheme.typography.titleMedium,
                color = RegistreTheme.colors.ink,
            )
            événement.description?.takeIf { it.isNotBlank() }?.let {
                Text(
                    text = it,
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                    maxLines = 3,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            if (événement.origine == "Jev" || événement.origine == "Llm") {
                Text(
                    text = if (événement.origine == "Jev") "Catégorie Jev · confiance ${"%.0f".format(événement.confiance * 100)} %"
                    else "Catégorie IA",
                    style = MaterialTheme.typography.labelSmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
        }
    }
}

@Composable
fun CarteActualitéÉtudiante(actualité: ActualitéÉtudiante, modifier: Modifier = Modifier) {
    GlassSurface(modifier = modifier.fillMaxWidth(), shape = MaterialTheme.shapes.large) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                actualité.catégorie?.takeIf { it.isNotBlank() }?.let { Puce(it, accent = RegistreTheme.accent) }
                Spacer(Modifier.weight(1f))
                actualité.date?.let {
                    Text(
                        text = it.frenchShort(),
                        style = MaterialTheme.typography.labelMedium,
                        color = RegistreTheme.colors.chalk,
                    )
                }
            }
            Text(
                text = actualité.titre,
                style = MaterialTheme.typography.titleMedium,
                color = RegistreTheme.colors.ink,
            )
            actualité.résumé?.takeIf { it.isNotBlank() }?.let {
                Text(
                    text = it,
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                    maxLines = 3,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

<<<<<<< HEAD
/**
 * Titre de section discret utilisé dans les vues calendrier et l'aperçu.
 * Quand [onVoirTout] est fourni, la même ligne porte « Voir tout » à droite,
 * comme l'en-tête « Dernière actualité » de l'accueil parent (issue #184).
 */
=======
/** Une journée du planning de révision de l'espace élève (issue #191). */
@Composable
fun CarteJourRévision(jour: JourRévision, modifier: Modifier = Modifier) {
    GlassSurface(modifier = modifier.fillMaxWidth(), shape = MaterialTheme.shapes.large) {
        Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = jour.date?.frenchLongDay()?.replaceFirstChar { it.titlecase(Locale.FRENCH) }
                        ?: "Jour de révision",
                    style = MaterialTheme.typography.titleMedium,
                    color = RegistreTheme.colors.ink,
                    modifier = Modifier.weight(1f),
                )
                Puce("${jour.minutesTotales} min", accent = RegistreTheme.accent)
            }
            jour.séances.forEach { séance ->
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Puce(séance.matière, accent = RegistreTheme.accent)
                        Text(
                            text = "${séance.minutes} min",
                            style = MaterialTheme.typography.labelSmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                    if (séance.leçons.isNotEmpty()) {
                        Text(
                            text = séance.leçons.joinToString(" · "),
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                            maxLines = 2,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            }
        }
    }
}

/** Titre de section discret utilisé dans les vues calendrier et l'aperçu. */
>>>>>>> origin/main
@Composable
fun TitreSectionÉtudiant(
    texte: String,
    modifier: Modifier = Modifier,
    onVoirTout: (() -> Unit)? = null,
) {
    if (onVoirTout == null) {
        Text(
            text = texte,
            style = MaterialTheme.typography.titleMedium,
            color = RegistreTheme.colors.ink,
            modifier = modifier.padding(top = 8.dp, bottom = 4.dp),
        )
    } else {
        Row(
            modifier = modifier
                .fillMaxWidth()
                .padding(top = 8.dp, bottom = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = texte,
                style = MaterialTheme.typography.titleMedium,
                color = RegistreTheme.colors.ink,
                modifier = Modifier.weight(1f),
            )
            GlassTextButton(
                onClick = onVoirTout,
                modifier = Modifier.heightIn(min = 48.dp),
            ) {
                Text(
                    text = "Voir tout",
                    style = MaterialTheme.typography.labelMedium,
                    color = RegistreTheme.accent.teinte,
                )
            }
        }
    }
}
