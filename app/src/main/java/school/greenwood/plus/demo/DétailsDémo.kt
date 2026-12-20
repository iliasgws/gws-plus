package school.greenwood.plus.demo

<<<<<<< HEAD
=======
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
>>>>>>> origin/main
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.AccessTime
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.Event
import androidx.compose.material.icons.rounded.Image
import androidx.compose.material.icons.rounded.Place
import androidx.compose.material.icons.rounded.TextDecrease
import androidx.compose.material.icons.rounded.TextIncrease
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
<<<<<<< HEAD
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
=======
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
>>>>>>> origin/main
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
<<<<<<< HEAD
=======
import androidx.compose.ui.graphics.graphicsLayer
>>>>>>> origin/main
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import school.greenwood.plus.ui.theme.AnnotationShape
<<<<<<< HEAD
import school.greenwood.plus.ui.theme.GwsAccent
import school.greenwood.plus.ui.theme.PageShape
import school.greenwood.plus.ui.theme.RegistreTheme
=======
import school.greenwood.plus.ui.theme.ControlShape
import school.greenwood.plus.ui.theme.GwsAccent
import school.greenwood.plus.ui.theme.PageShape
import school.greenwood.plus.ui.theme.RegistreTheme
import school.greenwood.plus.ui.components.GlassSurface
>>>>>>> origin/main

/*
 * Les écrans de détail de la démonstration : un devoir ouvert, un examen
 * ouvert, et la lecture d'une pièce jointe ou d'une copie corrigée.
 *
 * Une « copie » n'est pas une image : elle est dessinée en Compose, page
 * blanche, réponses en encre bleue, corrections en rouge. Elle reste nette
 * à toutes les tailles et ne dépend d'aucun fichier.
 */

/** L'écran affiché au-dessus des onglets, dans une petite pile locale. */
internal sealed interface ÉcranDémo {
    data class Devoir(val id: String) : ÉcranDémo

    data class Examen(val id: String) : ÉcranDémo

    data class Lecture(
        val titre: String,
        val sousTitre: String,
        val page: PageDémo,
        val note: Double? = null,
        val barème: Double = 20.0,
        val appréciation: String? = null,
    ) : ÉcranDémo
}

private val Encrage = Color(0xFF23356F)
private val Papier = Color(0xFFFFFDF6)

<<<<<<< HEAD
@Composable
internal fun BarreRetour(titre: String, onRetour: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        IconButton(onClick = onRetour) {
            Icon(
                imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                contentDescription = "Retour",
                tint = RegistreTheme.colors.ink,
            )
        }
        Text(
            text = titre,
            style = MaterialTheme.typography.titleLarge,
            color = RegistreTheme.colors.ink,
        )
=======
// Le papier garde ses couleurs propres, même en thème sombre : une copie
// photographiée reste blanche, et l'encre doit y rester lisible.
private val EncrePage = Color(0xFF1B1B1F)
private val EncreDouce = Color(0xFF6E6E73)
private val TraitPage = Color(0xFFE4DED0)
private val RougeProf = Color(0xFFB23A2E)

@Composable
internal fun BarreRetour(titre: String, onRetour: () -> Unit, modifier: Modifier = Modifier) {
    GlassSurface(
        modifier = modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 6.dp)
            .rimVerre(18.dp),
        shape = ControlShape,
        floating = true,
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(horizontal = 4.dp, vertical = 2.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            IconButton(onClick = onRetour) {
                Icon(
                    imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                    contentDescription = "Retour",
                    tint = RegistreTheme.colors.ink,
                )
            }
            Text(
                text = titre,
                style = MaterialTheme.typography.titleLarge,
                color = RegistreTheme.colors.ink,
            )
        }
>>>>>>> origin/main
    }
}

// ---------------------------------------------------------------------------
// Devoir ouvert
// ---------------------------------------------------------------------------

