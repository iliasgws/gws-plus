package school.greenwood.plus.logic

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import school.greenwood.plus.model.ExamenScolaire
import school.greenwood.plus.model.NoteScolaire
import school.greenwood.plus.util.extractDate
import java.time.LocalDate
import java.util.Locale

/*
 * Lecture tolérante des endpoints scolaires des notes et des examens, dont
 * les formes exactes ne sont pas documentées (ENDPOINTS.md : noms
 * d'endpoints seulement). Côté parent, l'app officielle lit les notes dans
 * `examens_dynamic` (blocs `list_examens` avec un objet `note`) ; les
 * endpoints `note_matieres` et `examens_v2` sont réservés aux enseignants
 * (`enseignant_id`) et ne renvoient rien pour un compte parent. On garde le
 * parseur générique pour les formes imbriquées déjà reconnues, et on parcourt
 * toute la réponse à la recherche d'objets portant une valeur/date plausible,
 * avec plusieurs orthographes de clés. Une forme inconnue donne une liste
 * vide, jamais un crash ; un test unitaire fixe les formes reconnues.
 */

private val json = Json { ignoreUnknownKeys = true; isLenient = true }

private fun JsonElement.obj(): JsonObject? = this as? JsonObject

private fun JsonObject.texte(vararg clés: String): String? {
    for (clé in clés) {
        val v = this[clé] as? JsonPrimitive ?: continue
        val s = v.contentOrNull?.trim()
        if (!s.isNullOrEmpty() && s != "null") return s
    }
    return null
}

private fun JsonObject.nombre(vararg clés: String): Double? {
    for (clé in clés) {
        val s = texte(clé) ?: continue
        val n = s.replace(',', '.').replace(" ", "")
            .toDoubleOrNull()
            ?: Regex("""-?\d+(?:[.,]\d+)?""").find(s)?.value?.replace(',', '.')?.toDoubleOrNull()
        if (n != null) return n
    }
    return null
}

/**
 * Tous les objets contenus dans des tableaux, à n'importe quelle profondeur,
 * avec la matière héritée du parent quand l'enfant ne la répète pas
 * (formes imbriquées « matière → évaluations[] »).
 */
private fun objetsDansTableaux(
    élément: JsonElement,
    matièreHéritée: String? = null,
    coefficientHérité: Double? = null,
    profondeur: Int = 0,
): List<ObjetTableau> {
    if (profondeur > 6) return emptyList()
    return when (élément) {
        is JsonArray -> élément.flatMap { item ->
            objetsDansTableaux(item, matièreHéritée, coefficientHérité, profondeur + 1)
        }
        is JsonObject -> {
            val matière = élément.nomMatière() ?: matièreHéritée
            val coefficient = élément.coefficientMatière()
                ?.takeIf { it.isFinite() && it > 0.0 }
                ?: coefficientHérité
            listOf(ObjetTableau(élément, matière, coefficient)) +
                élément.values.flatMap { objetsDansTableaux(it, matière, coefficient, profondeur + 1) }
        }
        else -> emptyList()
    }
}

private fun cléStable(préfixe: String, obj: JsonObject, vararg clés: String): String {
    val fourni = obj.texte("id", "note_id", "noteId", "examen_id", "examenId")
    if (!fourni.isNullOrBlank()) return "$préfixe:$fourni"
    val empreinte = listOf("matiere", "matière", "titre", "title", "date", "note", "valeur", "valeur_note")
        .joinToString("|") { obj.texte(it).orEmpty() }
    return "$préfixe:${empreinte.hashCode().toUInt().toString(16)}"
}

private val clésMatière = arrayOf("matiere", "matière", "subject", "nom_matiere", "matiere_nom", "libelle_matiere")
private val clésCoefficient = arrayOf(
    "coefficient", "coef", "coeff",
    "coefficient_matiere", "coef_matiere", "matiere_coefficient", "matiere_coef",
)

private fun coefficientValide(valeur: Double?): Double =
    valeur?.takeIf { it.isFinite() && it > 0.0 } ?: 1.0

private fun JsonObject.nomMatière(): String? =
    texte(*clésMatière)
        ?: (this["matiere"] as? JsonObject)?.texte("nom", "libelle", "libellé", "label", "name")
        ?: (this["unite"] as? JsonObject)?.texte("nom", "libelle", "libellé", "label", "name", "matiere")

private fun JsonObject.coefficientMatière(): Double? =
    nombre(*clésCoefficient)
        ?: (this["matiere"] as? JsonObject)?.nombre(*clésCoefficient)
        ?: (this["unite"] as? JsonObject)?.nombre(*clésCoefficient)

private data class ObjetTableau(
    val obj: JsonObject,
    val matière: String?,
    val coefficient: Double?,
)

/**
 * `note_matieres` → notes. Reconnaît un objet comme une note s'il porte une
 * matière ET une valeur numérique (note/valeur/moyenne) — ou une matière et
 * une appréciation avec un id de note.
 */
