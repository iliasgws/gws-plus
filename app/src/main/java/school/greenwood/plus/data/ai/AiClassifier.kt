package school.greenwood.plus.data.ai

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import school.greenwood.plus.data.session.URL_COMMUNAUTAIRE_DÉFAUT
import java.time.LocalDate
import java.util.concurrent.TimeUnit

/*
 * Classification IA 100 % côté serveur communautaire.
 *
 * L'app ne porte ni clé, ni prompt, ni seuil, ni heuristique, ni appel LLM
 * direct : elle envoie des contenus bruts à `POST {serveur}/ia/classer` et
 * reçoit les décisions finales (type/catégorie, confiance, origine, date).
 * Le serveur appelle Jev/System One avec sa propre clé, applique le seuil de
 * confiance (0,75), son heuristique de repli, l'extraction des dates et son
 * cache mémoire. Si le serveur est indisponible, rien n'est classé côté
 * client : [RésultatClassification] reste vide et les éléments gardent leur
 * valeur neutre (`Indisponible`).
 *
 * Les demandes sont découpées en lots bornés (40 éléments) et envoyées en
 * parallèle, ce qui remplace les centaines d'allers-retours séquentiels de
 * l'ancien classifieur.
 */

enum class TypeDevoir { Devoir, Examen }

enum class CatégorieÉvénement(val libellé: String) {
    Réunion("Réunion"),
    Sortie("Sortie"),
    Vacances("Vacances"),
    Examens("Examens"),
    Sport("Sport"),
    Culture("Culture"),
    Administration("Administration"),
    Autre("Autre"),
}

enum class OrigineClassification { Jev, Llm, Heuristique, Indisponible }

data class DécisionDevoir(
    val type: TypeDevoir,
    val confiance: Double,
    val origine: OrigineClassification,
)

data class DécisionÉvénement(
    val catégorie: CatégorieÉvénement,
    val confiance: Double,
    val date: LocalDate?,
    val origine: OrigineClassification,
)

data class DemandeDevoir(
    val id: String,
    val titre: String,
    val description: String?,
    val matière: String,
)

data class DemandeÉvénement(
    val id: String,
    val titre: String,
    val description: String?,
    val dateBrute: String?,
)

data class RésultatClassification(
    val devoirs: Map<String, DécisionDevoir> = emptyMap(),
    val événements: Map<String, DécisionÉvénement> = emptyMap(),
)

/** Contrat unique auquel les écrans/le dépôt demandent une classification. */
interface AiClassifier {
    suspend fun classifier(
        devoirs: List<DemandeDevoir>,
        événements: List<DemandeÉvénement>,
    ): RésultatClassification
}

/** Client du classifieur serveur (`POST {base}/ia/classer`). */
class ClassifieurIA(
    private val base: suspend () -> String = { URL_COMMUNAUTAIRE_DÉFAUT },
    private val http: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(8, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build(),
    private val tailleLot: Int = 40,
) : AiClassifier {

    private val json = Json { ignoreUnknownKeys = true }

    override suspend fun classifier(
        devoirs: List<DemandeDevoir>,
        événements: List<DemandeÉvénement>,
    ): RésultatClassification {
        val lots = buildList {
            var indiceDevoirs = 0
            var indiceÉvénements = 0
            while (indiceDevoirs < devoirs.size || indiceÉvénements < événements.size) {
                val finDevoirs = minOf(devoirs.size, indiceDevoirs + tailleLot)
                val lotDevoirs = devoirs.subList(indiceDevoirs, finDevoirs)
                indiceDevoirs = finDevoirs
                val placeRestante = tailleLot - lotDevoirs.size
                val finÉvénements = minOf(événements.size, indiceÉvénements + placeRestante)
                val lotÉvénements = événements.subList(indiceÉvénements, finÉvénements)
                indiceÉvénements = finÉvénements
                add(lotDevoirs to lotÉvénements)
            }
        }
        if (lots.isEmpty()) return RésultatClassification()

        val réponses = coroutineScope {
            lots.map { (lotDevoirs, lotÉvénements) ->
                async { envoyer(lotDevoirs, lotÉvénements) }
            }.awaitAll()
        }
        val décisionsDevoirs = mutableMapOf<String, DécisionDevoir>()
        val décisionsÉvénements = mutableMapOf<String, DécisionÉvénement>()
        réponses.filterNotNull().forEach { racine ->
            (racine["devoirs"] as? JsonArray)?.forEach { élément ->
                val o = élément as? JsonObject ?: return@forEach
                val id = o["id"]?.jsonPrimitive?.contentOrNull ?: return@forEach
                val type = TypeDevoir.entries.firstOrNull {
                    it.name.equals(o["type"]?.jsonPrimitive?.contentOrNull, ignoreCase = true)
                } ?: return@forEach
                décisionsDevoirs[id] = DécisionDevoir(
                    type = type,
                    confiance = o["confiance"]?.jsonPrimitive?.doubleOrNull ?: 0.0,
                    origine = origine(o["origine"]?.jsonPrimitive?.contentOrNull),
                )
            }
            (racine["evenements"] as? JsonArray)?.forEach { élément ->
                val o = élément as? JsonObject ?: return@forEach
                val id = o["id"]?.jsonPrimitive?.contentOrNull ?: return@forEach
                val catégorie = CatégorieÉvénement.entries.firstOrNull {
                    it.libellé.equals(o["categorie"]?.jsonPrimitive?.contentOrNull, ignoreCase = true)
                } ?: return@forEach
                décisionsÉvénements[id] = DécisionÉvénement(
                    catégorie = catégorie,
                    confiance = o["confiance"]?.jsonPrimitive?.doubleOrNull ?: 0.0,
                    date = o["date"]?.jsonPrimitive?.contentOrNull
                        ?.let { runCatching { LocalDate.parse(it) }.getOrNull() },
                    origine = origine(o["origine"]?.jsonPrimitive?.contentOrNull),
                )
            }
        }
        return RésultatClassification(décisionsDevoirs, décisionsÉvénements)
    }

    private suspend fun envoyer(
        devoirs: List<DemandeDevoir>,
        événements: List<DemandeÉvénement>,
    ): JsonObject? = withContext(Dispatchers.IO) {
        val url = base().trimEnd('/')
        if (url.isBlank()) return@withContext null
        val corps = buildJsonObject {
            put("devoirs", buildJsonArray {
                devoirs.forEach { d ->
                    add(buildJsonObject {
                        put("id", d.id)
                        put("titre", d.titre.take(300))
                        d.description?.let { put("description", it.take(800)) }
                        put("matiere", d.matière.take(120))
                    })
                }
            })
            put("evenements", buildJsonArray {
                événements.forEach { e ->
                    add(buildJsonObject {
                        put("id", e.id)
                        put("titre", e.titre.take(300))
                        e.description?.let { put("description", it.take(800)) }
                        e.dateBrute?.let { put("date", it.take(80)) }
                    })
                }
            })
        }.toString()
        val requête = Request.Builder()
            .url("$url/ia/classer")
            .header("Content-Type", "application/json")
            .header("Accept", "application/json")
            .post(corps.toRequestBody("application/json; charset=utf-8".toMediaType()))
            .build()
        runCatching {
            http.newCall(requête).execute().use { rep ->
                if (!rep.isSuccessful) return@use null
                val texte = rep.body.string()
                json.parseToJsonElement(texte).jsonObject
            }
        }.getOrNull()
    }

    private fun origine(brut: String?): OrigineClassification =
        OrigineClassification.entries.firstOrNull { it.name.equals(brut, ignoreCase = true) }
            ?: OrigineClassification.Indisponible
}
