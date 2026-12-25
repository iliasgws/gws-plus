package school.greenwood.plus.data.ai

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put
import okhttp3.Call
import okhttp3.Callback
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import okhttp3.Response
import school.greenwood.plus.util.extractDate
import java.io.IOException
import java.time.LocalDate
import java.util.concurrent.TimeUnit
import kotlin.coroutines.resume

/** Exécute un appel en convertissant erreur en null, mais jamais une annulation. */
private suspend inline fun <T> essayer(bloc: suspend () -> T): T? =
    try {
        bloc()
    } catch (e: CancellationException) {
        throw e
    } catch (_: Exception) {
        null
    }

/**
 * Appel HTTP OkHttp annulable : l'annulation de la coroutine annule la
 * requête en vol au lieu d'attendre le timeout de lecture.
 */
private suspend fun OkHttpClient.appelerOuNull(requête: Request): Response? =
    suspendCancellableCoroutine { continuation ->
        val appel = newCall(requête)
        continuation.invokeOnCancellation { runCatching { appel.cancel() } }
        appel.enqueue(
            object : Callback {
                override fun onFailure(call: Call, e: IOException) {
                    if (continuation.isActive) continuation.resume(null)
                }

                override fun onResponse(call: Call, response: Response) {
                    if (continuation.isActive) {
                        continuation.resume(response)
                    } else {
                        runCatching { response.close() }
                    }
                }
            },
        )
    }

/*
 * Classification IA de l'espace élève.
 *
 * Jev (iajev.com, `POST /api/v1/decisions/run`) est un moteur de décision
 * rapide : on lui envoie un état + une question à choix (2 à 8 libellés) et
 * il renvoie le libellé choisi, les probabilités par choix et la confiance.
 * Ce n'est PAS un LLM : quelques dizaines de milliers d'octets, 70–500 ms.
 *
 * Ordre de la chaîne (AiClassifier) :
 *  1. Jev via le proxy du serveur communautaire (`POST {communaute}/ia/decisions`)
 *     — la clé JEV_API_KEY vit côté serveur, jamais dans l'APK ;
 *  2. si la confiance Jev est < 0,75, un LLM OpenAI-compatible (réglages IA
 *     existants de l'app, BYOK) peut trancher ;
 *  3. sinon (pas de clé, proxy absent, erreur réseau) : heuristique locale.
 * Les dates ne passent jamais par Jev : extraction locale (ISO, jj/mm/aaaa,
 * « 15 janvier 2027 ») puis LLM si la date reste illisible et qu'un LLM est
 * configuré.
 *
 * Formes JSON implémentées (documentées dans docs/api/AI-CLASSIFIER.md) :
 *  requête  {"state":"…","question":"…","choices":[{"label":"Devoir"},{"label":"Examen"}]}
 *  réponse  {"label":"Devoir","confidence":0.93,"probabilities":{"Devoir":0.93,"Examen":0.07}}
 * Le parseur accepte aussi `choice`, `chosen`, `decision` pour le libellé et
 * un tableau `probabilities` de même forme — tolérance aux variantes d'API.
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

enum class OrigineClassification { Jev, Llm, Heuristique }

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

/** Le contrat unique auquel les écrans/le dépôt demandent une classification. */
interface AiClassifier {
    suspend fun classifierDevoir(titre: String, description: String?, matière: String): DécisionDevoir
    suspend fun classifierÉvénement(titre: String, description: String?, dateBrute: String?): DécisionÉvénement
}

const val SEUIL_CONFIANCE_JEV = 0.75

/* ── Heuristiques locales (aucune clé, aucun réseau) ───────────────────── */

object Heuristiques {

    private val motsExamen = listOf(
        "examen", "examen blanc", "controle", "contrôle", "devoir surveille", "devoir surveillé",
        "ds ", " ds", "interro", "interrogation", "évaluation", "evaluation", "test ",
        "oral", "composition", "partiel", "bac blanc", "qcm", "epreuve", "épreuve",
    )

    fun typeDevoir(titre: String, description: String?, matière: String): DécisionDevoir {
        val texte = normaliser("$titre ${description.orEmpty()} $matière")
        val examen = motsExamen.any { texte.contains(it) }
        return if (examen) {
            DécisionDevoir(TypeDevoir.Examen, 0.6, OrigineClassification.Heuristique)
        } else {
            DécisionDevoir(TypeDevoir.Devoir, 0.6, OrigineClassification.Heuristique)
        }
    }

