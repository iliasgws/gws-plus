package school.greenwood.plus.ui.screens.cours

import androidx.activity.ComponentActivity
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.FolderOpen
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import school.greenwood.plus.ui.components.GlassIconButton as IconButton
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import school.greenwood.plus.ui.components.GlassSurface as Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.zIndex
import androidx.core.view.WindowCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.repeatOnLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import school.greenwood.plus.AppContainer
import school.greenwood.plus.R
import school.greenwood.plus.logic.ProchainJourCours
import school.greenwood.plus.logic.SuggestionFinJournée
import school.greenwood.plus.model.Créneau
import school.greenwood.plus.model.JournéeCours
import school.greenwood.plus.ui.CoursViewModel
import school.greenwood.plus.ui.components.BandeauErreur
import school.greenwood.plus.ui.components.EmptyState
import school.greenwood.plus.ui.components.GwsCard
import school.greenwood.plus.ui.components.GwsLoadingIndicator
import school.greenwood.plus.ui.components.GwsPullToRefreshBox
import school.greenwood.plus.ui.components.BanniereOnglet
import school.greenwood.plus.ui.components.HauteurBannièreComplète
import school.greenwood.plus.ui.components.HauteurBannièreRéduite
import school.greenwood.plus.ui.components.SectionLabel
import school.greenwood.plus.ui.components.SqueletteCours
import school.greenwood.plus.ui.components.DispositionAdaptative
import school.greenwood.plus.ui.components.cartesEnColonnes
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.ControlShape
import school.greenwood.plus.ui.theme.RegistreTheme
import school.greenwood.plus.ui.theme.tabulaire
import school.greenwood.plus.util.frenchLongDay
import school.greenwood.plus.util.frenchShort
import school.greenwood.plus.util.htmlToPlainMultiline
import kotlinx.coroutines.delay
import java.time.LocalDateTime

