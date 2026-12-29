package school.greenwood.plus.data.repo

import android.util.JsonReader
import android.util.JsonToken
import kotlinx.coroutines.flow.first
import kotlinx.serialization.json.JsonObject
import school.greenwood.plus.data.api.BotiClient
import school.greenwood.plus.data.cache.CachesSession
import school.greenwood.plus.data.session.SessionStore
import school.greenwood.plus.model.Commentaire
import school.greenwood.plus.model.Post
import school.greenwood.plus.model.PostDetail

/*
 * Dépôt des actualités de l'école (flux `nouveautes`).
 *
 * Pagination 1-based (vérifiée 2026-09-20) : départ = 0 ou longueur cumulée + 1.
 * Le détail unitaire arrive via GET `post_view?post=<id>`.
 * Le flux admin_nouveautes (~19 Mo) est lu en streaming en repli : seule la
 * description du post demandé est retenue, et la lecture s'arrête dès qu'il
 * est trouvé. Un cache mémoire étroit (8 entrées) garde les derniers corps.
 */
class NouveautesRepository(
    private val client: BotiClient,
    private val session: SessionStore,
    private val caches: CachesSession,
) {

    /** Clé de session à laquelle `corps` a été rempli (issue #21) — changer
     *  de compte ou d'enfant invalide le contenu du flux admin. */
    private val corps = object : LinkedHashMap<String, String>(CORPS_MAX, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, String>?): Boolean =
            size > CORPS_MAX
    }
    private val verrouCorps = Any()
    private var cléCorps: String? = null

    suspend fun liste(départ: Int = 0, limite: Int = 10): List<Post> = horsThreadPrincipal {
        val startVal = if (départ == 0) "0" else départ.toString()
        val rep = client.get("nouveautes", mapOf("start" to startVal, "limit" to limite.toString()))
        val résultat = Normalizers.listePosts(rep)
        if (départ == 0) {
            // Le cache de préremplissage garde la première page d'affichage
            // (10) même si l'appelant (espace élève, registre) en lit 30.
            caches.clé()?.let { clé -> caches.posts.écrire(clé, résultat.take(PAGE_AFFICHAGE)) }
            caches.écrireDisque("posts", rep)
        }
        résultat
    }

    suspend fun listeEnCache(): List<Post>? = horsThreadPrincipal {
        val clé = caches.clé() ?: return@horsThreadPrincipal null
        caches.posts.lire(clé)?.let { return@horsThreadPrincipal it }
        // Redémarrage hors connexion : la réponse scellée repeuple la mémoire.
        val brut = caches.lireDisque("posts") as? kotlinx.serialization.json.JsonObject
            ?: return@horsThreadPrincipal null
        val liste = Normalizers.listePosts(brut)
        caches.posts.écrire(clé, liste)
        liste
    }

    suspend fun épinglés(): List<Post> = horsThreadPrincipal {
        val rep = runCatching { client.get("pinned_posts") }.getOrElse { return@horsThreadPrincipal emptyList() }
        Normalizers.listePosts(rep)
    }

    /**
     * Détail d'une actualité via GET `post_view?post=<id>`.
     * Le serveur marque de facto la visite comme lue.
     * En cas d'échec ou d'absence de corps, on retombe sur le cache de liste
     * et le flux `admin_nouveautes` extrait en streaming.
     */
    suspend fun détail(postId: String): PostDetail = horsThreadPrincipal {
        val repDetail = runCatching {
            client.get("post_view", mapOf("post" to postId), frais = true)
        }.getOrNull()

        val parsed = repDetail?.let { Normalizers.postDetail(it) }

        if (parsed != null) {
            repDetail?.let { caches.écrireDisque("post-$postId", it) }
        }

        if (parsed != null && !parsed.descriptionHtml.isNullOrBlank()) {
            return@horsThreadPrincipal parsed
        }

        // Repli : post de la liste + corps issu de admin_nouveautes (~19 Mo).
        // Une panne de post_view ne déclenche jamais ce flux volumineux : seul
        // un détail reçu sans corps tente la lecture ciblée en streaming.
        val postListe = listeEnCache()?.firstOrNull { it.id == postId }
        val corpsRepli = if (parsed != null) corps(postId) else null

        if (parsed != null) {
            return@horsThreadPrincipal parsed.copy(descriptionHtml = parsed.descriptionHtml ?: corpsRepli)
        }

        if (postListe != null) {
            return@horsThreadPrincipal PostDetail(
                id = postListe.id,
                title = postListe.title,
                categorie = postListe.categorie,
                date = postListe.date,
                intro = postListe.intro,
                descriptionHtml = corpsRepli ?: postListe.description,
                image = postListe.image,
                bookmark = postListe.bookmark,
                auteur = postListe.auteur,
                files = postListe.attachments,
                images = emptyList(),
                commentaires = emptyList(),
                peutCommenter = postListe.permitComments,
                peutNouveauCommentaire = postListe.permitNewComments,
                peutRépondre = false,
                questions = emptyList(),
            )
        }

        PostDetail(
            id = postId,
            title = "Actualité",
            descriptionHtml = corpsRepli,
        )
    }

    /** Article déjà vu, relu hors connexion. */
    suspend fun détailEnCache(postId: String): PostDetail? = horsThreadPrincipal {
        val brut = caches.lireDisque("post-$postId") as? JsonObject ?: return@horsThreadPrincipal null
        Normalizers.postDetail(brut)
    }

    /**
     * Sélectionne la dernière actualité par date parmi la première page
     * (utilisée pour la carte « Dernière actualité » du registre).
     */
    suspend fun dernière(): Post? = horsThreadPrincipal {
        val enCache = listeEnCache()
        val posts = if (!enCache.isNullOrEmpty()) enCache else runCatching {
            liste(départ = 0, limite = 10)
        }.getOrElse { enCache ?: emptyList() }
        Normalizers.dernière(posts)
    }

    /**
     * Publie un commentaire ou une réponse à un commentaire existant.
     * NB : cette action est protégée par les drapeaux serveur et le kill switch de session.
     */
    suspend fun commenter(postId: String, texte: String, replyTo: String? = null): Commentaire? =
        horsThreadPrincipal {
            val s = session.state.first()
            val fields = buildMap {
                put("commentaire", texte)
                put("post", postId)
                put("eleve_id", s?.eleveId ?: "")
                put("user_id", s?.userId ?: "")
                put("parent_id", s?.parentId ?: "")
                if (!replyTo.isNullOrBlank()) put("replyTo", replyTo)
            }
            val rep = client.post("nouveautes", fields)
            val comObj = (rep["commentaire"] as? JsonObject) ?: rep
            Normalizers.commentaire(comObj) ?: Commentaire(
                auteur = s?.parent?.nomComplet ?: "Moi",
                texte = texte,
                date = java.time.LocalDateTime.now(),
            )
        }

    /**
     * Répond à une question d'un quiz associé à un post d'actualité.
     */
    suspend fun répondreQuestionQuiz(postId: String, alias: String, réponse: String): JsonObject =
        horsThreadPrincipal {
            val s = session.state.first()
            val fields = mapOf(
                "alias_question" to alias,
                "res" to réponse,
                "post" to postId,
                "eleve_id" to (s?.eleveId ?: ""),
                "user_id" to (s?.userId ?: ""),
                "parent_id" to (s?.parentId ?: ""),
            )
            client.post("nouveautes", fields)
        }

    /** Corps HTML d'un post, à la demande (cache mémoire borné par session). */
    suspend fun corps(postId: String): String? = horsThreadPrincipal {
        val clé = caches.clé()
        synchronized(verrouCorps) {
            if (clé != cléCorps) {
                // La session (ou l'enfant choisi) a changé depuis le remplissage :
                // les corps appartiennent à l'ancien compte, on repart de zéro.
                corps.clear()
                cléCorps = clé
            }
            corps[postId]?.let { return@horsThreadPrincipal it }
        }
        val trouvé = runCatching { chargerCorps(postId) }.getOrNull()
        if (trouvé != null) {
            val cléActuelle = caches.clé()
            synchronized(verrouCorps) {
                if (clé == cléActuelle && clé == cléCorps) corps[postId] = trouvé
            }
        }
        trouvé
    }

    private suspend fun chargerCorps(postId: String): String? {
        val s = session.state.first()
        val reader = client.flux(
            "admin_nouveautes",
            mapOf(
                "parent_id" to (s?.parentId ?: ""),
                "eleve_id" to (s?.eleveId ?: ""),
            ),
        )
        return reader.use { extraireCorpsDe(JsonReader(it), postId) }
    }

    companion object {
        private const val CORPS_MAX = 8
        private const val PAGE_AFFICHAGE = 10

        /** Lecture en flux d'une réponse admin_nouveautes : seule la
         *  description du post [postId] est retenue ; on arrête la lecture
         *  dès qu'elle est trouvée (rien de tout le flux en mémoire). */
        fun extraireCorpsDe(reader: JsonReader, postId: String): String? {
            var trouvé: String? = null
            reader.use { r ->
                r.beginObject()
                while (r.hasNext() && trouvé == null) {
                    if (r.nextName() == "data" && r.peek() == JsonToken.BEGIN_ARRAY) {
                        r.beginArray()
                        while (r.hasNext() && trouvé == null) {
                            val post = lireUnPost(r) ?: continue
                            if (post.first == postId) trouvé = post.second
                        }
                    } else {
                        r.skipValue()
                    }
                }
            }
            return trouvé
        }

        private fun lireUnPost(reader: JsonReader): Pair<String, String>? {
            var id: String? = null
            var description: String? = null
            reader.beginObject()
            while (reader.hasNext()) {
                when (reader.nextName()) {
                    "id" -> if (reader.peek() == JsonToken.STRING) id = reader.nextString() else reader.skipValue()
                    "description" -> if (reader.peek() == JsonToken.STRING) description = reader.nextString() else reader.skipValue()
                    else -> reader.skipValue()
                }
            }
            reader.endObject()
            return if (id != null && !description.isNullOrBlank()) id to description else null
        }
    }
}
