package school.greenwood.plus.logic

import java.time.DayOfWeek
import java.time.LocalDate
import java.time.Month

/**
 * Jours sans cours au Maroc (issue #199) : week-ends, vacances scolaires
 * officielles et jours fériés civils à date fixe. Les fêtes religieuses
 * dépendent de l'annonce officielle et ne sont donc pas devinées ici.
 */
enum class JourOffScolaire(val libellé: String) {
    Vacances("Vacances scolaires"),
    JourFérié("Jour férié"),
    WeekEnd("Week-end"),
}

private data class PlageVacances(val début: LocalDate, val fin: LocalDate) {
    operator fun contains(jour: LocalDate): Boolean = !jour.isBefore(début) && !jour.isAfter(fin)
}

private fun plage(début: String, fin: String) = PlageVacances(LocalDate.parse(début), LocalDate.parse(fin))

// Calendrier officiel de l'enseignement public marocain.
private val vacancesScolaires = listOf(
    // Année scolaire 2025-2026.
    plage("2025-10-19", "2025-10-26"),
    plage("2025-12-07", "2025-12-14"),
    plage("2026-01-25", "2026-02-01"),
    plage("2026-03-15", "2026-03-22"),
    plage("2026-05-03", "2026-05-10"),
    plage("2026-07-01", "2026-09-06"),
    // Année scolaire 2026-2027.
    plage("2026-10-18", "2026-10-25"),
    plage("2026-12-06", "2026-12-13"),
    plage("2027-01-24", "2027-01-31"),
    plage("2027-03-21", "2027-03-28"),
    plage("2027-05-09", "2027-05-16"),
    plage("2027-07-01", "2027-08-31"),
)

private val joursFériésFixes = setOf(
    Month.JANUARY to 1,   // Nouvel An
    Month.JANUARY to 11,  // Manifeste de l'Indépendance
    Month.JANUARY to 14,  // Nouvel An amazigh
    Month.MAY to 1,       // Fête du Travail
    Month.JULY to 30,     // Fête du Trône
    Month.AUGUST to 14,   // Oued Eddahab
    Month.AUGUST to 20,   // Révolution du Roi et du Peuple
    Month.AUGUST to 21,   // Fête de la Jeunesse
    Month.NOVEMBER to 6,  // Marche Verte
    Month.NOVEMBER to 18, // Fête de l'Indépendance
)

/** Retourne le motif du jour off, ou null pour un jour de classe. */
fun motifJourOff(jour: LocalDate): JourOffScolaire? = when {
    vacancesScolaires.any { jour in it } -> JourOffScolaire.Vacances
    (jour.month to jour.dayOfMonth) in joursFériésFixes -> JourOffScolaire.JourFérié
    jour.dayOfWeek == DayOfWeek.SATURDAY || jour.dayOfWeek == DayOfWeek.SUNDAY -> JourOffScolaire.WeekEnd
    else -> null
}

fun estJourOffScolaire(jour: LocalDate): Boolean = motifJourOff(jour) != null
