package school.greenwood.plus.ui.screens

import android.os.Build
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
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.kyant.backdrop.catalog.components.LiquidBottomTab
import com.kyant.backdrop.catalog.components.LiquidBottomTabs
import school.greenwood.plus.R
import school.greenwood.plus.data.session.ModeCompte
import school.greenwood.plus.ui.components.LocalGlassScene
import school.greenwood.plus.ui.components.LocalScreenBackdrop
import school.greenwood.plus.ui.components.glassPolicy
import school.greenwood.plus.ui.theme.RegistreTheme

/*
 * Premier lancement : aucun type de compte n'est encore enregistré, l'écran
 * prend tout l'espace et propose deux grandes destinations dans le même
 * composant de barre en verre liquide que les onglets (LiquidBottomTabs /
 * LiquidBottomTab, version haute). Un appui enregistre le mode et passe
 * directement à la suite (onboarding, connexion ou registre). Pas de bouton
 * « Passer » : le choix est obligatoire, mais modifiable ensuite dans les
 * Paramètres — et jamais redemandé tant que le mode est enregistré.
 */

@Composable
fun ChoixModeScreen(onChoisir: (ModeCompte) -> Unit) {
    val backdrop = LocalScreenBackdrop.current ?: LocalGlassScene.current!!.backdrop
    // Aucun retour arrière possible, mais on garde la sélection locale le
    // temps que l'enregistrement disque et le fondu de sortie s'affichent.
    var choix by remember { mutableStateOf<ModeCompte?>(null) }
    val index = if (choix == ModeCompte.Élève) 1 else 0
    val choisir: (ModeCompte) -> Unit = { mode ->
        if (choix == null) {
            choix = mode
            onChoisir(mode)
        }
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
            onTabSelected = { i -> choisir(if (i == 1) ModeCompte.Élève else ModeCompte.Parent) },
            backdrop = backdrop,
            tabsCount = 2,
            modifier = Modifier.fillMaxWidth(),
            height = 148.dp,
            containerColor = RegistreTheme.colors.page.copy(
                alpha = glassPolicy(Build.VERSION.SDK_INT).chromeOpacity,
            ),
            accentColor = RegistreTheme.accent.teinte,
        ) {
            LiquidBottomTab(
                onClick = { choisir(ModeCompte.Parent) },
            ) {
                Icon(
                    Icons.Rounded.FamilyRestroom,
                    contentDescription = null,
                    tint = if (index == 0) RegistreTheme.colors.accents.getValue("registre").teinte else RegistreTheme.colors.chalk,
                    modifier = Modifier.size(46.dp),
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = "Parent",
                    style = MaterialTheme.typography.titleLarge,
                    color = if (index == 0) RegistreTheme.colors.ink else RegistreTheme.colors.chalk,
                )
                Text(
                    text = "Suivre mes enfants",
                    style = MaterialTheme.typography.labelSmall,
                    color = RegistreTheme.colors.chalk,
                    textAlign = TextAlign.Center,
                )
            }
            LiquidBottomTab(
                onClick = { choisir(ModeCompte.Élève) },
            ) {
                Icon(
                    Icons.Rounded.ChildCare,
                    contentDescription = null,
                    tint = if (index == 1) RegistreTheme.colors.accents.getValue("devoirs").teinte else RegistreTheme.colors.chalk,
                    modifier = Modifier.size(46.dp),
                )
                Spacer(Modifier.height(6.dp))
                Text(
                    text = "Élève",
                    style = MaterialTheme.typography.titleLarge,
                    color = if (index == 1) RegistreTheme.colors.ink else RegistreTheme.colors.chalk,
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
        Text(
            text = "Modifiable plus tard dans Paramètres.",
            style = MaterialTheme.typography.bodySmall,
            color = RegistreTheme.colors.chalk,
            textAlign = TextAlign.Center,
        )
    }
}
