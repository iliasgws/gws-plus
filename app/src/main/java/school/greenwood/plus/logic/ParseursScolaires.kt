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
import java.util.Locale

/*
 * Lecture tolérante des endpoints scolaires `note_matieres` (notes) et
 * `examens_v2` (examens), dont les formes exactes ne sont pas documentées
 * (ENDPOINTS.md : noms d'endpoints seulement, jamais sondés — la connexion
 * école de test a été refusée). On parcourt donc toute la réponse à la
 * recherche d'objets portant une matière et une valeur/date plausible, avec
 * plusieurs orthographes de clés. Une forme inconnue donne une liste vide,
 * jamais un crash ; un test unitaire fixe les formes reconnues.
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
    profondeur: Int = 0,
): List<Pair<JsonObject, String?>> {
    if (profondeur > 6) return emptyList()
    return when (élément) {
        is JsonArray -> élément.flatMap { item ->
            objetsDansTableaux(item, matièreHéritée, profondeur + 1)
        }
        is JsonObject -> {
            val matière = élément.texte(*clésMatière) ?: matièreHéritée
            listOf(élément to matière) +
                élément.values.flatMap { objetsDansTableaux(it, matière, profondeur + 1) }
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

/**
 * `note_matieres` → notes. Reconnaît un objet comme une note s'il porte une
 * matière ET une valeur numérique (note/valeur/moyenne) — ou une matière et
 * une appréciation avec un id de note.
 */
private fun parserNotesJson(élément: JsonElement): List<NoteScolaire> =
    objetsDansTableaux(élément).mapNotNull { (obj, matièreHéritée) ->
        val matière = obj.texte(*clésMatière) ?: matièreHéritée ?: return@mapNotNull null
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
            coefficient = obj.nombre("coefficient", "coef", "coeff") ?: 1.0,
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
    objetsDansTableaux(élément).mapNotNull { (obj, matièreHéritée) ->
        val matière = obj.texte(*clésMatière) ?: matièreHéritée ?: return@mapNotNull null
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

fun parserNotes(texte: String): List<NoteScolaire> = runCatching { parserNotesJson(json.parseToJsonElement(texte)) }.getOrDefault(emptyList())

fun parserExamens(texte: String): List<ExamenScolaire> = runCatching { parserExamensJson(json.parseToJsonElement(texte)) }.getOrDefault(emptyList())

fun formatNote(note: NoteScolaire): String =
    note.valeur?.let { v ->
        String.format(Locale.FRENCH, "%.2f/%s", v, note.barème.toInt().let { if (it == 20) "20" else it.toString() })
    } ?: "—"
