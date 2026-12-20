package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Test
import school.greenwood.plus.data.session.ModeCompte
import school.greenwood.plus.logic.droitsCommunaute

class DroitsCommunauteTest {

    @Test fun `en mode parent la communaute se consulte et se signale sans ajouter ni modifier`() {
        val droits = droitsCommunaute(ModeCompte.Parent)
        assertEquals(false, droits.peutProposer)
        assertEquals(false, droits.peutVoter)
        assertEquals(false, droits.peutSupprimer)
        assertEquals(true, droits.peutSignaler)
    }

    @Test fun `en mode eleve toutes les ecritures communautaires restent permises`() {
        val droits = droitsCommunaute(ModeCompte.Élève)
        assertEquals(true, droits.peutProposer)
        assertEquals(true, droits.peutVoter)
        assertEquals(true, droits.peutSupprimer)
        assertEquals(true, droits.peutSignaler)
    }
}
