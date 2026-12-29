package school.greenwood.plus.data.api

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Deferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.RequestBody
import okhttp3.ResponseBody
import okhttp3.RequestBody.Companion.asRequestBody
import school.greenwood.plus.data.session.SessionState
import java.io.File
import java.security.MessageDigest
import java.util.concurrent.ConcurrentHashMap

/*
 * Le client unique par lequel passent tous les appels. Il porte :
 * - l'enveloppe standard (user_id, key, parent_id, eleve_id, versionCode,
 *   versionNumber, paltform — sic, la coquille est dans le serveur — et lang),
 * - le décodage de l'enveloppe de réponse : HTTP 200 même en erreur, donc on
 *   branche sur le JSON ; « disconnect »: true → événement d'expiration global,
 *   « error »: true → BotiErreur avec le message du serveur.
 *
 * Aucun log de paramètres ni de jetons (docs/security/SECURITY-NOTES.md, F3).
 */

open class BotiErreur(val messageUtilisateur: String) : Exception(messageUtilisateur)

/**
 * Le serveur n'a pas renvoyé du JSON (page HTML d'interception, débogage PHP
 * en clair, corps vide…). Typiquement transitoire : les GET relancent jusqu'à
 * trois fois automatiquement (issue #14).
 */
class RéponseIllisible(messageUtilisateur: String) : BotiErreur(messageUtilisateur)

/** Session tuée côté serveur : la navigation racine renvoie vers la connexion. */
class SessionExpirée : Exception()

/** Ce que le client attend de la session : de quoi paramétrer les requêtes
 *  et signaler une session expirée. [SessionStore] l'implémente en
 *  production ; les tests JVM injectent une session factice. */
interface SessionBoti {
    val state: Flow<SessionState?>
    suspend fun effacer()
    suspend fun signalerExpiration()
}

