package school.greenwood.plus.logic

import java.time.LocalDate
import school.greenwood.plus.model.Devoir

/*
 * Issue #188 : un devoir ajouté (ou approuvé) par l'école avec une échéance
 * déjà passée est conservé et affiché normalement, mais l'erreur de date est
 * signalée une fois par une alerte rouge dans l'onglet Devoirs. On ne compare
 * que les identifiants : un devoir déjà connu ne redéclenche jamais l'alerte,
 * même s'il reste daté dans le passé.
 */

/** Devoirs absents de [idsConnus] dont l'échéance précède [aujourdhui]. */
internal fun devoirsAjoutesDatePassee(
    liste: List<Devoir>,
    idsConnus: Set<String>,
    aujourdhui: LocalDate,
): List<Devoir> = liste.filter { devoir ->
    devoir.id !in idsConnus &&
        devoir.dateRemise != null &&
        devoir.dateRemise.isBefore(aujourdhui)
}
