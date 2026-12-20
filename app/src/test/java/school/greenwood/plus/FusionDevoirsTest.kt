package school.greenwood.plus

import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.logic.LigneDevoir
import school.greenwood.plus.logic.fusionnerDevoirs
import school.greenwood.plus.model.Devoir
import school.greenwood.plus.model.DevoirSuggéré

class FusionDevoirsTest {

    private fun devoir(id: String, matiere: String, date: LocalDate? = null) =
        Devoir(id = id, title = "Devoir $id", matiere = matiere, dateRemise = date)

    private fun proposition(id: Long, matiere: String, date: LocalDate? = null, contenu: String = "Contenu $id") =
        DevoirSuggéré(
            id = id,
            auteurId = "auteur",
            matière = matiere,
            contenu = contenu,
            dateRemise = date,
            votes = 0,
            crééÀ = 0L,
        )

    @Test fun `une proposition de meme matiere et de meme echeance confirme le devoir officiel`() {
        val jour = LocalDate.of(2026, 12, 18)
        val officiel = devoir("1", "Mathématiques", jour)
        val famille = proposition(10, "mathematiques", jour)

        val lignes = fusionnerDevoirs(listOf(officiel), listOf(famille))

        assertEquals(1, lignes.size)
        val ligne = lignes.single() as LigneDevoir.Officiel
        assertEquals(officiel, ligne.devoir)
        assertEquals(listOf(famille), ligne.confirmations)
    }

    @Test fun `une proposition d'une autre matiere ou d'une autre date reste une ligne communaute`() {
        val jour = LocalDate.of(2026, 12, 18)
        val officiel = devoir("1", "Français", jour)
        val autreMatiere = proposition(10, "Mathématiques", jour)
        val autreDate = proposition(11, "Français", jour.plusDays(1))
        val sansDate = proposition(12, "Français", null)

        val lignes = fusionnerDevoirs(listOf(officiel), listOf(autreMatiere, autreDate, sansDate))

        assertEquals(4, lignes.size)
        val ligne = lignes.first() as LigneDevoir.Officiel
        assertTrue(ligne.confirmations.isEmpty())
        assertEquals(
            listOf(autreMatiere, autreDate, sansDate),
            lignes.drop(1).map { (it as LigneDevoir.Communauté).proposition },
        )
    }

    @Test fun `une proposition ne confirme jamais deux devoirs et un devoir sans date n'est jamais confirme`() {
        val jour = LocalDate.of(2026, 12, 18)
        val sansDate = devoir("1", "Histoire", null)
        val avecDate = devoir("2", "Histoire", jour)
        val famille = proposition(10, "Histoire", jour)

        val lignes = fusionnerDevoirs(listOf(sansDate, avecDate), listOf(famille))

        assertEquals(2, lignes.size)
        assertTrue((lignes[0] as LigneDevoir.Officiel).confirmations.isEmpty())
        assertEquals(listOf(famille), (lignes[1] as LigneDevoir.Officiel).confirmations)
    }

    @Test fun `sans devoir officiel toutes les propositions restent affichees`() {
        val famille = proposition(10, "Anglais", LocalDate.of(2026, 12, 18))

        val lignes = fusionnerDevoirs(emptyList(), listOf(famille))

        assertEquals(1, lignes.size)
        assertEquals(famille, (lignes.single() as LigneDevoir.Communauté).proposition)
    }
}
