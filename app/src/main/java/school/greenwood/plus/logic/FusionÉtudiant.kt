package school.greenwood.plus.logic

import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.model.ActualitéÉtudiante
import school.greenwood.plus.model.Devoir
import school.greenwood.plus.model.DevoirSuggéré
import school.greenwood.plus.model.NoteÉtudiante
import school.greenwood.plus.model.SourceDonnée
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
import school.greenwood.plus.model.ÉvénementÉtudiant
import java.text.Normalizer
import java.time.LocalDate
import java.time.YearMonth

/*
 * Règles pures de l'espace élève : fusion école + communauté, dédoublonnage,
 * moyennes et filtres. Testables sur JVM sans Android ni base.
 */

fun normaliserClé(texte: String): String =
    Normalizer.normalize(texte.trim().lowercase(), Normalizer.Form.NFD)
        .replace(Regex("\\p{Mn}+"), "")

/**
 * Fusionne les devoirs officiels et les suggestions communautaires en lignes
 * prêtes pour la base locale. Une suggestion qui recoupe un devoir officiel
 * (même matière, même échéance, même type) ne crée pas de doublon : elle
 * confirme la ligne officielle et son texte est conservé dans `noteCommunaute`.
 * Les autres suggestions deviennent leurs propres lignes (source Communauté).
 */
fun fusionnerTravaux(
    eleveId: String,
    officiels: List<Devoir>,
    suggestions: List<DevoirSuggéré>,
    typeOfficiel: (Devoir) -> TypeTravail,
    typeSuggestion: (DevoirSuggéré) -> TypeTravail,
    confianceOfficiel: (Devoir) -> Pair<Double, String> = { 1.0 to "Ecole" },
    confianceSuggestion: (DevoirSuggéré) -> Pair<Double, String> = { 0.6 to "Heuristique" },
): List<TravailÉtudiant> {
    val restantes = suggestions.toMutableList()
    val lignes = mutableListOf<TravailÉtudiant>()

    officiels.forEach { devoir ->
        val type = typeOfficiel(devoir)
        val cléMatière = normaliserClé(devoir.matiere)
        val associées = restantes.filter { s ->
            val m = normaliserClé(s.matière) == cléMatière
            val d = devoir.dateRemise != null && s.dateRemise == devoir.dateRemise
            m && d && typeSuggestion(s) == type
        }
        restantes.removeAll(associées.toSet())
        val (conf, origine) = confianceOfficiel(devoir)
        lignes += TravailÉtudiant(
            eleveId = eleveId,
            source = SourceDonnée.Ecole,
            sourceId = devoir.id,
            matière = devoir.matiere,
            titre = devoir.title,
            description = devoir.description,
            date = devoir.dateRemise,
            type = type,
            confiance = conf,
            origine = origine,
            confirmeCommunaute = associées.size,
            noteCommunaute = associées.joinToString("\n") { it.contenu }.takeIf { it.isNotBlank() },
        )
    }

    restantes.forEach { s ->
        val (conf, origine) = confianceSuggestion(s)
        lignes += TravailÉtudiant(
            eleveId = eleveId,
            source = SourceDonnée.Communaute,
            sourceId = s.id.toString(),
            matière = s.matière.ifBlank { "Divers" },
            titre = s.contenu.lineSequence().firstOrNull()?.take(120).orEmpty().ifBlank { "Devoir partagé" },
            description = s.contenu,
            date = s.dateRemise,
            type = typeSuggestion(s),
            confiance = conf,
            origine = origine,
        )
    }
    return lignes
}

/** Un événement est retenu s'il satisfait les filtres catégorie/date (null = tous). */
fun filtrerÉvénements(
    événements: List<ÉvénementÉtudiant>,
    catégorie: CatégorieÉvénement? = null,
    du: LocalDate? = null,
    au: LocalDate? = null,
): List<ÉvénementÉtudiant> = événements.filter { e ->
    (catégorie == null || e.catégorie == catégorie) &&
        (du == null || (e.date != null && !e.date.isBefore(du))) &&
        (au == null || (e.date != null && !e.date.isAfter(au)))
}.sortedWith(compareBy({ it.date ?: LocalDate.MAX }, { it.titre }))

/** Travaux (devoirs ou examens) du plus récent au plus ancien, sans date en dernier. */
fun trierTravauxRécents(travaux: List<TravailÉtudiant>): List<TravailÉtudiant> =
    travaux.sortedWith(
        compareByDescending<TravailÉtudiant> { it.date ?: LocalDate.MIN }
            .thenBy { it.matière },
    )

