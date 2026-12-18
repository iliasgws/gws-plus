package school.greenwood.plus.logic

import java.text.Normalizer
import school.greenwood.plus.model.Devoir
import school.greenwood.plus.model.DevoirSuggéré

/*
 * Fusion de l'onglet Devoirs : les devoirs officiels (Boti / serveur de
 * l'école, GET `devoirs`) et les propositions partagées par les familles
 * (serveur communautaire, GET `devoirs` via CommunauteRepository). Chaque
 * proposition qui recoupe un devoir officiel — même matière, même échéance —
 * devient une confirmation affichée sous ce devoir ; les autres restent des
 * lignes « Communauté » à part entière. Jamais de suppression silencieuse :
 * une proposition qui ne matche pas reste visible.
 */

/** Une ligne de la journée fusionnée : officielle (école) ou communautaire seule. */
sealed interface LigneDevoir {
    data class Officiel(val devoir: Devoir, val confirmations: List<DevoirSuggéré>) : LigneDevoir
    data class Communauté(val proposition: DevoirSuggéré) : LigneDevoir
}

/** Matière comparable : sans casse, sans accents ni espaces superflus. */
internal fun cléMatière(texte: String): String =
    Normalizer.normalize(texte.trim().lowercase(), Normalizer.Form.NFD)
        .replace(Regex("\\p{Mn}+"), "")
        .trim()

/** Deux entrées se recoupent si même matière (accents/casse ignorés) et même échéance. */
internal fun mêmeDevoir(devoir: Devoir, proposition: DevoirSuggéré): Boolean =
    devoir.dateRemise != null &&
        devoir.dateRemise == proposition.dateRemise &&
        cléMatière(devoir.matiere) == cléMatière(proposition.matière)

/**
 * @param officiels devoirs du serveur de l'école (déjà filtrés sur le jour)
 * @param propositions propositions des familles (déjà filtrées sur le jour)
 */
fun fusionnerDevoirs(
    officiels: List<Devoir>,
    propositions: List<DevoirSuggéré>,
): List<LigneDevoir> {
    val restantes = propositions.toMutableList()
    val lignes = officiels.map { devoir ->
        val associées = restantes.filter { mêmeDevoir(devoir, it) }
        restantes.removeAll(associées.toSet())
        LigneDevoir.Officiel(devoir, associées)
    }
    return lignes + restantes.map { LigneDevoir.Communauté(it) }
}
