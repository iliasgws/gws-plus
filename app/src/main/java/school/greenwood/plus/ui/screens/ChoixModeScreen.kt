package school.greenwood.plus.ui.screens

import android.os.Build
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ChildCare
import androidx.compose.material.icons.rounded.FamilyRestroom
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.kyant.backdrop.catalog.components.LiquidBottomTab
import com.kyant.backdrop.catalog.components.LiquidBottomTabs
import school.greenwood.plus.R
import school.greenwood.plus.data.session.ModeCompte
import school.greenwood.plus.ui.components.GlassAlertDialog
import school.greenwood.plus.ui.components.GlassButton
import school.greenwood.plus.ui.components.GlassTextButton
import school.greenwood.plus.ui.components.CapaciteVerre
import school.greenwood.plus.ui.components.LocalGlassScene
import school.greenwood.plus.ui.components.LocalScreenBackdrop
import school.greenwood.plus.ui.components.glassPolicy
import school.greenwood.plus.ui.theme.RegistreTheme

/*
 * Premier lancement : aucun type de compte n'est encore enregistré, l'écran
 * prend tout l'espace et propose deux grandes destinations dans le même
 * composant de barre en verre liquide que les onglets (LiquidBottomTabs /
 * LiquidBottomTab, version haute). Un appui ne fait que surligner le choix :
 * rien n'est enregistré tant que le bouton en verre « Se connecter » n'est
 * pas actionné — quitter ou redémarrer l'app avant cela réaffiche l'écran. Une
 * fois confirmé, le mode est enregistré et la suite (onboarding, connexion ou
 * registre) s'ouvre. Pas de bouton « Passer » ; modifiable ensuite dans les
 * Paramètres et jamais redemandé une fois enregistré. Un utilisateur existant
 * (onboarding déjà vu) ne voit jamais cet écran.
 */

/**
 * État pur de l'écran : surligner ≠ demander confirmation ≠ accepter.
 * Testé sur JVM. « Se connecter » ouvre la demande de confirmation ; seul
 * « Accepter » renvoie le mode à enregistrer. « Refuser » referme la
 * demande sans rien enregistrer, en gardant le choix surligné.
 */
data class ÉtatChoixMode(
    val choix: ModeCompte? = null,
    val approbationDemandée: Boolean = false,
) {
    val peutConfirmer: Boolean get() = choix != null

    fun sélectionner(mode: ModeCompte): ÉtatChoixMode = copy(choix = mode)

    /** « Se connecter » : ouvre la demande de confirmation si un côté est choisi. */
    fun demanderApprobation(): ÉtatChoixMode =
        if (choix == null) this else copy(approbationDemandée = true)

    /** « Accepter » : le mode à enregistrer, seulement depuis la demande. */
    fun approuver(): ModeCompte? =
        if (approbationDemandée) choix else null

    /** « Refuser » : referme la demande, le surlignage reste, rien n'est enregistré. */
    fun refuser(): ÉtatChoixMode = copy(approbationDemandée = false)
}

