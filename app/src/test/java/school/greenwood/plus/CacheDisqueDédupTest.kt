package school.greenwood.plus

import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import school.greenwood.plus.data.cache.CacheDisque
import school.greenwood.plus.data.session.Chiffreur
import school.greenwood.plus.data.session.SessionSecrets
import java.io.File

/*
 * Cache disque : un contenu identique (même nom, même clé de session) n'est
 * ni rechiffré ni réécrit — après lecture comme après écriture. Un contenu
 * différent ou une autre session repart par le chiffreur.
 */
class CacheDisqueDédupTest {

    private class ChiffreurCompté : Chiffreur {
        var chiffrements = 0
        override fun chiffrer(clair: ByteArray): ByteArray {
            chiffrements++
            return ByteArray(12) + clair
        }

        override fun déchiffrer(payload: ByteArray): ByteArray {
            require(payload.size > 12) { "payload trop court" }
            return payload.copyOfRange(12, payload.size)
        }
    }

    private lateinit var dossier: File
    private lateinit var chiffreur: ChiffreurCompté
    private lateinit var cache: CacheDisque

    @Before
    fun avant() {
        dossier = File(
            System.getProperty("java.io.tmpdir"),
            "gws-cache-dedup-test-${System.nanoTime()}",
        )
        chiffreur = ChiffreurCompté()
        cache = CacheDisque(dossier, SessionSecrets(chiffreur))
    }

    @After
    fun après() {
        dossier.deleteRecursively()
    }

    private fun échantillon(titre: String = "Cahier de liaison") = buildJsonObject {
        put("title", JsonPrimitive(titre))
    }

    @Test
    fun `même contenu - un seul chiffrement et aucune réécriture`() = runBlocking {
        val données = échantillon()
        cache.écrire("messages", "u1/e1", données)
        assertEquals(1, chiffreur.chiffrements)
        val fichier = dossier.listFiles()!!.single()
        val premièreÉcriture = fichier.readText()

        cache.écrire("messages", "u1/e1", données)

        assertEquals("aucun second chiffrement", 1, chiffreur.chiffrements)
        assertEquals(premièreÉcriture, fichier.readText())
    }

    @Test
    fun `contenu différent ou autre session - chiffre à nouveau`() = runBlocking {
        cache.écrire("messages", "u1/e1", échantillon("A"))
        cache.écrire("messages", "u1/e1", échantillon("B"))
        assertEquals(2, chiffreur.chiffrements)

        cache.écrire("messages", "u2/e2", échantillon("B"))
        assertEquals(3, chiffreur.chiffrements)
    }

    @Test
    fun `relire puis réécrire à l identique - pas de rechiffrement`() = runBlocking {
        cache.écrire("messages", "u1/e1", échantillon("A"))
        val relu = cache.lire("messages", "u1/e1")!!
        val avant = chiffreur.chiffrements
        cache.écrire("messages", "u1/e1", relu)
        assertEquals(avant, chiffreur.chiffrements)

        // Une nouvelle instance relit le fichier et mémorise son empreinte.
        val relu2 = CacheDisque(dossier, SessionSecrets(chiffreur))
        val valeur = relu2.lire("messages", "u1/e1")!!
        val avant2 = chiffreur.chiffrements
        relu2.écrire("messages", "u1/e1", valeur)
        assertEquals(avant2, chiffreur.chiffrements)
    }
}
