package school.greenwood.plus.ui.screens.etudiant

import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.FactCheck
import androidx.compose.material.icons.rounded.Grade
import androidx.compose.material.icons.rounded.Newspaper
import androidx.compose.material.icons.rounded.School
import androidx.compose.material3.ButtonDefaults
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
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import school.greenwood.plus.AppContainer
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.logic.ÉlémentCalendrierÉtudiant
import school.greenwood.plus.logic.VueCalendrierÉtudiant
import school.greenwood.plus.logic.actualitésDuMois
import school.greenwood.plus.logic.coefficientMatière
import school.greenwood.plus.logic.compteParJour
<<<<<<< HEAD
import school.greenwood.plus.logic.élémentsDuJourCalendrier
=======
import school.greenwood.plus.logic.formatCoefficient
>>>>>>> origin/main
import school.greenwood.plus.logic.filtrerÉvénements
import school.greenwood.plus.logic.marquesCalendrierÉtudiant
import school.greenwood.plus.logic.moyenneGénérale
import school.greenwood.plus.logic.moyenneMatière
import school.greenwood.plus.logic.notesParMatière
<<<<<<< HEAD
import school.greenwood.plus.logic.planifierRévisions
=======
import school.greenwood.plus.logic.prochainsÉvénementsAffichés
>>>>>>> origin/main
import school.greenwood.plus.logic.travauxDuMois
<<<<<<< HEAD
import school.greenwood.plus.logic.trierActualitésRécentes
import school.greenwood.plus.logic.trierTravauxRécents
=======
import school.greenwood.plus.ui.CommunauteViewModel
>>>>>>> origin/main
import school.greenwood.plus.ui.ÉtudiantÉtat
import school.greenwood.plus.ui.components.BandeauAlerte
import school.greenwood.plus.ui.components.BandeauErreur
import school.greenwood.plus.ui.components.EmptyState
import school.greenwood.plus.ui.components.GlassButton
import school.greenwood.plus.ui.components.GlassSurface
import school.greenwood.plus.ui.components.Puce
<<<<<<< HEAD
import school.greenwood.plus.ui.screens.devoirs.BoutonProposerDevoirManquant
=======
import school.greenwood.plus.ui.screens.communaute.DialogueNoticeEnChargement
import school.greenwood.plus.ui.screens.communaute.VueDialogue
>>>>>>> origin/main
import school.greenwood.plus.ui.theme.RegistreTheme
import school.greenwood.plus.util.frenchLongDay
import java.time.LocalDate
import java.time.YearMonth
import java.time.format.TextStyle
import java.util.Locale

/* Les six onglets de l'espace élève. Chacun lit la base locale via le même
 * ÉtudiantViewModel ; tous proposent la bascule Liste / Calendrier sauf les
 * Notes, qui n'a pas de calendrier dédié. */

@Composable
private fun CadreÉtudiant(
    container: AppContainer,
    padding: PaddingValues,
    titre: String,
    sousTitre: String,
    état: ÉtudiantÉtat,
    vue: VueÉtudiant,
    onVue: ((VueÉtudiant) -> Unit)?,
    onRéessayer: () -> Unit,
    ouvrirParametres: () -> Unit,
    contenu: LazyListScope.() -> Unit,
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(
            start = 16.dp,
            end = 16.dp,
            top = padding.calculateTopPadding() + 16.dp,
            bottom = padding.calculateBottomPadding() + 24.dp,
        ),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item(key = "entete") {
            EnTêteÉtudiant(titre, sousTitre, vue, onVue, ouvrirParametres)
        }
        état.erreur?.let { message ->
            item(key = "erreur") {
                BandeauErreur(message = message, réessayer = onRéessayer)
            }
        }
        if (état.chargement) {
            item(key = "chargement") {
                Text(
                    text = "Chargement des données de l'élève…",
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                    modifier = Modifier.padding(vertical = 16.dp),
                )
            }
        } else {
            contenu()
        }
    }
}

@Composable
private fun CarteStat(libellé: String, valeur: String, modifier: Modifier = Modifier) {
    GlassSurface(modifier = modifier, shape = MaterialTheme.shapes.large) {
        Column(
            Modifier.padding(vertical = 14.dp, horizontal = 10.dp).fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Text(valeur, style = MaterialTheme.typography.titleLarge, color = RegistreTheme.accent.teinte)
            Text(libellé, style = MaterialTheme.typography.labelSmall, color = RegistreTheme.colors.chalk)
        }
    }
}

