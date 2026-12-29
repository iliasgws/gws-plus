package school.greenwood.plus

import android.content.Context
import android.content.ContextWrapper
import java.io.File
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.runBlocking
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import school.greenwood.plus.data.api.BotiClient
import school.greenwood.plus.data.api.BotiErreur
import school.greenwood.plus.data.api.BotiHttp
import school.greenwood.plus.data.api.ServeurScolaire
import school.greenwood.plus.data.api.SessionBoti
import school.greenwood.plus.data.api.SessionExpirée
import school.greenwood.plus.data.session.SessionState
import school.greenwood.plus.util.Fichiers

/*
 * Bout en bout contre un serveur MockWebServer configuré : sélection de la
 * base et préfixe de route, enveloppe HTTP 200 (erreur, déconnexion),
 * acces_check, POST multipart, déconnexion, et téléchargement de médias
 * signés avec identité de cache stable.
 */
class ServeurScolaireHttpTest {

    private lateinit var serveur: MockWebServer
    private lateinit var répertoire: File

    private class SessionFactice : SessionBoti {
        override val state = MutableStateFlow<SessionState?>(
            SessionState(
                keyToken = "jeton-test",
                userId = "u1",
                parentId = "p1",
                eleveId = "e1",
                role = "parent",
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

    private val contexte: Context = object : ContextWrapper(null) {
        override fun getFilesDir(): File = répertoire
    }

    @Before
    fun avant() {
        serveur = MockWebServer()
        serveur.start()
        répertoire = kotlin.io.path.createTempDirectory("gws-serveur-test-").toFile()
        ServeurScolaire.réinitialiserPourTests()
    }

    @After
    fun après() {
        serveur.shutdown()
        répertoire.deleteRecursively()
        ServeurScolaire.réinitialiserPourTests()
    }

    private fun base(path: String): String =
        ServeurScolaire.normaliser(serveur.url(path).toString(), allowInsecure = true)!!

    private fun clientAvec(session: SessionBoti, baseProvider: () -> String): BotiClient {
        val api = BotiHttp.api(BotiHttp.client(baseProvider))
        return BotiClient(api, session, fraîcheurMs = 0)
    }

    @Test
    fun `la base configurée est utilisée et peut changer dynamiquement`() = runBlocking {
        var baseActive = base("/p/ecole/botiapi/")
        val client = clientAvec(SessionFactice()) { baseActive }
        serveur.enqueue(MockResponse().setBody("""{"data":[]}"""))

        client.get("devoirs")

        val première = serveur.takeRequest()
        assertEquals("GET", première.method)
        assertEquals("/p/ecole/botiapi/devoirs", première.path?.substringBefore('?'))
        val params = première.requestUrl!!
        assertEquals("jeton-test", params.queryParameter("key"))
        assertEquals("u1", params.queryParameter("user_id"))
        assertEquals("p1", params.queryParameter("parent_id"))
        assertEquals("e1", params.queryParameter("eleve_id"))
        assertEquals("android", params.queryParameter("paltform"))
        assertEquals("fr", params.queryParameter("lang"))

        baseActive = base("/autre/botiapi/")
        serveur.enqueue(MockResponse().setBody("""{"data":[]}"""))
        client.get("devoirs", frais = true)

        val seconde = serveur.takeRequest()
        assertEquals("/autre/botiapi/devoirs", seconde.path?.substringBefore('?'))
    }

    @Test
    fun `login et acces_check passent par la base configurée avec le paltform`() = runBlocking {
        val client = clientAvec(SessionFactice()) { base("/botiapi/") }
        serveur.enqueue(
            MockResponse().setBody(
                """{"status":200,"keyToken":"nouveau","userId":"u1","parentId":"p1","eleveId":"e1","eleves":[]}""",
            ),
        )

        val login = client.post(
            "login",
            fields = mapOf(
                "login" to "0612345678",
                "password" to "secret",
                "privacy" to "true",
                "remembreMe" to "true",
            ),
        )
        assertEquals("nouveau", login["keyToken"]?.toString()?.trim('"'))

        val requêteLogin = serveur.takeRequest()
        assertEquals("POST", requêteLogin.method)
        assertEquals("/botiapi/login", requêteLogin.path)
        val corps = requêteLogin.body.readUtf8()
        assertTrue(corps.contains("name=\"login\""))
        assertTrue(corps.contains("0612345678"))
        assertTrue(corps.contains("name=\"password\""))
        assertTrue(corps.contains("name=\"privacy\""))
        assertTrue(corps.contains("name=\"remembreMe\""))

        serveur.enqueue(
            MockResponse().setBody(
                """{"keyToken":"rafraichi","userId":"u1","parentId":"p1","eleveId":"e1","eleves":[]}""",
            ),
        )
        val acces = client.get("acces_check", frais = true)
        assertEquals("rafraichi", acces["keyToken"]?.toString()?.trim('"'))
        val requêteAcces = serveur.takeRequest()
        assertEquals("/botiapi/acces_check", requêteAcces.path?.substringBefore('?'))
        assertEquals("android", requêteAcces.requestUrl?.queryParameter("paltform"))
        assertEquals("jeton-test", requêteAcces.requestUrl?.queryParameter("key"))
    }

    @Test
    fun `erreur JSON en HTTP 200 levée en BotiErreur`() = runBlocking {
        val client = clientAvec(SessionFactice()) { base("/botiapi/") }
        serveur.enqueue(MockResponse().setResponseCode(200).setBody("""{"error":true,"msg":"Mot de passe incorrect"}"""))

        val erreur = runCatching { client.post("login", fields = mapOf("login" to "0612345678", "password" to "mauvais")) }
            .exceptionOrNull()

        assertTrue(erreur is BotiErreur)
        assertEquals("Mot de passe incorrect", (erreur as BotiErreur).messageUtilisateur)
    }

    @Test
    fun `disconnect en HTTP 200 purge la session et signale l'expiration`() = runBlocking {
        val session = SessionFactice()
        val client = clientAvec(session) { base("/botiapi/") }
        serveur.enqueue(MockResponse().setResponseCode(200).setBody("""{"disconnect":true}"""))

        val erreur = runCatching { client.get("devoirs", frais = true) }.exceptionOrNull()

        assertTrue(erreur is SessionExpirée)
        assertTrue(session.effacée)
        assertTrue(session.expirationSignalée)
        assertEquals(null, session.state.value)
    }

    @Test
    fun `POST multipart avec fichiers répétés et logout`() = runBlocking {
        val client = clientAvec(SessionFactice()) { base("/botiapi/") }
        val fichier1 = File(répertoire, "plan.pdf").apply { writeText("contenu-pdf") }
        val fichier2 = File(répertoire, "photo.jpg").apply { writeText("contenu-image") }
        serveur.enqueue(MockResponse().setBody("""{"status":200}"""))

        client.post(
            "nouveau-message",
            fields = mapOf("sujet" to "Test", "message" to "Bonjour"),
            partiesMultiples = listOf(
                BotiClient.PartieFichier("files[]", fichier1, "plan.pdf", "application/pdf"),
                BotiClient.PartieFichier("files[]", fichier2, "photo.jpg", "image/jpeg"),
            ),
        )

        val requête = serveur.takeRequest()
        assertEquals("POST", requête.method)
        assertEquals("/botiapi/nouveau-message", requête.path)
        assertTrue(requête.getHeader("Content-Type")!!.startsWith("multipart/form-data"))
        val corps = requête.body.readUtf8()
        assertTrue(corps.contains("name=\"sujet\""))
        assertTrue(corps.contains("Test"))
        assertTrue(corps.contains("name=\"files[]\"; filename=\"plan.pdf\""))
        assertTrue(corps.contains("contenu-pdf"))
        assertTrue(corps.contains("name=\"files[]\"; filename=\"photo.jpg\""))

        serveur.enqueue(MockResponse().setBody("""{"status":200}"""))
        client.post("logout")
        val requêteLogout = serveur.takeRequest()
        assertEquals("POST", requêteLogout.method)
        assertEquals("/botiapi/logout", requêteLogout.path)
        assertTrue(requêteLogout.body.readUtf8().contains("jeton-test"))
    }

    @Test
    fun `téléchargement signé sur l'hôte configuré réutilise le cache par identité stable`() = runBlocking {
        val contenu = "image-binaire".repeat(20)
        serveur.enqueue(MockResponse().setBody(contenu))
        val premièreUrl = serveur.url("/view/premierJeton.1700000000/320/assets/photo.jpg").toString()
        val secondeUrl = serveur.url("/view/autreJeton.1700000999/320/assets/photo.jpg").toString()

        val premier = Fichiers.télécharger(contexte, premièreUrl, "photo.jpg")
        val second = Fichiers.télécharger(contexte, secondeUrl, "photo.jpg")

        assertEquals(premier, second)
        assertEquals(contenu, second.readText())
        assertEquals(1, serveur.requestCount)
        assertTrue(premier.name.endsWith(".jpg"))
        assertFalse(premier.name.contains("premierJeton"))
    }
}
