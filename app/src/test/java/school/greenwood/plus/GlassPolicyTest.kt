package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.ui.components.CapaciteVerre
import school.greenwood.plus.ui.components.effetsVerreActifsPour
import school.greenwood.plus.ui.components.glassPolicy
import school.greenwood.plus.ui.components.surfacesVerreActivesPour
import school.greenwood.plus.ui.components.GlassBlurDp
import school.greenwood.plus.ui.components.GlassRefractionDp
import school.greenwood.plus.ui.components.NiveauVerre
import school.greenwood.plus.ui.components.niveauVerre

class GlassPolicyTest {
    @Test fun olderDevicesKeepLegibleOpaqueSurfaces() {
        for (api in 26..30) {
            val policy = glassPolicy(api)
            assertFalse(policy.blur)
            assertFalse(policy.lens)
            assertEquals(0.97f, policy.surfaceOpacity, 0f)
            assertEquals(0.97f, policy.chromeOpacity, 0f)
        }
    }

    @Test fun android12BlursWithoutRuntimeShaders() {
        for (api in 31..32) {
            val policy = glassPolicy(api)
            assertTrue(policy.blur)
            assertFalse(policy.lens)
            assertEquals(0.80f, policy.surfaceOpacity, 0f)
            assertEquals(0.16f, policy.chromeOpacity, 0f)
        }
    }

    @Test fun android13AndNewerCanLens() {
        for (api in 33..37) {
            val policy = glassPolicy(api)
            assertTrue(policy.blur)
            assertTrue(policy.lens)
            assertEquals(0.80f, policy.surfaceOpacity, 0f)
            assertEquals(0.16f, policy.chromeOpacity, 0f)
        }
    }

    @Test fun chromeIsClearerWithStrongerRefraction() {
        assertTrue(GlassBlurDp < 1f)
        assertTrue(GlassRefractionDp > 24f)
        assertTrue(glassPolicy(33).chromeOpacity < glassPolicy(33).surfaceOpacity)
    }

    @Test fun modestDevicesSkipBlurAndLensAtEveryApi() {
        for (api in 26..37) {
            val policy = glassPolicy(api, effetsActifs = false)
            assertFalse(policy.blur)
            assertFalse(policy.lens)
            assertEquals(0.97f, policy.surfaceOpacity, 0f)
            assertEquals(0.97f, policy.chromeOpacity, 0f)
        }
    }

    @Test fun modestDeviceThresholdStaysAtFourGibibytes() {
        assertEquals(4294967296L, CapaciteVerre.SeuilMémoireFaibleOctets)
    }

    @Test fun lowAndMidRangePhonesDisableAllGlassEffects() {
        val faible = CapaciteVerre.SeuilMémoireFaibleOctets
        val confortable = CapaciteVerre.SeuilMémoireConfortableOctets
        assertEquals(6L * 1024L * 1024L * 1024L, confortable)

        assertEquals(NiveauVerre.Plat, niveauVerre(lowRam = true, memoireTotaleOctets = confortable + 1))
        assertEquals(NiveauVerre.Plat, niveauVerre(lowRam = false, memoireTotaleOctets = faible))
        assertEquals(NiveauVerre.Intermediaire, niveauVerre(lowRam = false, memoireTotaleOctets = faible + 1))
        assertEquals(NiveauVerre.Intermediaire, niveauVerre(lowRam = false, memoireTotaleOctets = confortable))
        assertEquals(NiveauVerre.Complet, niveauVerre(lowRam = false, memoireTotaleOctets = confortable + 1))

        assertFalse(effetsVerreActifsPour(NiveauVerre.Plat))
        assertFalse(surfacesVerreActivesPour(NiveauVerre.Plat))
        assertFalse(effetsVerreActifsPour(NiveauVerre.Intermediaire))
        assertFalse(surfacesVerreActivesPour(NiveauVerre.Intermediaire))
        assertTrue(effetsVerreActifsPour(NiveauVerre.Complet))
        assertTrue(surfacesVerreActivesPour(NiveauVerre.Complet))
    }
}
