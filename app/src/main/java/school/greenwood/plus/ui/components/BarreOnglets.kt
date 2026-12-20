package school.greenwood.plus.ui.components

import android.os.Build
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.material3.Icon
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.kyant.backdrop.catalog.components.LiquidBottomTab
import com.kyant.backdrop.catalog.components.LiquidBottomTabs
import school.greenwood.plus.ui.Onglet
import school.greenwood.plus.ui.theme.GwsAccent
import school.greenwood.plus.ui.theme.PiluleShape
import school.greenwood.plus.ui.theme.RegistreTheme

/**
 * Six real destinations, navigation-owned selection; no Back handler here.
 *
 * Sur un appareil modeste, la barre bascule sur un rendu plat : même six
 * destinations, même contrat de sélection, mais aucune couche de verre, aucun
 * échantillonnage de l'écran et aucun shader. C'est la surface la plus
 * coûteuse de l'application, car elle reste affichée en permanence.
 */
/** The same destinations and callbacks as the compact bar; no separate stack. */
@Composable
internal fun RailOnglets(
    onglets: List<Onglet>,
    routeSélectionnée: String?,
    accents: Map<String, GwsAccent>,
    onOnglet: (String) -> Unit,
) {
    NavigationRail(
        modifier = Modifier.width(104.dp).fillMaxHeight().verticalScroll(rememberScrollState()),
        containerColor = RegistreTheme.colors.page,
    ) {
        onglets.forEach { onglet ->
            val accent = accents.getValue(onglet.route)
            NavigationRailItem(
                selected = routeSélectionnée == onglet.route,
                onClick = { onOnglet(onglet.route) },
                icon = { Icon(onglet.icone, contentDescription = null) },
                label = { Text(onglet.label, style = MaterialTheme.typography.labelSmall) },
                colors = NavigationRailItemDefaults.colors(
                    selectedIconColor = accent.surConteneur,
                    selectedTextColor = accent.teinte,
                    indicatorColor = accent.conteneur,
                    unselectedIconColor = RegistreTheme.colors.chalk,
                    unselectedTextColor = RegistreTheme.colors.chalk,
                ),
            )
        }
    }
}

@Composable
fun BarreOnglets(
    onglets: List<Onglet>,
    routeSélectionnée: String?,
    accents: Map<String, GwsAccent>,
    onOnglet: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    if (CapaciteVerre.effetsActifs) {
        BarreVerre(onglets, routeSélectionnée, accents, onOnglet, modifier)
    } else {
        BarrePlate(onglets, routeSélectionnée, accents, onOnglet, modifier)
    }
}

@Composable
private fun BarreVerre(
    onglets: List<Onglet>,
    routeSélectionnée: String?,
    accents: Map<String, GwsAccent>,
    onOnglet: (String) -> Unit,
    modifier: Modifier = Modifier,
): Unit = WithGlassScene {
    val backdrop = LocalScreenBackdrop.current ?: LocalGlassScene.current!!.backdrop
    BoxWithConstraints(
        modifier.fillMaxWidth()
            .windowInsetsPadding(WindowInsets.navigationBars)
            .padding(horizontal = 8.dp, vertical = 4.dp),
    ) {
        val serré = maxWidth / onglets.size < 60.dp
        val index = onglets.indexOfFirst { it.route == routeSélectionnée }.coerceAtLeast(0)
        LiquidBottomTabs(
            selectedTabIndex = { index },
            onTabSelected = { i -> onOnglet(onglets[i].route) },
            backdrop = backdrop,
            tabsCount = onglets.size,
            modifier = Modifier.fillMaxWidth(),
            containerColor = RegistreTheme.colors.page.copy(alpha = glassPolicy(Build.VERSION.SDK_INT, CapaciteVerre.effetsActifs).chromeOpacity),
            accentColor = RegistreTheme.accent.teinte,
        ) {
            onglets.forEachIndexed { i, onglet ->
                val accent = accents.getValue(onglet.route)
                val tint = if (i == index) accent.teinte else RegistreTheme.colors.chalk
                LiquidBottomTab(
                    onClick = { onOnglet(onglet.route) },
                    modifier = Modifier.semantics { selected = i == index },
                ) {
                    Icon(
                        onglet.icone,
                        null,
                        tint = tint,
                        modifier = Modifier.size(if (serré) 22.dp else 24.dp),
                    )
                    Text(
                        onglet.label,
                        style = MaterialTheme.typography.labelSmall.copy(fontSize = if (serré) 10.sp else 11.sp),
                        color = tint,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }
    }
}

/** Rendu sans verre : surface pleine, capsule d'accent, six entrées égales. */
@Composable
private fun BarrePlate(
    onglets: List<Onglet>,
    routeSélectionnée: String?,
    accents: Map<String, GwsAccent>,
    onOnglet: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val couleurs = RegistreTheme.colors
    androidx.compose.material3.Surface(
        modifier = modifier.fillMaxWidth(),
        color = couleurs.page,
        contentColor = couleurs.ink,
        shadowElevation = 2.dp,
    ) {
        Column {
            // Le filet de séparation : 1 dp, aucun halo.
            Spacer(
                Modifier
                    .fillMaxWidth()
                    .height(1.dp)
                    .background(MaterialTheme.colorScheme.outlineVariant),
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .windowInsetsPadding(WindowInsets.navigationBars)
                    .height(64.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                onglets.forEach { onglet ->
                    val accent = accents[onglet.route] ?: GwsAccent(
                        couleurs.ink,
                        couleurs.sage,
                        couleurs.ink,
                    )
                    val sélectionné = routeSélectionnée == onglet.route
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight()
                            .clickable(
                                interactionSource = remember { MutableInteractionSource() },
                                indication = null,
                                role = Role.Tab,
                            ) { onOnglet(onglet.route) }
                            .semantics {
                                selected = sélectionné
                                stateDescription =
                                    if (sélectionné) "Sélectionné" else "Non sélectionné"
                            },
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center,
                    ) {
                        Box(
                            modifier = Modifier
                                .size(width = 44.dp, height = 30.dp)
                                .background(
                                    if (sélectionné) accent.conteneur else Color.Transparent,
                                    PiluleShape,
                                ),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                imageVector = onglet.icone,
                                contentDescription = onglet.label,
                                tint = if (sélectionné) accent.surConteneur else couleurs.chalk,
                                modifier = Modifier.size(24.dp),
                            )
                        }
                        Text(
                            text = onglet.label,
                            style = MaterialTheme.typography.labelSmall.copy(fontSize = 11.sp),
                            color = if (sélectionné) accent.teinte else couleurs.chalk,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }
            }
        }
    }
}
