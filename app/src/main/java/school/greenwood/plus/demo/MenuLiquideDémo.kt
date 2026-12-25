package school.greenwood.plus.demo

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandIn
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkOut
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Grade
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.kyant.backdrop.catalog.utils.InteractiveHighlight
import school.greenwood.plus.ui.components.CapaciteVerre
import school.greenwood.plus.ui.components.GlassSurface
import school.greenwood.plus.ui.components.glassDeformation
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.GwsAccent
import school.greenwood.plus.ui.theme.PageShape
import school.greenwood.plus.ui.theme.RegistreTheme

/*
 * Le menu liquide de la démonstration, réglé comme un ressort.
 *
 * 1. Au repos : une pastille de verre dans le coin haut-droit.
 * 2. À l'appui : elle se comprime (échelle 0,92), le liseré s'intensifie,
 *    une lumière se dessine sous le doigt. Glisser hors du bouton annule.
 * 3. À l'ouverture : le panneau grandit depuis ce même coin avec un ressort
 *    amorti, léger dépassement puis retour ; le contenu se révèle en cascade.
 * 4. À la fermeture : tout se rétracte vers le coin.
 *
 * Le verre du panneau reste au-dessus du contenu (floating) ; le voile
 * sombre en dessous capte l'appui pour refermer.
 */

@Composable
internal fun MenuLiquideDémo(
    données: DonneesDémo,
    accents: Map<String, GwsAccent>,
    onAllerÀLOnglet: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    var ouvert by remember { mutableStateOf(false) }
    var àPropos by remember { mutableStateOf(false) }
    val accent = accents.getValue("calendrier")

    fun fermer() {
        ouvert = false
        àPropos = false
    }

    // Échap / retour Android : referme le panneau, jamais l'application.
    BackHandler(enabled = ouvert) { fermer() }

    Box(modifier.fillMaxSize()) {
        AnimatedVisibility(
            visible = ouvert,
            enter = fadeIn(tween(180)),
            exit = fadeOut(tween(140)),
        ) {
            Box(
                Modifier
                    .fillMaxSize()
                    .background(Color.Black.copy(alpha = 0.16f))
                    .clickable(
                        indication = null,
                        interactionSource = remember { MutableInteractionSource() },
                    ) { fermer() },
            )
        }

        AnimatedVisibility(
            visible = ouvert,
            enter = expandIn(
                animationSpec = spring(
                    dampingRatio = 0.55f,
                    stiffness = Spring.StiffnessMediumLow,
                ),
                expandFrom = Alignment.TopEnd,
                clip = false,
            ) + fadeIn(tween(160)),
            exit = shrinkOut(
                animationSpec = spring(
                    dampingRatio = 0.75f,
                    stiffness = Spring.StiffnessMedium,
                ),
                shrinkTowards = Alignment.TopEnd,
                clip = false,
            ) + fadeOut(tween(120)),
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(top = 76.dp, end = 16.dp),
        ) {
            GlassSurface(
                modifier = Modifier.padding(end = 4.dp).rimVerre(24.dp),
                shape = PageShape,
                floating = true,
                shadowElevation = 8.dp,
            ) {
                var montré by remember { mutableStateOf(false) }
                LaunchedEffect(Unit) { montré = true }
                Column(Modifier.padding(vertical = 10.dp)) {
                    Text(
                        text = "MENU",
                        style = MaterialTheme.typography.labelMedium,
                        color = RegistreTheme.colors.chalk,
                        modifier = Modifier.padding(horizontal = 18.dp, vertical = 6.dp),
                    )
                    Text(
                        text = "${données.profil.prénom} · ${données.profil.classe}",
                        style = MaterialTheme.typography.titleMedium,
                        color = RegistreTheme.colors.ink,
                        modifier = Modifier.padding(horizontal = 18.dp, vertical = 2.dp),
                    )
                    HorizontalDivider(
                        modifier = Modifier.padding(horizontal = 14.dp, vertical = 8.dp),
                        color = RegistreTheme.colors.sage,
                    )
                    ApparitionMenu(visible = montré, retard = 80) {
                        LigneMenu(
                            titre = "Mon emploi du temps",
                            icône = Icons.Rounded.Schedule,
                            accent = accent,
                            onClick = {
                                fermer()
                                onAllerÀLOnglet("cours")
                            },
                        )
                    }
                    ApparitionMenu(visible = montré, retard = 125) {
                        LigneMenu(
                            titre = "Mes notes",
                            icône = Icons.Rounded.Grade,
                            accent = accent,
                            onClick = {
                                fermer()
                                onAllerÀLOnglet("notes")
                            },
                        )
                    }
                    ApparitionMenu(visible = montré, retard = 170) {
                        LigneMenu(
                            titre = "Mes examens",
                            icône = Icons.Rounded.School,
                            accent = accent,
                            onClick = {
                                fermer()
                                onAllerÀLOnglet("examens")
                            },
                        )
                    }
                    ApparitionMenu(visible = montré, retard = 215) {
                        LigneMenu(
                            titre = "À propos de la démo",
                            icône = Icons.Rounded.Info,
                            accent = accent,
                            onClick = { àPropos = !àPropos },
                        )
                    }
                    if (àPropos) {
                        Text(
                            text = "Données fictives, aucun serveur. Les copies et les pièces " +
                                "jointes sont dessinées à l'écran.",
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                            modifier = Modifier.padding(horizontal = 18.dp, vertical = 6.dp),
                        )
                    }
                    ApparitionMenu(visible = montré, retard = 260) {
                        LigneMenu(
                            titre = "Fermer",
                            icône = Icons.Rounded.Close,
                            accent = accent,
                            onClick = { fermer() },
                        )
                    }
                }
            }
        }

        BoutonMenuLiquide(
            ouvert = ouvert,
            onClick = {
                if (ouvert) fermer()
                else ouvert = true
            },
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(top = 10.dp, end = 16.dp),
        )
    }
}

