package school.greenwood.plus.logic

import school.greenwood.plus.model.SemaineCours
import java.time.LocalDate

/*
 * Planning de révision de la vue élève (issue #191).
 *
 * Source : les descriptions `cahier_text` que les professeurs saisissent dans
 * l'emploi du temps (leçon faite). Règles pures et testables :
 * - 15 minutes de base par matière ;
 * - 30 minutes maximum par matière et par jour (deux leçons notées) ;
 * - 2 heures maximum de révision par jour, le surplus passe au jour suivant.
 * Seules les semaines dont `show_cahier_text` est vrai alimentent le planning.
 */

const val MINUTES_REVISION_MATIÈRE = 15
const val MINUTES_REVISION_MATIÈRE_MAX = 30
const val MINUTES_REVISION_JOUR_MAX = 120

/** Une matière à réviser un jour donné, avec les leçons notées par le prof. */
data class SéanceRévision(
    val matière: String,
    val minutes: Int,
    val leçons: List<String>,
)

/** Le planning d'une journée : au plus 2 h de révision, 30 min par matière. */
data class JourRévision(
    val date: LocalDate?,
    val séances: List<SéanceRévision>,
) {
    val minutesTotales: Int get() = séances.sumOf { it.minutes }
}

/** 15 min pour une leçon notée, 30 min au maximum pour la matière. */
fun minutesRévisionMatière(nbLeçons: Int): Int =
    (nbLeçons.coerceAtLeast(1) * MINUTES_REVISION_MATIÈRE)
        .coerceAtMost(MINUTES_REVISION_MATIÈRE_MAX)

/**
 * Construit le planning de révision à partir des leçons notées de la semaine.
 * Une journée sans leçon notée ne produit aucune entrée.
 */
fun planifierRévisions(semaine: SemaineCours?): List<JourRévision> {
    if (semaine == null || !semaine.montrerCahierTexte) return emptyList()

    val buckets = mutableListOf<Bucket>()
    var ordreSansDate = 0

    for (journée in semaine.journées.sortedBy { it.jour }) {
        val séances = séancesDuJour(journée)
        if (séances.isEmpty()) continue

        val dateJour = journée.date ?: semaine.lundi?.plusDays((journée.jour - 1).toLong())
        var curseurDate = dateJour
        var curseurOrdre = ordreSansDate

        for (séance in séances) {
            var reste: SéanceRévision? = séance
            while (reste != null) {
                val date = curseurDate
                val cible = if (date != null) {
                    buckets.firstOrNull { it.date == date }
                        ?: Bucket(date, 0).also { buckets += it }
                } else {
                    buckets.firstOrNull { it.date == null && it.ordre == curseurOrdre }
                        ?: Bucket(null, curseurOrdre).also { buckets += it }
                }

                reste = placer(cible, reste)
                if (reste != null) {
                    if (date != null) {
                        curseurDate = date.plusDays(1)
                    } else {
                        curseurOrdre += 1
                        ordreSansDate = maxOf(ordreSansDate, curseurOrdre)
                    }
                }
            }
        }
        if (dateJour == null) ordreSansDate = maxOf(ordreSansDate, curseurOrdre + 1)
    }

    return buckets
        .sortedWith(compareBy<Bucket> { it.date ?: LocalDate.MAX }.thenBy { it.ordre })
        .filter { it.séances.isNotEmpty() }
        .map { JourRévision(it.date, it.séances.toList()) }
}

private class Bucket(val date: LocalDate?, val ordre: Int) {
    val séances = mutableListOf<SéanceRévision>()
    val minutesTotales: Int get() = séances.sumOf { it.minutes }
}

private fun séancesDuJour(journée: school.greenwood.plus.model.JournéeCours): List<SéanceRévision> {
    data class Agrégat(val matière: String, val leçons: MutableList<String> = mutableListOf())

    val parMatière = linkedMapOf<String, Agrégat>()
    for (créneau in journée.créneaux) {
        val matière = créneau.matière?.trim()?.takeIf { it.isNotEmpty() } ?: continue
        val leçon = texteLeçon(créneau.cahierTexte)
        if (leçon.isEmpty()) continue
        val clé = normaliserClé(matière)
        parMatière.getOrPut(clé) { Agrégat(matière) }.leçons += leçon
    }
    return parMatière.values.map { agrégat ->
        SéanceRévision(
            matière = agrégat.matière,
            minutes = minutesRévisionMatière(agrégat.leçons.size),
            leçons = agrégat.leçons.toList(),
        )
    }
}

/**
 * Place une séance dans un jour : plafond de 120 min par jour et de 30 min par
 * matière. Rend le reliquat à déplacer au jour suivant, ou null si tout tient.
 */
private fun placer(bucket: Bucket, séance: SéanceRévision): SéanceRévision? {
    val clé = normaliserClé(séance.matière)
    val existante = bucket.séances.firstOrNull { normaliserClé(it.matière) == clé }
    val plafondMatière = if (existante != null) {
        MINUTES_REVISION_MATIÈRE_MAX - existante.minutes
    } else {
        MINUTES_REVISION_MATIÈRE_MAX
    }
    val plafondJour = MINUTES_REVISION_JOUR_MAX - bucket.minutesTotales
    val ajout = minOf(séance.minutes, plafondMatière, plafondJour)
    if (ajout <= 0) return séance

    if (existante != null) {
        val index = bucket.séances.indexOf(existante)
        val leçons = (existante.leçons + séance.leçons).distinct()
        bucket.séances[index] = existante.copy(
            minutes = existante.minutes + ajout,
            leçons = leçons,
        )
    } else {
        bucket.séances += séance.copy(minutes = ajout)
    }
    val reste = séance.minutes - ajout
    return if (reste > 0) séance.copy(minutes = reste) else null
}

/** Aplatit le HTML du cahier de texte en une phrase lisible (sans Android). */
internal fun texteLeçon(brut: String?): String {
    if (brut.isNullOrBlank()) return ""
    return brut
        .replace(Regex("(?i)<br\\s*/?>"), " ")
        .replace(Regex("(?i)</p\\s*>"), " ")
        .replace(Regex("<[^>]+>"), " ")
        .replace("&nbsp;", " ")
        .replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace(Regex("\\s+"), " ")
        .trim()
}