    fun catégorie(titre: String, description: String?, dateBrute: String? = null): DécisionÉvénement {
        val texte = normaliser("$titre ${description.orEmpty()}")
        val catégorie = when {
            liste(texte, "reunion", "rencontre", "conseil de classe", "parent") -> CatégorieÉvénement.Réunion
            liste(texte, "sortie", "voyage", "musee", "piscine", "randonnee") -> CatégorieÉvénement.Sortie
            liste(texte, "vacance", "rentree", "fermeture", "conge", "toussaint", "noel") -> CatégorieÉvénement.Vacances
            liste(texte, "examen", "controle", "bac ", "compo", "epreuve", "ds ") -> CatégorieÉvénement.Examens
            liste(texte, "sport", "tournoi", "match", "cross", "athletisme", "foot", "basket") -> CatégorieÉvénement.Sport
            liste(texte, "spectacle", "theatre", "concert", "festival", "exposition") -> CatégorieÉvénement.Culture
            liste(texte, "inscription", "dossier", "reinscription", "paiement", "administratif", "bourse") -> CatégorieÉvénement.Administration
            else -> CatégorieÉvénement.Autre
        }
        return DécisionÉvénement(catégorie, 0.6, dateBrute?.let(::extraireDate), OrigineClassification.Heuristique)
    }

    private fun liste(texte: String, vararg mots: String) = mots.any { texte.contains(it) }

    fun normaliser(texte: String): String =
        java.text.Normalizer.normalize(texte.lowercase(), java.text.Normalizer.Form.NFD)
            .replace(Regex("\\p{Mn}+"), "")

    private val moisFrançais = mapOf(
        "janvier" to 1, "fevrier" to 2, "février" to 2, "mars" to 3, "avril" to 4, "mai" to 5,
        "juin" to 6, "juillet" to 7, "aout" to 8, "août" to 8, "septembre" to 9,
        "octobre" to 10, "novembre" to 11, "decembre" to 12, "décembre" to 12,
    )
    private val dateTexte = Regex("""(?i)\b(\d{1,2})(?:er)?\s+([a-zéû]+)\s+(\d{4})\b""")

    /** Date locale : ISO, jj/mm/aaaa (extractDate) puis « 15 janvier 2027 ». */
    fun extraireDate(texte: String?): LocalDate? {
        if (texte.isNullOrBlank()) return null
        extractDate(texte)?.let { return it }
        dateTexte.find(texte)?.let { m ->
            val jour = m.groupValues[1].toIntOrNull() ?: return@let
            val mois = moisFrançais[m.groupValues[2].lowercase()] ?: return@let
            val an = m.groupValues[3].toIntOrNull() ?: return@let
            return runCatching { LocalDate.of(an, mois, jour) }.getOrNull()
        }
        return null
    }
}

/* ── Jev : transport vers le proxy du serveur communautaire ─────────────── */

data class RéponseJev(val label: String, val confiance: Double, val probabilités: Map<String, Double>)

/** Transport abstrait : le proxy vit côté serveur communautaire, la clé JEV_API_KEY
 *  n'est JAMAIS dans l'APK. Remplaçable en test. */
fun interface JevTransport {
    suspend fun décision(état: String, question: String, choix: List<String>): RéponseJev?
}