@Composable
internal fun ÉcranDétailDevoir(
    données: DonneesDémo,
    devoirId: String,
    accent: GwsAccent,
    fait: Boolean,
    onRetour: () -> Unit,
    onLirePièce: (PièceJointeDémo) -> Unit,
) {
    val devoir = données.devoirs.firstOrNull { it.id == devoirId } ?: return
    val retard = devoir.échéance.isBefore(données.aujourdhui) && !fait

<<<<<<< HEAD
    LazyColumn(
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item { BarreRetour("Devoir", onRetour) }
        item {
            CarteDémo {
=======
    Box(Modifier.fillMaxSize()) {
    LazyColumn(
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 76.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item {
            CarteDémo(modifier = Modifier.morphDevoir(devoir.id)) {
>>>>>>> origin/main
                Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    PuceDémo(devoir.matière, accent)
                    Text(
                        text = devoir.titre,
                        style = MaterialTheme.typography.headlineSmall,
                        color = RegistreTheme.colors.ink,
                    )
                    Text(
                        text = devoir.échéance.échéanceRelative(données.aujourdhui),
                        style = MaterialTheme.typography.titleSmall,
                        color = if (retard) RegistreTheme.colors.redPen else accent.teinte,
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        PuceDémo(if (fait) "Fait" else "À faire", accent)
                        if (retard) PuceDémo("En retard", accent = rouge())
                    }
                }
            }
        }
        item {
            Text(
                text = "CONSIGNE",
                style = MaterialTheme.typography.labelMedium,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 8.dp),
            )
        }
        item {
            CarteDémo {
                Text(
                    text = devoir.consigne,
                    style = MaterialTheme.typography.bodyLarge,
                    color = RegistreTheme.colors.ink,
                    modifier = Modifier.padding(18.dp),
                )
            }
        }
        if (devoir.piècesJointes.isNotEmpty()) {
            item {
                Text(
                    text = "PIÈCES JOINTES",
                    style = MaterialTheme.typography.labelMedium,
                    color = RegistreTheme.colors.chalk,
                    modifier = Modifier.padding(top = 8.dp),
                )
            }
            items(devoir.piècesJointes, key = { it.id }) { pièce ->
                CartePièceJointe(pièce, accent) { onLirePièce(pièce) }
            }
        }
        item {
            Text(
                text = "Les pièces jointes sont fictives et s'ouvrent dans l'application. " +
                    "Aucun fichier n'est téléchargé.",
                style = MaterialTheme.typography.bodySmall,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 4.dp),
            )
        }
    }
<<<<<<< HEAD
=======
    BarreRetour("Devoir", onRetour, Modifier.align(Alignment.TopCenter))
    }
>>>>>>> origin/main
}

