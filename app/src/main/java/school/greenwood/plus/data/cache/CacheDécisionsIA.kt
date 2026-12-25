package school.greenwood.plus.data.cache

import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.put
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.data.ai.DécisionDevoir
import school.greenwood.plus.data.ai.DécisionÉvénement
import school.greenwood.plus.data.ai.OrigineClassification
import school.greenwood.plus.data.ai.TypeDevoir
import java.security.MessageDigest
import java.time.LocalDate

/** Contenu minimal d'un devoir envoyé au classifieur (la décision ne dépend
 *  que de ces champs, jamais de l'identifiant serveur). */
data class DevoirÀClasser(
    val titre: String,
    val description: String?,
    val matière: String,
)

/** Contenu minimal d'une annonce/actualité envoyée au classifieur. */
data class ÉvénementÀClasser(
    val titre: String,
    val description: String?,
    val dateBrute: String?,
)

/**
 * Cache mémoire des décisions de classification (issue #232), estampillé par
 * la session école (« userId/eleveId/index d'enfant ») et par une empreinte
 * SHA-256 du contenu + de son type.
 *
 * - Une session différente (autre compte, autre enfant) rend les entrées
 *   précédentes introuvables et vide la mémoire : aucune fuite entre comptes.
 * - Les clés ne contiennent jamais le texte scolaire brut, seulement son
 *   empreinte ; l'export disque est chiffré par `CachesSession`/`CacheDisque`.
 * - La classification est parallèle mais bornée ([parallélisme]) et
 *   structurée : une annulation interrompt les appels en vol sans être
 *   convertie en succès ni écrire de décision partielle.
 * - Deux éléments de même contenu ne sont classés qu'une fois par lot.
 */
