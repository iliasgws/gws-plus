package school.greenwood.plus

import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Before
import org.junit.Test
import school.greenwood.plus.data.cache.SnapshotRegistre
import school.greenwood.plus.data.cache.SnapshotsRegistre
import school.greenwood.plus.data.session.Chiffreur
import school.greenwood.plus.data.session.SessionSecrets
import java.io.File

/*
 * Instantané du registre : un écran identique (seule l'époque change) n'est
 * pas rechiffré ni réécrit. Un changement réel part une fois.
 */
class SnapshotRegistreDédupTest {

    private class ChiffreurCompté : Chiffreur {
        var chiffrements = 0
        override fun chiffrer(clair: ByteArray): ByteArray {
            chiffrements++
            return ByteArray(12) + clair
        }

        override fun déchiffrer(payload: ByteArray): ByteArray = payload.copyOfRange(12, payload.size)
    }

    private lateinit var dossier: File
    private lateinit var chiffreur: ChiffreurCompté
    private lateinit var instantanés: SnapshotsRegistre

    @Before
    fun avant() {
        dossier = File(
            System.getProperty("java.io.tmpdir"),
            "gws-snapshot-dedup-test-${System.nanoTime()}",
        )
        chiffreur = ChiffreurCompté()
        instantanés = SnapshotsRegistre(
            fichier = File(dossier, "registre-instantane.enc"),
            secrets = SessionSecrets(chiffreur),
        )
    }

    @After
    fun après() {
        dossier.deleteRecursively()
    }

    private fun snapshot(date: String, époque: Long = 1L) = SnapshotRegistre(
        clé = "u1/e1",
        époque = époque,
        date = date,
        horizonCeSoir = "2026-10-14",
        ceSoir = emptyList(),
        entrees = emptyList(),
    )

    @Test
    fun `même contenu malgré une nouvelle époque - pas de second chiffrement`() = runBlocking {
        instantanés.écrire(snapshot("2026-10-09", époque = 1))
        assertEquals(1, chiffreur.chiffrements)

        instantanés.écrire(snapshot("2026-10-09", époque = 2))
        assertEquals(1, chiffreur.chiffrements)

        instantanés.écrire(snapshot("2026-10-10", époque = 3))
        assertEquals(2, chiffreur.chiffrements)
    }

    @Test
    fun `relu puis réécrit à l identique - pas de rechiffrement`() = runBlocking {
        instantanés.écrire(snapshot("2026-10-09"))
        val relu = instantanés.lire("u1/e1")!!
        val avant = chiffreur.chiffrements
        instantanés.écrire(relu.copy(époque = 99))
        assertEquals(avant, chiffreur.chiffrements)
    }
}
