package school.greenwood.plus.ui.components

import android.os.Build
import android.view.View
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.platform.LocalView
import com.kyant.backdrop.Backdrop
import com.kyant.backdrop.backdrops.layerBackdrop
import com.kyant.backdrop.backdrops.rememberLayerBackdrop
import com.kyant.backdrop.drawBackdrop
import com.kyant.backdrop.effects.blur
import com.kyant.backdrop.effects.lens
import com.kyant.backdrop.effects.vibrancy
import androidx.compose.ui.unit.dp
import school.greenwood.plus.ui.theme.RegistreTheme

internal data class GlassSceneOwner(val view: View, val backdrop: Backdrop)
internal val LocalGlassScene = staticCompositionLocalOf<GlassSceneOwner?> { null }
internal val LocalScreenBackdrop = staticCompositionLocalOf<Backdrop?> { null }
internal val LocalGlassBlur = staticCompositionLocalOf { GlassBlurDp }

/** Strong frosting is scoped to messaging; foreground text/icons are never blurred. */
@Composable
internal fun MessagingGlass(content: @Composable () -> Unit) {
    CompositionLocalProvider(LocalGlassBlur provides 32f, content = content)
}

/** Records the sibling layer only when the glass effects can use it. */
internal fun Modifier.backdropSiActif(backdrop: com.kyant.backdrop.backdrops.LayerBackdrop): Modifier =
    if (CapaciteVerre.effetsActifs) layerBackdrop(backdrop) else this

/** Only the sibling gradient is recorded. Controls can never sample themselves. */
@Composable
fun GlassScene(
    modifier: Modifier = Modifier,
    shape: Shape = RectangleShape,
    content: @Composable BoxScope.() -> Unit,
) {
    val backdrop = rememberLayerBackdrop()
    val colors = RegistreTheme.colors
    val accent = RegistreTheme.accent
    Box(modifier) {
        Box(
            Modifier.matchParentSize().clip(shape).backdropSiActif(backdrop).background(
                Brush.linearGradient(listOf(colors.paper, accent.conteneur, colors.page, colors.paper)),
            ),
        )
        CompositionLocalProvider(LocalGlassScene provides GlassSceneOwner(LocalView.current, backdrop)) {
            content()
        }
    }
}

/** Shell wallpaper: same gradient as [GlassScene], but reuses the screen backdrop instead of adding another sibling layer. */
@Composable
internal fun ShellGlassScene(
    modifier: Modifier = Modifier,
    backdrop: Backdrop,
    content: @Composable BoxScope.() -> Unit,
) {
    val colors = RegistreTheme.colors
    val accent = RegistreTheme.accent
    Box(
        modifier.background(
            Brush.linearGradient(listOf(colors.paper, accent.conteneur, colors.page, colors.paper)),
        ),
    ) {
        CompositionLocalProvider(LocalGlassScene provides GlassSceneOwner(LocalView.current, backdrop)) {
            content()
        }
    }
}

/** Dialogs, sheets and popups have a different owner; never reuse window coordinates. */
@Composable
internal fun WithGlassScene(content: @Composable () -> Unit) {
    if (LocalGlassScene.current?.view !== LocalView.current) {
        GlassScene { content() }
    } else {
        content()
    }
}

/** Frosted panel behind fixed glass headers/footers that overlays scrolling content. */
internal const val GlassPanelBlurDp = 24f

/**
 * Full-width frosted panel for glass overlays (header, footer, bars) placed above
 * scrolling content. It samples the sibling content backdrop with a strong blur and
 * a surface tint so raw text from the content can never show through or overlap the
 * overlay labels. No lens shader: a full-width panel does not need refraction.
 */
internal fun Modifier.glassPanel(
    backdrop: Backdrop,
    color: Color,
    blurDp: Float = GlassPanelBlurDp,
): Modifier {
    val policy = glassPolicy(Build.VERSION.SDK_INT, CapaciteVerre.effetsActifs)
    val tint = color.copy(alpha = color.alpha * policy.surfaceOpacity)
    if (!policy.blur) return background(tint, RectangleShape)
    return drawBackdrop(
        backdrop = backdrop,
        shape = { RectangleShape },
        effects = {
            vibrancy()
            blur(blurDp.dp.toPx())
        },
        onDrawSurface = { drawRect(tint) },
    )
}

internal fun Modifier.glassChrome(
    backdrop: Backdrop,
    shape: Shape,
    tint: Color,
    blurDp: Float = GlassBlurDp,
    effetsActifs: Boolean = CapaciteVerre.effetsActifs,
): Modifier {
    val policy = glassPolicy(Build.VERSION.SDK_INT, effetsActifs)
    // Appareil modeste : aucune couche hors écran ni shader. La teinte opaque
    // dessinée directement garde le même contraste, sans passe graphique.
    if (!policy.blur && !policy.lens) return background(tint, shape)
    return drawBackdrop(
        backdrop = backdrop,
        shape = { shape },
        effects = {
            if (policy.blur) {
                vibrancy()
                blur(blurDp.dp.toPx())
            }
            if (policy.lens) {
                lens(18.dp.toPx(), GlassRefractionDp.dp.toPx(), depthEffect = true, chromaticAberration = true)
            }
        },
        onDrawSurface = { drawRect(tint) },
    )
}