/** Client du proxy `POST {base}/ia/decisions` (gws-community-server). */
class ProxyJev(
    private val base: suspend () -> String,
    private val http: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(8, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .build(),
) : JevTransport {

    private val json = Json { ignoreUnknownKeys = true }

    override suspend fun décision(état: String, question: String, choix: List<String>): RéponseJev? =
        withContext(Dispatchers.IO) {
            val url = base().trimEnd('/')
            if (url.isBlank()) return@withContext null
            val corps = buildJsonObject {
                put("state", état.take(2000))
                put("question", question.take(300))
                put("choices", buildJsonArray { choix.forEach { add(JsonPrimitive(it)) } })
            }.toString()
            val requête = Request.Builder()
                .url("$url/ia/decisions")
                .header("Content-Type", "application/json")
                .header("Accept", "application/json")
                .post(corps.toRequestBody("application/json; charset=utf-8".toMediaType()))
                .build()
            val réponse = essayer { http.appelerOuNull(requête) }
                ?: return@withContext null
            réponse.use { rep ->
                if (!rep.isSuccessful) return@use null
                val texte = rep.body?.string() ?: return@use null
                runCatching { parseRéponseJev(json.parseToJsonElement(texte).jsonObject) }.getOrNull()
            }
        }

    companion object {
        /** Parseur tolérant : label/choice/chosen/decision + confidence [+ probabilities]. */
        fun parseRéponseJev(obj: JsonObject): RéponseJev? {
            val label = listOf("label", "choice", "chosen", "decision", "chosenLabel", "selected")
                .firstNotNullOfOrNull { clé -> obj[clé]?.jsonPrimitive?.contentOrNullSafe() }
                ?: return null
            val confiance = obj["confidence"]?.jsonPrimitive?.doubleOrNull
                ?: obj["score"]?.jsonPrimitive?.doubleOrNull
                ?: 0.0
            val probs = buildMap {
                (obj["probabilities"] as? JsonObject)?.forEach { (k, v) ->
                    v.jsonPrimitive.doubleOrNull?.let { put(k, it) }
                }
                (obj["probabilities"] as? JsonArray)?.forEach { elem ->
                    val o = elem as? JsonObject ?: return@forEach
                    val nom = o["label"]?.jsonPrimitive?.contentOrNullSafe() ?: return@forEach
                    val p = o["probability"]?.jsonPrimitive?.doubleOrNull
                        ?: o["probabilite"]?.jsonPrimitive?.doubleOrNull
                        ?: o["score"]?.jsonPrimitive?.doubleOrNull
                    if (p != null) put(nom, p)
                }
            }
            // La confiance peut manquer : on retombe sur la probabilité du choix.
            val conf = if (confiance > 0.0) confiance else probs[label] ?: 0.0
            return RéponseJev(label, conf, probs)
        }

        private fun JsonPrimitive.contentOrNullSafe(): String? =
            runCatching { content }.getOrNull()?.takeIf { it.isNotBlank() }
    }
}

/* ── LLM de repli (OpenAI-compatible, réglages IA existants) ────────────── */

fun interface LlmTransport {
    suspend fun choisir(question: String, choix: List<String>, état: String): String?
    suspend fun extraireDate(texte: String): LocalDate? = null
}

class OpenAiCompatibleLlm(
    private val réglages: suspend () -> RéglagesIA,
    private val http: OkHttpClient = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(20, TimeUnit.SECONDS)
        .build(),
) : LlmTransport {

    private val json = Json { ignoreUnknownKeys = true }

    override suspend fun choisir(question: String, choix: List<String>, état: String): String? =
        withContext(Dispatchers.IO) {
            val r = réglages()
            if (!r.prête) return@withContext null
            val contenu = demander(
                r,
                "Réponds uniquement par un des libellés suivants, sans phrase : ${choix.joinToString(", ")}.\n" +
                    "Question : $question\nÉtat : $état",
            ) ?: return@withContext null
            choix.firstOrNull { contenu.equals(it, ignoreCase = true) }
                ?: choix.firstOrNull { contenu.contains(it, ignoreCase = true) }
        }

    override suspend fun extraireDate(texte: String): LocalDate? =
        withContext(Dispatchers.IO) {
            val r = réglages()
            if (!r.prête) return@withContext null
            val contenu = demander(
                r,
                "Extrais la date de ce texte et réponds uniquement au format AAAA-MM-JJ, ou NONE : $texte",
            ) ?: return@withContext null
            Heuristiques.extraireDate(contenu)
        }

    private suspend fun demander(r: RéglagesIA, prompt: String): String? {
        val base = r.base.trimEnd('/')
        val corps = buildJsonObject {
            put("model", r.modèle)
            put("temperature", 0)
            put("messages", buildJsonArray {
                add(buildJsonObject {
                    put("role", "user")
                    put("content", prompt)
                })
            })
        }.toString()
        val requête = Request.Builder()
            .url("$base/chat/completions")
            .header("Authorization", "Bearer ${r.clé}")
            .header("Content-Type", "application/json")
            .post(corps.toRequestBody("application/json; charset=utf-8".toMediaType()))
            .build()
        val réponse = essayer { http.appelerOuNull(requête) } ?: return null
        return try {
            réponse.use { rep ->
                if (!rep.isSuccessful) return@use null
                val racine = json.parseToJsonElement(rep.body?.string() ?: return@use null).jsonObject
                val texte = racine["choices"]?.jsonArrayOrNull()?.firstOrNull()?.jsonObject
                    ?.get("message")?.jsonObject?.get("content")?.jsonPrimitive?.content
                texte?.trim()?.takeIf { it.isNotEmpty() }
            }
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            null
        }
    }

    private fun kotlinx.serialization.json.JsonElement.jsonArrayOrNull(): JsonArray? = this as? JsonArray
}

/* ── Chaîne complète ────────────────────────────────────────────────────── */

class ClassifieurIA(
    private val jev: JevTransport? = null,
    private val llm: LlmTransport? = null,
    private val échecsAvantPauseJev: Int = 2,
    private val pauseJevMs: Long = 60_000L,
) : AiClassifier {

    private val verrouJev = Any()
    private var échecsJevConsécutifs = 0
    private var repriseJevÀ = 0L

    /**
     * Appelle Jev sauf pendant la courte pause ouverte après des échecs
     * consécutifs : un proxy injoignable ne doit pas provoquer un timeout par
     * élément (issue #232). Une annulation n'est jamais comptée ni avalée.
     */
    private suspend fun décisionJev(état: String, question: String, choix: List<String>): RéponseJev? {
        val transport = jev ?: return null
        val maintenant = System.currentTimeMillis()
        synchronized(verrouJev) {
            if (maintenant < repriseJevÀ) return null
        }
        val réponse = essayer { transport.décision(état, question, choix) }
        synchronized(verrouJev) {
            if (réponse == null) {
                échecsJevConsécutifs++
                if (échecsJevConsécutifs >= échecsAvantPauseJev) {
                    repriseJevÀ = System.currentTimeMillis() + pauseJevMs
                    échecsJevConsécutifs = 0
                }
            } else {
                échecsJevConsécutifs = 0
                repriseJevÀ = 0L
            }
        }
        return réponse
    }

    override suspend fun classifierDevoir(titre: String, description: String?, matière: String): DécisionDevoir {
        val état = "Titre : $titre\nMatière : $matière\nDescription : ${description.orEmpty().take(800)}"
        val choix = listOf(TypeDevoir.Devoir.name, TypeDevoir.Examen.name)
        val décisionJev = décisionJev(état, "Ce travail scolaire est-il un devoir ordinaire ou un examen ?", choix)
        if (décisionJev != null) {
            val type = TypeDevoir.entries.firstOrNull { it.name.equals(décisionJev.label, ignoreCase = true) }
            if (type != null && décisionJev.confiance >= SEUIL_CONFIANCE_JEV) {
                return DécisionDevoir(type, décisionJev.confiance, OrigineClassification.Jev)
            }
            // Confiance faible : le LLM tranche s'il est configuré, sinon heuristique.
            val labelLlm = llm?.let { l ->
                essayer { l.choisir("Ce travail scolaire est-il un Devoir ordinaire ou un Examen ?", choix, état) }
            }
            val typeLlm = TypeDevoir.entries.firstOrNull { it.name.equals(labelLlm, ignoreCase = true) }
            if (typeLlm != null) return DécisionDevoir(typeLlm, 0.8, OrigineClassification.Llm)
            return Heuristiques.typeDevoir(titre, description, matière)
        }
        // Jev indisponible (pas de clé, proxy arrêté, hors-ligne) : heuristique locale.
        return Heuristiques.typeDevoir(titre, description, matière)
    }

    override suspend fun classifierÉvénement(titre: String, description: String?, dateBrute: String?): DécisionÉvénement {
        val état = "Titre : $titre\nDescription : ${description.orEmpty().take(800)}\nDate : ${dateBrute.orEmpty()}"
        val choix = CatégorieÉvénement.entries.map { it.libellé }
        val décisionJev = décisionJev(état, "Dans quelle catégorie classer cet événement scolaire ?", choix)
        if (décisionJev != null) {
            val cat = CatégorieÉvénement.entries.firstOrNull { it.libellé.equals(décisionJev.label, ignoreCase = true) }
            if (cat != null && décisionJev.confiance >= SEUIL_CONFIANCE_JEV) {
                return DécisionÉvénement(cat, décisionJev.confiance, dateÉvénement(titre, description, dateBrute), OrigineClassification.Jev)
            }
            val labelLlm = llm?.let { l ->
                essayer { l.choisir("Catégorie de cet événement scolaire ?", choix, état) }
            }
            val catLlm = CatégorieÉvénement.entries.firstOrNull { it.libellé.equals(labelLlm, ignoreCase = true) }
            if (catLlm != null) {
                return DécisionÉvénement(catLlm, 0.8, dateÉvénement(titre, description, dateBrute), OrigineClassification.Llm)
            }
        }
        val date = dateÉvénement(titre, description, dateBrute)
        return Heuristiques.catégorie(titre, description, dateBrute?.takeIf { date != null }).let { h ->
            h.copy(date = date)
        }
    }

    /** Date : locale d'abord ; LLM seulement si illisible et configuré. */
    private suspend fun dateÉvénement(titre: String, description: String?, dateBrute: String?): LocalDate? {
        val texte = listOfNotNull(dateBrute, titre, description).joinToString(" ")
        Heuristiques.extraireDate(dateBrute)?.let { return it }
        Heuristiques.extraireDate(texte)?.let { return it }
        return llm?.let { l -> essayer { l.extraireDate(texte.take(600)) } }
    }
}
