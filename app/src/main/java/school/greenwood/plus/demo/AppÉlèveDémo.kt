package school.greenwood.plus.demo

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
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
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import school.greenwood.plus.ui.Onglet
import school.greenwood.plus.ui.components.BarreOnglets
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.GwsAccent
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

@Composable
fun AppÉlèveDémo() {
    val données = remember { DonneesDémo() }
    val accents = accentsDémo()
    var onglet by rememberSaveable { mutableStateOf("devoirs") }

    // Le retour ramène d'abord à Devoirs ; depuis Devoirs, il quitte l'app.
    BackHandler(enabled = onglet != "devoirs") { onglet = "devoirs" }

    Scaffold(
        containerColor = RegistreTheme.colors.paper,
        bottomBar = {
            BarreOnglets(
                onglets = OngletsDémo,
                routeSélectionnée = onglet,
                accents = accents,
                onOnglet = { onglet = it },
            )
        },
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(padding)
                .statusBarsPadding(),
        ) {
            BandeauDémo()
            Box(Modifier.fillMaxWidth()) {
                when (onglet) {
                    "devoirs" -> ÉcranDevoirsDémo(données, accents.getValue("devoirs"))
                    "examens" -> ÉcranExamensDémo(données, accents.getValue("examens"))
                    "notes" -> ÉcranNotesDémo(données, accents.getValue("notes"))
                    "calendrier" -> ÉcranCalendrierDémo(données, accents)
                    "cours" -> ÉcranCoursDémo(données, accents.getValue("cours"))
                }
            }
        }
    }
}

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

/** Une surface de contenu blanche, rayon 24 dp, comme les cartes de l'app. */
@Composable
internal fun CarteDémo(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(24.dp),
        color = RegistreTheme.colors.page,
    ) { content() }
}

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
