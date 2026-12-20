package school.greenwood.plus.ui.components

/** Pure compatibility policy, independently testable without an Android runtime. */
internal data class GlassPolicy(
    val blur: Boolean,
    val lens: Boolean,
    val surfaceOpacity: Float,
    val chromeOpacity: Float,
)

internal const val GlassBlurDp = 0.75f
internal const val GlassRefractionDp = 48f

/**
 * [effetsActifs] vaut faux sur un appareil modeste (voir [CapaciteVerre]) :
 * le flou et la lentille sont coupés, et les surfaces deviennent plus opaques
 * pour rester lisibles sans décor.
 */
internal fun glassPolicy(api: Int, effetsActifs: Boolean = true): GlassPolicy {
    val verre = effetsActifs && api >= 31
    return GlassPolicy(
        blur = verre,
        lens = verre && api >= 33,
        surfaceOpacity = if (api >= 31 && effetsActifs) 0.80f else 0.97f,
        chromeOpacity = if (api >= 31 && effetsActifs) 0.16f else 0.97f,
    )
}
