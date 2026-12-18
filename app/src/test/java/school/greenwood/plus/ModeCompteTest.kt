package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Test
import school.greenwood.plus.data.session.ModeCompte

class ModeCompteTest {

    @Test fun `le mode parent est le defaut quand rien n'est enregistre ou valeur inconnue`() {
        assertEquals(ModeCompte.Parent, ModeCompte.depuis(null))
        assertEquals(ModeCompte.Parent, ModeCompte.depuis(""))
        assertEquals(ModeCompte.Parent, ModeCompte.depuis("autre"))
    }

    @Test fun `les deux modes se relisent depuis leur nom stocke`() {
        assertEquals(ModeCompte.Parent, ModeCompte.depuis("Parent"))
        assertEquals(ModeCompte.Élève, ModeCompte.depuis("Élève"))
    }
}
