package school.greenwood.plus

import java.io.File
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.util.Fichiers

/*
 * Plafond total du cache privé des pièces jointes : les plus anciennes
 * partent d'abord quand le total dépasse la limite, la pièce fraîchement
 * téléchargée reste protégée (même si elle dépasse à elle seule).
 */
class CacheDocumentsTest {

    private fun entrée(nom: String, taille: Long, modifié: Long) =
        Fichiers.DocumentEnCache(File(nom), taille, modifié)

    @Test
    fun `sous la limite - rien n est évacué`() {
        val a = entrée("a.pdf", 10, 1_000)
        val b = entrée("b.pdf", 10, 2_000)
        assertEquals(
            emptyList<File>(),
            Fichiers.fichiersDocumentsÀÉvacuer(listOf(a, b), limite = 25, àGarder = b.fichier),
        )
    }

    @Test
    fun `au-delà - les plus anciens partent d abord`() {
        val a = entrée("a.pdf", 10, 1_000)
        val b = entrée("b.pdf", 10, 2_000)
        val c = entrée("c.pdf", 10, 3_000)
        assertEquals(
            listOf(a.fichier, b.fichier),
            Fichiers.fichiersDocumentsÀÉvacuer(listOf(c, a, b), limite = 15, àGarder = c.fichier),
        )
    }

    @Test
    fun `la pièce fraîchement ajoutée est protégée`() {
        val neuve = entrée("neuve.pdf", 20, 500)
        val vieille = entrée("vieille.pdf", 20, 5_000)
        assertEquals(
            listOf(vieille.fichier),
            Fichiers.fichiersDocumentsÀÉvacuer(listOf(neuve, vieille), limite = 30, àGarder = neuve.fichier),
        )
        assertEquals(
            emptyList<File>(),
            Fichiers.fichiersDocumentsÀÉvacuer(listOf(neuve), limite = 10, àGarder = neuve.fichier),
        )
        assertTrue(Fichiers.LIMITE_CACHE_DOCUMENTS > Fichiers.LIMITE_DOCUMENT)
    }
}