private fun parserNotesJson(élément: JsonElement): List<NoteScolaire> =
    objetsDansTableaux(élément).mapNotNull { fiche ->
        val obj = fiche.obj
        val matière = fiche.matière ?: return@mapNotNull null
        val valeur = obj.nombre("note", "valeur", "note_eleve", "noteEleve", "moyenne", "note_sur_20", "noteSur20")
        val appréciation = obj.texte("appreciation", "appréciation", "commentaire", "observation", "remarque")
        if (valeur == null && appréciation == null) return@mapNotNull null
        val titre = obj.texte("titre", "title", "libelle", "nom", "type_note", "type", "evaluation", "évaluation")
            ?: matière
        val id = cléStable("note", obj, *clésMatière)
        NoteScolaire(
            id = id,
            matière = matière,
            titre = titre,
            valeur = valeur,
            barème = obj.nombre("bareme", "barème", "sur", "note_sur", "max", "bareme_note") ?: 20.0,
            coefficient = coefficientValide(fiche.coefficient),
            date = extractDate(
                obj.texte("date", "date_note", "dateNote", "date_evaluation", "created_at", "date_examen"),
            ),
            appréciation = appréciation,
        )
    }.distinctBy { it.id }

/**
 * `examens_v2` → examens. Reconnaît un objet s'il porte une matière et une
 * date (ou un titre explicite d'examen). Les champs de date sont lus avec
 * `extractDate` (ISO, jj/mm/aaaa) — les formes affichées « 18 Sep 2026 » ne
 * sont pas inventées : sans date exploitable l'examen reste listé sans date.
 */
private fun parserExamensJson(élément: JsonElement): List<ExamenScolaire> =
    objetsDansTableaux(élément).mapNotNull { fiche ->
        val obj = fiche.obj
        val matière = fiche.matière ?: return@mapNotNull null
        val dateBrute = obj.texte("date", "date_examen", "dateExamen", "date_debut", "dateDebut", "start", "jour")
        val titre = obj.texte("titre", "title", "libelle", "nom", "matiere_examen", "examen", "type")
        val date = extractDate(dateBrute) ?: extractDate(obj.texte("heure", "horaire"))
        if (date == null && titre == null) return@mapNotNull null
        ExamenScolaire(
            id = cléStable("examen", obj, *clésMatière),
            matière = matière,
            titre = titre ?: "Examen de $matière",
            description = obj.texte("description", "consigne", "details", "détails", "salle", "duree", "durée")
                ?.let { desc ->
                    val salle = obj.texte("salle", "lieu", "room")
                    val duree = obj.texte("duree", "durée")
                    listOfNotNull(desc.takeIf { it != salle && it != duree }, salle?.let { "Salle $it" }, duree)
                        .joinToString(" · ")
                        .takeIf { it.isNotBlank() }
                },
            date = date,
        )
    }.distinctBy { it.id }

private val moisFrançais = mapOf(
    "jan" to 1, "janv" to 1, "janvier" to 1,
    "fev" to 2, "fevr" to 2, "fevrier" to 2,
    "mar" to 3, "mars" to 3,
    "avr" to 4, "avril" to 4,
    "mai" to 5,
    "jui" to 6, "juin" to 6,
    "juil" to 7, "juillet" to 7,
    "aou" to 8, "aout" to 8,
    "sep" to 9, "sept" to 9, "septembre" to 9,
    "oct" to 10, "octobre" to 10,
    "nov" to 11, "novembre" to 11,
    "dec" to 12, "decembre" to 12,
)

private fun numéroMois(brut: String): Int? {
    brut.trim().toIntOrNull()?.takeIf { it in 1..12 }?.let { return it }
    val clé = normaliserClé(brut).replace(".", "").trim()
    return moisFrançais[clé]
}

/** Date d'un objet `{annee, mois, jour}` de l'app officielle, ou d'une chaîne ISO. */
private fun dateDepuisJson(valeur: JsonElement?): LocalDate? = when (valeur) {
    is JsonPrimitive -> extractDate(valeur.contentOrNull)
    is JsonObject -> {
        listOf("date", "iso", "date_iso", "date_remise", "date_examen")
            .firstNotNullOfOrNull { clé -> (valeur[clé] as? JsonPrimitive)?.contentOrNull?.let(::extractDate) }
            ?: run {
                val jour = valeur.texte("jour", "day")
                    ?.let { Regex("""\d{1,2}""").find(it)?.value?.toIntOrNull() }
                    ?: return@run null
                val mois = valeur.texte("mois", "month")?.let(::numéroMois) ?: return@run null
                val annee = valeur.texte("annee", "année", "year")
                    ?.let { Regex("""\d{4}""").find(it)?.value?.toIntOrNull() }
                    ?: LocalDate.now().year
                runCatching { LocalDate.of(annee, mois, jour) }.getOrNull()
            }
    }
    else -> null
}