/*
 * L'onglet Emploi du temps (GET `cours_v2`, ENDPOINT-MAP 2026-09-20) :
 * navigation entre semaines — `last_week=`/`next_week=` avec la valeur ISO
 * du serveur, vérifiée en sonde 2026-09-22 —, résumé de la semaine en puces
 * de jours, puis les créneaux du jour choisi. La forme des créneaux est
 * inconnue du sondage (`seances[]` vide) : parsing défensif côté dépôt,
 * affichage tolérant ici.
 */

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CoursScreen(
    container: AppContainer,
    padding: PaddingValues,
    onOuvrirRessources: () -> Unit,
) {
    val vm: CoursViewModel = viewModel { CoursViewModel(container) }
    val état by vm.état.collectAsStateWithLifecycle()
    val bannièreActivée by container.session.bannièreCoursActivée.collectAsStateWithLifecycle(initialValue = true)
    val liste = rememberLazyListState()
    val hauteurBannière = if (bannièreActivée) HauteurBannièreComplète else 0.dp
    val seuilBannièrePx = with(LocalDensity.current) {
        (HauteurBannièreComplète - HauteurBannièreRéduite).roundToPx()
    }
    val activité = LocalContext.current as? ComponentActivity
    val pageClaire = RegistreTheme.colors.page.luminance() > 0.5f
    // Réévaluer au retour au premier plan et au passage de 17 h (issue #144).
    val cycle = LocalLifecycleOwner.current.lifecycle
    val maintenant by produceState(initialValue = LocalDateTime.now(), cycle) {
        cycle.repeatOnLifecycle(Lifecycle.State.RESUMED) {
            while (true) {
                value = LocalDateTime.now()
                delay(60_000L - value.second * 1_000L - value.nano / 1_000_000L)
            }
        }
    }
    DisposableEffect(activité, bannièreActivée, pageClaire) {
        val contrôleur = activité?.let { WindowCompat.getInsetsController(it.window, it.window.decorView) }
        val apparencePrécédente = contrôleur?.isAppearanceLightStatusBars
        contrôleur?.isAppearanceLightStatusBars = !bannièreActivée && pageClaire
        onDispose {
            if (apparencePrécédente != null) contrôleur.isAppearanceLightStatusBars = apparencePrécédente
        }
    }

    // « 14 sept. – 20 sept. » — dérivé du lundi connu, jamais du libellé serveur.
    val plageSemaine = état.semaine?.lundi?.let { lundi ->
        "${lundi.frenchShort()} – ${lundi.plusDays(6).frenchShort()}"
    }

    DispositionAdaptative { largeur ->
    val colonnes = (largeur.value / 320f).toInt().coerceIn(1, 4)
    Box(
        modifier = Modifier
            .fillMaxSize()
            .clipToBounds()
            .background(RegistreTheme.colors.paper),
    ) {
        if (bannièreActivée) {
            BanniereOnglet(
                image = R.drawable.cours_banner,
                hauteurBarreÉtat = padding.calculateTopPadding(),
                modifier = Modifier.zIndex(1f).offset {
                    val défilement = if (liste.firstVisibleItemIndex == 0) {
                        liste.firstVisibleItemScrollOffset.coerceAtMost(seuilBannièrePx)
                    } else {
                        seuilBannièrePx
                    }
                    IntOffset(0, -défilement)
                },
            )
        }
        GwsPullToRefreshBox(
            isRefreshing = état.rafraîchissement,
            onRefresh = { vm.rafraîchir() },
            modifier = Modifier.fillMaxSize().padding(top = padding.calculateTopPadding()),
            indicatorTopInset = hauteurBannière,
        ) {
        LazyColumn(
            state = liste,
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(
                top = hauteurBannière,
                bottom = padding.calculateBottomPadding() + 24.dp,
            ),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
        item(key = "entete") {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 12.dp),
        ) {
            Text(
                text = "Emploi du temps",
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
            Spacer(Modifier.height(4.dp))
            Text(
                text = "La semaine de l'école, jour par jour",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
            )
        }
        }

        // Navigation ←/→ entre semaines
        item(key = "semaine") {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val précédentePossible = état.semaine?.semainePrécédente != null
            val suivantePossible = état.semaine?.semaineSuivante != null
            IconButton(
                onClick = vm::semainePrécédente,
                enabled = précédentePossible && !état.navigation,
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                    contentDescription = "Semaine précédente",
                    tint = if (précédentePossible) RegistreTheme.colors.ink else RegistreTheme.colors.chalk,
                )
            }
            Box(
                modifier = Modifier.weight(1f),
                contentAlignment = Alignment.Center,
            ) {
                if (état.navigation) {
                    GwsLoadingIndicator(
                        modifier = Modifier.size(16.dp),
                        color = RegistreTheme.accent.teinte,
                    )
                } else {
                    Text(
                        text = plageSemaine ?: "—",
                        style = MaterialTheme.typography.labelMedium.tabulaire(),
                        color = RegistreTheme.colors.chalk,
                    )
                }
            }
            IconButton(
                onClick = vm::semaineSuivante,
                enabled = suivantePossible && !état.navigation,
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowForward,
                    contentDescription = "Semaine suivante",
                    tint = if (suivantePossible) RegistreTheme.colors.ink else RegistreTheme.colors.chalk,
                )
            }
        }
        }

        état.erreur?.let { err ->
            item(key = "erreur") {
            BandeauErreur(
                message = err,
                réessayer = { vm.charger(force = true) },
                modifier = Modifier.padding(horizontal = 16.dp, vertical = 4.dp),
            )
            }
        }

            val semaine = état.semaine
            when {
                état.chargement && semaine == null -> item(key = "chargement") { SqueletteCours(défilable = false) }

                semaine == null -> item(key = "vide") { EmptyState(
                    titre = "Pas encore d'emploi du temps",
                    message = "L'école n'a pas publié d'emploi du temps pour ce compte.",
                    modifier = Modifier.padding(top = 40.dp, start = 16.dp, end = 16.dp),
                ) }

                else -> {
                    val journée = semaine.journées.firstOrNull { it.jour == état.jourChoisi }
                        ?: semaine.journées.firstOrNull()

                        // Le résumé de la semaine : une puce par jour, avec son nombre de cours.
                         if (colonnes == 1) item(key = "jours") {
                            LazyRow(
                                contentPadding = PaddingValues(horizontal = 16.dp),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                items(semaine.journées, key = { it.jour }) { jour ->
                                    PuceJourCours(
                                        journée = jour,
                                        sélectionné = jour.jour == journée?.jour,
                                        onClick = { vm.choisirJour(jour.jour) },
                                    )
                                }
                            }
                        }

                        val suggestion = SuggestionFinJournée.suggérer(
                            semaine = semaine,
                            jourChoisi = journée?.jour ?: état.jourChoisi,
                            maintenant = maintenant,
                        )
                        if (suggestion != ProchainJourCours.Aucun) {
                            item(key = "fin-journee") {
                                BandeauFinJournée(
                                    chargement = état.navigation,
                                    onVoir = { vm.choisirProchainJour(suggestion) },
                                    modifier = Modifier.padding(horizontal = 16.dp),
                                )
                            }
                        }

                        if (semaine.restreint) {
                            item(key = "restriction") {
                                Box(Modifier.padding(horizontal = 16.dp)) {
                                    CarteRestriction(message = semaine.messageRestriction?.htmlToPlainMultiline())
                                }
                            }
                        }

                         if (colonnes > 1 && semaine.journées.isNotEmpty()) {
                             cartesEnColonnes(semaine.journées, colonnes, clé = { "jour-${it.jour}" }) { jour ->
                                 Column(
                                     Modifier.padding(horizontal = 8.dp),
                                     verticalArrangement = Arrangement.spacedBy(12.dp),
                                 ) {
                                     PuceJourCours(jour, jour.jour == journée?.jour) { vm.choisirJour(jour.jour) }
                                     if (jour.créneaux.isEmpty()) Text(
                                         semaine.aucunCours ?: "Aucun cours",
                                         style = MaterialTheme.typography.bodySmall,
                                         color = RegistreTheme.colors.chalk,
                                     )
                                     jour.créneaux.forEach { CarteCréneau(it, afficherCahierTexte = semaine.montrerCahierTexte) }
                                 }
                             }
                         } else if (journée == null || journée.créneaux.isEmpty()) {
                            item(key = "vide-jour") {
                                Column(Modifier.padding(horizontal = 16.dp)) {
                                    Spacer(Modifier.height(8.dp))
                                    EmptyState(
                                        titre = "Aucun cours",
                                        message = semaine.aucunCours
                                            ?: "Rien de prévu ce jour-là — l'école n'a pas publié de créneau.",
                                    )
                                }
                            }
                        } else {
                            item(key = "jour-label") {
                                Box(Modifier.padding(horizontal = 16.dp)) {
                                SectionLabel(
                                    text = journée.date?.frenchLongDay()
                                        ?: journée.label?.let { "Jour $it" }
                                        ?: "Jour",
                                )
                                }
                            }
                            itemsIndexed(journée.créneaux) { _, créneau ->
                                CarteCréneau(
                                    créneau = créneau,
                                    afficherCahierTexte = semaine.montrerCahierTexte,
                                    modifier = Modifier.padding(horizontal = 16.dp),
                                )
                            }
                        }
                }
            }

            // Raccourci vers la page Documents : les cours et ressources
            // partagés par les enseignants, sans nouvelle vue par jour.
            item(key = "ressources") {
                CarteRessources(
                    onClick = onOuvrirRessources,
                    modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp),
                )
            }
        }
        }
    }
}
}