@Composable
fun ChoixModeScreen(onChoisir: (ModeCompte) -> Unit) {
    val backdrop = LocalScreenBackdrop.current ?: LocalGlassScene.current!!.backdrop
    // Sélection purement locale : tant que « Se connecter » n'est pas pressé,
    // aucun appel à onChoisir, donc rien n'est écrit sur le disque.
    var état by remember { mutableStateOf(ÉtatChoixMode()) }
    val choix = état.choix
    val index = when (choix) {
        ModeCompte.Parent -> 0
        ModeCompte.Élève -> 1
        null -> 0
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(RegistreTheme.colors.paper)
            .systemBarsPadding()
            .padding(horizontal = 20.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Image(
            painter = painterResource(R.mipmap.ic_launcher_foreground),
            contentDescription = "Logo Greenwood School +",
            modifier = Modifier.size(72.dp),
        )
        Spacer(Modifier.height(4.dp))
        Text(
            text = "Greenwood School +",
            style = MaterialTheme.typography.titleMedium,
            color = RegistreTheme.colors.chalk,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(10.dp))
        Text(
            text = "Qui utilise l'app ?",
            style = MaterialTheme.typography.displayLarge,
            color = RegistreTheme.colors.ink,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(10.dp))
        Text(
            text = "Choisis ton espace pour commencer.",
            style = MaterialTheme.typography.bodyMedium,
            color = RegistreTheme.colors.chalk,
            textAlign = TextAlign.Center,
        )
        Spacer(Modifier.height(36.dp))

        LiquidBottomTabs(
            selectedTabIndex = { index },
            onTabSelected = { i -> état = état.sélectionner(if (i == 1) ModeCompte.Élève else ModeCompte.Parent) },
            backdrop = backdrop,
            tabsCount = 2,
            modifier = Modifier.fillMaxWidth(),
            height = 148.dp,
            selectionVisible = choix != null,
            containerColor = RegistreTheme.colors.page.copy(
                alpha = glassPolicy(Build.VERSION.SDK_INT, CapaciteVerre.effetsActifs).chromeOpacity,
            ),
            accentColor = RegistreTheme.accent.teinte,
        ) {
            LiquidBottomTab(
                onClick = { état = état.sélectionner(ModeCompte.Parent) },
            ) {
                Icon(
                    Icons.Rounded.FamilyRestroom,
                    contentDescription = null,
                    tint = if (choix == ModeCompte.Parent) RegistreTheme.colors.accents.getValue("registre").teinte else RegistreTheme.colors.chalk,
                    modifier = Modifier.size(46.dp),
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = "Parent",
                    style = MaterialTheme.typography.titleLarge,
                    color = if (choix == ModeCompte.Parent) RegistreTheme.colors.ink else RegistreTheme.colors.chalk,
                )
                Text(
                    text = "Suivre mes enfants",
                    style = MaterialTheme.typography.labelSmall,
                    color = RegistreTheme.colors.chalk,
                    textAlign = TextAlign.Center,
                )
            }
            LiquidBottomTab(
                onClick = { état = état.sélectionner(ModeCompte.Élève) },
            ) {
                Icon(
                    Icons.Rounded.ChildCare,
                    contentDescription = null,
                    tint = if (choix == ModeCompte.Élève) RegistreTheme.colors.accents.getValue("devoirs").teinte else RegistreTheme.colors.chalk,
                    modifier = Modifier.size(46.dp),
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = "Élève",
                    style = MaterialTheme.typography.titleLarge,
                    color = if (choix == ModeCompte.Élève) RegistreTheme.colors.ink else RegistreTheme.colors.chalk,
                )
                Text(
                    text = "Mes devoirs et mon emploi du temps",
                    style = MaterialTheme.typography.labelSmall,
                    color = RegistreTheme.colors.chalk,
                    textAlign = TextAlign.Center,
                )
            }
        }

        Spacer(Modifier.height(22.dp))
        // Le bouton s'efface en se rétractant quand la demande d'approbation
        // s'ouvre — le panneau de verre prend sa place (morphose douce).
        AnimatedVisibility(
            visible = !état.approbationDemandée,
            enter = fadeIn(tween(220)) + scaleIn(initialScale = 0.94f, animationSpec = spring()),
            exit = fadeOut(tween(160)) + scaleOut(targetScale = 0.86f, animationSpec = tween(180)),
        ) {
            val échelle by animateFloatAsState(
                targetValue = if (état.peutConfirmer) 1f else 0.98f,
                animationSpec = spring(),
                label = "echelleContinuer",
            )
            GlassButton(
                onClick = { état = état.demanderApprobation() },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(56.dp)
                    .graphicsLayer { scaleX = échelle; scaleY = échelle }
                    .alpha(if (état.peutConfirmer) 1f else 0.6f),
                enabled = état.peutConfirmer,
                colors = ButtonDefaults.buttonColors(
                    containerColor = RegistreTheme.accent.teinte,
                    contentColor = RegistreTheme.colors.page,
                    disabledContainerColor = RegistreTheme.colors.sage,
                    disabledContentColor = RegistreTheme.colors.chalk.copy(alpha = 0.6f),
                ),
            ) {
                Text(
                    text = "Se connecter",
                    style = MaterialTheme.typography.titleMedium,
                    textAlign = TextAlign.Center,
                )
            }
        }

        Spacer(Modifier.height(16.dp))
        Text(
            text = "Modifiable plus tard dans Paramètres.",
            style = MaterialTheme.typography.bodySmall,
            color = RegistreTheme.colors.chalk,
            textAlign = TextAlign.Center,
        )
    }

    // Demande d'approbation en verre liquide (GlassAlertDialog existant) :
    // « Accepter » enregistre le mode et poursuit, « Refuser » referme.
    if (état.approbationDemandée) {
        val mode = état.choix
        GlassAlertDialog(
            onDismissRequest = { état = état.refuser() },
            title = { Text("Confirmer ton espace", color = RegistreTheme.colors.ink) },
            text = {
                Text(
                    text = "Tu as choisi « ${mode?.libellé ?: ""} ». " +
                        "Ce choix sera enregistré sur cet appareil et tu pourras le changer plus tard dans Paramètres.",
                    color = RegistreTheme.colors.chalk,
                )
            },
            dismissButton = {
                GlassTextButton(onClick = { état = état.refuser() }) {
                    Text("Refuser")
                }
            },
            confirmButton = {
                GlassButton(
                    onClick = {
                        état.approuver()?.let { choisi ->
                            état = état.copy(approbationDemandée = false)
                            onChoisir(choisi)
                        }
                    },
                    colors = ButtonDefaults.buttonColors(
                        containerColor = RegistreTheme.accent.teinte,
                        contentColor = RegistreTheme.colors.page,
                    ),
                ) {
                    Text("Accepter")
                }
            },
        )
    }
}