/** Blocs `list_examens` de `examens_dynamic` (liste d'évaluations avec note). */
private fun blocsListeExamens(élément: JsonElement, profondeur: Int = 0): List<JsonArray> {
    if (profondeur > 6) return emptyList()
    return when (élément) {
        is JsonArray -> élément.flatMap { blocsListeExamens(it, profondeur + 1) }
        is JsonObject -> {
            val propre = if (élément.texte("type") == "list_examens") {
                (élément["value"] as? JsonArray)?.let(::listOf).orEmpty()
            } else {
                emptyList()
            }
            propre + élément.values.flatMap { blocsListeExamens(it, profondeur + 1) }
        }
        else -> emptyList()
    }
}

/**
 * `examens_dynamic` → notes. Chaque élément de `list_examens[].value[]` porte
 * `label`, `subcontent`, `enseignant`, une `date {annee, mois, jour}` et un
 * objet `note {note, per, stats}`. On ignore les blocs `stats-*`/`chart` et
 * les évaluations sans note ni appréciation.
 */
private fun parserNotesDynamiquesJson(élément: JsonElement): List<NoteScolaire> =
    blocsListeExamens(élément).flatMap { bloc ->
        bloc.mapNotNull { item ->
            val obj = item as? JsonObject ?: return@mapNotNull null
            val noteObj = obj["note"] as? JsonObject
            val valeur = noteObj?.nombre(
                "note", "valeur", "note_eleve", "noteEleve", "moyenne", "note_sur_20", "noteSur20",
            ) ?: obj.nombre("note", "valeur", "note_eleve", "noteEleve", "moyenne", "note_sur_20", "noteSur20")
            val appréciation = noteObj?.texte("appreciation", "appréciation", "commentaire", "observation", "remarque")
                ?: obj.texte("appreciation", "appréciation", "commentaire", "observation", "remarque")
            if (valeur == null && appréciation == null) return@mapNotNull null

            val matière = obj.nomMatière()
                ?: obj.texte("unite", "unité")
                ?: obj.texte("subcontent")
                ?: obj.texte("label")
                ?: "Divers"
            val titre = obj.texte("titre", "title", "libelle", "nom", "evaluation", "évaluation")
                ?: obj.texte("label")
                ?: matière
            val date = dateDepuisJson(obj["date"])
                ?: extractDate(obj.texte("date_note", "dateNote", "date_evaluation", "created_at", "date_examen"))
            val barème = noteObj?.nombre("bareme", "barème", "sur", "max", "bareme_note", "per")?.takeIf { it > 0.0 }
                ?: obj.nombre("bareme", "barème", "sur", "max", "bareme_note")?.takeIf { it > 0.0 }
                ?: 20.0
            val coefficient = coefficientValide(
                obj.nombre(*clésCoefficient)
                    ?: noteObj?.nombre(*clésCoefficient)
                    ?: obj.coefficientMatière(),
            )
            val fourni = obj.texte("id", "note_id", "noteId")
                ?: noteObj?.texte("id", "note_id", "noteId")
            val id = if (!fourni.isNullOrBlank()) {
                "note:$fourni"
            } else {
                val empreinte = listOf(
                    matière,
                    titre,
                    obj.texte("label", "enseignant", "subcontent").orEmpty(),
                    date?.toString().orEmpty(),
                    valeur?.toString().orEmpty(),
                    noteObj?.texte("per").orEmpty(),
                ).joinToString("|")
                "note:${empreinte.hashCode().toUInt().toString(16)}"
            }
            NoteScolaire(
                id = id,
                matière = matière,
                titre = titre,
                valeur = valeur,
                barème = barème,
                coefficient = coefficient,
                date = date,
                appréciation = appréciation,
            )
        }
    }.distinctBy { it.id }

fun parserNotes(texte: String): List<NoteScolaire> = runCatching {
    val élément = json.parseToJsonElement(texte)
    val dynamiques = parserNotesDynamiquesJson(élément)
    val notes = if (dynamiques.isNotEmpty()) dynamiques else parserNotesJson(élément)
    notes.distinctBy { it.id }
}.getOrDefault(emptyList())

fun parserExamens(texte: String): List<ExamenScolaire> = runCatching { parserExamensJson(json.parseToJsonElement(texte)) }.getOrDefault(emptyList())

fun formatCoefficient(coefficient: Double): String =
    String.format(Locale.FRENCH, "%.2f", coefficientValide(coefficient))
        .trimEnd('0')
        .trimEnd(',')

fun formatNote(note: NoteScolaire): String =
    note.valeur?.let { v ->
        String.format(Locale.FRENCH, "%.2f/%s", v, note.barème.toInt().let { if (it == 20) "20" else it.toString() })
    } ?: "—"