/** Bandeau ambre de fin de journée (issue #144), non bloquant. */
@Composable
private fun BandeauFinJournée(
    chargement: Boolean,
    onVoir: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val ambre = RegistreTheme.colors.accents.getValue("actualites")
    Surface(
        shape = ControlShape,
        color = ambre.conteneur,
        border = BorderStroke(1.dp, ambre.teinte.copy(alpha = 0.35f)),
        modifier = modifier.fillMaxWidth().semantics { liveRegion = LiveRegionMode.Polite },
    ) {
        Column(
            modifier = Modifier.fillMaxWidth().padding(start = 14.dp, end = 14.dp, top = 12.dp, bottom = 4.dp),
            verticalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Text(
                text = "La journée est terminée. Consulte l'emploi du temps du prochain jour de cours.",
                style = MaterialTheme.typography.bodySmall,
                color = ambre.surConteneur,
            )
            TextButton(
                onClick = onVoir,
                enabled = !chargement,
                colors = ButtonDefaults.textButtonColors(contentColor = ambre.surConteneur),
            ) {
                Text(
                    text = "Voir le prochain jour",
                    style = MaterialTheme.typography.labelLarge,
                    fontWeight = FontWeight(600),
                )
            }
        }
    }
}

/** Raccourci en bas de l'emploi du temps vers les cours partagés par les profs. */
@Composable
private fun CarteRessources(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val accent = RegistreTheme.accent
    GwsCard(
        modifier = modifier
            .fillMaxWidth()
            .clickable(onClick = onClick),
        relief = 1.dp,
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 16.dp, vertical = 16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(44.dp)
                    .clip(CircleShape)
                    .background(accent.conteneur),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    imageVector = Icons.Rounded.FolderOpen,
                    contentDescription = null,
                    tint = accent.teinte,
                    modifier = Modifier.size(22.dp),
                )
            }
            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(2.dp),
            ) {
                Text(
                    text = "Cours partagés par les profs",
                    style = MaterialTheme.typography.titleMedium,
                    color = RegistreTheme.colors.ink,
                )
                Text(
                    text = "Ressources et documents publiés par les enseignants",
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
            Icon(
                imageVector = Icons.Rounded.ChevronRight,
                contentDescription = null,
                tint = RegistreTheme.colors.chalk,
                modifier = Modifier.size(20.dp),
            )
        }
    }
}

