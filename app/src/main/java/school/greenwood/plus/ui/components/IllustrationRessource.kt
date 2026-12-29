package school.greenwood.plus.ui.components

import android.content.res.Resources
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.os.Build
import androidx.annotation.DrawableRes
import androidx.compose.foundation.Image
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlin.math.roundToInt

/**
 * Décode une grande illustration hors du thread principal, à la largeur de
 * l'écran au maximum : aucun décodage synchrone au premier affichage et un
 * bitmap plus petit sur les écrans étroits.
 */
@Composable
internal fun IllustrationRessource(
    @DrawableRes image: Int,
    modifier: Modifier = Modifier,
    contentDescription: String? = null,
    contentScale: ContentScale = ContentScale.Crop,
) {
    val ressources = LocalContext.current.resources
    val configuration = LocalConfiguration.current
    val densite = LocalDensity.current.density
    val largeurCible = remember(configuration.screenWidthDp, densite) {
        (configuration.screenWidthDp * densite).roundToInt().coerceAtLeast(1)
    }
    val bitmap by produceState<ImageBitmap?>(null, image, largeurCible) {
        value = withContext(Dispatchers.IO) {
            decoderIllustration(ressources, image, largeurCible)?.asImageBitmap()
        }
    }
    bitmap?.let { décodée ->
        Image(
            bitmap = décodée,
            contentDescription = contentDescription,
            contentScale = contentScale,
            modifier = modifier,
        )
    }
}

private fun decoderIllustration(
    ressources: Resources,
    @DrawableRes image: Int,
    largeurCible: Int,
): Bitmap? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
    val source = ImageDecoder.createSource(ressources, image)
    ImageDecoder.decodeBitmap(source) { décodeur, info, _ ->
        décodeur.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
        val largeur = info.size.width
        if (largeur > largeurCible && largeurCible > 0) {
            val hauteur = (info.size.height.toLong() * largeurCible / largeur)
                .coerceAtLeast(1L)
                .toInt()
            décodeur.setTargetSize(largeurCible, hauteur)
        }
    }
} else {
    val bornes = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeResource(ressources, image, bornes)
    val largeur = bornes.outWidth
    val options = BitmapFactory.Options()
    if (largeur > largeurCible && largeurCible > 0) {
        var échelle = 1
        while (largeur / (échelle * 2) >= largeurCible) échelle *= 2
        options.inSampleSize = échelle
    }
    BitmapFactory.decodeResource(ressources, image, options)
}