@Composable
private fun CartePièceJointe(pièce: PièceJointeDémo, accent: GwsAccent, onOuvrir: () -> Unit) {
    CarteDémo {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(onClick = onOuvrir)
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Surface(shape = AnnotationShape, color = accent.conteneur) {
                Icon(
                    imageVector = if (pièce.type == "Image") Icons.Rounded.Image else Icons.Rounded.Description,
                    contentDescription = null,
                    tint = accent.surConteneur,
                    modifier = Modifier.padding(9.dp).size(20.dp),
                )
            }
            Column(Modifier.weight(1f)) {
                Text(
                    text = pièce.nom,
                    style = MaterialTheme.typography.titleSmall,
                    color = RegistreTheme.colors.ink,
                )
                Text(
                    text = "${pièce.type} · ${pièce.taille}",
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
            Text(
                text = "Ouvrir",
                style = MaterialTheme.typography.labelLarge,
                color = accent.teinte,
            )
            Icon(
                imageVector = Icons.Rounded.ChevronRight,
                contentDescription = null,
                tint = RegistreTheme.colors.chalk,
                modifier = Modifier.size(18.dp),
            )
        }
    }
}

@Composable
private fun rouge(): GwsAccent = GwsAccent(
    RegistreTheme.colors.redPen,
    RegistreTheme.colors.redPen.copy(alpha = 0.12f),
    RegistreTheme.colors.redPen,
)

// ---------------------------------------------------------------------------
// Examen ouvert
// ---------------------------------------------------------------------------

@Composable
internal fun ÉcranDétailExamen(
    données: DonneesDémo,
    examenId: String,
    accent: GwsAccent,
    onRetour: () -> Unit,
    onLireCopie: (CopieDémo) -> Unit,
) {
    val examen = données.examens.firstOrNull { it.id == examenId } ?: return
    val copie = données.copieDe(examen)
    val passé = examen.date.isBefore(données.aujourdhui)

<<<<<<< HEAD
    LazyColumn(
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 4.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item { BarreRetour("Examen", onRetour) }
=======
    Box(Modifier.fillMaxSize()) {
    LazyColumn(
        contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 76.dp, bottom = 28.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
>>>>>>> origin/main
        item {
            CarteDémo {
                Column(Modifier.fillMaxWidth().padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    PuceDémo(examen.matière, accent)
                    Text(
                        text = examen.titre,
                        style = MaterialTheme.typography.headlineSmall,
                        color = RegistreTheme.colors.ink,
                    )
                    Text(
                        text = examen.date.dateLongue(),
                        style = MaterialTheme.typography.titleSmall,
                        color = if (passé) RegistreTheme.colors.chalk else accent.teinte,
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        LigneInfo(examen.heure, Icons.Rounded.AccessTime)
                        LigneInfo(examen.salle, Icons.Rounded.Place)
                        LigneInfo(examen.durée, Icons.Rounded.Event)
                    }
                }
            }
        }
        item {
            Text(
                text = "CHAPITRES À RÉVISER",
                style = MaterialTheme.typography.labelMedium,
                color = RegistreTheme.colors.chalk,
                modifier = Modifier.padding(top = 8.dp),
            )
        }
        item {
            CarteDémo {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    examen.chapitres.forEach { chapitre ->
                        Text(
                            text = "• $chapitre",
                            style = MaterialTheme.typography.bodyLarge,
                            color = RegistreTheme.colors.ink,
                        )
                    }
                }
            }
        }
        if (copie != null) {
            item {
                Text(
                    text = "MA COPIE",
                    style = MaterialTheme.typography.labelMedium,
                    color = RegistreTheme.colors.chalk,
                    modifier = Modifier.padding(top = 8.dp),
                )
            }
            item {
                CarteDémo {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onLireCopie(copie) }
                            .padding(16.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        NoteRonde(note = copie.note, barème = copie.barème)
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            Text(
                                text = "Copie corrigée",
                                style = MaterialTheme.typography.titleMedium,
                                color = RegistreTheme.colors.ink,
                            )
                            Text(
                                text = copie.appréciation,
                                style = MaterialTheme.typography.bodySmall,
                                color = RegistreTheme.colors.chalk,
                            )
                            Text(
                                text = "Ouvrir ma copie",
                                style = MaterialTheme.typography.labelLarge,
                                color = accent.teinte,
                                modifier = Modifier.padding(top = 4.dp),
                            )
                        }
                        Icon(
                            imageVector = Icons.Rounded.ChevronRight,
                            contentDescription = null,
                            tint = RegistreTheme.colors.chalk,
                        )
                    }
                }
            }
        } else {
            item {
                Text(
                    text = "La copie corrigée sera disponible après la correction.",
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
        }
    }
<<<<<<< HEAD
}

@Composable
private fun NoteRonde(note: Double, barème: Double) {
=======
    BarreRetour("Examen", onRetour, Modifier.align(Alignment.TopCenter))
    }
}

@Composable
private fun NoteRonde(
    note: Double,
    barème: Double,
    couleur: Color = RegistreTheme.colors.redPen,
) {
>>>>>>> origin/main
    Box(
        modifier = Modifier
            .size(60.dp)
            .clip(CircleShape)
<<<<<<< HEAD
            .border(2.dp, RegistreTheme.colors.redPen, CircleShape),
=======
            .border(2.dp, couleur, CircleShape),
>>>>>>> origin/main
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = formatNote(note),
                style = MaterialTheme.typography.titleLarge,
<<<<<<< HEAD
                color = RegistreTheme.colors.redPen,
=======
                color = couleur,
>>>>>>> origin/main
            )
            Text(
                text = "/ ${barème.toInt()}",
                style = MaterialTheme.typography.labelSmall,
<<<<<<< HEAD
                color = RegistreTheme.colors.redPen,
=======
                color = couleur,
>>>>>>> origin/main
            )
        }
    }
}

// ---------------------------------------------------------------------------
// Lecture d'une page (pièce jointe ou copie corrigée)
// ---------------------------------------------------------------------------

