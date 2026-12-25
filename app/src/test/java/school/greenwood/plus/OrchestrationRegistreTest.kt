package school.greenwood.plus

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.withTimeout
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.ui.DéclencheurUnique
import school.greenwood.plus.ui.GardeRafraîchissement
import school.greenwood.plus.ui.ordonnerChargement

/*
 * Orchestration du démarrage et du rafraîchissement (issue #232) :
 * - un seul chargement à la fois, les appels concurrents sont fusionnés ;
 * - la session jamais validée valide `acces_check` avant toute requête ;
 * - une session déjà validée charge d'abord les données, puis renouvelle la
 *   session (les quatre sources ne restent pas bloquées par `acces_check`) ;
 * - une session qui change pendant un chargement arrête la suite ;
 * - le contrôle des mises à jour n'est déclenché qu'une fois par portée.
 */
class OrchestrationRegistreTest {

    @Test
    fun `garde de rafraîchissement - les demandes pendant un chargement sont fusionnées`() = runBlocking {
        val garde = GardeRafraîchissement()
        val lancé = CompletableDeferred<Unit>()
        val libération = CompletableDeferred<Unit>()
        var exécutions = 0

        fun demander() {
            if (!garde.démarrer()) return
            launch {
                try {
                    exécutions++
                    lancé.complete(Unit)
                    libération.await()
                } finally {
                    garde.terminer()
                }
            }
        }

        demander()
        lancé.await()
        repeat(8) { demander() }
        assertTrue("la garde reste occupée pendant le chargement", garde.actif)
        libération.complete(Unit)
        withTimeout(1_000) {
            while (garde.actif) delay(5)
        }
        assertEquals("un seul chargement pour neuf demandes", 1, exécutions)

        // Une fois le chargement terminé, la demande suivante repart.
        demander()
        withTimeout(1_000) {
            while (garde.actif) delay(5)
        }
        assertEquals(2, exécutions)
    }

    @Test
    fun `déclencheur unique - un contrôle une seule fois par portée`() {
        val déclencheur = DéclencheurUnique()
        assertTrue(déclencheur.déclencher())
        assertFalse(déclencheur.déclencher())
        assertFalse(déclencheur.déclencher())
    }

    @Test
    fun `session non validée - acces_check avant les données, sans chevauchement`() = runBlocking {
        val journal = mutableListOf<String>()
        var enValidation = false
        var chevauchement = false
        val terminé = ordonnerChargement(
            sessionDéjàValidée = false,
            annulerChauffage = { journal += "annuler-chauffage" },
            validerSession = {
                journal += "validation-début"
                enValidation = true
                delay(30)
                enValidation = false
                journal += "validation-fin"
                true
            },
            chargerDonnées = {
                journal += "données-début"
                if (enValidation) chevauchement = true
                delay(10)
                journal += "données-fin"
                true
            },
            rafraîchirExamens = { journal += "examens" },
            chauffer = { journal += "chauffer" },
        )
        assertTrue(terminé)
        assertFalse("aucune requête pendant le renouvellement de la clé", chevauchement)
        assertEquals(
            listOf(
                "annuler-chauffage",
                "validation-début",
                "validation-fin",
                "examens",
                "données-début",
                "données-fin",
                "chauffer",
            ),
            journal,
        )
    }

    @Test
    fun `session déjà validée - les données passent avant acces_check, sans chevauchement`() = runBlocking {
        val journal = mutableListOf<String>()
        var enDonnées = false
        var chevauchement = false
        val terminé = ordonnerChargement(
            sessionDéjàValidée = true,
            annulerChauffage = { journal += "annuler-chauffage" },
            validerSession = {
                if (enDonnées) chevauchement = true
                journal += "validation-début"
                delay(20)
                journal += "validation-fin"
                true
            },
            chargerDonnées = {
                enDonnées = true
                journal += "données-début"
                delay(10)
                journal += "données-fin"
                enDonnées = false
                true
            },
            rafraîchirExamens = { journal += "examens" },
            chauffer = { journal += "chauffer" },
        )
        assertTrue(terminé)
        assertFalse("le renouvellement ne croise pas les données", chevauchement)
        assertEquals(
            listOf(
                "annuler-chauffage",
                "données-début",
                "données-fin",
                "validation-début",
                "validation-fin",
                "examens",
                "chauffer",
            ),
            journal,
        )
    }

    @Test
    fun `session déjà validée - le contenu n'attend pas la latence d'acces_check`() = runBlocking {
        val latenceValidationMs = 250L
        val latenceDonnéesMs = 20L

        suspend fun tempsJusquAuContenu(déjàValidée: Boolean): Long {
            var contenuPrêt = 0L
            val début = System.nanoTime()
            ordonnerChargement(
                sessionDéjàValidée = déjàValidée,
                annulerChauffage = {},
                validerSession = {
                    delay(latenceValidationMs)
                    true
                },
                chargerDonnées = {
                    delay(latenceDonnéesMs)
                    contenuPrêt = (System.nanoTime() - début) / 1_000_000
                    true
                },
                rafraîchirExamens = {},
                chauffer = {},
            )
            return contenuPrêt
        }

        val froidMs = tempsJusquAuContenu(déjàValidée = false)
        val chaudMs = tempsJusquAuContenu(déjàValidée = true)
        println(
            "registre : contenu froid ${froidMs} ms (validation ${latenceValidationMs} ms avant) — " +
                "contenu déjà validé ${chaudMs} ms (validation après les données)",
        )
        assertTrue(
            "contenu déjà validé ($chaudMs ms) doit être bien plus tôt que le froid ($froidMs ms)",
            froidMs - chaudMs >= 100,
        )
        assertTrue("contenu déjà validé ≈ latence des données seules ($chaudMs ms)", chaudMs <= latenceDonnéesMs + 120)
    }

    @Test
    fun `session perdue ou changée - la suite du chargement ne s'exécute pas`() = runBlocking {
        var donnéesChargées = false
        var examensRafraîchis = false
        var chauffé = false
        val terminé = ordonnerChargement(
            sessionDéjàValidée = false,
            annulerChauffage = {},
            validerSession = { false },
            chargerDonnées = { donnéesChargées = true; true },
            rafraîchirExamens = { examensRafraîchis = true },
            chauffer = { chauffé = true },
        )
        assertFalse(terminé)
        assertFalse(donnéesChargées)
        assertFalse(examensRafraîchis)
        assertFalse(chauffé)

        // Même règle sur le chemin déjà validé : une validation qui rend false
        // arrête examens et chauffage après avoir affiché les données.
        var examensAprès = false
        var chaufféAprès = false
        val terminéAprès = ordonnerChargement(
            sessionDéjàValidée = true,
            annulerChauffage = {},
            validerSession = { false },
            chargerDonnées = { true },
            rafraîchirExamens = { examensAprès = true },
            chauffer = { chaufféAprès = true },
        )
        assertFalse(terminéAprès)
        assertFalse(examensAprès)
        assertFalse(chaufféAprès)
    }
}
