package school.greenwood.plus.model

import school.greenwood.plus.data.ai.CatégorieÉvénement
import java.time.LocalDate
import java.time.LocalDateTime

/** Source d'une donnée de l'espace élève. */
enum class SourceDonnée(val libellé: String) {
    Ecole("École"),
    Communaute("Communauté"),
}

/** Un devoir ou un examen rangé dans la base locale de l'élève. */
data class TravailÉtudiant(
    val id: Long = 0,
    val eleveId: String,
    val source: SourceDonnée,
    val sourceId: String,
    val matière: String,
    val titre: String,
    val description: String? = null,
    val date: LocalDate? = null,
    val type: TypeTravail = TypeTravail.Devoir,
    val confiance: Double = 0.0,
    val origine: String = "Heuristique",
    val confirmeCommunaute: Int = 0,
    val noteCommunaute: String? = null,
    /** Leçons concernées par un examen annoncé (école ou communauté). */
    val lecons: String? = null,
)

enum class TypeTravail { Devoir, Examen }

/** Une note de l'élève, rattachée à une matière et une date. */
data class NoteÉtudiante(
    val id: Long = 0,
    val eleveId: String,
    val source: SourceDonnée,
    val sourceId: String,
    val matière: String,
    val titre: String,
    val valeur: Double? = null,
    val barème: Double = 20.0,
    val coefficient: Double = 1.0,
    val date: LocalDate? = null,
    val appréciation: String? = null,
)

/** Un événement (école ou communauté), classé par catégorie et daté. */
data class ÉvénementÉtudiant(
    val id: Long = 0,
    val eleveId: String,
    val source: SourceDonnée,
    val sourceId: String,
    val titre: String,
    val description: String? = null,
    val date: LocalDate? = null,
    val catégorie: CatégorieÉvénement = CatégorieÉvénement.Autre,
    val confiance: Double = 0.0,
    val origine: String = "Heuristique",
)

/** Une actualité de l'école, telle que stockée pour l'espace élève. */
data class ActualitéÉtudiante(
    val id: Long = 0,
    val eleveId: String,
    val source: SourceDonnée,
    val sourceId: String,
    val titre: String,
    val résumé: String? = null,
    val date: LocalDate? = null,
    val catégorie: String? = null,
    val publiéLe: LocalDateTime? = null,
)

/** Un événement public du serveur communautaire (GET /evenements). */
data class ÉvénementCommunautaire(
    val id: Long,
    val auteurId: String,
    val titre: String,
    val description: String?,
    val catégorie: String,
    val date: LocalDate?,
    val crééÀ: Long = 0,
)

/** Devoir suggéré par la communauté, tel que stocké après fusion. */
data class DevoirSuggéréÉtudiant(
    val id: Long,
    val matière: String,
    val contenu: String,
    val dateRemise: LocalDate?,
)

/** Note brute lue sur le serveur de l'école (avant base locale). */
data class NoteScolaire(
    val id: String,
    val matière: String,
    val titre: String,
    val valeur: Double? = null,
    val barème: Double = 20.0,
    val coefficient: Double = 1.0,
    val date: LocalDate? = null,
    val appréciation: String? = null,
)

/** Examen brut lu sur le serveur de l'école (`examens_v2`). */
data class ExamenScolaire(
    val id: String,
    val matière: String,
    val titre: String,
    val description: String? = null,
    val date: LocalDate? = null,
)