/** Puce d'un jour de la semaine : lettre, date courte et nombre de cours. */
@Composable
private fun PuceJourCours(
    journée: JournéeCours,
    sélectionné: Boolean,
    onClick: () -> Unit,
) {
    val accent = RegistreTheme.accent
    Surface(
        shape = ControlShape,
        color = if (sélectionné) accent.conteneur else RegistreTheme.colors.page,
        border = if (sélectionné) null else BorderStroke(1.dp, RegistreTheme.colors.sage),
        modifier = Modifier.clickable(onClick = onClick),
    ) {
        Column(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            Text(
                text = journée.label ?: "${journée.jour}",
                style = MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight(600),
                color = if (sélectionné) accent.surConteneur else RegistreTheme.colors.chalk,
            )
            journée.date?.let { date ->
                Text(
                    text = date.frenchShort(),
                    style = MaterialTheme.typography.labelSmall,
                    color = if (sélectionné) accent.surConteneur else RegistreTheme.colors.chalk,
                )
            }
            if (journée.créneaux.isNotEmpty()) {
                Text(
                    text = "${journée.créneaux.size} cours",
                    style = MaterialTheme.typography.labelSmall.tabulaire(),
                    color = if (sélectionné) accent.surConteneur else RegistreTheme.colors.chalk,
                )
            }
        }
    }
}

/** Un créneau : horaire à gauche, matière, salle, enseignant et cahier de texte. */
@Composable
private fun CarteCréneau(
    créneau: Créneau,
    afficherCahierTexte: Boolean,
    modifier: Modifier = Modifier,
) {
    GwsCard(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Column(
                modifier = Modifier.width(56.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(
                    text = créneau.début ?: "—",
                    style = MaterialTheme.typography.titleMedium.tabulaire(),
                    color = RegistreTheme.accent.teinte,
                )
                créneau.fin?.let { fin ->
                    Text(
                        text = fin,
                        style = MaterialTheme.typography.bodySmall.tabulaire(),
                        color = RegistreTheme.colors.chalk,
                    )
                }
            }
            Column(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(2.dp),
            ) {
                Text(
                    text = créneau.matière ?: "Cours",
                    style = MaterialTheme.typography.titleMedium,
                    color = RegistreTheme.colors.ink,
                )
                créneau.matièreIntro?.let { intro ->
                    Text(
                        text = intro,
                        style = MaterialTheme.typography.bodySmall,
                        color = RegistreTheme.colors.chalk,
                    )
                }
                créneau.salle?.let { salle ->
                    Text(
                        text = "Salle $salle",
                        style = MaterialTheme.typography.bodySmall,
                        color = RegistreTheme.colors.chalk,
                    )
                }
                créneau.enseignant?.let { enseignant ->
                    Text(
                        text = enseignant,
                        style = MaterialTheme.typography.labelSmall,
                        color = RegistreTheme.colors.chalk,
                    )
                }
                val enClasse = if (afficherCahierTexte) {
                    créneau.cahierTexte?.htmlToPlainMultiline()?.takeIf { it.isNotBlank() }
                } else {
                    null
                }
                if (enClasse != null) {
                    Spacer(Modifier.height(6.dp))
                    Text(
                        text = "Ce qui a été fait en classe",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight(600),
                        color = RegistreTheme.accent.teinte,
                    )
                    Text(
                        text = enClasse,
                        style = MaterialTheme.typography.bodySmall,
                        color = RegistreTheme.colors.ink,
                    )
                }
            }
        }
    }
}

/** Avertissement du serveur quand l'emploi du temps est restreint. */
@Composable
private fun CarteRestriction(message: String?) {
    GwsCard(modifier = Modifier.fillMaxWidth()) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            SectionLabel(text = "Accès restreint")
            Text(
                text = message ?: "L'accès à l'emploi du temps est restreint — contactez l'administration.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.ink,
            )
        }
    }
}
