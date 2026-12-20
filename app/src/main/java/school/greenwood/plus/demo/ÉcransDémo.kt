package school.greenwood.plus.demo

<<<<<<< HEAD
=======
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.animateIntAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
>>>>>>> origin/main
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccessTime
import androidx.compose.material.icons.rounded.ChevronLeft
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.ControlShape
import school.greenwood.plus.ui.theme.GwsAccent
import school.greenwood.plus.ui.theme.PageShape
import school.greenwood.plus.ui.theme.RegistreTheme
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth

/* Les cinq écrans de la démonstration. Tout est local et déterministe. */

private val PaddingListe = PaddingValues(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 24.dp)

@Composable
private fun SectionTitreDémo(texte: String) {
    Text(
        text = texte.uppercase(),
        style = MaterialTheme.typography.labelMedium,
        color = RegistreTheme.colors.chalk,
        modifier = Modifier.padding(top = 14.dp, bottom = 2.dp),
    )
}

// ---------------------------------------------------------------------------
// Devoirs
// ---------------------------------------------------------------------------

@Composable
internal fun ÉcranDevoirsDémo(
    données: DonneesDémo,
    accent: GwsAccent,
    estFait: (String) -> Boolean,
    onBasculerFait: (String, Boolean) -> Unit,
    onOuvrirDevoir: (String) -> Unit,
) {
    val restants = données.devoirs.filterNot { estFait(it.id) }.sortedBy { it.échéance }
    val faits = données.devoirs.filter { estFait(it.id) }.sortedByDescending { it.échéance }

    LazyColumn(contentPadding = PaddingListe, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        item {
            EnTêteDémo(
                titre = "Devoirs",
                sousTitre = "${données.profil.prénom} · ${données.profil.classe} · ${données.profil.établissement}",
                accent = accent,
            )
        }
        item { SynthèseDevoirs(restants, aujourdhui = données.aujourdhui, accent = accent) }

        restants.groupBy { it.échéance }.forEach { (jour, liste) ->
            item(key = "jour-$jour") { ÉchéanceDémo(jour, données.aujourdhui) }
            items(liste, key = { it.id }) { devoir ->
<<<<<<< HEAD
=======
                Box(Modifier.animateItem()) {
>>>>>>> origin/main
                CarteDevoirDémo(
                    devoir = devoir,
                    aujourdhui = données.aujourdhui,
                    accent = accent,
                    fait = false,
                    onBasculer = { onBasculerFait(devoir.id, true) },
                    onOuvrir = { onOuvrirDevoir(devoir.id) },
                )
<<<<<<< HEAD
=======
                }
>>>>>>> origin/main
            }
        }

        if (restants.isEmpty()) {
            item {
                CarteDémo {
                    Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            "Tout est fait",
                            style = MaterialTheme.typography.titleMedium,
                            color = RegistreTheme.colors.ink,
                        )
                        Text(
                            "Aucun devoir en attente. Profite de ta soirée.",
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                }
            }
        }

        if (faits.isNotEmpty()) {
            item { SectionTitreDémo("Déjà fait") }
            items(faits, key = { "fait-${it.id}" }) { devoir ->
<<<<<<< HEAD
=======
                Box(Modifier.animateItem()) {
>>>>>>> origin/main
                CarteDevoirDémo(
                    devoir = devoir,
                    aujourdhui = données.aujourdhui,
                    accent = accent,
                    fait = true,
                    onBasculer = { onBasculerFait(devoir.id, false) },
                    onOuvrir = { onOuvrirDevoir(devoir.id) },
                )
<<<<<<< HEAD
=======
                }
>>>>>>> origin/main
            }        }
    }
}