@Composable
internal fun ÉcranLecture(écran: ÉcranDémo.Lecture, onRetour: () -> Unit) {
    var facteur by remember { mutableFloatStateOf(1f) }
    val densité = LocalDensity.current
    val défilement = rememberScrollState()
<<<<<<< HEAD

    Column(Modifier.fillMaxSize().background(RegistreTheme.colors.paper)) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(start = 4.dp, end = 8.dp, top = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onRetour) {
                Icon(
                    imageVector = Icons.Rounded.Close,
                    contentDescription = "Fermer",
                    tint = RegistreTheme.colors.ink,
                )
            }
            Column(Modifier.weight(1f)) {
                Text(
                    text = écran.titre,
                    style = MaterialTheme.typography.titleMedium,
                    color = RegistreTheme.colors.ink,
                )
                Text(
                    text = écran.sousTitre,
                    style = MaterialTheme.typography.bodySmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
            IconButton(
                onClick = { facteur = (facteur - 0.25f).coerceAtLeast(1f) },
                enabled = facteur > 1f,
            ) {
                Icon(
                    imageVector = Icons.Rounded.TextDecrease,
                    contentDescription = "Réduire le texte",
                    tint = if (facteur > 1f) RegistreTheme.colors.ink else RegistreTheme.colors.chalk,
                )
            }
            IconButton(
                onClick = { facteur = (facteur + 0.25f).coerceAtMost(2f) },
                enabled = facteur < 2f,
            ) {
                Icon(
                    imageVector = Icons.Rounded.TextIncrease,
                    contentDescription = "Agrandir le texte",
                    tint = if (facteur < 2f) RegistreTheme.colors.ink else RegistreTheme.colors.chalk,
                )
            }
        }
        Text(
            text = "A+ agrandit le texte · A− le réduit",
            style = MaterialTheme.typography.labelSmall,
            color = RegistreTheme.colors.chalk,
            modifier = Modifier.padding(start = 20.dp, bottom = 6.dp),
        )

=======
    var apparu by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { apparu = true }
    val entrée by animateFloatAsState(if (apparu) 1f else 0f, tween(340), label = "page")

    Box(Modifier.fillMaxSize().background(RegistreTheme.colors.paper)) {
>>>>>>> origin/main
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(défilement)
<<<<<<< HEAD
                .padding(horizontal = 16.dp, vertical = 8.dp),
=======
                .padding(start = 16.dp, end = 16.dp, top = 96.dp, bottom = 24.dp),
>>>>>>> origin/main
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            CompositionLocalProvider(
                LocalDensity provides Density(densité.density * facteur, densité.fontScale),
            ) {
                Surface(
<<<<<<< HEAD
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(6.dp),
                    color = Papier,
                    shadowElevation = 2.dp,
                    border = BorderStroke(1.dp, RegistreTheme.colors.sage),
=======
                    modifier = Modifier
                        .fillMaxWidth()
                        .graphicsLayer {
                            alpha = entrée
                            scaleX = 0.97f + 0.03f * entrée
                            scaleY = 0.97f + 0.03f * entrée
                        },
                    shape = RoundedCornerShape(6.dp),
                    color = Papier,
                    shadowElevation = 2.dp,
                    border = BorderStroke(1.dp, TraitPage),
>>>>>>> origin/main
                ) {
                    Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(
                            text = écran.page.entête,
                            style = MaterialTheme.typography.labelSmall,
<<<<<<< HEAD
                            color = RegistreTheme.colors.chalk,
=======
                            color = EncreDouce,
>>>>>>> origin/main
                        )
                        Text(
                            text = écran.page.titre,
                            style = MaterialTheme.typography.titleLarge,
<<<<<<< HEAD
                            color = RegistreTheme.colors.ink,
                        )
                        HorizontalDivider(color = RegistreTheme.colors.sage)
=======
                            color = EncrePage,
                        )
                        HorizontalDivider(color = TraitPage)
>>>>>>> origin/main
                        écran.page.blocs.forEach { bloc ->
                            BlocPage(bloc)
                        }
                        if (écran.note != null) {
                            Row(
                                modifier = Modifier.fillMaxWidth().padding(top = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(14.dp),
                            ) {
<<<<<<< HEAD
                                NoteRonde(note = écran.note, barème = écran.barème)
=======
                                NoteRonde(note = écran.note, barème = écran.barème, couleur = RougeProf)
>>>>>>> origin/main
                                écran.appréciation?.let { texte ->
                                    Text(
                                        text = "Appréciation : $texte",
                                        style = MaterialTheme.typography.bodyMedium.copy(fontStyle = FontStyle.Italic),
<<<<<<< HEAD
                                        color = RegistreTheme.colors.redPen,
=======
                                        color = RougeProf,
>>>>>>> origin/main
                                    )
                                }
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(16.dp))
            Text(
                text = "Page de démonstration — aucun fichier réel.",
                style = MaterialTheme.typography.labelSmall,
                color = RegistreTheme.colors.chalk,
            )
            Spacer(Modifier.height(24.dp))
        }
<<<<<<< HEAD
=======
        BarreLecture(écran, facteur, onRetour, onAjuster = { facteur = it })
    }
}

@Composable
private fun BarreLecture(
    écran: ÉcranDémo.Lecture,
    facteur: Float,
    onRetour: () -> Unit,
    onAjuster: (Float) -> Unit,
) {
    GlassSurface(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 12.dp, vertical = 8.dp)
            .rimVerre(20.dp),
        shape = ControlShape,
        floating = true,
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(start = 4.dp, end = 8.dp, top = 2.dp, bottom = 2.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            IconButton(onClick = onRetour) {
                Icon(
                    imageVector = Icons.Rounded.Close,
                    contentDescription = "Fermer la lecture",
                    tint = RegistreTheme.colors.ink,
                )
            }
            Column(Modifier.weight(1f)) {
                Text(
                    text = écran.titre,
                    style = MaterialTheme.typography.titleSmall,
                    color = RegistreTheme.colors.ink,
                    maxLines = 2,
                )
                Text(
                    text = "${écran.sousTitre} · A+ agrandit",
                    style = MaterialTheme.typography.labelSmall,
                    color = RegistreTheme.colors.chalk,
                )
            }
            IconButton(onClick = { onAjuster((facteur - 0.25f).coerceAtLeast(1f)) }, enabled = facteur > 1f) {
                Icon(
                    imageVector = Icons.Rounded.TextDecrease,
                    contentDescription = "Réduire le texte",
                    tint = if (facteur > 1f) RegistreTheme.colors.ink else RegistreTheme.colors.chalk,
                )
            }
            IconButton(onClick = { onAjuster((facteur + 0.25f).coerceAtMost(2f)) }, enabled = facteur < 2f) {
                Icon(
                    imageVector = Icons.Rounded.TextIncrease,
                    contentDescription = "Agrandir le texte",
                    tint = if (facteur < 2f) RegistreTheme.colors.ink else RegistreTheme.colors.chalk,
                )
            }
        }
>>>>>>> origin/main
    }
}

@Composable
private fun BlocPage(bloc: BlocPageDémo) {
    when (bloc) {
        is BlocPageDémo.Texte -> Text(
            text = bloc.texte,
            style = MaterialTheme.typography.bodyMedium,
<<<<<<< HEAD
            color = RegistreTheme.colors.ink,
        )
        is BlocPageDémo.Encadré -> Surface(
            shape = AnnotationShape,
            color = RegistreTheme.colors.sage,
=======
            color = EncrePage,
        )
        is BlocPageDémo.Encadré -> Surface(
            shape = AnnotationShape,
            color = Color(0xFFF1EBDD),
>>>>>>> origin/main
        ) {
            Text(
                text = bloc.texte,
                style = MaterialTheme.typography.bodySmall,
<<<<<<< HEAD
                color = RegistreTheme.colors.ink,
=======
                color = EncrePage,
>>>>>>> origin/main
                modifier = Modifier.padding(10.dp),
            )
        }
        is BlocPageDémo.Question -> Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(
                text = "${bloc.numéro} ${bloc.énoncé}",
                style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
<<<<<<< HEAD
                color = RegistreTheme.colors.ink,
=======
                color = EncrePage,
>>>>>>> origin/main
            )
            bloc.réponse?.let { réponse ->
                Text(
                    text = réponse,
                    style = MaterialTheme.typography.bodyMedium.copy(fontStyle = FontStyle.Italic),
                    color = Encrage,
                )
            }
            bloc.juste?.let { juste ->
                Text(
                    text = if (juste) "✓ Juste" else "✗ À revoir",
                    style = MaterialTheme.typography.labelSmall,
<<<<<<< HEAD
                    color = if (juste) Color(0xFF2E7D32) else RegistreTheme.colors.redPen,
=======
                    color = if (juste) Color(0xFF2E7D32) else RougeProf,
>>>>>>> origin/main
                )
            }
            bloc.remarque?.let { remarque ->
                Text(
                    text = remarque,
                    style = MaterialTheme.typography.bodySmall.copy(fontStyle = FontStyle.Italic),
<<<<<<< HEAD
                    color = RegistreTheme.colors.redPen,
=======
                    color = RougeProf,
>>>>>>> origin/main
                )
            }
        }
    }
}
