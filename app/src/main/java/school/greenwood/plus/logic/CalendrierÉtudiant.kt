package school.greenwood.plus.logic

import school.greenwood.plus.model.ActualitéÉtudiante
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.ÉvénementÉtudiant
import java.time.LocalDate

/*
 * Calendrier de l'espace élève (issue #187) : trois vues — Examens, Devoirs
 * et Actualités / Événements. Chaque vue ne marque et ne détaille que sa
 * propre catégorie ; un clic sur un jour affiche les éléments de ce jour.
 */

enum class VueCalendrierÉtudiant(val libellé: String, val messageVide: String) {
    Examens("Examens", "Aucun examen à cette date."),
    Devoirs("Devoirs", "Aucun devoir à cette date."),
    ActualitésÉvénements("Actualités / Événements", "Aucune actualité ni événement à cette date."),
}

/** Un élément affiché dans le détail d'un jour du calendrier. */
sealed interface ÉlémentCalendrierÉtudiant {
    data class Travail(val travail: TravailÉtudiant) : ÉlémentCalendrierÉtudiant
    data class Événement(val événement: ÉvénementÉtudiant) : ÉlémentCalendrierÉtudiant
    data class Actualité(val actualité: ActualitéÉtudiante) : ÉlémentCalendrierÉtudiant
}

/** Nombre d'éléments par jour pour la vue choisie (pastilles du calendrier). */
fun marquesCalendrierÉtudiant(
    vue: VueCalendrierÉtudiant,
    devoirs: List<TravailÉtudiant>,
    examens: List<TravailÉtudiant>,
    actualités: List<ActualitéÉtudiante>,
    événements: List<ÉvénementÉtudiant>,
): Map<LocalDate, Int> {
    val dates: List<LocalDate> = when (vue) {
        VueCalendrierÉtudiant.Examens -> examens.mapNotNull { it.date }
        VueCalendrierÉtudiant.Devoirs -> devoirs.mapNotNull { it.date }
        VueCalendrierÉtudiant.ActualitésÉvénements ->
            événements.mapNotNull { it.date } + actualités.mapNotNull { it.date }
    }
    return dates.groupingBy { it }.eachCount()
}

/** Détail d'un jour : uniquement les éléments de la vue choisie. */
fun élémentsDuJourCalendrier(
    vue: VueCalendrierÉtudiant,
    jour: LocalDate,
    devoirs: List<TravailÉtudiant>,
    examens: List<TravailÉtudiant>,
    actualités: List<ActualitéÉtudiante>,
    événements: List<ÉvénementÉtudiant>,
): List<ÉlémentCalendrierÉtudiant> = when (vue) {
    VueCalendrierÉtudiant.Examens -> examens
        .filter { it.date == jour }
        .sortedWith(compareBy({ it.matière }, { it.titre }))
        .map { ÉlémentCalendrierÉtudiant.Travail(it) }
    VueCalendrierÉtudiant.Devoirs -> devoirs
        .filter { it.date == jour }
        .sortedWith(compareBy({ it.matière }, { it.titre }))
        .map { ÉlémentCalendrierÉtudiant.Travail(it) }
    VueCalendrierÉtudiant.ActualitésÉvénements ->
        filtrerÉvénements(événements, du = jour, au = jour).map { ÉlémentCalendrierÉtudiant.Événement(it) } +
            actualités
                .filter { it.date == jour }
                .sortedBy { it.titre }
                .map { ÉlémentCalendrierÉtudiant.Actualité(it) }
}
