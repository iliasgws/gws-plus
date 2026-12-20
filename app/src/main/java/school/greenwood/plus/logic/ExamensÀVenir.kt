package school.greenwood.plus.logic

import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
import school.greenwood.plus.util.frenchShort
import java.time.LocalDate

/*
 * La brique « Examens » de l'accueil parent (issue #180) : elle réutilise les
 * examens préparés par l'issue #181 (école, devoirs classés examen, annonces
 * de l'école et de la communauté) et n'affiche que ceux à venir.
 */

const val MENTION_EXAMEN_SANS_DATE = "prévu pour l'année prochaine"
const val LIMITE_EXAMENS_ACCUEIL = 3

/** Examens à venir (date inconnue ou à partir d'aujourd'hui), datés d'abord. */
fun examensÀVenir(
    examens: List<TravailÉtudiant>,
    aujourdhui: LocalDate,
    limite: Int? = null,
): List<TravailÉtudiant> {
    val retenus = examens
        .filter { it.type == TypeTravail.Examen }
        .filter { it.date == null || !it.date.isBefore(aujourdhui) }
        .sortedWith(compareBy({ it.date ?: LocalDate.MAX }, { it.matière }, { it.titre }))
    return if (limite != null) retenus.take(limite.coerceAtLeast(0)) else retenus
}

/** Date lisible d'un examen, ou la mention honnête quand la date est inconnue. */
fun dateExamenAccueil(date: LocalDate?): String =
    date?.frenchShort() ?: MENTION_EXAMEN_SANS_DATE