@Composable
private fun TexteVide(texte: String) {
    Text(
        text = texte,
        style = MaterialTheme.typography.bodySmall,
        color = RegistreTheme.colors.chalk,
        modifier = Modifier.padding(vertical = 4.dp),
    )
}

/** Sélecteur des trois vues du calendrier : Examens, Devoirs, Actualités / Événements. */
@Composable
private fun SélecteurVueCalendrier(
    vue: VueCalendrierÉtudiant,
    onVue: (VueCalendrierÉtudiant) -> Unit,
    modifier: Modifier = Modifier,
) {
    Row(
        modifier = modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        VueCalendrierÉtudiant.entries.forEach { option ->
            val actif = option == vue
            Box(
                modifier = Modifier
                    .clip(MaterialTheme.shapes.large)
                    .clickable(role = Role.Tab) { onVue(option) },
            ) {
                Puce(option.libellé, accent = if (actif) RegistreTheme.accent else null)
            }
        }
    }
}

/* ── 1. Aperçu ─────────────────────────────────────────────────────────── */

@Composable
fun ApercuÉtudiantScreen(
    container: AppContainer,
    padding: PaddingValues,
    ouvrirParametres: () -> Unit,
    ouvrirDevoirs: () -> Unit,
    ouvrirExamens: () -> Unit,
    ouvrirNotes: () -> Unit,
) {
    val vm = vmÉtudiant(container)
    val état by vm.état.collectAsStateWithLifecycle()
    var vue by rememberSaveable { mutableStateOf(VueÉtudiant.Liste) }
    var mois by rememberSaveable { mutableStateOf(YearMonth.now().toString()) }
    var jour by rememberSaveable { mutableStateOf(LocalDate.now().toString()) }
    var vueCalendrier by rememberSaveable { mutableStateOf(VueCalendrierÉtudiant.Examens.name) }
    val aujourdhui = LocalDate.now()
    val m = YearMonth.parse(mois)
    val j = LocalDate.parse(jour)
    val vueCal = VueCalendrierÉtudiant.valueOf(vueCalendrier)

    CadreÉtudiant(container, padding, "Aperçu", "Ton école en un coup d'œil · école + communauté", état, vue, { vue = it }, vm::rafraichir, ouvrirParametres) {
        if (vue == VueÉtudiant.Calendrier) {
            item(key = "vues-calendrier") {
                SélecteurVueCalendrier(vue = vueCal, onVue = { vueCalendrier = it.name })
            }
            val marques = marquesCalendrierÉtudiant(
                vue = vueCal,
                devoirs = état.devoirs,
                examens = état.examens,
                actualités = état.actualités,
                événements = état.événements,
            )
            item(key = "cal") {
                CalendrierMois(m, { mois = it.toString() }, marques, j, { jour = it.toString() })
            }
            item(key = "jour-titre") { TitreSectionÉtudiant("Détail du ${j.frenchLongDay()}") }
            val éléments = élémentsDuJourCalendrier(
                vue = vueCal,
                jour = j,
                devoirs = état.devoirs,
                examens = état.examens,
                actualités = état.actualités,
                événements = état.événements,
            )
            if (éléments.isEmpty()) {
                item(key = "vide") { TexteVide(vueCal.messageVide) }
            }
            items(
                éléments,
                key = { élément ->
                    when (élément) {
                        is ÉlémentCalendrierÉtudiant.Travail -> "t-${élément.travail.source.name}-${élément.travail.sourceId}"
                        is ÉlémentCalendrierÉtudiant.Événement -> "ev-${élément.événement.source.name}-${élément.événement.sourceId}"
                        is ÉlémentCalendrierÉtudiant.Actualité -> "a-${élément.actualité.sourceId}"
                    }
                },
            ) { élément ->
                when (élément) {
                    is ÉlémentCalendrierÉtudiant.Travail -> CarteTravailÉtudiant(élément.travail)
                    is ÉlémentCalendrierÉtudiant.Événement -> CarteÉvénementÉtudiant(élément.événement)
                    is ÉlémentCalendrierÉtudiant.Actualité -> CarteActualitéÉtudiante(élément.actualité)
                }
            }
        } else {
            val prochainsDevoirs = état.devoirs.filter { it.date == null || it.date >= aujourdhui }.take(4)
            val prochainsExamens = état.examens.filter { it.date == null || it.date >= aujourdhui }.take(3)
            val prochainsÉvénements = prochainsÉvénementsAffichés(état.événements, du = aujourdhui)
            val moyenne = moyenneGénérale(état.notes)

            item(key = "stats") {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    CarteStat("Devoirs", état.devoirs.count { it.date == null || it.date >= aujourdhui }.toString(), Modifier.weight(1f))
                    CarteStat("Examens", état.examens.count { it.date == null || it.date >= aujourdhui }.toString(), Modifier.weight(1f))
                    CarteStat("Moyenne estimée", moyenne?.let { String.format(Locale.FRENCH, "%.1f", it) } ?: "—", Modifier.weight(1f))
                }
            }
<<<<<<< HEAD
            item(key = "titre-devoirs") {
                TitreSectionÉtudiant("Devoirs à venir", onVoirTout = ouvrirDevoirs)
            }
=======
            item(key = "titre-revision") { TitreSectionÉtudiant("Planning de révision") }
            val planning = planifierRévisions(état.semaineCours)
            if (planning.isEmpty()) {
                item(key = "vide-r") { TexteVide("Aucune leçon notée dans l'emploi du temps pour l'instant.") }
            } else {
                item(key = "regles-revision") {
                    TexteVide("15 min par matière, 30 min maximum · 2 h maximum par jour.")
                }
                itemsIndexed(planning, key = { index, jour -> "rev-${jour.date ?: index}" }) { _, jour ->
                    CarteJourRévision(jour)
                }
            }

            item(key = "titre-devoirs") { TitreSectionÉtudiant("Devoirs à venir") }
>>>>>>> origin/main
            if (prochainsDevoirs.isEmpty()) item(key = "vide-d") { TexteVide("Aucun devoir à venir.") }
            items(prochainsDevoirs, key = { "d-${it.source.name}-${it.sourceId}" }) { CarteTravailÉtudiant(it) }

            item(key = "titre-examens") {
                TitreSectionÉtudiant("Examens à venir", onVoirTout = ouvrirExamens)
            }
            if (prochainsExamens.isEmpty()) item(key = "vide-e") { TexteVide("Aucun examen annoncé.") }
            items(prochainsExamens, key = { "e-${it.source.name}-${it.sourceId}" }) { CarteTravailÉtudiant(it) }

            item(key = "titre-events") { TitreSectionÉtudiant("Prochains événements") }
            if (prochainsÉvénements.isEmpty()) item(key = "vide-ev") { TexteVide("Aucun événement à venir.") }
            items(prochainsÉvénements, key = { "ev-${it.source.name}-${it.sourceId}" }) { CarteÉvénementÉtudiant(it) }

            item(key = "titre-notes") {
                TitreSectionÉtudiant("Dernières notes", onVoirTout = ouvrirNotes)
            }
            val dernièresNotes = état.notes.sortedByDescending { it.date ?: LocalDate.MIN }.take(3)
            if (dernièresNotes.isEmpty()) item(key = "vide-n") { TexteVide("Aucune note pour l'instant.") }
            items(dernièresNotes, key = { "n-${it.source.name}-${it.sourceId}" }) { CarteNoteÉtudiante(it) }
        }
    }
}

