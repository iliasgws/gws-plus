package school.greenwood.plus.ui.components

<<<<<<< HEAD
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
=======
import android.os.Build
>>>>>>> origin/main
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
<<<<<<< HEAD
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
=======
import androidx.compose.ui.graphics.Color
>>>>>>> origin/main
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

<<<<<<< HEAD
/*
 * La barre basse « École vivante » : verre doux arrondi, liseré lumineux,
 * capsule d'accent translucide et réponse élastique au toucher.
 * Ce traitement est purement Compose : il ne prétend pas réfracter le fond.
 * Les six destinations et le contrat de navigation de AppNav.kt §3 restent
 * inchangés, y compris le geste de retour prédictif.
=======
/**
 * Six real destinations, navigation-owned selection; no Back handler here.
 *
 * Sur un appareil modeste, la barre bascule sur un rendu plat : même six
 * destinations, même contrat de sélection, mais aucune couche de verre, aucun
 * échantillonnage de l'écran et aucun shader. C'est la surface la plus
 * coûteuse de l'application, car elle reste affichée en permanence.
>>>>>>> origin/main
 */
<<<<<<< HEAD

private val HauteurBarre = 64.dp

/** Sous cette largeur d'entrée, la barre passe en gabarit serré. */
private val SeuilSerré = 60.dp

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

=======
>>>>>>> origin/main
@Composable
fun BarreOnglets(
    onglets: List<Onglet>,
    routeSélectionnée: String?,
    accents: Map<String, GwsAccent>,
    onOnglet: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
<<<<<<< HEAD
    val sombre = isSystemInDarkTheme()
    Surface(
        modifier = modifier
            .fillMaxWidth()
            .background(RegistreTheme.colors.paper)
            .windowInsetsPadding(WindowInsets.navigationBars)
            .padding(horizontal = 10.dp, vertical = 6.dp),
        shape = PiluleShape,
        color = RegistreTheme.colors.page.copy(alpha = if (sombre) 0.92f else 0.86f),
        border = BorderStroke(
            width = 1.dp,
            brush = Brush.verticalGradient(
                listOf(
                    Color.White.copy(alpha = if (sombre) 0.48f else 0.98f),
                    RegistreTheme.colors.ink.copy(alpha = if (sombre) 0.25f else 0.12f),
                ),
            ),
        ),
        shadowElevation = 8.dp,
    ) {
        Column {
            // Le reflet supérieur suggère une tranche de verre.
            Box(
                modifier = Modifier
=======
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
>>>>>>> origin/main
                    .fillMaxWidth()
                    .height(1.dp)
                    .background(
                        Brush.horizontalGradient(
                            listOf(
                                Color.Transparent,
                                Color.White.copy(alpha = if (sombre) 0.32f else 0.78f),
                                Color.Transparent,
                            ),
                        ),
                    ),
            )
            Row(
                modifier = Modifier
                    .fillMaxWidth()
<<<<<<< HEAD
                    .height(HauteurBarre),
=======
                    .windowInsetsPadding(WindowInsets.navigationBars)
                    .height(64.dp),
>>>>>>> origin/main
                verticalAlignment = Alignment.CenterVertically,
            ) {
                onglets.forEach { onglet ->
                    val accent = accents[onglet.route] ?: GwsAccent(
                        couleurs.ink,
                        couleurs.sage,
                        couleurs.ink,
                    )
                    val sélectionné = routeSélectionnée == onglet.route
<<<<<<< HEAD
                    val interaction = remember { MutableInteractionSource() }
                    val pressé by interaction.collectIsPressedAsState()
                    val pression by animateFloatAsState(
                        targetValue = if (pressé) 0.94f else 1f,
                        animationSpec = RessortVif,
                        label = "pressionOnglet",
                    )

                    // Sélection animée : la capsule apparaît en ressort, l'icône
                    // rebondit, les couleurs fondent.
                    val alphaCapsule by animateFloatAsState(
                        targetValue = if (sélectionné) 1f else 0f,
                        animationSpec = RessortDoux,
                        label = "capsule",
                    )
                    val échelle by animateFloatAsState(
                        targetValue = if (sélectionné) 1.08f else 1f,
                        animationSpec = RessortVif,
                        label = "échelle",
                    )
                    val couleurIcône by animateColorAsState(
                        targetValue = if (sélectionné) accent.surConteneur else RegistreTheme.colors.chalk,
                        animationSpec = FonduCouleur,
                        label = "icône",
                    )
                    val couleurLibellé by animateColorAsState(
                        targetValue = if (sélectionné) accent.teinte else RegistreTheme.colors.chalk,
                        animationSpec = FonduCouleur,
                        label = "libellé",
                    )

                    BoxWithConstraints(
=======
                    Column(
>>>>>>> origin/main
                        modifier = Modifier
                            .weight(1f)
                            .fillMaxHeight()
                            .clickable(
                                interactionSource = interaction,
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
<<<<<<< HEAD
                        // Six entrées sur 320 dp : la typo se resserre au lieu
                        // d'effacer une destination (issue #101 §6).
                        val serré = maxWidth < SeuilSerré
                        Column(
                            modifier = Modifier.graphicsLayer {
                                scaleX = pression
                                scaleY = pression
                            },
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(2.dp),
                        ) {
                            Box(
                                modifier = Modifier
                                    .size(
                                        width = if (serré) 40.dp else 44.dp,
                                        height = if (serré) 28.dp else 30.dp,
                                    )
                                    .clip(PiluleShape),
                                contentAlignment = Alignment.Center,
                            ) {
                                // La capsule : invisible quand l'onglet dort.
                                if (alphaCapsule > 0f) {
                                    Box(
                                        modifier = Modifier
                                            .matchParentSize()
                                            .graphicsLayer { alpha = alphaCapsule }
                                            .background(
                                                Brush.verticalGradient(
                                                    listOf(
                                                        accent.conteneur.copy(alpha = 0.96f),
                                                        accent.conteneur.copy(alpha = 0.65f),
                                                    ),
                                                ),
                                                PiluleShape,
                                            )
                                            .border(
                                                1.dp,
                                                Color.White.copy(alpha = if (sombre) 0.26f else 0.72f),
                                                PiluleShape,
                                            ),
                                    )
                                }
                                Icon(
                                    imageVector = onglet.icone,
                                    contentDescription = onglet.label,
                                    tint = couleurIcône,
                                    modifier = Modifier
                                        .size(if (serré) 22.dp else 24.dp)
                                        .graphicsLayer {
                                            scaleX = échelle
                                            scaleY = échelle
                                        },
                                )
                            }
                            Text(
                                text = onglet.label,
                                style = MaterialTheme.typography.labelSmall.copy(
                                    fontSize = if (serré) 10.sp else 11.sp,
=======
                        Box(
                            modifier = Modifier
                                .size(width = 44.dp, height = 30.dp)
                                .background(
                                    if (sélectionné) accent.conteneur else Color.Transparent,
                                    PiluleShape,
>>>>>>> origin/main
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