@Composable
private fun SynthèseDevoirs(restants: List<DevoirDémo>, aujourdhui: LocalDate, accent: GwsAccent) {
    val aujourdHui = restants.count { it.échéance == aujourdhui }
    val demain = restants.count { it.échéance == aujourdhui.plusDays(1) }
    val enRetard = restants.count { it.échéance.isBefore(aujourdhui) }
    val message = when {
        enRetard > 0 -> "$enRetard en retard"
        aujourdHui > 0 -> "$aujourdHui pour aujourd'hui"
        demain > 0 -> "$demain pour demain"
        else -> "Rien d'urgent"
    }
<<<<<<< HEAD
=======
    val compte by animateIntAsState(restants.size, tween(480), label = "compteDevoirs")
>>>>>>> origin/main
    CarteDémo {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(dégradéDoux(accent))
                .padding(horizontal = 18.dp, vertical = 16.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Column {
                ChiffreFort(
<<<<<<< HEAD
                    texte = restants.size.toString(),
=======
                    texte = compte.toString(),
>>>>>>> origin/main
                    couleur = accent.teinte,
                    taille = 34.sp,
                )
                Text(
                    text = if (restants.size > 1) "devoirs à faire" else "devoir à faire",
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.ink,
                )
            }
            Box(Modifier.width(1.dp).height(38.dp).background(RegistreTheme.colors.sage))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(
                    text = message,
                    style = MaterialTheme.typography.titleMedium,
                    color = if (enRetard > 0) RegistreTheme.colors.redPen else RegistreTheme.colors.ink,
                )
                Text(
                    text = restants.firstOrNull()?.let { "Prochain : ${it.matière}" } ?: "Aucune échéance",
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
        }
    }
}

@Composable
private fun ÉchéanceDémo(jour: LocalDate, aujourdhui: LocalDate) {
    val enRetard = jour.isBefore(aujourdhui)
    Row(
        modifier = Modifier.padding(top = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        Text(
            text = jour.échéanceRelative(aujourdhui),
            style = MaterialTheme.typography.titleSmall,
            color = if (enRetard) RegistreTheme.colors.redPen else RegistreTheme.colors.ink,
        )
        if (enRetard) {
            PuceDémo("En retard", accent = GwsAccent(
                RegistreTheme.colors.redPen,
                RegistreTheme.colors.redPen.copy(alpha = 0.12f),
                RegistreTheme.colors.redPen,
            ))
        }
    }
}

@Composable
private fun CarteDevoirDémo(
    devoir: DevoirDémo,
    aujourdhui: LocalDate,
    accent: GwsAccent,
    fait: Boolean,
    onBasculer: () -> Unit,
    onOuvrir: () -> Unit,
) {
<<<<<<< HEAD
    CarteDémo {
=======
    CarteDémo(modifier = Modifier.morphDevoir(devoir.id)) {
>>>>>>> origin/main
        Row(
            modifier = Modifier.fillMaxWidth().padding(start = 6.dp, end = 14.dp, top = 8.dp, bottom = 12.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Checkbox(
                checked = fait,
                onCheckedChange = { onBasculer() },
                colors = CheckboxDefaults.colors(
                    checkedColor = accent.teinte,
                    checkmarkColor = RegistreTheme.colors.page,
                ),
            )
            Column(
                Modifier
                    .weight(1f)
                    .clickable(onClick = onOuvrir)
                    .padding(vertical = 4.dp),
                verticalArrangement = Arrangement.spacedBy(5.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    PuceDémo(devoir.matière, accent)
                    if (devoir.échéance.isBefore(aujourdhui) && !fait) {
                        Text(
                            "à rendre",
                            style = MaterialTheme.typography.labelSmall,
                            color = RegistreTheme.colors.redPen,
                        )
                    }
                    if (devoir.piècesJointes.isNotEmpty()) {
                        Text(
                            "📎 ${devoir.piècesJointes.size}",
                            style = MaterialTheme.typography.labelSmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                }
                Text(
                    text = devoir.titre,
                    style = MaterialTheme.typography.titleMedium,
                    color = if (fait) RegistreTheme.colors.chalk else RegistreTheme.colors.ink,
                    textDecoration = if (fait) TextDecoration.LineThrough else TextDecoration.None,
                )
                Text(
                    text = devoir.consigne,
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                )
                Text(
                    text = "Ouvrir le devoir",
                    style = MaterialTheme.typography.labelSmall,
                    color = accent.teinte,
                )
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Examens
// ---------------------------------------------------------------------------

@Composable
internal fun ÉcranExamensDémo(
    données: DonneesDémo,
    accent: GwsAccent,
    onOuvrirExamen: (String) -> Unit,
) {
    val prochain = données.prochainExamen()
    val àVenir = données.examens.filter { !it.date.isBefore(données.aujourdhui) }.sortedBy { it.date }
    val passés = données.examens.filter { it.date.isBefore(données.aujourdhui) }

    LazyColumn(contentPadding = PaddingListe, verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            EnTêteDémo(
                titre = "Examens",
                sousTitre = "Les contrôles et évaluations à venir",
                accent = accent,
            )
        }
        if (prochain != null) {
            item { ProchainExamenDémo(prochain, données.aujourdhui, accent) }
        }
        if (àVenir.isNotEmpty()) {
            item { SectionTitreDémo("À venir") }
            items(àVenir, key = { it.id }) { examen ->
<<<<<<< HEAD
                CarteExamenDémo(examen, données.aujourdhui, accent) { onOuvrirExamen(examen.id) }
=======
                Box(Modifier.animateItem()) {
                    CarteExamenDémo(examen, données.aujourdhui, accent) { onOuvrirExamen(examen.id) }
                }
>>>>>>> origin/main
            }
        }
        if (passés.isNotEmpty()) {
            item { SectionTitreDémo("Passés") }
            items(passés, key = { it.id }) { examen ->
<<<<<<< HEAD
                CarteExamenDémo(examen, données.aujourdhui, accent, passé = true) { onOuvrirExamen(examen.id) }
=======
                Box(Modifier.animateItem()) {
                    CarteExamenDémo(examen, données.aujourdhui, accent, passé = true) { onOuvrirExamen(examen.id) }
                }
>>>>>>> origin/main
            }
        }
    }
}

@Composable
private fun ProchainExamenDémo(examen: ExamenDémo, aujourdhui: LocalDate, accent: GwsAccent) {
    val jours = examen.date.joursDepuis(aujourdhui)
    val décompte = when (jours) {
        0L -> "Aujourd'hui"
        1L -> "Demain"
        else -> "Dans $jours jours"
    }
    Surface(
        modifier = Modifier.fillMaxWidth(),
        shape = PageShape,
        color = accent.conteneur,
        border = BorderStroke(1.dp, accent.teinte.copy(alpha = 0.35f)),
    ) {
        Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(
                text = "PROCHAIN EXAMEN",
                style = MaterialTheme.typography.labelMedium,
                color = accent.surConteneur,
            )
            Text(
                text = examen.titre,
                style = MaterialTheme.typography.headlineSmall,
                color = RegistreTheme.colors.ink,
            )
            Text(
                text = "${examen.date.dateLongue()} · $décompte",
                style = MaterialTheme.typography.titleSmall,
                color = accent.teinte,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                LigneInfo(examen.heure, Icons.Rounded.AccessTime)
                LigneInfo(examen.salle, Icons.Rounded.Place)
            }
        }
    }
}

@Composable
private fun CarteExamenDémo(
    examen: ExamenDémo,
    aujourdhui: LocalDate,
    accent: GwsAccent,
    passé: Boolean = false,
    onOuvrir: () -> Unit,
) {
    val alpha = if (passé) 0.55f else 1f
    CarteDémo {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(onClick = onOuvrir)
                .padding(14.dp),
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Surface(
                shape = AnnotationShape,
                color = RegistreTheme.colors.sage.copy(alpha = alpha),
            ) {
                Column(
                    modifier = Modifier.width(54.dp).padding(vertical = 8.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = examen.date.dayOfMonth.toString(),
                        style = MaterialTheme.typography.headlineSmall,
                        color = accent.teinte.copy(alpha = alpha),
                    )
                    Text(
                        text = examen.date.moisCourt().uppercase(),
                        style = MaterialTheme.typography.labelSmall,
                        color = RegistreTheme.colors.chalk.copy(alpha = alpha),
                    )
                }
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                Text(
                    text = examen.titre,
                    style = MaterialTheme.typography.titleMedium,
                    color = RegistreTheme.colors.ink.copy(alpha = alpha),
                )
                PuceDémo(examen.matière, accent)
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    LigneInfo(examen.heure, Icons.Rounded.AccessTime)
                    LigneInfo(examen.salle, Icons.Rounded.Place)
                    LigneInfo(examen.durée, Icons.Rounded.Event)
                }
                examen.chapitres.forEach { chapitre ->
                    Text(
                        text = "• $chapitre",
                        style = MaterialTheme.typography.bodySmall,
                        color = RegistreTheme.colors.chalk.copy(alpha = alpha),
                    )
                }
                if (examen.copieId != null) {
                    PuceDémo("Ma copie corrigée", accent)
                }
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

@Composable
internal fun ÉcranNotesDémo(
    données: DonneesDémo,
    accent: GwsAccent,
    onOuvrirCopie: (String) -> Unit,
) {
    LazyColumn(contentPadding = PaddingListe, verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            EnTêteDémo(
                titre = "Notes",
                sousTitre = "Second trimestre · ${données.profil.classe}",
                accent = accent,
            )
        }
        item { MoyenneGénéraleDémo(données.moyenneGénérale, accent) }
        item { SectionTitreDémo("Par matière") }
        items(données.matières, key = { it.matière }) { matière ->
<<<<<<< HEAD
            CarteMatièreDémo(matière, accent, onOuvrirCopie)
=======
            Box(Modifier.animateItem()) {
                CarteMatièreDémo(matière, accent, onOuvrirCopie)
            }
>>>>>>> origin/main
        }
    }
}

@Composable
private fun MoyenneGénéraleDémo(moyenne: Double, accent: GwsAccent) {
<<<<<<< HEAD
=======
    val animée by animateFloatAsState(moyenne.toFloat(), tween(750), label = "moyenne")
>>>>>>> origin/main
    CarteDémo {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(dégradéDoux(accent))
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "MOYENNE GÉNÉRALE",
                style = MaterialTheme.typography.labelMedium,
                color = RegistreTheme.colors.chalk,
            )
            Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
<<<<<<< HEAD
                ChiffreFort(formatNote(moyenne), couleur = accent.teinte, taille = 44.sp)
=======
                ChiffreFort(formatNote(animée.toDouble()), couleur = accent.teinte, taille = 44.sp)
>>>>>>> origin/main
                Text(
                    text = "/ 20",
                    style = MaterialTheme.typography.titleMedium,
                    color = RegistreTheme.colors.chalk,
                    modifier = Modifier.padding(bottom = 8.dp),
                )
            }
            LinearProgressIndicator(
<<<<<<< HEAD
                progress = { (moyenne / 20.0).toFloat().coerceIn(0f, 1f) },
=======
                progress = { (animée / 20f).coerceIn(0f, 1f) },
>>>>>>> origin/main
                modifier = Modifier.fillMaxWidth().height(8.dp).clip(CircleShape),
                color = accent.teinte,
                trackColor = RegistreTheme.colors.page,
            )
            Text(
                text = "8 matières évaluées · moyenne des matières",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
            )
        }
    }
}

@Composable
private fun CarteMatièreDémo(
    matière: MatièreNotesDémo,
    accent: GwsAccent,
    onOuvrirCopie: (String) -> Unit,
) {
    CarteDémo {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text(
                        text = matière.matière,
                        style = MaterialTheme.typography.titleMedium,
                        color = RegistreTheme.colors.ink,
                    )
                    Text(
                        text = matière.professeur,
                        style = MaterialTheme.typography.bodySmall,
                        color = RegistreTheme.colors.chalk,
                    )
                }
                Surface(shape = AnnotationShape, color = accent.conteneur) {
                    Text(
                        text = "${formatNote(matière.moyenne)} / 20",
                        style = MaterialTheme.typography.titleSmall,
                        color = accent.surConteneur,
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                    )
                }
            }
            HorizontalDivider(
                modifier = Modifier.padding(vertical = 8.dp),
                color = RegistreTheme.colors.sage,
            )
            matière.évaluations.forEach { évaluation ->
                val copieId = évaluation.copieId
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(AnnotationShape)
                        .then(
                            if (copieId != null) {
                                Modifier.clickable { onOuvrirCopie(copieId) }
                            } else {
                                Modifier
                            },
                        )
                        .padding(vertical = 5.dp, horizontal = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(Modifier.weight(1f)) {
                        Text(
                            text = évaluation.titre,
                            style = MaterialTheme.typography.bodyMedium,
                            color = RegistreTheme.colors.ink,
                        )
                        if (copieId != null) {
                            Text(
                                text = "Voir ma copie corrigée",
                                style = MaterialTheme.typography.labelSmall,
                                color = accent.teinte,
                            )
                        }
                    }
                    if (évaluation.coefficient > 1) {
                        Text(
                            text = "coef. ${évaluation.coefficient}",
                            style = MaterialTheme.typography.labelSmall,
                            color = RegistreTheme.colors.chalk,
                            modifier = Modifier.padding(end = 10.dp),
                        )
                    }
                    Text(
                        text = "${formatNote(évaluation.note)} / ${évaluation.barème.toInt()}",
                        style = MaterialTheme.typography.titleSmall,
                        color = RegistreTheme.colors.ink,
                    )
                }
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Calendrier
// ---------------------------------------------------------------------------

@Composable
internal fun ÉcranCalendrierDémo(
    données: DonneesDémo,
    accents: Map<String, GwsAccent>,
    onOuvrirDevoir: (String) -> Unit,
    onOuvrirExamen: (String) -> Unit,
) {
    val accent = accents.getValue("calendrier")
    var mois by remember { mutableStateOf(YearMonth.from(données.aujourdhui)) }
    var sélection by remember { mutableStateOf(données.aujourdhui) }

    val élémentsDuMois = remember(mois, données) {
        données.élémentsCalendrier().filter { YearMonth.from(it.date) == mois }
    }
    val parJour = remember(élémentsDuMois) { élémentsDuMois.groupBy { it.date } }
    val élémentsSélection = données.élémentsDuJour(sélection)

    LazyColumn(contentPadding = PaddingListe, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        item {
            EnTêteDémo(
                titre = "Calendrier",
                sousTitre = "Devoirs, examens et événements de l'école",
                accent = accent,
            )
        }
        item {
            LigneMois(
                mois = mois,
                accent = accent,
                onPrécédent = {
                    mois = mois.minusMonths(1)
                    sélection = mois.atDay(1)
                },
                onSuivant = {
                    mois = mois.plusMonths(1)
                    sélection = mois.atDay(1)
                },
                onAujourdhui = {
                    mois = YearMonth.from(données.aujourdhui)
                    sélection = données.aujourdhui
                },
            )
        }
        item {
<<<<<<< HEAD
            GrilleMois(
                mois = mois,
                aujourdhui = données.aujourdhui,
                sélection = sélection,
                parJour = parJour,
                accent = accent,
                accents = accents,
                onChoisir = { sélection = it },
            )
=======
            AnimatedContent(
                targetState = mois,
                transitionSpec = {
                    if (targetState > initialState) {
                        (slideInHorizontally(tween(320)) { it / 3 } + fadeIn(tween(200))) togetherWith
                            (slideOutHorizontally(tween(320)) { -it / 3 } + fadeOut(tween(140)))
                    } else {
                        (slideInHorizontally(tween(320)) { -it / 3 } + fadeIn(tween(200))) togetherWith
                            (slideOutHorizontally(tween(320)) { it / 3 } + fadeOut(tween(140)))
                    }
                },
                label = "mois",
            ) { m ->
                GrilleMois(
                    mois = m,
                    aujourdhui = données.aujourdhui,
                    sélection = sélection,
                    parJour = if (m == mois) parJour else emptyMap(),
                    accent = accent,
                    accents = accents,
                    onChoisir = { sélection = it },
                )
            }
>>>>>>> origin/main
        }
        item { LégendeDémo(accents) }
        item { SectionTitreDémo("${sélection.dateLongue()}") }
        if (élémentsSélection.isEmpty()) {
            item {
                Text(
                    "Rien de prévu ce jour-là.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = RegistreTheme.colors.chalk,
                    modifier = Modifier.padding(vertical = 6.dp),
                )
            }
        } else {
            items(élémentsSélection, key = { cléÉlément(it) }) { élément ->
<<<<<<< HEAD
=======
                Box(Modifier.animateItem()) {
>>>>>>> origin/main
                LigneÉlémentDémo(
                    élément = élément,
                    accents = accents,
                    onOuvrir = when (élément) {
                        is ÉlémentCalendrier.Devoir -> ({ onOuvrirDevoir(élément.devoir.id) })
                        is ÉlémentCalendrier.Examen -> ({ onOuvrirExamen(élément.examen.id) })
                        is ÉlémentCalendrier.Événement -> null
                    },
                )
<<<<<<< HEAD
=======
                }
>>>>>>> origin/main
            }
        }
    }
}

@Composable
private fun LigneMois(
    mois: YearMonth,
    accent: GwsAccent,
    onPrécédent: () -> Unit,
    onSuivant: () -> Unit,
    onAujourdhui: () -> Unit,
) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = onPrécédent) {
            Icon(Icons.Rounded.ChevronLeft, contentDescription = "Mois précédent", tint = RegistreTheme.colors.ink)
        }
        Text(
            text = mois.titreMois(),
            style = MaterialTheme.typography.titleLarge,
            color = RegistreTheme.colors.ink,
            modifier = Modifier.weight(1f),
        )
        TextButton(onClick = onAujourdhui) {
            Text("Aujourd'hui", color = accent.teinte)
        }
        IconButton(onClick = onSuivant) {
            Icon(Icons.Rounded.ChevronRight, contentDescription = "Mois suivant", tint = RegistreTheme.colors.ink)
        }
    }
}

@Composable
private fun GrilleMois(
    mois: YearMonth,
    aujourdhui: LocalDate,
    sélection: LocalDate,
    parJour: Map<LocalDate, List<ÉlémentCalendrier>>,
    accent: GwsAccent,
    accents: Map<String, GwsAccent>,
    onChoisir: (LocalDate) -> Unit,
) {
    val premier = mois.atDay(1)
    val décalage = (premier.dayOfWeek.value + 6) % 7
    val nombreJours = mois.lengthOfMonth()
    val lignes = (décalage + nombreJours + 6) / 7
    val lettres = listOf("L", "M", "M", "J", "V", "S", "D")

    Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Row(Modifier.fillMaxWidth()) {
            lettres.forEach { lettre ->
                Text(
                    text = lettre,
                    style = MaterialTheme.typography.labelSmall,
                    color = RegistreTheme.colors.chalk,
                    modifier = Modifier.weight(1f),
                    textAlign = androidx.compose.ui.text.style.TextAlign.Center,
                )
            }
        }
        repeat(lignes) { ligne ->
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                repeat(7) { colonne ->
                    val index = ligne * 7 + colonne - décalage
                    if (index in 0 until nombreJours) {
                        val jour = mois.atDay(index + 1)
                        CelluleJourDémo(
                            jour = jour,
                            estAujourdhui = jour == aujourdhui,
                            estSélectionné = jour == sélection,
                            éléments = parJour[jour].orEmpty(),
                            accent = accent,
                            accents = accents,
                            onChoisir = { onChoisir(jour) },
                            modifier = Modifier.weight(1f),
                        )
                    } else {
                        Spacer(Modifier.weight(1f))
                    }
                }
            }
        }
    }
}

@Composable
private fun CelluleJourDémo(
    jour: LocalDate,
    estAujourdhui: Boolean,
    estSélectionné: Boolean,
    éléments: List<ÉlémentCalendrier>,
    accent: GwsAccent,
    accents: Map<String, GwsAccent>,
    onChoisir: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val fond = when {
        estSélectionné -> accent.conteneur
        estAujourdhui -> RegistreTheme.colors.sage
        else -> Color.Transparent
    }
    Column(
        modifier = modifier
            .height(52.dp)
            .clip(AnnotationShape)
            .background(fond)
            .clickable(onClick = onChoisir)
            .padding(vertical = 5.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.spacedBy(3.dp),
    ) {
        Text(
            text = jour.dayOfMonth.toString(),
            style = MaterialTheme.typography.bodyMedium,
            color = if (estSélectionné) accent.surConteneur else RegistreTheme.colors.ink,
            fontWeight = if (estAujourdhui || estSélectionné) FontWeight.Bold else FontWeight.Normal,
        )
        Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
            typesPrésents(éléments, accents).take(3).forEach { couleur ->
                Box(Modifier.size(4.dp).clip(CircleShape).background(couleur))
            }
        }
    }
}

/** Couleur de chaque famille d'élément, sans doublon, dans l'ordre devoir/examen/événement. */
@Composable
private fun typesPrésents(
    éléments: List<ÉlémentCalendrier>,
    accents: Map<String, GwsAccent>,
): List<Color> = buildList {
    if (éléments.any { it is ÉlémentCalendrier.Devoir }) add(accents.getValue("devoirs").teinte)
    if (éléments.any { it is ÉlémentCalendrier.Examen }) add(RegistreTheme.colors.redPen)
    if (éléments.any { it is ÉlémentCalendrier.Événement }) add(accents.getValue("registre").teinte)
}

@Composable
private fun LégendeDémo(accents: Map<String, GwsAccent>) {
    Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = Alignment.CenterVertically) {
        LégendePoint(accents.getValue("devoirs").teinte, "Devoir")
        LégendePoint(RegistreTheme.colors.redPen, "Examen")
        LégendePoint(accents.getValue("registre").teinte, "Événement")
    }
}

@Composable
private fun LégendePoint(couleur: Color, label: String) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
        Box(Modifier.size(6.dp).clip(CircleShape).background(couleur))
        Text(label, style = MaterialTheme.typography.labelSmall, color = RegistreTheme.colors.chalk)
    }
}

