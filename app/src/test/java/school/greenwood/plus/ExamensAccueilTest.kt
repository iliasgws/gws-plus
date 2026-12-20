package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.logic.LIMITE_EXAMENS_ACCUEIL
import school.greenwood.plus.logic.MENTION_EXAMEN_SANS_DATE
import school.greenwood.plus.logic.dateExamenAccueil
import school.greenwood.plus.logic.examensÀVenir
import school.greenwood.plus.model.SourceDonnée
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
import java.time.LocalDate

/*
 * La brique « Examens » de l'accueil parent (issue #180) : seuls les examens
 * à venir apparaissent, datés d'abord, et une date inconnue porte la mention
 * « prévu pour l'année prochaine ».
 */
class ExamensAccueilTest {

    private val aujourdhui = LocalDate.of(2026, 12, 20)

    private fun examen(
        id: String,
        date: LocalDate?,
        type: TypeTravail = TypeTravail.Examen,
        matière: String = "Mathématiques",
        titre: String = "Examen de $matière",
    ) = TravailÉtudiant(
        eleveId = "e",
        source = SourceDonnée.Ecole,
        sourceId = id,
        matière = matière,
        titre = titre,
        date = date,
        type = type,
    )

    @Test
    fun `examens à venir - garde aujourd'hui, le futur et les dates inconnues`() {
        val examens = listOf(
            examen("passe", aujourdhui.minusDays(1)),
            examen("aujourdhui", aujourdhui),
            examen("futur", aujourdhui.plusDays(5)),
            examen("inconnu", null),
            examen("devoir", aujourdhui.plusDays(2), type = TypeTravail.Devoir),
        )

        val résultat = examensÀVenir(examens, aujourdhui)

        assertEquals(listOf("aujourdhui", "futur", "inconnu"), résultat.map { it.sourceId })
    }

    @Test
    fun `examens à venir - trie par date puis matière, sans date en dernier`() {
        val examens = listOf(
            examen("sans-date", null, matière = "Français"),
            examen("mars", aujourdhui.plusDays(90), matière = "SVT"),
            examen("janvier", aujourdhui.plusDays(10), matière = "Mathématiques"),
        )

        val résultat = examensÀVenir(examens, aujourdhui)

        assertEquals(listOf("janvier", "mars", "sans-date"), résultat.map { it.sourceId })
    }

    @Test
    fun `examens à venir - la brique est limitée à trois entrées`() {
        val examens = (1..5).map { examen("e$it", aujourdhui.plusDays(it.toLong())) }

        val résultat = examensÀVenir(examens, aujourdhui, LIMITE_EXAMENS_ACCUEIL)

        assertEquals(LIMITE_EXAMENS_ACCUEIL, résultat.size)
        assertEquals(listOf("e1", "e2", "e3"), résultat.map { it.sourceId })
    }

    @Test
    fun `date d'examen - date courte en français`() {
        assertEquals("5 janv.", dateExamenAccueil(LocalDate.of(2027, 1, 5)))
    }

    @Test
    fun `date d'examen - date inconnue donne la mention prévue pour l'année prochaine`() {
        assertEquals("prévu pour l'année prochaine", dateExamenAccueil(null))
        assertEquals(MENTION_EXAMEN_SANS_DATE, dateExamenAccueil(null))
    }

    @Test
    fun `examens à venir - liste vide reste vide`() {
        assertTrue(examensÀVenir(emptyList(), aujourdhui).isEmpty())
    }
}
