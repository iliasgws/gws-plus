package school.greenwood.plus

import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.logic.devoirsAjoutesDatePassee
import school.greenwood.plus.model.Devoir

/*
 * Issue #188 : alerte rouge quand un devoir est ajouté avec une date passée.
 * Seuls les devoirs nouveaux (id inconnu) et datés avant aujourd'hui la
 * déclenchent — un devoir déjà connu reste discret.
 */
class AlerteDevoirDatePasseeTest {

    private val aujourdhui = LocalDate.of(2026, 12, 20)

    private fun devoir(id: String, date: LocalDate? = null) =
        Devoir(id = id, title = "Devoir $id", matiere = "Mathématiques", dateRemise = date)

    @Test
    fun `un devoir nouveau date dans le passe declenche l alerte`() {
        val ancien = devoir("a", aujourdhui.minusDays(3))
        val nouveau = devoir("b", aujourdhui.minusDays(1))

        val résultat = devoirsAjoutesDatePassee(
            liste = listOf(ancien, nouveau),
            idsConnus = setOf("a"),
            aujourdhui = aujourdhui,
        )

        assertEquals(listOf(nouveau), résultat)
    }

    @Test
    fun `un devoir deja connu meme passe ne redeclenche rien`() {
        val connu = devoir("a", aujourdhui.minusDays(5))

        val résultat = devoirsAjoutesDatePassee(
            liste = listOf(connu),
            idsConnus = setOf("a"),
            aujourdhui = aujourdhui,
        )

        assertTrue(résultat.isEmpty())
    }

    @Test
    fun `aujourd hui et les dates futures ne declenchent pas l alerte`() {
        val résultat = devoirsAjoutesDatePassee(
            liste = listOf(
                devoir("aujourdhui", aujourdhui),
                devoir("demain", aujourdhui.plusDays(1)),
                devoir("sans-date", null),
            ),
            idsConnus = emptySet(),
            aujourdhui = aujourdhui,
        )

        assertTrue(résultat.isEmpty())
    }

    @Test
    fun `le devoir reste dans la liste affichee quand il declenche l alerte`() {
        val passe = devoir("passe", aujourdhui.minusDays(2))
        val liste = listOf(passe)

        val alertés = devoirsAjoutesDatePassee(liste, emptySet(), aujourdhui)

        assertEquals(listOf(passe), alertés)
        assertEquals(listOf(passe), liste)
    }

    @Test
    fun `plusieurs nouveaux devoirs passes sont tous signales`() {
        val un = devoir("1", aujourdhui.minusDays(1))
        val deux = devoir("2", aujourdhui.minusDays(10))

        val résultat = devoirsAjoutesDatePassee(
            liste = listOf(un, deux),
            idsConnus = setOf("ancien"),
            aujourdhui = aujourdhui,
        )

        assertEquals(listOf(un, deux), résultat)
    }
}
