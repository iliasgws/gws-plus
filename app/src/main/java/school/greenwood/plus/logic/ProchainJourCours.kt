package school.greenwood.plus.logic

import school.greenwood.plus.model.JournéeCours
import school.greenwood.plus.model.SemaineCours
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime

/*
 * Suggestion de fin de journée dans l'emploi du temps (issue #144).
 *
 * À partir de 17 h (heure locale de l'appareil, comme le reste de l'app),
 * quand la journée affichée est bien celle d'aujourd'hui, on propose le
 * prochain jour qui porte réellement des créneaux. Les dates réelles des
 * journées sont comparées, jamais les libellés. La règle est pure et prend
 * `maintenant` en paramètre pour rester testable aux seuils.
 */
sealed interface ProchainJourCours {
    /** Un jour de la semaine déjà chargée. */
    data class SemaineCourante(val jour: Int) : ProchainJourCours

    /** La semaine suivante existe côté serveur : à charger puis sélectionner. */
    data class SemaineSuivante(val lundi: LocalDate) : ProchainJourCours

    /** Rien à proposer : le bandeau reste masqué. */
    data object Aucun : ProchainJourCours
}

object SuggestionFinJournée {
    val heureSuggestion: LocalTime = LocalTime.of(17, 0)

    fun estLHeureDeSuggérer(maintenant: LocalDateTime): Boolean =
        !maintenant.toLocalTime().isBefore(heureSuggestion)

    /** Le prochain jour avec cours à partir de maintenant, ou `Aucun`. */
    fun suggérer(
        semaine: SemaineCours?,
        jourChoisi: Int?,
        maintenant: LocalDateTime,
    ): ProchainJourCours {
        if (semaine == null || jourChoisi == null) return ProchainJourCours.Aucun
        if (!estLHeureDeSuggérer(maintenant)) return ProchainJourCours.Aucun

        val aujourdhui = maintenant.toLocalDate()
        val journée = semaine.journées.firstOrNull { it.jour == jourChoisi }
            ?: return ProchainJourCours.Aucun
        if (!estAujourdHui(journée, semaine.lundi, aujourdhui)) return ProchainJourCours.Aucun

        val prochain = semaine.journées
            .filter { it.jour != journée.jour && aDesCours(it) }
            .filter { estAprès(it, journée, aujourdhui) }
            .minWithOrNull(comparateurJours)
        if (prochain != null) return ProchainJourCours.SemaineCourante(prochain.jour)

        val lundiSuivant = semaine.semaineSuivante ?: return ProchainJourCours.Aucun
        return ProchainJourCours.SemaineSuivante(lundiSuivant)
    }

    /** Premier jour ouvré portant des créneaux dans une semaine chargée. */
    fun premierJourAvecCours(semaine: SemaineCours): JournéeCours? =
        semaine.journées
            .filter(::aDesCours)
            .minWithOrNull(comparateurJours)

    private val comparateurJours = compareBy<JournéeCours>({ it.date ?: LocalDate.MAX }, { it.jour })

    private fun estAujourdHui(journée: JournéeCours, lundi: LocalDate?, aujourdhui: LocalDate): Boolean {
        val date = journée.date
        if (date != null) return date == aujourdhui
        if (lundi == null) return false
        return lundi == aujourdhui.with(DayOfWeek.MONDAY) && journée.jour == aujourdhui.dayOfWeek.value
    }

    private fun estAprès(journée: JournéeCours, jourActuel: JournéeCours, aujourdhui: LocalDate): Boolean =
        journée.date?.isAfter(aujourdhui) ?: (journée.jour > jourActuel.jour)

    private fun aDesCours(journée: JournéeCours): Boolean {
        if (journée.créneaux.isEmpty()) return false
        val jourSemaine = journée.date?.dayOfWeek?.value ?: journée.jour
        return jourSemaine in 1..5
    }
}
