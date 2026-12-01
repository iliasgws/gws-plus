package school.greenwood.plus.demo

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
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
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Menu
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Grade
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp
import com.kyant.backdrop.catalog.utils.InteractiveHighlight
import school.greenwood.plus.ui.components.GlassSurface
import school.greenwood.plus.ui.components.glassDeformation
import school.greenwood.plus.ui.theme.AnnotationShape
import school.greenwood.plus.ui.theme.GwsAccent
import school.greenwood.plus.ui.theme.PageShape
import school.greenwood.plus.ui.theme.RegistreTheme

/*
 * Le menu liquide de la démonstration.
 *
 * Le bouton et chaque ligne réagissent au doigt : une lumière se dessine
 * autour du point touché et la surface se déforme vers le geste, comme une
 * gelée. Le panneau s'ouvre depuis le coin haut-droit avec un ressort — il
 * grandit, il ne « saute » pas.
 *
 * Le verre du panneau est au-dessus du contenu (floating) ; le voile sombre
 * en dessous capte l'appui pour refermer.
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
                    .clickable(indication = null, interactionSource = remember { MutableInteractionSource() }) {
                        ouvert = false
                        àPropos = false
                    },
            )
        }

        AnimatedVisibility(
            visible = ouvert,
            enter = scaleIn(
                animationSpec = spring(dampingRatio = 0.55f, stiffness = Spring.StiffnessMediumLow),
                initialScale = 0.6f,
                transformOrigin = TransformOrigin(1f, 0f),
            ) + fadeIn(tween(180)),
            exit = scaleOut(
                animationSpec = spring(dampingRatio = 0.8f, stiffness = Spring.StiffnessMedium),
                targetScale = 0.85f,
                transformOrigin = TransformOrigin(1f, 0f),
            ) + fadeOut(tween(120)),
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(top = 76.dp, end = 16.dp),
        ) {
            GlassSurface(
                modifier = Modifier.padding(end = 4.dp).rimVerre(24.dp),
                shape = PageShape,
                floating = true,
            ) {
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
                    LigneMenu(
                        titre = "Mon emploi du temps",
                        icône = Icons.Rounded.Schedule,
                        accent = accent,
                        onClick = {
                            ouvert = false
                            onAllerÀLOnglet("cours")
                        },
                    )
                    LigneMenu(
                        titre = "Mes notes",
                        icône = Icons.Rounded.Grade,
                        accent = accent,
                        onClick = {
                            ouvert = false
                            onAllerÀLOnglet("notes")
                        },
                    )
                    LigneMenu(
                        titre = "Mes examens",
                        icône = Icons.Rounded.School,
                        accent = accent,
                        onClick = {
                            ouvert = false
                            onAllerÀLOnglet("examens")
                        },
                    )
                    LigneMenu(
                        titre = "À propos de la démo",
                        icône = Icons.Rounded.Info,
                        accent = accent,
                        onClick = { àPropos = !àPropos },
                    )
                    if (àPropos) {
                        Text(
                            text = "Données fictives, aucun serveur. Les copies et les pièces " +
                                "jointes sont dessinées à l'écran.",
                            style = MaterialTheme.typography.bodySmall,
                            color = RegistreTheme.colors.chalk,
                            modifier = Modifier.padding(horizontal = 18.dp, vertical = 6.dp),
                        )
                    }
                    LigneMenu(
                        titre = "Fermer",
                        icône = Icons.Rounded.Close,
                        accent = accent,
                        onClick = {
                            ouvert = false
                            àPropos = false
                        },
                    )
                }
            }
        }

        BoutonMenuLiquide(
            ouvert = ouvert,
            onClick = {
                ouvert = !ouvert
                if (!ouvert) àPropos = false
            },
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(top = 10.dp, end = 16.dp),
        )
    }
}

@Composable
private fun BoutonMenuLiquide(
    ouvert: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    SurfaceLiquide(
        onClick = onClick,
        modifier = modifier.size(52.dp),
        forme = CircleShape,
        plein = true,
    ) {
        Icon(
            imageVector = if (ouvert) Icons.Rounded.Close else Icons.Rounded.Menu,
            contentDescription = if (ouvert) "Fermer le menu" else "Ouvrir le menu",
            tint = RegistreTheme.colors.ink,
            modifier = Modifier.size(22.dp),
        )
    }
}

/**
 * Une surface de verre qui répond au doigt : lumière au point touché,
 * déformation dans le sens du geste, relâchement avec un ressort.
 */
@Composable
private fun SurfaceLiquide(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    forme: androidx.compose.ui.graphics.Shape = CircleShape,
    plein: Boolean = false,
    content: @Composable () -> Unit,
) {
    val portée = rememberCoroutineScope()
    val lumière = remember(portée) { InteractiveHighlight(portée) }
    val interaction = remember { MutableInteractionSource() }

    Box(
        modifier = modifier
            .graphicsLayer {
                val mouvement = glassDeformation(
                    x = lumière.offset.x,
                    y = lumière.offset.y,
                    width = size.width,
                    height = size.height,
                    pressure = lumière.pressProgress,
                    density = density,
                )
                translationX = mouvement.x
                translationY = mouvement.y
                scaleX = mouvement.scaleX
                scaleY = mouvement.scaleY
            }
            .then(lumière.modifier)
            .then(lumière.gestureModifier)
            .clickable(
                interactionSource = interaction,
                indication = null,
                role = Role.Button,
                onClick = onClick,
            ),
        contentAlignment = Alignment.Center,
    ) {
        GlassSurface(
            modifier = if (plein) Modifier.fillMaxSize().rimVerre(26.dp)
            else Modifier.fillMaxWidth().rimVerre(10.dp),
            shape = forme,
            floating = true,
        ) {
            Box(
                modifier = if (plein) Modifier.fillMaxSize() else Modifier.fillMaxWidth(),
                contentAlignment = Alignment.Center,
            ) { content() }
        }
    }
}

@Composable
private fun LigneMenu(
    titre: String,
    icône: androidx.compose.ui.graphics.vector.ImageVector,
    accent: GwsAccent,
    onClick: () -> Unit,
) {
    SurfaceLiquide(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth(),
        forme = AnnotationShape,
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
