package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.demo.DonneesDémo
import school.greenwood.plus.demo.BlocPageDémo
import school.greenwood.plus.demo.ÉlémentCalendrier
import school.greenwood.plus.demo.formatNote
import school.greenwood.plus.demo.échéanceRelative
import school.greenwood.plus.demo.joursDepuis
import java.time.LocalDate
import java.time.YearMonth

/*
 * La démonstration « élève » est entièrement locale : ces tests figent les
 * invariants visibles — notes, tri des échéances, calendrier fusionné et
 * libellés français. Aucun serveur, aucune horloge implicite : la date de
 * référence est injectée.
 */
class DonneesDémoTest {

    private val aujourdhui = LocalDate.of(2026, 6, 8) // un lundi
    private val données = DonneesDémo(aujourdhui)

    @Test
    fun `moyenne pondérée par coefficient`() {
        val maths = données.matières.first { it.matière == "Mathématiques" }
        // (16×2 + 14 + 17) / 4 = 15,75
        assertEquals(15.75, maths.moyenne, 0.001)
    }

    @Test
    fun `moyenne générale sur 20`() {
        assertTrue(données.moyenneGénérale in 0.0..20.0)
        assertEquals(14.74, données.moyenneGénérale, 0.02)
    }

    @Test
    fun `les devoirs à faire sont triés et n'incluent pas le devoir fait`() {
        val àFaire = données.devoirsÀFaire
        assertEquals(àFaire.sortedBy { it.échéance }, àFaire)
        assertFalse(àFaire.any { it.id == "d-espagnol" })
        assertTrue(données.devoirs.any { it.id == "d-espagnol" && it.fait })
    }

    @Test
    fun `le premier devoir est celui d'aujourd'hui`() {
        assertEquals(aujourdhui, données.devoirsÀFaire.first().échéance)
    }

    @Test
    fun `le prochain examen n'est jamais passé`() {
        val prochain = données.prochainExamen()
        assertTrue(prochain != null)
        assertFalse(prochain!!.date.isBefore(aujourdhui))
        assertEquals(données.examens.filter { !it.date.isBefore(aujourdhui) }.minOf { it.date }, prochain.date)
    }

    @Test
    fun `le calendrier fusionne devoirs examens et événements`() {
        val éléments = données.élémentsCalendrier()
        assertTrue(éléments.any { it is ÉlémentCalendrier.Devoir })
        assertTrue(éléments.any { it is ÉlémentCalendrier.Examen })
        assertTrue(éléments.any { it is ÉlémentCalendrier.Événement })
        assertEquals(éléments.sortedBy { it.date }, éléments)
    }

    @Test
    fun `un jour ne montre que ses propres éléments`() {
        val jour = aujourdhui.plusDays(2)
        val éléments = données.élémentsDuJour(jour)
        assertTrue(éléments.isNotEmpty())
        assertTrue(éléments.all { it.date == jour })
    }

    @Test
    fun `les jours chargés restent dans le mois demandé`() {
        val mois = YearMonth.of(2026, 6)
        val jours = données.joursChargés(mois)
        assertTrue(jours.isNotEmpty())
        assertTrue(jours.all { YearMonth.from(it) == mois })
    }

    @Test
    fun `les libellés d'échéance sont relatifs`() {
        assertEquals("Aujourd'hui", aujourdhui.échéanceRelative(aujourdhui))
        assertEquals("Demain", aujourdhui.plusDays(1).échéanceRelative(aujourdhui))
        assertEquals("Hier", aujourdhui.minusDays(1).échéanceRelative(aujourdhui))
        assertTrue(aujourdhui.plusDays(4).échéanceRelative(aujourdhui).contains("juin"))
    }

    @Test
    fun `le décompte des jours est signé`() {
        assertEquals(3L, aujourdhui.plusDays(3).joursDepuis(aujourdhui))
        assertEquals(-2L, aujourdhui.minusDays(2).joursDepuis(aujourdhui))
    }

    @Test
    fun `les notes s'affichent avec une virgule`() {
        assertEquals("15,8", formatNote(15.75))
        assertEquals("14,0", formatNote(14.0))
    }

    @Test
    fun `chaque pièce jointe porte une page lisible`() {
        val pièces = données.devoirs.flatMap { it.piècesJointes }
        assertTrue(pièces.size >= 4)
        pièces.forEach { pièce ->
            assertTrue(pièce.nom.isNotBlank())
            assertTrue(pièce.page.blocs.isNotEmpty())
            assertTrue(pièce.page.titre.isNotBlank())
        }
    }

    @Test
    fun `chaque copie est reliée à un examen passé`() {
        assertTrue(données.copies.isNotEmpty())
        données.copies.forEach { copie ->
            val examen = données.examens.firstOrNull { it.id == copie.examenId }
            assertTrue("examen manquant pour ${copie.id}", examen != null)
            assertTrue(examen!!.date.isBefore(aujourdhui))
            assertEquals(copie.id, examen.copieId)
            assertEquals(copie.id, données.copieDe(examen)?.id)
            assertEquals(copie.id, données.copie(copie.id)?.id)
        }
    }

    @Test
    fun `chaque copie est notée sur 20 et possède des réponses`() {
        données.copies.forEach { copie ->
            assertEquals(20.0, copie.barème, 0.001)
            assertTrue(copie.note in 0.0..20.0)
            assertTrue(copie.appréciation.isNotBlank())
            val questions = copie.page.blocs.filterIsInstance<BlocPageDémo.Question>()
            assertTrue(questions.isNotEmpty())
            assertTrue(questions.all { it.réponse != null })
        }
    }

    @Test
    fun `les notes peuvent ouvrir leur copie corrigée`() {
        val liées = données.matières.flatMap { it.évaluations }.filter { it.copieId != null }
        assertTrue(liées.size >= 3)
        liées.forEach { évaluation ->
            val copie = données.copie(évaluation.copieId!!)
            assertTrue("copie manquante pour ${évaluation.titre}", copie != null)
            assertEquals(évaluation.note, copie!!.note, 0.001)
        }
    }
}