/** Actualités de la plus récente à la plus ancienne, sans date en dernier. */
fun trierActualitésRécentes(actualités: List<ActualitéÉtudiante>): List<ActualitéÉtudiante> =
    actualités.sortedWith(
        compareByDescending<ActualitéÉtudiante> { it.date ?: LocalDate.MIN }
            .thenBy { it.titre },
    )

/**
 * Les prochains événements à venir, dans l'ordre d'affichage de l'accueil :
 * la sélection garde les plus proches, puis l'ordre est inversé (le plus
 * récent en premier).
 */
fun prochainsÉvénementsAffichés(
    événements: List<ÉvénementÉtudiant>,
    du: LocalDate,
    limite: Int = 3,
): List<ÉvénementÉtudiant> =
    filtrerÉvénements(événements, du = du).take(limite).reversed()

/** Travaux (devoirs ou examens) d'un mois donné, triés par date puis matière. */
fun travauxDuMois(travaux: List<TravailÉtudiant>, mois: YearMonth): List<TravailÉtudiant> =
    travaux.filter { it.date != null && YearMonth.from(it.date) == mois }
        .sortedWith(compareBy({ it.date }, { it.matière }))

/** Nombre de travaux par jour (pastilles du calendrier). */
fun compteParJour(travaux: List<TravailÉtudiant>): Map<LocalDate, Int> =
    travaux.mapNotNull { t -> t.date?.let { it to 1 } }
        .groupBy({ it.first }, { it.second })
        .mapValues { (_, v) -> v.sum() }

private fun coefficientEffectif(note: NoteÉtudiante): Double =
    note.coefficient.takeIf { it.isFinite() && it > 0.0 } ?: 1.0

private fun cléUniqueNote(note: NoteÉtudiante): String =
    if (note.sourceId.isNotBlank()) {
        "${note.source.name}:${note.sourceId}"
    } else {
        listOf(note.matière, note.titre, note.date, note.valeur, note.barème, note.coefficient)
            .joinToString("|")
    }

/** Chaque examen ne compte qu'une fois, même s'il a été reçu ou réimporté en double. */
fun notesSansDoublons(notes: List<NoteÉtudiante>): List<NoteÉtudiante> =
    notes.distinctBy(::cléUniqueNote)

/** Notes regroupées par matière, les plus récentes d'abord. */
fun notesParMatière(notes: List<NoteÉtudiante>): Map<String, List<NoteÉtudiante>> =
    notesSansDoublons(notes).groupBy { it.matière.ifBlank { "Divers" } }
        .mapValues { (_, liste) -> liste.sortedByDescending { it.date ?: LocalDate.MIN } }

/** Moyenne d'une matière, pondérée par les coefficients (notes sans valeur ignorées). */
fun moyenneMatière(notes: List<NoteÉtudiante>): Double? {
    val valides = notesSansDoublons(notes).filter { it.valeur != null && it.barème > 0 }
    if (valides.isEmpty()) return null
    val totalCoef = valides.sumOf(::coefficientEffectif)
    if (totalCoef <= 0.0) return null
    val somme = valides.sumOf { (it.valeur!! / it.barème * 20.0) * coefficientEffectif(it) }
    return somme / totalCoef
}

/** Coefficient commun d'une matière, ou null si les notes portent des coefficients différents. */
fun coefficientMatière(notes: List<NoteÉtudiante>): Double? =
    notesSansDoublons(notes)
        .filter { it.valeur != null && it.barème > 0 }
        .map(::coefficientEffectif)
        .distinct()
        .singleOrNull()

/** Estimation de la moyenne générale sur 20, pondérée par les coefficients. */
fun moyenneGénérale(notes: List<NoteÉtudiante>): Double? = moyenneMatière(notes)

/** Actualités du mois, les plus récentes d'abord (vue calendrier). */
fun actualitésDuMois(actualités: List<ActualitéÉtudiante>, mois: YearMonth): List<ActualitéÉtudiante> =
    actualités.filter { it.date != null && YearMonth.from(it.date) == mois }
        .sortedByDescending { it.date }

/** Événements du mois. */
fun événementsDuMois(événements: List<ÉvénementÉtudiant>, mois: YearMonth): List<ÉvénementÉtudiant> =
    filtrerÉvénements(événements).filter { it.date != null && YearMonth.from(it.date) == mois }
