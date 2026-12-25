package school.greenwood.plus.ui.screens.documents

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Attachment
import androidx.compose.material.icons.rounded.Download
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.getValue
import androidx.compose.runtime.setValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import school.greenwood.plus.model.Attachment
import school.greenwood.plus.ui.FicheOuverte
import school.greenwood.plus.ui.components.BandeauErreur
import school.greenwood.plus.ui.components.ErrorInline
import school.greenwood.plus.ui.components.GlassButton as Button
import school.greenwood.plus.ui.components.GlassIconButton as IconButton
import school.greenwood.plus.ui.components.GwsCard
import school.greenwood.plus.ui.components.GwsLoadingIndicator
import school.greenwood.plus.ui.components.Puce
import school.greenwood.plus.ui.components.SectionLabel
import school.greenwood.plus.ui.theme.ControlShape
import school.greenwood.plus.ui.theme.PageShape
import school.greenwood.plus.ui.theme.RegistreTheme
import school.greenwood.plus.ui.theme.tabulaire
import school.greenwood.plus.util.Fichiers
import school.greenwood.plus.util.htmlToPlainMultiline
import java.io.File

/*
 * Feuille de détail d'une fiche de la Bibliothèque (issue #239). Le détail
 * `ressource_details` porte le texte de consigne (`description`) et toutes
 * les pièces jointes signées (`files[]`) — une fiche en contient souvent
 * plusieurs. Chaque fichier se télécharge et s'ouvre séparément ; dès deux
 * fichiers, « Tout télécharger » les enregistre à la suite.
 */

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FicheDocumentFeuille(
    ouverte: FicheOuverte,
    onFermer: () -> Unit,
    onRéessayer: () -> Unit,
    onTélécharger: (Attachment, (File?) -> Unit) -> Unit,
    onToutTélécharger: (List<Attachment>, (Attachment, Boolean, File?) -> Unit, () -> Unit) -> Unit,
) {
    val feuille = rememberModalBottomSheetState(skipPartiallyExpanded = true)
    val context = LocalContext.current
    val détail = ouverte.détail
    val pièces = détail?.fichiers.orEmpty()
    // États locaux à la fiche ouverte (remis à zéro si une autre fiche s'ouvre).
    val enCours = remember(ouverte.fiche.id) { mutableStateMapOf<String, Boolean>() }
    val téléchargés = remember(ouverte.fiche.id) { mutableStateMapOf<String, Boolean>() }
    val échoués = remember(ouverte.fiche.id) { mutableStateMapOf<String, Boolean>() }
    var lotEnCours by remember(ouverte.fiche.id) { mutableStateOf(false) }

    ModalBottomSheet(
        onDismissRequest = onFermer,
        sheetState = feuille,
        containerColor = RegistreTheme.colors.page,
        shape = PageShape,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Puce(label = "Bibliothèque", accent = RegistreTheme.accent)
                if (ouverte.chargement) {
                    GwsLoadingIndicator(
                        color = RegistreTheme.colors.chalk,
                        modifier = Modifier.size(16.dp),
                    )
                }
            }

            Text(
                text = détail?.titre?.takeIf { it.isNotBlank() } ?: ouverte.fiche.titre,
                style = MaterialTheme.typography.headlineSmall,
                color = RegistreTheme.colors.ink,
            )

            val méta = listOfNotNull(
                (détail?.matiere ?: ouverte.fiche.matiere).takeIf { it.isNotBlank() },
                ouverte.fiche.date?.takeIf { it.isNotBlank() },
                ouverte.fiche.par?.takeIf { it.isNotBlank() }?.let { "Par $it" },
            ).joinToString(" · ")
            if (méta.isNotBlank()) {
                Text(
                    text = méta,
                    style = MaterialTheme.typography.labelMedium.tabulaire(),
                    color = RegistreTheme.colors.chalk,
                )
            }

            when {
                détail != null -> {
                    // Un échec de réseau n'efface pas le détail déjà affiché.
                    ouverte.erreur?.let { message ->
                        BandeauErreur(
                            message = message,
                            réessayer = onRéessayer,
                        )
                    }

                    val consigne = détail.description?.takeIf { it.isNotBlank() }
                    if (consigne != null) {
                        SectionLabel(text = "Description", pointAccent = true)
                        GwsCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                text = consigne.htmlToPlainMultiline(),
                                style = MaterialTheme.typography.bodyMedium,
                                color = RegistreTheme.colors.ink,
                                modifier = Modifier.padding(14.dp),
                            )
                        }
                    }

                    if (pièces.isNotEmpty()) {
                        SectionLabel(text = "Pièces jointes (${pièces.size})", pointAccent = true)

                        if (pièces.size > 1) {
                            val traités = pièces.count { enCours[it.url] == false }
                            val échecs = pièces.count { enCours[it.url] == false && échoués[it.url] == true }
                            val toutFait = traités == pièces.size && échecs == 0
                            Button(
                                onClick = {
                                    lotEnCours = true
                                    échoués.clear()
                                    onToutTélécharger(
                                        pièces,
                                        { pièce, actif, fichier ->
                                            enCours[pièce.url] = actif
                                            if (!actif) {
                                                if (fichier != null) {
                                                    téléchargés[pièce.url] = true
                                                    échoués.remove(pièce.url)
                                                } else {
                                                    échoués[pièce.url] = true
                                                }
                                            }
                                        },
                                        { lotEnCours = false },
                                    )
                                },
                                enabled = !lotEnCours && !toutFait,
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = RegistreTheme.colors.ink,
                                    contentColor = RegistreTheme.colors.page,
                                ),
                                shape = ControlShape,
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                Text(
                                    text = when {
                                        lotEnCours -> "Téléchargement… ($traités/${pièces.size})"
                                        échecs > 0 -> "Terminé — ${pièces.size - échecs}/${pièces.size} ($échecs échec${if (échecs > 1) "s" else ""})"
                                        toutFait -> "Tout est téléchargé"
                                        else -> "Tout télécharger (${pièces.size})"
                                    },
                                )
                            }
                        }

                        GwsCard(modifier = Modifier.fillMaxWidth()) {
                            Column(
                                modifier = Modifier.padding(14.dp),
                                verticalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                pièces.forEach { pièce ->
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    ) {
                                        Icon(
                                            imageVector = Icons.Rounded.Attachment,
                                            contentDescription = null,
                                            tint = RegistreTheme.colors.chalk,
                                            modifier = Modifier.size(16.dp),
                                        )
                                        Text(
                                            text = pièce.name,
                                            style = MaterialTheme.typography.bodySmall,
                                            color = RegistreTheme.colors.ink,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f),
                                        )
                                        if (enCours[pièce.url] == true) {
                                            GwsLoadingIndicator(
                                                color = RegistreTheme.colors.ink,
                                                modifier = Modifier.size(20.dp),
                                            )
                                        } else {
                                            IconButton(
                                                onClick = {
                                                    enCours[pièce.url] = true
                                                    échoués.remove(pièce.url)
                                                    onTélécharger(pièce) { fichier ->
                                                        enCours[pièce.url] = false
                                                        if (fichier != null) {
                                                            téléchargés[pièce.url] = true
                                                            Fichiers.intentionOuvrir(context, fichier)?.let {
                                                                context.startActivity(it)
                                                            }
                                                        } else {
                                                            échoués[pièce.url] = true
                                                        }
                                                    }
                                                },
                                                modifier = Modifier.size(32.dp),
                                            ) {
                                                Icon(
                                                    imageVector = Icons.Rounded.Download,
                                                    contentDescription = if (téléchargés[pièce.url] == true) {
                                                        "Ouvrir ${pièce.name}"
                                                    } else {
                                                        "Télécharger ${pièce.name}"
                                                    },
                                                    tint = RegistreTheme.colors.ink,
                                                    modifier = Modifier.size(20.dp),
                                                )
                                            }
                                        }
                                    }
                                    if (échoués[pièce.url] == true) {
                                        ErrorInline(message = "Fichier indisponible pour le moment")
                                    }
                                }
                            }
                        }
                    } else if (consigne == null) {
                        Text(
                            text = "Ce document ne contient ni texte ni pièce jointe.",
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                }

                ouverte.chargement -> {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        GwsLoadingIndicator(
                            color = RegistreTheme.colors.chalk,
                            modifier = Modifier.size(20.dp),
                        )
                        Text(
                            text = "Ouverture du document…",
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                        )
                    }
                }

                else -> {
                    ErrorInline(message = ouverte.erreur ?: "Document indisponible pour le moment")
                    Button(
                        onClick = onRéessayer,
                        colors = ButtonDefaults.buttonColors(
                            containerColor = RegistreTheme.colors.ink,
                            contentColor = RegistreTheme.colors.page,
                        ),
                        shape = ControlShape,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text("Réessayer")
                    }
                }
            }

            Spacer(Modifier.height(24.dp))
        }
    }
}
