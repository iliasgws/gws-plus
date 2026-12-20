package school.greenwood.plus.ui.screens.discipline

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Gavel
import school.greenwood.plus.ui.components.GlassButton as Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import school.greenwood.plus.ui.components.GlassIconButton as IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import coil3.compose.AsyncImage
import school.greenwood.plus.AppContainer
import school.greenwood.plus.model.Discipline
import school.greenwood.plus.ui.DisciplineViewModel
import school.greenwood.plus.ui.components.BandeauErreur
import school.greenwood.plus.ui.components.EmptyState
import school.greenwood.plus.ui.components.ErrorInline
import school.greenwood.plus.ui.components.GlassFloatingScaffold
import school.greenwood.plus.ui.components.GwsCard
import school.greenwood.plus.ui.components.Puce
import school.greenwood.plus.ui.components.SqueletteDiscipline
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.ControlShape
import school.greenwood.plus.ui.theme.RegistreTheme
import school.greenwood.plus.util.htmlToPlainMultiline

/*
 * Rubrique Discipline du compte parent (issue #195), atteinte depuis « Plus ».
 * GET `discipline?page=1` renvoie un tableau d'entrées résumées (forme
 * vérifiée, docs/api/ENDPOINT-MAP.md). Le détail `details.dis[]` /
 * `details.comp[]` n'a pas de forme vérifiée : quand les tableaux sont vides,
 * un état vide honnête le dit ; sinon le nombre d'éléments est annoncé sans
 * inventer de sous-champs.
 */

@Composable
fun DisciplineScreen(
    container: AppContainer,
    padding: PaddingValues,
    retour: () -> Unit,
) {
    val vm: DisciplineViewModel = viewModel { DisciplineViewModel(container) }
    val état by vm.état.collectAsStateWithLifecycle()

    GlassFloatingScaffold(padding = padding, header = {
        Row(
            modifier = Modifier.padding(horizontal = 8.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = retour) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                    contentDescription = "Retour",
                    tint = RegistreTheme.colors.ink,
                )
            }
            Text(
                text = "Discipline",
                style = MaterialTheme.typography.displayLarge,
                color = RegistreTheme.colors.ink,
            )
            // Le surligneur : le trait de l'onglet, sous le titre.
            Box(
                modifier = Modifier
                    .padding(top = 6.dp)
                    .size(width = 56.dp, height = 5.dp)
                    .clip(AnnotationShape)
                    .background(RegistreTheme.accent.conteneur),
            )
        }
    }) { insets ->
        Box(Modifier.fillMaxSize().background(RegistreTheme.colors.paper)) {
            when {
                état.chargement -> Box(Modifier.padding(insets)) { SqueletteDiscipline() }
                état.erreur != null && état.disciplines.isEmpty() -> Column(
                    Modifier
                        .fillMaxWidth()
                        .padding(insets)
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    ErrorInline(message = état.erreur ?: "")
                    Button(
                        onClick = { vm.charger(force = true) },
                        colors = ButtonDefaults.buttonColors(
                            containerColor = RegistreTheme.colors.ink,
                            contentColor = RegistreTheme.colors.page,
                        ),
                        shape = ControlShape,
                    ) {
                        Text("Réessayer")
                    }
                }
                état.disciplines.isEmpty() -> Box(
                    Modifier.fillMaxSize().padding(insets),
                    contentAlignment = Alignment.Center,
                ) {
                    EmptyState(
                        titre = "Aucune discipline",
                        message = "Aucune discipline n'est enregistrée pour le moment.",
                        icone = Icons.Rounded.Gavel,
                    )
                }
                else -> LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(
                        start = 16.dp,
                        end = 16.dp,
                        top = insets.calculateTopPadding() + 4.dp,
                        bottom = insets.calculateBottomPadding() + 16.dp,
                    ),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    état.erreur?.let { message ->
                        item(key = "erreur") {
                            BandeauErreur(
                                message = message,
                                réessayer = { vm.charger(force = true) },
                            )
                        }
                    }
                    itemsIndexed(
                        items = état.disciplines,
                        key = { index, _ -> "discipline-$index" },
                    ) { _, discipline ->
                        CarteDiscipline(discipline)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun CarteDiscipline(discipline: Discipline) {
    val fondBadge = couleurDiscipline(discipline.couleur) ?: RegistreTheme.accent.conteneur
    val teinteBadge = if (fondBadge.luminance() < 0.5f) Color.White else RegistreTheme.colors.ink
    val titre = discipline.titreTraduit
        ?: discipline.label.takeIf { it.isNotBlank() }
        ?: "Discipline"

    GwsCard(modifier = Modifier.fillMaxWidth()) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .clip(AnnotationShape)
                        .background(fondBadge),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Gavel,
                        contentDescription = null,
                        tint = teinteBadge,
                        modifier = Modifier.size(22.dp),
                    )
                    val iconeUrl = discipline.icone?.takeIf { it.startsWith("http") || it.startsWith("/") }
                    if (iconeUrl != null) {
                        AsyncImage(
                            model = iconeUrl,
                            contentDescription = null,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize(),
                        )
                    }
                }
                Column(
                    modifier = Modifier.weight(1f),
                    verticalArrangement = Arrangement.spacedBy(2.dp),
                ) {
                    Text(
                        text = titre,
                        style = MaterialTheme.typography.titleMedium,
                        color = RegistreTheme.colors.ink,
                    )
                    if (discipline.label.isNotBlank() && discipline.label != titre) {
                        Text(
                            text = discipline.label,
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                }
            }

            if (discipline.description.isNotBlank()) {
                val texte = discipline.description.htmlToPlainMultiline()
                if (texte.isNotBlank()) {
                    Text(
                        text = texte,
                        style = MaterialTheme.typography.bodyMedium,
                        color = RegistreTheme.colors.ink,
                    )
                }
            }

            val puces = buildList {
                discipline.score?.let { score ->
                    val libelle = discipline.libelleScoreDiscipline ?: "Score"
                    add("$libelle : $score")
                }
                discipline.scoreReel?.let { add("Score réel : $it") }
                discipline.nombreDiscipline?.let { add("Discipline : $it") }
                discipline.compensation?.let { add("Compensation : $it") }
            }
            if (puces.isNotEmpty()) {
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    puces.forEach { texte -> Puce(label = texte) }
                }
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(ControlShape)
                    .background(RegistreTheme.colors.sage)
                    .padding(horizontal = 12.dp, vertical = 10.dp),
            ) {
                Text(
                    text = if (discipline.detailsVides) {
                        "Aucun détail enregistré pour cette entrée."
                    } else {
                        val total = discipline.detailsDiscipline + discipline.detailsCompensation
                        "$total détail(s) enregistré(s) — l'affichage détaillé n'est pas encore disponible."
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
        }
    }
}

/** Couleur serveur `#RRGGBB` si elle est valide — sinon null (thème). */
internal fun couleurDiscipline(hex: String?): Color? {
    val propre = hex?.trim()?.removePrefix("#") ?: return null
    if (propre.length != 6) return null
    val valeur = propre.toLongOrNull(16) ?: return null
    if (valeur !in 0..0xFFFFFFL) return null
    return Color(0xFF000000L or valeur)
}