/* ── 2. Devoirs ────────────────────────────────────────────────────────── */

@Composable
fun DevoirsÉtudiantScreen(
    container: AppContainer,
    padding: PaddingValues,
    ouvrirParametres: () -> Unit,
    onProposerDevoirManquant: () -> Unit = {},
) {
    val vm = vmÉtudiant(container)
    val état by vm.état.collectAsStateWithLifecycle()
    var vue by rememberSaveable { mutableStateOf(VueÉtudiant.Liste) }
    var mois by rememberSaveable { mutableStateOf(YearMonth.now().toString()) }
    var jour by rememberSaveable { mutableStateOf(LocalDate.now().toString()) }
    val m = YearMonth.parse(mois)
    val j = LocalDate.parse(jour)

    CadreÉtudiant(container, padding, "Devoirs", "École + propositions de la communauté, fusionnés", état, vue, { vue = it }, vm::rafraichir, ouvrirParametres) {
<<<<<<< HEAD
        if (état.alerteDatePassee) item(key = "alerte-date-passee") {
            BandeauAlerte(
                message = "Un devoir vient d'être ajouté à une date passée",
                fermer = vm::fermerAlerteDatePassee,
            )
=======
        item(key = "proposer") {
            BoutonProposerDevoirManquant(onClick = onProposerDevoirManquant)
>>>>>>> origin/main
        }
        if (vue == VueÉtudiant.Liste) {
            if (état.devoirs.isEmpty()) {
                item(key = "vide") { EmptyState("Aucun devoir", "Les devoirs de l'école et de la communauté apparaîtront ici.", icone = Icons.Rounded.FactCheck) }
            }
            items(trierTravauxRécents(état.devoirs), key = { "d-${it.source.name}-${it.sourceId}" }) { CarteTravailÉtudiant(it) }
        } else {
            item(key = "cal") {
                CalendrierMois(m, { mois = it.toString() }, compteParJour(état.devoirs), j, { jour = it.toString() })
            }
            val duJour = état.devoirs.filter { it.date == j }
            if (duJour.isEmpty()) item(key = "vide") { TexteVide("Aucun devoir ce jour-là.") }
            items(duJour, key = { "dj-${it.source.name}-${it.sourceId}" }) { CarteTravailÉtudiant(it) }
            val duMois = travauxDuMois(état.devoirs, m)
            if (duMois.isNotEmpty() && m != YearMonth.from(j)) {
                item(key = "mois") { TitreSectionÉtudiant("Dans ${m.month.getDisplayName(TextStyle.FULL, Locale.FRENCH)}") }
                items(duMois, key = { "dm-${it.source.name}-${it.sourceId}" }) { CarteTravailÉtudiant(it) }
            }
        }
    }
}

/* ── 3. Examens ────────────────────────────────────────────────────────── */

@Composable
fun ExamensÉtudiantScreen(container: AppContainer, padding: PaddingValues, ouvrirParametres: () -> Unit) {
    val vm = vmÉtudiant(container)
    val état by vm.état.collectAsStateWithLifecycle()
    val vmCommunaute: CommunauteViewModel = viewModel { CommunauteViewModel(container) }
    val étatCommunaute by vmCommunaute.état.collectAsStateWithLifecycle()
    var vue by rememberSaveable { mutableStateOf(VueÉtudiant.Liste) }
    var mois by rememberSaveable { mutableStateOf(YearMonth.now().toString()) }
    var jour by rememberSaveable { mutableStateOf(LocalDate.now().toString()) }
    val m = YearMonth.parse(mois)
    val j = LocalDate.parse(jour)

    CadreÉtudiant(container, padding, "Examens", "Travaux classés « examen » (Jev), annonces de l'école et de la communauté", état, vue, { vue = it }, vm::rafraichir, ouvrirParametres) {
        item(key = "action-examen") {
            GlassButton(
                onClick = { vmCommunaute.ouvrirCréationExamen() },
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(
                    containerColor = RegistreTheme.colors.ink,
                    contentColor = RegistreTheme.colors.page,
                ),
            ) { Text("Annoncer un examen") }
        }
        if (vue == VueÉtudiant.Liste) {
            if (état.examens.isEmpty()) {
                item(key = "vide") { EmptyState("Aucun examen", "Les contrôles et examens annoncés apparaîtront ici.", icone = Icons.Rounded.School) }
            }
            items(trierTravauxRécents(état.examens), key = { "e-${it.source.name}-${it.sourceId}" }) { CarteTravailÉtudiant(it) }
        } else {
            item(key = "cal") {
                CalendrierMois(m, { mois = it.toString() }, compteParJour(état.examens), j, { jour = it.toString() })
            }
            val duJour = état.examens.filter { it.date == j }
            if (duJour.isEmpty()) item(key = "vide") { TexteVide("Aucun examen ce jour-là.") }
            items(duJour, key = { "ej-${it.source.name}-${it.sourceId}" }) { CarteTravailÉtudiant(it) }
            val duMois = travauxDuMois(état.examens, m)
            if (duMois.isNotEmpty() && m != YearMonth.from(j)) {
                item(key = "mois") { TitreSectionÉtudiant("Ce mois-ci") }
                items(duMois, key = { "em-${it.source.name}-${it.sourceId}" }) { CarteTravailÉtudiant(it) }
            }
        }
    }
    étatCommunaute.dialogue?.let { dialogue ->
        VueDialogue(dialogue = dialogue, vm = vmCommunaute, envoi = étatCommunaute.envoi)
    }
    if (étatCommunaute.noticeChargement && étatCommunaute.dialogue == null) {
        DialogueNoticeEnChargement()
    }
}

/* ── 4. Notes ──────────────────────────────────────────────────────────── */

@Composable
fun NotesÉtudiantScreen(container: AppContainer, padding: PaddingValues, ouvrirParametres: () -> Unit) {
    val vm = vmÉtudiant(container)
    val état by vm.état.collectAsStateWithLifecycle()

    CadreÉtudiant(
        container = container,
        padding = padding,
        titre = "Notes",
        sousTitre = "Résultats par matière et moyenne générale",
        état = état,
        vue = VueÉtudiant.Liste,
        onVue = null,
        onRéessayer = vm::rafraichir,
        ouvrirParametres = ouvrirParametres,
    ) {
        if (état.notes.isEmpty()) {
            item(key = "vide") { EmptyState("Aucune note", "Les notes publiées par l'école apparaîtront ici.", icone = Icons.Rounded.Grade) }
        }
        moyenneGénérale(état.notes)?.let { moyenne ->
            item(key = "moyenne") {
                GlassSurface(Modifier.fillMaxWidth(), shape = MaterialTheme.shapes.large) {
                    Row(
                        Modifier.padding(16.dp).fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Text(
                            String.format(Locale.FRENCH, "%.2f", moyenne) + "/20",
                            style = MaterialTheme.typography.headlineSmall,
                            color = RegistreTheme.accent.teinte,
                        )
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            Text("Estimation de la moyenne", style = MaterialTheme.typography.bodyMedium, color = RegistreTheme.colors.ink)
                            Text(
                                "Moyenne pondérée par les coefficients",
                                style = MaterialTheme.typography.labelSmall,
                                color = RegistreTheme.colors.chalk,
                            )
                        }
                    }
                }
            }
        }
        notesParMatière(état.notes).forEach { (matière, notes) ->
            item(key = "mat-$matière") {
                Row(
                    Modifier.fillMaxWidth().padding(top = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Puce(matière, accent = RegistreTheme.accent)
                    coefficientMatière(notes)?.let { coef ->
                        Text(
                            text = "coef " + formatCoefficient(coef),
                            style = MaterialTheme.typography.labelMedium,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                    Spacer(Modifier.weight(1f))
                    moyenneMatière(notes)?.let { moy ->
                        Text(
                            text = "moyenne " + String.format(Locale.FRENCH, "%.2f", moy) + "/20",
                            style = MaterialTheme.typography.labelMedium,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                }
            }
            items(notes, key = { "n-${it.source.name}-${it.sourceId}" }) { CarteNoteÉtudiante(it) }
        }
    }
}

/* ── 5. Actualités ─────────────────────────────────────────────────────── */

@Composable
fun ActualitesÉtudiantScreen(container: AppContainer, padding: PaddingValues, ouvrirParametres: () -> Unit) {
    val vm = vmÉtudiant(container)
    val état by vm.état.collectAsStateWithLifecycle()
    var vue by rememberSaveable { mutableStateOf(VueÉtudiant.Liste) }
    var mois by rememberSaveable { mutableStateOf(YearMonth.now().toString()) }
    var jour by rememberSaveable { mutableStateOf(LocalDate.now().toString()) }
    val m = YearMonth.parse(mois)
    val j = LocalDate.parse(jour)

    CadreÉtudiant(container, padding, "Actualités", "Annonces de l'école", état, vue, { vue = it }, vm::rafraichir, ouvrirParametres) {
        if (vue == VueÉtudiant.Liste) {
            if (état.actualités.isEmpty()) {
                item(key = "vide") { EmptyState("Aucune actualité", "L'école n'a pas encore publié d'actualités.", icone = Icons.Rounded.Newspaper) }
            }
            items(trierActualitésRécentes(état.actualités), key = { "a-${it.sourceId}" }) { CarteActualitéÉtudiante(it) }
        } else {
            val marques = état.actualités.mapNotNull { a -> a.date?.let { it to 1 } }
                .groupBy({ it.first }, { it.second }).mapValues { (_, v) -> v.sum() }
            item(key = "cal") {
                CalendrierMois(m, { mois = it.toString() }, marques, j, { jour = it.toString() })
            }
            val duJour = état.actualités.filter { it.date == j }
            val duMois = actualitésDuMois(état.actualités, m)
            if (duJour.isNotEmpty()) {
                item(key = "jour") { TitreSectionÉtudiant("Ce jour-là") }
                items(duJour, key = { "aj-${it.sourceId}" }) { CarteActualitéÉtudiante(it) }
            } else if (duMois.isNotEmpty()) {
                item(key = "mois") { TitreSectionÉtudiant("Ce mois-ci") }
                items(duMois, key = { "am-${it.sourceId}" }) { CarteActualitéÉtudiante(it) }
            } else {
                item(key = "vide") { TexteVide("Aucune actualité ce mois-là.") }
            }
        }
    }
}

/* ── 6. Événements ─────────────────────────────────────────────────────── */

@Composable
fun EvenementsÉtudiantScreen(container: AppContainer, padding: PaddingValues, ouvrirParametres: () -> Unit) {
    val vm = vmÉtudiant(container)
    val état by vm.état.collectAsStateWithLifecycle()
    var vue by rememberSaveable { mutableStateOf(VueÉtudiant.Liste) }
    var catégorie by rememberSaveable { mutableStateOf<String?>(null) }
    var mois by rememberSaveable { mutableStateOf(YearMonth.now().toString()) }
    var jour by rememberSaveable { mutableStateOf("") }
    val m = YearMonth.parse(mois)
    val cat = catégorie?.let { nom -> CatégorieÉvénement.entries.firstOrNull { it.name == nom } }

    CadreÉtudiant(container, padding, "Événements", "Classés par catégorie (Jev) · filtrables par catégorie et date", état, vue, { vue = it }, vm::rafraichir, ouvrirParametres) {
        item(key = "filtres") {
            Row(
                Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                val options: List<Pair<String, CatégorieÉvénement?>> =
                    listOf("Toutes" to null) + CatégorieÉvénement.entries.map { it.libellé to it }
                options.forEach { (libellé, option) ->
                    val actif = (option == null && cat == null) || option == cat
                    Box(Modifier.clip(MaterialTheme.shapes.large).clickable { catégorie = option?.name }) {
                        Puce(libellé, accent = if (actif) RegistreTheme.accent else null)
                    }
                }
            }
        }
        if (vue == VueÉtudiant.Liste) {
            val liste = filtrerÉvénements(état.événements, catégorie = cat)
            if (liste.isEmpty()) {
                item(key = "vide") { EmptyState("Aucun événement", "Les événements de l'école et de la communauté apparaîtront ici.", icone = Icons.Rounded.Event) }
            }
            items(liste, key = { "ev-${it.source.name}-${it.sourceId}" }) { CarteÉvénementÉtudiant(it) }
        } else {
            val filtrés = filtrerÉvénements(état.événements, catégorie = cat)
            val marques = filtrés.mapNotNull { e -> e.date?.let { it to 1 } }
                .groupBy({ it.first }, { it.second }).mapValues { (_, v) -> v.sum() }
            item(key = "cal") {
                CalendrierMois(
                    mois = m,
                    onMois = { mois = it.toString(); jour = "" },
                    marques = marques,
                    jourChoisi = jour.takeIf { it.isNotBlank() }?.let { LocalDate.parse(it) },
                    onJour = { jour = it.toString() },
                )
            }
            val jourChoisi = jour.takeIf { it.isNotBlank() }?.let { LocalDate.parse(it) }
            if (jourChoisi != null) {
                val duJour = filtrés.filter { it.date == jourChoisi }
                if (duJour.isEmpty()) item(key = "vide-jour") { TexteVide("Aucun événement ce jour-là.") }
                items(duJour, key = { "evj-${it.source.name}-${it.sourceId}" }) { CarteÉvénementÉtudiant(it) }
            } else {
                val duMois = filtrerÉvénements(filtrés, du = m.atDay(1), au = m.atEndOfMonth())
                if (duMois.isEmpty()) item(key = "vide-mois") { TexteVide("Aucun événement ce mois-là.") }
                items(duMois, key = { "evm-${it.source.name}-${it.sourceId}" }) { CarteÉvénementÉtudiant(it) }
            }
        }
    }
}