private fun cléÉlément(élément: ÉlémentCalendrier): String = when (élément) {
    is ÉlémentCalendrier.Devoir -> "d-${élément.devoir.id}"
    is ÉlémentCalendrier.Examen -> "x-${élément.examen.id}"
    is ÉlémentCalendrier.Événement -> "e-${élément.événement.id}"
}

@Composable
private fun LigneÉlémentDémo(
    élément: ÉlémentCalendrier,
    accents: Map<String, GwsAccent>,
    onOuvrir: (() -> Unit)?,
) {
    val couleur = when (élément) {
        is ÉlémentCalendrier.Devoir -> accents.getValue("devoirs").teinte
        is ÉlémentCalendrier.Examen -> RegistreTheme.colors.redPen
        is ÉlémentCalendrier.Événement -> accents.getValue("registre").teinte
    }
    val type = when (élément) {
        is ÉlémentCalendrier.Devoir -> "Devoir · ${élément.devoir.matière}"
        is ÉlémentCalendrier.Examen -> "Examen · ${élément.examen.matière}"
        is ÉlémentCalendrier.Événement -> élément.événement.catégorie
    }
    CarteDémo {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .then(if (onOuvrir != null) Modifier.clickable(onClick = onOuvrir) else Modifier)
                .padding(14.dp),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Box(Modifier.padding(top = 5.dp).size(8.dp).clip(CircleShape).background(couleur))
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                Text(
                    text = titreCalendrier(élément),
                    style = MaterialTheme.typography.titleMedium,
                    color = RegistreTheme.colors.ink,
                )
                Text(
                    text = type,
                    style = MaterialTheme.typography.labelSmall,
                    color = couleur,
                )
                when (élément) {
                    is ÉlémentCalendrier.Devoir -> Text(
                        text = élément.devoir.consigne,
                        style = MaterialTheme.typography.bodySmall,
                        color = RegistreTheme.colors.chalk,
                    )
                    is ÉlémentCalendrier.Examen -> Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        LigneInfo(élément.examen.heure, Icons.Rounded.AccessTime)
                        LigneInfo(élément.examen.salle, Icons.Rounded.Place)
                    }
                    is ÉlémentCalendrier.Événement -> {
                        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            élément.événement.heure?.let { LigneInfo(it, Icons.Rounded.AccessTime) }
                            LigneInfo(élément.événement.lieu, Icons.Rounded.Place)
                        }
                        Text(
                            text = élément.événement.description,
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                }
                if (onOuvrir != null) {
                    Text(
                        text = "Ouvrir le détail",
                        style = MaterialTheme.typography.labelSmall,
                        color = couleur,
                    )
                }
            }
        }
    }
}