/** Une ligne du menu qui se révèle en cascade, quelques instants après le panneau. */
@Composable
private fun ApparitionMenu(
    visible: Boolean,
    retard: Int,
    content: @Composable () -> Unit,
) {
    AnimatedVisibility(
        visible = visible,
        enter = fadeIn(tween(220, delayMillis = retard)) +
            slideInVertically(tween(260, delayMillis = retard)) { it / 4 },
    ) {
        content()
    }
}

/**
 * Le bouton : compression à l'appui, liseré plus vif, lumière sous le doigt.
 * `clickable` annule l'appui si le doigt sort, donc rien ne s'ouvre alors.
 */
@Composable
private fun BoutonMenuLiquide(
    ouvert: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val portée = rememberCoroutineScope()
    val lumière = remember(portée) { InteractiveHighlight(portée) }
    val interaction = remember { MutableInteractionSource() }
    val pressé by interaction.collectIsPressedAsState()
    val échelle by animateFloatAsState(
        targetValue = if (pressé) 0.92f else 1f,
        animationSpec = spring(dampingRatio = 0.45f, stiffness = Spring.StiffnessHigh),
        label = "compression",
    )
    val liseré by animateFloatAsState(
        targetValue = if (pressé) 1.6f else 1f,
        animationSpec = tween(120),
        label = "liseré",
    )

    val effets = CapaciteVerre.effetsActifs
    Box(
        modifier = modifier
            .size(52.dp)
            .graphicsLayer {
                scaleX = échelle
                scaleY = échelle
            }
            .then(if (effets) lumière.modifier else Modifier)
            .then(if (effets) lumière.gestureModifier else Modifier)
            .clickable(
                interactionSource = interaction,
                indication = null,
                role = Role.Button,
                onClick = onClick,
            ),
        contentAlignment = Alignment.Center,
    ) {
        GlassSurface(
            modifier = Modifier.fillMaxSize().rimVerre(26.dp, liseré),
            shape = CircleShape,
            floating = true,
            shadowElevation = 3.dp,
        ) {
            IconeMenuLiquide(ouvert)
        }
    }
}

/** Les trois barres se replient en croix pendant que la surface grandit. */
@Composable
private fun IconeMenuLiquide(ouvert: Boolean) {
    val rotation by animateFloatAsState(
        targetValue = if (ouvert) 45f else 0f,
        animationSpec = spring(dampingRatio = 0.5f, stiffness = Spring.StiffnessMedium),
        label = "rotation",
    )
    val milieu by animateFloatAsState(
        targetValue = if (ouvert) 0f else 1f,
        animationSpec = tween(140),
        label = "milieu",
    )
    val écart by animateFloatAsState(
        targetValue = if (ouvert) 0f else 6f,
        animationSpec = spring(dampingRatio = 0.5f, stiffness = Spring.StiffnessMedium),
        label = "barres",
    )

    Box(Modifier.size(20.dp), contentAlignment = Alignment.Center) {
        BarreMenu(rotationZ = rotation, décalageDp = -écart)
        BarreMenu(rotationZ = 0f, décalageDp = 0f, alpha = milieu)
        BarreMenu(rotationZ = -rotation, décalageDp = écart)
    }
}

@Composable
private fun BarreMenu(rotationZ: Float, décalageDp: Float, alpha: Float = 1f) {
    Box(
        modifier = Modifier
            .size(width = 18.dp, height = 2.dp)
            .graphicsLayer {
                this.rotationZ = rotationZ
                translationY = décalageDp.dp.toPx()
                this.alpha = alpha
            }
            .background(RegistreTheme.colors.ink, CircleShape),
    )
}

/**
 * Une ligne de menu en verre qui répond au doigt : lumière au point touché
 * et déformation dans le sens du geste.
 */
@Composable
private fun LigneMenu(
    titre: String,
    icône: androidx.compose.ui.graphics.vector.ImageVector,
    accent: GwsAccent,
    onClick: () -> Unit,
) {
    val portée = rememberCoroutineScope()
    val lumière = remember(portée) { InteractiveHighlight(portée) }
    val interaction = remember { MutableInteractionSource() }

    val effets = CapaciteVerre.effetsActifs
    val mouvement = if (effets) {
        Modifier
            .graphicsLayer {
                val déformation = glassDeformation(
                    x = lumière.offset.x,
                    y = lumière.offset.y,
                    width = size.width,
                    height = size.height,
                    pressure = lumière.pressProgress,
                    density = density,
                )
                translationX = déformation.x
                translationY = déformation.y
                scaleX = déformation.scaleX
                scaleY = déformation.scaleY
            }
            .then(lumière.modifier)
            .then(lumière.gestureModifier)
    } else {
        Modifier
    }
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 8.dp, vertical = 2.dp)
            .then(mouvement)
            .clickable(
                interactionSource = interaction,
                indication = null,
                role = Role.Button,
                onClick = onClick,
            ),
    ) {
        GlassSurface(
            modifier = Modifier.fillMaxWidth().rimVerre(10.dp),
            shape = AnnotationShape,
            floating = true,
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(start = 18.dp, end = 18.dp, top = 12.dp, bottom = 12.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Icon(
                    imageVector = icône,
                    contentDescription = null,
                    tint = accent.teinte,
                    modifier = Modifier.size(20.dp),
                )
                Text(
                    text = titre,
                    style = MaterialTheme.typography.bodyLarge,
                    color = RegistreTheme.colors.ink,
                )
            }
        }
    }
}