class BotiClient(
    private val api: BotiApi,
    private val session: SessionBoti,
    /** Fenêtre courte pendant laquelle une même réponse GET sert encore les
     *  appels suivants (démarrage, chauffage, vues parallèles). Les POST
     *  vident ce cache pour ne jamais servir une donnée périmée. */
    private val fraîcheurMs: Long = FRAÎCHEUR_REQUÊTES_MS,
) {

    private val portée = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val verrouRequêtes = Any()
    private val enVol = ConcurrentHashMap<String, Deferred<JsonElement>>()
    private val récentes = ConcurrentHashMap<String, RéponseRécente>()
    @Volatile
    private var génération: Long = 0

    private data class RéponseRécente(val élément: JsonElement, val époque: Long)

    private suspend fun baseParams(): Map<String, String> {
        val s = session.state.first()
        return buildMap {
            put("versionCode", "24140")
            put("versionNumber", "2.4.14")
            put("paltform", "android")
            put("lang", "fr")
            s?.let {
                put("key", it.keyToken)
                put("user_id", it.userId)
                put("parent_id", it.parentId)
                put("eleve_id", it.eleveId)
            }
        }
    }

    /**
     * GET avec params. Une réponse non JSON (page HTML transitoire, débogage
     * PHP en clair — un `print_r` d'objet vu sur `messages` le 20/09/2026)
     * est relancée jusqu'à trois fois, à délais croissants (700 ms puis
     * 1,5 s) — au-delà, l'erreur remonte à l'écran (issue #14). Le POST n'est
     * jamais relancé : un envoi doublé serait pire qu'un échec affiché.
     */
    suspend fun get(
        endpoint: String,
        extra: Map<String, String> = emptyMap(),
        frais: Boolean = false,
    ): JsonObject {
        val params = baseParams() + extra
        val clé = cléRequête("objet", endpoint, params)
        return partager(clé, frais) { getRéseau(endpoint, params) } as JsonObject
    }

    private suspend fun getRéseau(endpoint: String, params: Map<String, String>): JsonObject {
        var relance = 0
        while (true) {
            try {
                return unwrap(api.get(endpoint, params), endpoint)
            } catch (err: RéponseIllisible) {
                relance++
                if (relance >= 3) throw err
                kotlinx.coroutines.delay(if (relance == 1) 700L else 1_500L)
            }
        }
    }

    /** GET d'un endpoint qui renvoie un tableau JSON nu (`discipline`) —
     *  mêmes relances sur réponse illisible que [get], mêmes règles de
     *  session et d'erreur. */
    suspend fun getTableau(
        endpoint: String,
        extra: Map<String, String> = emptyMap(),
        frais: Boolean = false,
    ): JsonArray {
        val params = baseParams() + extra
        val clé = cléRequête("tableau", endpoint, params)
        return partager(clé, frais) { getTableauRéseau(endpoint, params) } as JsonArray
    }

    private suspend fun getTableauRéseau(endpoint: String, params: Map<String, String>): JsonArray {
        var relance = 0
        while (true) {
            try {
                return unwrapTableau(api.get(endpoint, params), endpoint)
            } catch (err: RéponseIllisible) {
                relance++
                if (relance >= 3) throw err
                kotlinx.coroutines.delay(if (relance == 1) 700L else 1_500L)
            }
        }
    }

    /**
     * Partage les GET identiques en vol et garde une réponse réussie pendant
     * une courte fenêtre. Une erreur n'est jamais mise en cache ; vider le
     * cache après un POST ou une déconnexion évite toute donnée périmée.
     */
    private suspend fun partager(
        clé: String,
        frais: Boolean,
        bloc: suspend () -> JsonElement,
    ): JsonElement {
        val maintenant = System.currentTimeMillis()
        if (!frais && fraîcheurMs > 0) {
            récentes[clé]?.takeIf { maintenant - it.époque in 0 until fraîcheurMs }
                ?.let { return it.élément }
        }
        val partagé: Deferred<JsonElement>
        synchronized(verrouRequêtes) {
            val existant = enVol[clé]
            if (existant != null) {
                partagé = existant
            } else {
                val générationDemande = génération
                val référence = arrayOfNulls<Deferred<JsonElement>>(1)
                val nouveau = portée.async {
                    try {
                        val résultat = bloc()
                        if (fraîcheurMs > 0 && génération == générationDemande) {
                            synchronized(verrouRequêtes) {
                                if (génération == générationDemande) {
                                    récentes[clé] = RéponseRécente(résultat, System.currentTimeMillis())
                                    if (récentes.size > 96) {
                                        val seuil = System.currentTimeMillis() - fraîcheurMs
                                        récentes.entries.removeIf { it.value.époque < seuil }
                                    }
                                }
                            }
                        }
                        résultat
                    } finally {
                        synchronized(verrouRequêtes) {
                            if (enVol[clé] === référence[0]) enVol.remove(clé)
                        }
                    }
                }
                référence[0] = nouveau
                enVol[clé] = nouveau
                partagé = nouveau
            }
        }
        return partagé.await()
    }

    /** Une réponse de mutation rend caduque toute lecture partagée. Les
     *  requêtes déjà parties finissent pour leurs appelants mais ne sont ni
     *  mises en cache ni réutilisées par les appels suivants. */
    fun viderCacheRequêtes() {
        synchronized(verrouRequêtes) {
            génération++
            récentes.clear()
            enVol.clear()
        }
    }

    private fun cléRequête(type: String, endpoint: String, params: Map<String, String>): String {
        val brute = buildString {
            append(type).append('\n').append(endpoint)
            params.toSortedMap().forEach { (k, v) ->
                append('\n').append(k).append('=').append(v)
            }
        }
        val empreinte = MessageDigest.getInstance("SHA-256")
            .digest(brute.toByteArray(Charsets.UTF_8))
        return empreinte.joinToString("") { "%02x".format(it) }
    }

    /**
     * GET brut, pour les réponses volumineuses qu'il ne faut pas matérialiser
     * en arbre JSON (admin_nouveautes ~19 Mo) : le lecteur est à fermer.
     * Pas de contrôle d'enveloppe ici — appel réservé aux gros flux de lecture.
     */
    suspend fun flux(endpoint: String, extra: Map<String, String> = emptyMap()): java.io.BufferedReader {
        val params = baseParams() + extra
        return java.io.BufferedReader(api.get(endpoint, params).charStream())
    }

    /**
     * POST multipart : champs plats ajoutés tels quels (la convention imbriquée
     * clé[sous-clé] du bundle d'origine n'est utile qu'aux formulaires riches,
     * hors v1), `key` en champ comme l'ApiService d'origine.
     *
     * [partiesMultiples] : le même nom de champ répété, une part par fichier —
     * la convention `files[]` du bundle (une part par pièce, nom conservé),
     * et l'audio envoyé sous `{file, name}` (bundle ApiService).
     */
    suspend fun post(
        endpoint: String,
        fields: Map<String, String> = emptyMap(),
        fichiers: Map<String, File> = emptyMap(),
        mimeType: String = "application/octet-stream",
        partiesMultiples: List<PartieFichier> = emptyList(),
    ): JsonObject {
        val base = baseParams()
        val builder = MultipartBody.Builder()
            .setType(MultipartBody.FORM)
            .addFormDataPart("key", base["key"] ?: "")
        fields.forEach { (k, v) -> builder.addFormDataPart(k, v) }
        fichiers.forEach { (champ, fichier) ->
            builder.addFormDataPart(
                champ,
                fichier.name,
                fichier.asRequestBody(mimeType.toMediaType()),
            )
        }
        partiesMultiples.forEach { partie ->
            builder.addFormDataPart(
                partie.champ,
                partie.nom,
                partie.fichier.asRequestBody(partie.mime.toMediaType()),
            )
        }
        val body: RequestBody = builder.build()
        return unwrap(api.post(endpoint, body), endpoint).also { viderCacheRequêtes() }
    }

    /** Une part de fichier répétée : `files[]` (pièces jointes) ou `audio`. */
    class PartieFichier(
        val champ: String,
        val fichier: File,
        val nom: String,
        val mime: String,
    )

    private suspend fun unwrap(body: ResponseBody, endpoint: String): JsonObject {
        val texte = withContext(Dispatchers.IO) { runCatching { body.string() }.getOrDefault("") }
        val résultat = withContext(Dispatchers.Default) { BotiEnvelope.analyser(texte, endpoint) }
        return when (résultat) {
            BotiEnvelope.Résultat.Déconnecté -> {
                // Session tuée côté serveur : purge + événement global.
                viderCacheRequêtes()
                session.effacer()
                session.signalerExpiration()
                throw SessionExpirée()
            }
            is BotiEnvelope.Résultat.Erreur ->
                if (résultat.illisible) throw RéponseIllisible(résultat.message)
                else throw BotiErreur(résultat.message)
            is BotiEnvelope.Résultat.Données -> résultat.objet
        }
    }

    private suspend fun unwrapTableau(body: ResponseBody, endpoint: String): JsonArray {
        val texte = withContext(Dispatchers.IO) { runCatching { body.string() }.getOrDefault("") }
        val résultat = withContext(Dispatchers.Default) { BotiEnvelope.analyserTableau(texte, endpoint) }
        return when (résultat) {
            BotiEnvelope.RésultatTableau.Déconnecté -> {
                viderCacheRequêtes()
                session.effacer()
                session.signalerExpiration()
                throw SessionExpirée()
            }
            is BotiEnvelope.RésultatTableau.Erreur ->
                if (résultat.illisible) throw RéponseIllisible(résultat.message)
                else throw BotiErreur(résultat.message)
            is BotiEnvelope.RésultatTableau.Données -> résultat.tableau
        }
    }

    companion object {
        internal const val FRAÎCHEUR_REQUÊTES_MS = 5_000L
    }
}
