package school.greenwood.plus

import kotlinx.coroutines.async
import kotlinx.coroutines.awaitAll
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.runBlocking
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody
import okhttp3.ResponseBody.Companion.toResponseBody
import okio.Buffer
import okio.ForwardingSource
import okio.buffer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.api.BotiApi
import school.greenwood.plus.data.api.BotiClient
import school.greenwood.plus.data.api.SessionBoti
import school.greenwood.plus.data.session.SessionState
import java.util.concurrent.atomic.AtomicInteger

/*
 * Le client Boti partage les GET identiques en vol, garde une réponse réussie
 * une courte fenêtre, vide ce partage après un POST et lit/analyse hors du
 * thread appelant — sans changer les erreurs ni les paramètres de session.
 */
class BotiClientDédupTest {

    private class SessionFactice : SessionBoti {
        override val state = MutableStateFlow<SessionState?>(
            SessionState(
                keyToken = "jeton-test",
                userId = "u1",
                parentId = "p1",
                eleveId = "e1",
                role = null,
                parent = null,
                eleves = emptyList(),
            ),
        )
        var effacée = false
        var expirationSignalée = false

        override suspend fun effacer() {
            effacée = true
            state.value = null
        }

        override suspend fun signalerExpiration() {
            expirationSignalée = true
        }
    }

    private class ApiFactice(
        private val délaiMs: Long = 0,
        private val corpsObjet: String = """{"data":[]}""",
        private val corpsTableau: String = """[{"id":"1"}]""",
    ) : BotiApi {
        val appelsGet = AtomicInteger(0)
        val appelsPost = AtomicInteger(0)
        @Volatile
        var threadLecture: String? = null

        override suspend fun get(endpoint: String, params: Map<String, String>): ResponseBody {
            appelsGet.incrementAndGet()
            if (délaiMs > 0) delay(délaiMs)
            val corps = if (endpoint == "discipline") corpsTableau else corpsObjet
            val brut = corps.toResponseBody("application/json".toMediaType())
            val source = object : ForwardingSource(brut.source()) {
                override fun read(sink: Buffer, byteCount: Long): Long {
                    threadLecture = Thread.currentThread().name
                    return super.read(sink, byteCount)
                }
            }
            return ResponseBody.create("application/json".toMediaType(), -1L, source.buffer())
        }

        override suspend fun post(endpoint: String, body: okhttp3.RequestBody): ResponseBody {
            appelsPost.incrementAndGet()
            return """{"status":200}""".toResponseBody("application/json".toMediaType())
        }
    }

    @Test
    fun `trois GET identiques simultanés partagent une seule requête`() = runBlocking {
        val api = ApiFactice(délaiMs = 80)
        val client = BotiClient(api, SessionFactice(), fraîcheurMs = 0)

        val résultats = (1..3).map { async { client.get("devoirs") } }.awaitAll()

        assertEquals(1, api.appelsGet.get())
        assertTrue(résultats.all { it.containsKey("data") })
    }

    @Test
    fun `un GET proche réutilise la réponse puis frais force le réseau`() = runBlocking {
        val api = ApiFactice()
        val client = BotiClient(api, SessionFactice(), fraîcheurMs = 5_000)

        val premier = client.get("messages", mapOf("page" to "1"))
        val second = client.get("messages", mapOf("page" to "1"))
        assertEquals(premier, second)
        assertEquals(1, api.appelsGet.get())

        client.get("messages", mapOf("page" to "1"), frais = true)
        assertEquals(2, api.appelsGet.get())

        // Un autre paramètre ne partage jamais la réponse.
        client.get("messages", mapOf("page" to "2"))
        assertEquals(3, api.appelsGet.get())
    }

    @Test
    fun `un POST réussi vide le cache des lectures`() = runBlocking {
        val api = ApiFactice()
        val client = BotiClient(api, SessionFactice(), fraîcheurMs = 5_000)

        client.get("messages", mapOf("page" to "1"))
        assertEquals(1, api.appelsGet.get())
        client.post("nouveau-message", mapOf("message" to "bonjour"))
        assertEquals(1, api.appelsPost.get())
        client.get("messages", mapOf("page" to "1"))
        assertEquals(2, api.appelsGet.get())
    }

    @Test
    fun `le tableau nu partage aussi et lit hors du thread appelant`() = runBlocking {
        val api = ApiFactice()
        val client = BotiClient(api, SessionFactice(), fraîcheurMs = 5_000)
        val threadTest = Thread.currentThread().name

        val tableau = client.getTableau("discipline", mapOf("page" to "1"))
        val bis = client.getTableau("discipline", mapOf("page" to "1"))

        assertEquals(1, api.appelsGet.get())
        assertEquals(1, tableau.size)
        assertEquals(tableau, bis)
        assertNotEquals(threadTest, api.threadLecture)
    }
}