// ---------------------------------------------------------------------------
// Cours
// ---------------------------------------------------------------------------

@Composable
internal fun ÉcranCoursDémo(données: DonneesDémo, accent: GwsAccent) {
    val jours = listOf(
        DayOfWeek.MONDAY to "Lundi",
        DayOfWeek.TUESDAY to "Mardi",
        DayOfWeek.WEDNESDAY to "Mercredi",
        DayOfWeek.THURSDAY to "Jeudi",
        DayOfWeek.FRIDAY to "Vendredi",
        DayOfWeek.SATURDAY to "Samedi",
        DayOfWeek.SUNDAY to "Dimanche",
    )

    LazyColumn(contentPadding = PaddingListe, verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            EnTêteDémo(
                titre = "Cours",
                sousTitre = "Emploi du temps de la semaine",
                accent = accent,
            )
        }
        jours.forEach { (jour, nom) ->
            val créneaux = données.emploiDuTemps.filter { it.jour == jour }
            if (créneaux.isNotEmpty()) {
                item(key = "jour-$jour") {
                    val estAujourdhui = données.aujourdhui.dayOfWeek == jour
                    JourCoursDémo(
                        nom = nom,
                        créneaux = créneaux,
                        estAujourdhui = estAujourdhui,
                        accent = accent,
                    )
                }
            }
        }
    }
}

