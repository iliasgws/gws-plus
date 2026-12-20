package school.greenwood.plus

import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.logic.JourOffScolaire
import school.greenwood.plus.logic.estJourOffScolaire
import school.greenwood.plus.logic.motifJourOff

class VacancesScolairesMarocTest {
    @Test fun `les week-ends sont off`() {
        assertEquals(JourOffScolaire.WeekEnd, motifJourOff(LocalDate.of(2026, 12, 19)))
        assertEquals(JourOffScolaire.WeekEnd, motifJourOff(LocalDate.of(2026, 12, 20)))
        assertTrue(estJourOffScolaire(LocalDate.of(2026, 12, 20)))
    }

    @Test fun `les jours de classe ordinaires ne sont pas off`() {
        assertNull(motifJourOff(LocalDate.of(2026, 12, 15)))
        assertNull(motifJourOff(LocalDate.of(2027, 2, 10)))
        assertFalse(estJourOffScolaire(LocalDate.of(2027, 2, 10)))
    }

    @Test fun `les vacances 2026-2027 sont grises`() {
        listOf(
            LocalDate.of(2026, 10, 21),
            LocalDate.of(2026, 12, 9),
            LocalDate.of(2027, 1, 27),
            LocalDate.of(2027, 3, 24),
            LocalDate.of(2027, 5, 12),
        ).forEach { assertEquals(JourOffScolaire.Vacances, motifJourOff(it)) }
    }

    @Test fun `les vacances 2025-2026 et l'ete sont grises`() {
        listOf(
            LocalDate.of(2025, 10, 22),
            LocalDate.of(2025, 12, 10),
            LocalDate.of(2026, 1, 28),
            LocalDate.of(2026, 3, 18),
            LocalDate.of(2026, 5, 6),
            LocalDate.of(2026, 7, 15),
            LocalDate.of(2027, 7, 15),
        ).forEach { assertEquals(JourOffScolaire.Vacances, motifJourOff(it)) }
    }

    @Test fun `les jours feries civils fixes sont off`() {
        listOf(
            LocalDate.of(2027, 1, 1),
            LocalDate.of(2027, 1, 11),
            LocalDate.of(2027, 1, 14),
            LocalDate.of(2026, 11, 6),
            LocalDate.of(2026, 11, 18),
        ).forEach { assertEquals(JourOffScolaire.JourFérié, motifJourOff(it)) }
    }

    @Test fun `une date hors calendrier connu reste un jour de classe en semaine`() {
        assertNull(motifJourOff(LocalDate.of(2030, 6, 12)))
    }
}
