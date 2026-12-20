package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.logic.ProchainJourCours
import school.greenwood.plus.logic.SuggestionFinJournée
import school.greenwood.plus.model.Créneau
import school.greenwood.plus.model.JournéeCours
import school.greenwood.plus.model.SemaineCours
import java.time.LocalDate
import java.time.LocalDateTime

class ProchainJourCoursTest {
    private val lundi = LocalDate.of(2026, 9, 14) // lundi
    private val créneau = Créneau(matière = "Mathématiques", début = "08:00")

    private fun semaine(
        coursParJour: Map<Int, List<Créneau>> = mapOf(1 to listOf(créneau), 2 to listOf(créneau)),
        suivante: LocalDate? = LocalDate.of(2026, 9, 21),
    ): SemaineCours {
        val jours = listOf(1, 2, 3, 4, 5, 6, 7).map { jour ->
            JournéeCours(
                jour = jour,
                date = lundi.plusDays((jour - 1).toLong()),
                créneaux = coursParJour[jour].orEmpty(),
            )
        }
        return SemaineCours(
            lundi = lundi,
            journées = jours,
            semaineSuivante = suivante,
            semainePrécédente = lundi.minusWeeks(1),
        )
    }

    private fun maintenant(jour: LocalDate, heure: Int, minute: Int = 0) =
        LocalDateTime.of(jour, java.time.LocalTime.of(heure, minute))

    @Test
    fun `avant 17 h le bandeau reste masque`() {
        val s = semaine(mapOf(1 to listOf(créneau), 2 to listOf(créneau)))
        assertEquals(
            ProchainJourCours.Aucun,
            SuggestionFinJournée.suggérer(s, 1, maintenant(lundi, 16, 59)),
        )
    }

    @Test
    fun `a 17 h pile le bandeau propose le prochain jour avec cours`() {
        val s = semaine(mapOf(1 to listOf(créneau), 2 to listOf(créneau)))
        assertEquals(
            ProchainJourCours.SemaineCourante(2),
            SuggestionFinJournée.suggérer(s, 1, maintenant(lundi, 17, 0)),
        )
    }

    @Test
    fun `a 17 h 01 le bandeau reste propose`() {
        val s = semaine(mapOf(1 to listOf(créneau), 3 to listOf(créneau)))
        assertEquals(
            ProchainJourCours.SemaineCourante(3),
            SuggestionFinJournée.suggérer(s, 1, maintenant(lundi, 17, 1)),
        )
    }

    @Test
    fun `les jours vides et le week-end sont ignores`() {
        val s = semaine(mapOf(
            5 to listOf(créneau), // vendredi
            6 to listOf(créneau), // samedi : ignoré
            7 to listOf(créneau), // dimanche : ignoré
        ))
        val vendredi = lundi.plusDays(4)
        assertEquals(
            ProchainJourCours.SemaineSuivante(LocalDate.of(2026, 9, 21)),
            SuggestionFinJournée.suggérer(s, 5, maintenant(vendredi, 17, 0)),
        )
    }

    @Test
    fun `vendredi soir passe par la navigation vers la semaine suivante`() {
        val s = semaine(mapOf(5 to listOf(créneau)))
        val vendredi = lundi.plusDays(4)
        assertEquals(
            ProchainJourCours.SemaineSuivante(LocalDate.of(2026, 9, 21)),
            SuggestionFinJournée.suggérer(s, 5, maintenant(vendredi, 18, 30)),
        )
    }

    @Test
    fun `le lundi de la semaine suivante est selectionne apres chargement`() {
        val suivante = SemaineCours(
            lundi = LocalDate.of(2026, 9, 21),
            journées = listOf(
                JournéeCours(jour = 1, date = LocalDate.of(2026, 9, 21)),
                JournéeCours(jour = 2, date = LocalDate.of(2026, 9, 22), créneaux = listOf(créneau)),
                JournéeCours(jour = 3, date = LocalDate.of(2026, 9, 23), créneaux = listOf(créneau)),
            ),
        )
        assertEquals(2, SuggestionFinJournée.premierJourAvecCours(suivante)?.jour)
    }

    @Test
    fun `une semaine suivante vide ne donne aucun jour`() {
        val suivante = SemaineCours(
            lundi = LocalDate.of(2026, 9, 21),
            journées = listOf(JournéeCours(jour = 1, date = LocalDate.of(2026, 9, 21))),
        )
        assertNull(SuggestionFinJournée.premierJourAvecCours(suivante))
    }