class CacheDécisionsIA(
    private val parallélisme: Int = 4,
) {
    init {
        require(parallélisme >= 1) { "parallélisme doit être au moins 1" }
    }

    private val verrou = Any()
    private var cléSession: String? = null
    private val devoirs = HashMap<String, DécisionDevoir>()
    private val événements = HashMap<String, DécisionÉvénement>()

    @Volatile
    private var _version: Long = 0L

    /** Incrémentée à chaque nouvelle décision mémorisée, pour n'écrire le
     *  disque que quand quelque chose a réellement changé. */
    val version: Long get() = _version

    /**
     * Rattache le cache à [clé]. Retourne true si la mémoire était déjà
     * rattachée à cette même session (pas de rechargement disque nécessaire).
     * Une clé nulle ou blanche vide tout : hors session, rien n'est servi.
     */
    fun préparer(clé: String?): Boolean {
        if (clé.isNullOrBlank()) {
            vider()
            return false
        }
        return synchronized(verrou) {
            if (cléSession == clé) return@synchronized true
            devoirs.clear()
            événements.clear()
            cléSession = clé
            _version = 0L
            false
        }
    }

    /** Efface décisions et clé de session (connexion, déconnexion, bascule). */
    fun vider() = synchronized(verrou) {
        devoirs.clear()
        événements.clear()
        cléSession = null
        _version = 0L
    }

    /** Classe les devoirs en réutilisant les décisions de même contenu. */
    suspend fun classerDevoirs(
        clé: String?,
        éléments: List<DevoirÀClasser>,
        classer: suspend (DevoirÀClasser) -> DécisionDevoir,
    ): List<DécisionDevoir> = résoudre(
        cléSession = clé,
        éléments = éléments,
        cléContenu = { cléDevoir(it.titre, it.description, it.matière) },
        lireCaché = { synchronized(verrou) { devoirs[it] } },
        écrireCaché = { cléContenu, décision ->
            synchronized(verrou) {
                val ancienne = devoirs.put(cléContenu, décision)
                if (ancienne != décision) _version++
            }
        },
        classer = classer,
    )

    /** Classe les événements/actualités en réutilisant les décisions de même contenu. */
    suspend fun classerÉvénements(
        clé: String?,
        éléments: List<ÉvénementÀClasser>,
        classer: suspend (ÉvénementÀClasser) -> DécisionÉvénement,
    ): List<DécisionÉvénement> = résoudre(
        cléSession = clé,
        éléments = éléments,
        cléContenu = { cléÉvénement(it.titre, it.description, it.dateBrute) },
        lireCaché = { synchronized(verrou) { événements[it] } },
        écrireCaché = { cléContenu, décision ->
            synchronized(verrou) {
                val ancienne = événements.put(cléContenu, décision)
                if (ancienne != décision) _version++
            }
        },
        classer = classer,
    )

    /**
     * Variante par lot pour le classifieur serveur (issue #232 + #245) :
     * seuls les contenus absents du cache sont envoyés à [classerLot], qui
     * reçoit un élément par contenu distinct et rend les décisions dans le
     * même ordre. Un résultat « Indisponible » n'est pas mémorisé, afin
     * qu'un rafraîchissement ultérieur puisse réessayer le serveur.
     */
    suspend fun classerDevoirsEnLot(
        clé: String?,
        éléments: List<DevoirÀClasser>,
        classerLot: suspend (List<DevoirÀClasser>) -> List<DécisionDevoir>,
    ): List<DécisionDevoir> = résoudreEnLot(
        cléSession = clé,
        éléments = éléments,
        cléContenu = { cléDevoir(it.titre, it.description, it.matière) },
        lireCaché = { synchronized(verrou) { devoirs[it] } },
        écrireCaché = { cléContenu, décision ->
            if (décision.origine != OrigineClassification.Indisponible) {
                synchronized(verrou) {
                    val ancienne = devoirs.put(cléContenu, décision)
                    if (ancienne != décision) _version++
                }
            }
        },
        classerLot = classerLot,
    )

    /** Variante par lot pour les événements/actualités (classifieur serveur). */
    suspend fun classerÉvénementsEnLot(
        clé: String?,
        éléments: List<ÉvénementÀClasser>,
        classerLot: suspend (List<ÉvénementÀClasser>) -> List<DécisionÉvénement>,
    ): List<DécisionÉvénement> = résoudreEnLot(
        cléSession = clé,
        éléments = éléments,
        cléContenu = { cléÉvénement(it.titre, it.description, it.dateBrute) },
        lireCaché = { synchronized(verrou) { événements[it] } },
        écrireCaché = { cléContenu, décision ->
            if (décision.origine != OrigineClassification.Indisponible) {
                synchronized(verrou) {
                    val ancienne = événements.put(cléContenu, décision)
                    if (ancienne != décision) _version++
                }
            }
        },
        classerLot = classerLot,
    )

    /**
     * Sérialise les décisions de [clé] pour le cache disque chiffré de la
     * session. Retourne null si la session ne correspond plus (bascule en
     * cours de rafraîchissement) ou s'il n'y a rien à écrire.
     */
    fun exporter(clé: String?): JsonObject? {
        if (clé.isNullOrBlank()) return null
        return synchronized(verrou) {
            if (cléSession != clé) return@synchronized null
            if (devoirs.isEmpty() && événements.isEmpty()) return@synchronized null
            buildJsonObject {
                put("clé", clé)
                put(
                    "devoirs",
                    buildJsonObject {
                        devoirs.forEach { (hash, décision) -> put(hash, encoderDevoir(décision)) }
                    },
                )
                put(
                    "événements",
                    buildJsonObject {
                        événements.forEach { (hash, décision) -> put(hash, encoderÉvénement(décision)) }
                    },
                )
            }
        }
    }

    /**
     * Importe un instantané disque seulement s'il porte exactement la clé de
     * session demandée. Un contenu d'un autre compte ou d'un autre enfant est
     * ignoré (jamais servi). N'incrémente pas [version] : un import n'est pas
     * une nouvelle classification à réécrire.
     */
    fun importer(clé: String?, json: JsonElement?) {
        if (clé.isNullOrBlank() || json !is JsonObject) return
        val cléStockée = json.texte("clé") ?: return
        if (cléStockée != clé) return
        val devoirsImportés = (json["devoirs"] as? JsonObject)?.mapNotNull { (hash, brut) ->
            decoderDevoir(brut)?.let { hash to it }
        }.orEmpty()
        val événementsImportés = (json["événements"] as? JsonObject)?.mapNotNull { (hash, brut) ->
            decoderÉvénement(brut)?.let { hash to it }
        }.orEmpty()
        synchronized(verrou) {
            if (cléSession != clé) return
            devoirsImportés.forEach { (hash, décision) ->
                if (!devoirs.containsKey(hash)) devoirs[hash] = décision
            }
            événementsImportés.forEach { (hash, décision) ->
                if (!événements.containsKey(hash)) événements[hash] = décision
            }
        }
    }

    private suspend fun <T, D : Any> résoudre(
        cléSession: String?,
        éléments: List<T>,
        cléContenu: (T) -> String,
        lireCaché: (String) -> D?,
        écrireCaché: (String, D) -> Unit,
        classer: suspend (T) -> D,
    ): List<D> {
        if (éléments.isEmpty()) return emptyList()
        préparer(cléSession)
        val clés = éléments.map(cléContenu)
        val résultats = MutableList<D?>(éléments.size) { null }
        val àClasser = LinkedHashMap<String, MutableList<Int>>()
        synchronized(verrou) {
            val sessionValide = cléSessionValideLocked(cléSession)
            clés.forEachIndexed { index, hash ->
                val enCache = if (sessionValide) lireCaché(hash) else null
                if (enCache != null) {
                    résultats[index] = enCache
                } else {
                    àClasser.getOrPut(hash) { mutableListOf() }.add(index)
                }
            }
        }
        if (àClasser.isNotEmpty()) {
            coroutineScope {
                val sémaphore = Semaphore(parallélisme)
                àClasser.map { (hash, indices) ->
                    async {
                        val décision = sémaphore.withPermit {
                            classer(éléments[indices.first()])
                        }
                        synchronized(verrou) {
                            if (cléSessionValideLocked(cléSession)) écrireCaché(hash, décision)
                            indices.forEach { résultats[it] = décision }
                        }
                    }
                }.awaitAll()
            }
        }
        return résultats.map { requireNotNull(it) }
    }

    private suspend fun <T, D : Any> résoudreEnLot(
        cléSession: String?,
        éléments: List<T>,
        cléContenu: (T) -> String,
        lireCaché: (String) -> D?,
        écrireCaché: (String, D) -> Unit,
        classerLot: suspend (List<T>) -> List<D>,
    ): List<D> {
        if (éléments.isEmpty()) return emptyList()
        préparer(cléSession)
        val clés = éléments.map(cléContenu)
        val résultats = MutableList<D?>(éléments.size) { null }
        val àClasser = LinkedHashMap<String, MutableList<Int>>()
        synchronized(verrou) {
            val sessionValide = cléSessionValideLocked(cléSession)
            clés.forEachIndexed { index, hash ->
                val enCache = if (sessionValide) lireCaché(hash) else null
                if (enCache != null) {
                    résultats[index] = enCache
                } else {
                    àClasser.getOrPut(hash) { mutableListOf() }.add(index)
                }
            }
        }
        if (àClasser.isNotEmpty()) {
            val clésManquantes = àClasser.keys.toList()
            val élémentsManquants = clésManquantes.map { hash ->
                éléments[àClasser.getValue(hash).first()]
            }
            val décisions = classerLot(élémentsManquants)
            require(décisions.size == clésManquantes.size) {
                "classerLot doit rendre une décision par contenu demandé"
            }
            clésManquantes.forEachIndexed { position, hash ->
                val décision = décisions[position]
                synchronized(verrou) {
                    if (cléSessionValideLocked(cléSession)) écrireCaché(hash, décision)
                    àClasser.getValue(hash).forEach { résultats[it] = décision }
                }
            }
        }
        return résultats.map { requireNotNull(it) }
    }

    private fun cléSessionValideLocked(clé: String?): Boolean =
        !clé.isNullOrBlank() && clé == cléSession

    private fun encoderDevoir(décision: DécisionDevoir) = buildJsonObject {
        put("type", décision.type.name)
        put("confiance", décision.confiance)
        put("origine", décision.origine.name)
    }

    private fun decoderDevoir(brut: JsonElement?): DécisionDevoir? {
        val obj = brut as? JsonObject ?: return null
        val type = TypeDevoir.entries.firstOrNull { it.name == obj.texte("type") } ?: return null
        val confiance = (obj["confiance"] as? JsonPrimitive)?.doubleOrNull ?: return null
        val origine = OrigineClassification.entries.firstOrNull { it.name == obj.texte("origine") } ?: return null
        return DécisionDevoir(type, confiance, origine)
    }

    private fun encoderÉvénement(décision: DécisionÉvénement) = buildJsonObject {
        put("catégorie", décision.catégorie.name)
        put("confiance", décision.confiance)
        if (décision.date != null) put("date", décision.date.toString()) else put("date", JsonNull)
        put("origine", décision.origine.name)
    }

    private fun decoderÉvénement(brut: JsonElement?): DécisionÉvénement? {
        val obj = brut as? JsonObject ?: return null
        val catégorie = CatégorieÉvénement.entries.firstOrNull { it.name == obj.texte("catégorie") } ?: return null
        val confiance = (obj["confiance"] as? JsonPrimitive)?.doubleOrNull ?: return null
        val origine = OrigineClassification.entries.firstOrNull { it.name == obj.texte("origine") } ?: return null
        val date = obj.texte("date")?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
        return DécisionÉvénement(catégorie, confiance, date, origine)
    }

    private fun JsonObject.texte(clé: String): String? =
        (this[clé] as? JsonPrimitive)?.takeIf { it.isString }?.content

    private companion object {
        fun cléDevoir(titre: String, description: String?, matière: String): String =
            empreinte("devoir", titre, description, matière)

        fun cléÉvénement(titre: String, description: String?, dateBrute: String?): String =
            empreinte("événement", titre, description, dateBrute)

        fun empreinte(type: String, vararg champs: String?): String {
            val texte = buildString {
                append(type)
                champs.forEach { champ ->
                    val valeur = champ.orEmpty()
                    append('|').append(valeur.length).append(':').append(valeur)
                }
            }
            val digest = MessageDigest.getInstance("SHA-256").digest(texte.toByteArray(Charsets.UTF_8))
            return digest.joinToString("") { "%02x".format(it) }
        }
    }
}
