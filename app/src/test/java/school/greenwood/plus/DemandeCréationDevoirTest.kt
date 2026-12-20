package school.greenwood.plus

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.logic.doitOuvrirCréationDevoir

class DemandeCréationDevoirTest {
    @Test
    fun `une demande sans identifiant n'ouvre pas le formulaire`() {
        assertFalse(doitOuvrirCréationDevoir(null, null))
        assertFalse(doitOuvrirCréationDevoir("", null))
        assertFalse(doitOuvrirCréationDevoir("   ", null))
    }

    @Test
    fun `un nouvel identifiant ouvre le formulaire`() {
        assertTrue(doitOuvrirCréationDevoir("demande-1", null))
        assertTrue(doitOuvrirCréationDevoir("demande-2", "demande-1"))
    }

    @Test
    fun `le meme identifiant restaure ne rouvre pas le formulaire`() {
        assertFalse(doitOuvrirCréationDevoir("demande-1", "demande-1"))
    }

    @Test
    fun `revenir puis appuyer de nouveau sur plus rouvre le formulaire`() {
        // Premier appui : l'identifiant est traité.
        val premier = "demande-1"
        assertTrue(doitOuvrirCréationDevoir(premier, null))
        // Retour arrière puis nouvel appui : la route porte un identifiant neuf.
        assertTrue(doitOuvrirCréationDevoir("demande-2", premier))
        // Même si l'ancien état restauré était conservé, le nouvel appui diffère.
        assertTrue(doitOuvrirCréationDevoir("demande-3", premier))
    }
}
