package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.logic.NuméroTéléphoneMarocain

class NuméroTéléphoneMarocainTest {
    @Test fun `le préfixe local proposé est zero`() {
        assertEquals("0", NuméroTéléphoneMarocain.PRÉFIXE_LOCAL)
    }

    @Test fun `un numero local reste inchange`() {
        assertEquals("0612345678", NuméroTéléphoneMarocain.normaliser("0612345678"))
        assertEquals("0612345678", NuméroTéléphoneMarocain.normaliser("06 12 34 56 78"))
        assertEquals("0612345678", NuméroTéléphoneMarocain.normaliser("06-12-34-56-78"))
    }

    @Test fun `les prefixes internationaux deviennent zero`() {
        assertEquals("0612345678", NuméroTéléphoneMarocain.normaliser("+212612345678"))
        assertEquals("0612345678", NuméroTéléphoneMarocain.normaliser("+212 6 12 34 56 78"))
        assertEquals("0612345678", NuméroTéléphoneMarocain.normaliser("00212612345678"))
        assertEquals("0612345678", NuméroTéléphoneMarocain.normaliser("212612345678"))
    }

    @Test fun `un 212 seul n'est pas converti pendant la frappe`() {
        assertEquals("212", NuméroTéléphoneMarocain.normaliser("212"))
        assertEquals("2", NuméroTéléphoneMarocain.normaliser("2"))
    }

    @Test fun `une saisie vide ou reduite au prefixe n'est pas exploitable`() {
        assertFalse(NuméroTéléphoneMarocain.estExploitable(""))
        assertFalse(NuméroTéléphoneMarocain.estExploitable("0"))
        assertFalse(NuméroTéléphoneMarocain.estExploitable("  "))
        assertFalse(NuméroTéléphoneMarocain.estExploitable("+"))
    }

    @Test fun `un numero complet est exploitable`() {
        assertTrue(NuméroTéléphoneMarocain.estExploitable("06"))
        assertTrue(NuméroTéléphoneMarocain.estExploitable("0612345678"))
        assertTrue(NuméroTéléphoneMarocain.estExploitable("+212612345678"))
    }
}