@Composable
private fun JourCoursDémo(
    nom: String,
    créneaux: List<CréneauDémo>,
    estAujourdhui: Boolean,
    accent: GwsAccent,
) {
    CarteDémo {
        Column(Modifier.fillMaxWidth().padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = nom,
                    style = MaterialTheme.typography.titleMedium,
                    color = RegistreTheme.colors.ink,
                )
                if (estAujourdhui) {
                    PuceDémo("Aujourd'hui", accent)
                }
                Spacer(Modifier.weight(1f))
                Text(
                    text = "${créneaux.size} cours",
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
            créneaux.forEach { créneau ->
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.Top,
                ) {
                    Column(Modifier.width(62.dp)) {
                        Text(
                            text = créneau.début,
                            style = MaterialTheme.typography.titleSmall,
                            color = accent.teinte,
                        )
                        Text(
                            text = créneau.fin,
                            style = MaterialTheme.typography.labelSmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                    Box(
                        Modifier
                            .padding(top = 4.dp)
                            .size(width = 3.dp, height = 34.dp)
                            .clip(AnnotationShape)
                            .background(accent.conteneur),
                    )
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                        Text(
                            text = créneau.matière,
                            style = MaterialTheme.typography.bodyLarge,
                            color = RegistreTheme.colors.ink,
                        )
                        Text(
                            text = "${créneau.salle} · ${créneau.professeur}",
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                }
            }
        }
    }
}
