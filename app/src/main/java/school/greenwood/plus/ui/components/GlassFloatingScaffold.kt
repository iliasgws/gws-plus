package school.greenwood.plus.ui.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.zIndex
import com.kyant.backdrop.backdrops.layerBackdrop
import com.kyant.backdrop.backdrops.rememberLayerBackdrop
import school.greenwood.plus.ui.theme.RegistreTheme

/**
 * A stationary, frosted glass header and optional footer drawn ABOVE the scrolling
 * content. Both sample only their scrolling sibling, never themselves, and paint a
 * full-width glass panel behind their controls so content text can never show through
 * or overlap the overlay labels.
 * Apply the supplied insets INSIDE the scroll container (contentPadding / after verticalScroll).
 * This keeps the first/last item reachable without placing opaque bands behind the glass.
 *
 * [headerTopInset] reserves an unpainted strip above the header (for example the reduced
 * banner artwork) without putting the frosted panel over that strip.
 */
@Composable
fun GlassFloatingScaffold(
    padding: PaddingValues,
    header: @Composable () -> Unit,
    modifier: Modifier = Modifier,
    footer: (@Composable () -> Unit)? = null,
    headerTopInset: Dp = 0.dp,
    content: @Composable (PaddingValues) -> Unit,
) {
    val backdrop = rememberLayerBackdrop()
    val density = LocalDensity.current
    val direction = LocalLayoutDirection.current
    val page = RegistreTheme.colors.page
    // Frost both the overlay panel and its controls; keep stronger scoped blur (messaging).
    val blurDp = maxOf(LocalGlassBlur.current, GlassPanelBlurDp)
    var headerHeight by remember { mutableIntStateOf(0) }
    var footerHeight by remember { mutableIntStateOf(0) }
    val left = padding.calculateLeftPadding(direction)
    val right = padding.calculateRightPadding(direction)
    val start = if (direction == androidx.compose.ui.unit.LayoutDirection.Ltr) left else right
    val end = if (direction == androidx.compose.ui.unit.LayoutDirection.Ltr) right else left
    Box(modifier.fillMaxSize()) {
        Box(Modifier.fillMaxSize().backdropSiActif(backdrop)) {
            content(PaddingValues(
                start = start,
                end = end,
                top = padding.calculateTopPadding() + headerTopInset + with(density) { headerHeight.toDp() },
                bottom = padding.calculateBottomPadding() + with(density) { footerHeight.toDp() },
            ))
        }
        CompositionLocalProvider(LocalGlassScene provides GlassSceneOwner(LocalView.current, backdrop)) {
            Box(
                Modifier.align(Alignment.TopStart)
                    .fillMaxWidth()
                    .zIndex(1f)
                    .padding(
                        top = padding.calculateTopPadding() + headerTopInset,
                        start = start,
                        end = end,
                    )
                    .onSizeChanged { headerHeight = it.height },
            ) {
                Box(Modifier.matchParentSize().glassPanel(backdrop, page, blurDp))
                CompositionLocalProvider(LocalGlassBlur provides blurDp) { header() }
            }
            if (footer != null) {
                Box(
                    Modifier.align(Alignment.BottomStart)
                        .fillMaxWidth()
                        .zIndex(1f)
                        .padding(bottom = padding.calculateBottomPadding(), start = start, end = end)
                        .onSizeChanged { footerHeight = it.height },
                ) {
                    Box(Modifier.matchParentSize().glassPanel(backdrop, page, blurDp))
                    CompositionLocalProvider(LocalGlassBlur provides blurDp) { footer() }
                }
            }
        }
    }
}