    @Test
    fun `sans semaine suivante et sans cours ulterieur le bandeau est masque`() {
        val s = semaine(mapOf(5 to listOf(créneau)), suivante = null)
        val vendredi = lundi.plusDays(4)
        assertEquals(
            ProchainJourCours.Aucun,
            SuggestionFinJournée.suggérer(s, 5, maintenant(vendredi, 17, 0)),
        )
    }

    @Test
    fun `le bandeau ne s'affiche pas pour une autre journee`() {
        val s = semaine(mapOf(1 to listOf(créneau), 2 to listOf(créneau)))
        assertEquals(
            ProchainJourCours.Aucun,
            SuggestionFinJournée.suggérer(s, 2, maintenant(lundi, 17, 30)),
        )
    }

    @Test
    fun `le bandeau ne s'affiche pas pour une date passee de la semaine precedente`() {
        val lundiPrécédent = lundi.minusWeeks(1)
        val précédente = SemaineCours(
            lundi = lundiPrécédent,
            journées = listOf(
                JournéeCours(jour = 1, date = lundiPrécédent, créneaux = listOf(créneau)),
                JournéeCours(jour = 2, date = lundiPrécédent.plusDays(1), créneaux = listOf(créneau)),
            ),
            semaineSuivante = lundi,
        )
        // Le lundi de la semaine précédente n'est pas aujourd'hui.
        assertEquals(
            ProchainJourCours.Aucun,
            SuggestionFinJournée.suggérer(précédente, 1, maintenant(lundi, 17, 0)),
        )
    }

    @Test
    fun `le bandeau ne s'affiche pas quand la date change a minuit`() {
        val s = semaine(mapOf(1 to listOf(créneau), 2 to listOf(créneau)))
        val mardi = lundi.plusDays(1)
        // Le jour sélectionné reste lundi ; mardi 00 h 05 n'est plus « aujourd'hui ».
        assertEquals(
            ProchainJourCours.Aucun,
            SuggestionFinJournée.suggérer(s, 1, maintenant(mardi, 0, 5)),
        )
    }

    @Test
    fun `sans donnees aucune suggestion`() {
        assertEquals(
            ProchainJourCours.Aucun,
            SuggestionFinJournée.suggérer(null, 1, maintenant(lundi, 18, 0)),
        )
        assertEquals(
            ProchainJourCours.Aucun,
            SuggestionFinJournée.suggérer(semaine(emptyMap()), null, maintenant(lundi, 18, 0)),
        )
    }

    @Test
    fun `un choix ulterieur deja sur la semaine ne change pas la cible au-dela de la semaine`() {
        val s = semaine(mapOf(1 to listOf(créneau), 4 to listOf(créneau)))
        val mardi = lundi.plusDays(1)
        // Aujourd'hui mardi est vide : rien n'est suggéré pour lundi (date passée).
        val avecMardi = SemaineCours(
            lundi = lundi,
            journées = s.journées.map {
                if (it.jour == 2) it.copy(date = mardi) else it
            },
            semaineSuivante = s.semaineSuivante,
        )
        // Mardi sélectionné à 17 h propose bien jeudi, pas lundi.
        assertEquals(
            ProchainJourCours.SemaineCourante(4),
            SuggestionFinJournée.suggérer(avecMardi, 2, maintenant(mardi, 17, 0)),
        )
    }

    @Test
    fun `sans date de jour, la regle retombe sur le lundi et le numero de jour`() {
        val sansDates = SemaineCours(
            lundi = lundi,
            journées = listOf(
                JournéeCours(jour = 1, créneaux = listOf(créneau)),
                JournéeCours(jour = 2, créneaux = listOf(créneau)),
            ),
        )
        assertEquals(
            ProchainJourCours.SemaineCourante(2),
            SuggestionFinJournée.suggérer(sansDates, 1, maintenant(lundi, 17, 0)),
        )
        // Une autre semaine sans lundi identifiable ne montre rien.
        val sansLundi = SemaineCours(
            journées = listOf(JournéeCours(jour = 1, créneaux = listOf(créneau))),
        )
        assertEquals(
            ProchainJourCours.Aucun,
            SuggestionFinJournée.suggérer(sansLundi, 1, maintenant(lundi, 17, 0)),
        )
    }

    @Test
    fun `les seuils horaires sont stricts sur la minute`() {
        assertFalse(SuggestionFinJournée.estLHeureDeSuggérer(maintenant(lundi, 16, 59)))
        assertTrue(SuggestionFinJournée.estLHeureDeSuggérer(maintenant(lundi, 17, 0)))
        assertTrue(SuggestionFinJournée.estLHeureDeSuggérer(maintenant(lundi, 23, 59)))
    }
}
