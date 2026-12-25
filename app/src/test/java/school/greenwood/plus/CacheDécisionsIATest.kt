package school.greenwood.plus

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.data.ai.DécisionDevoir
import school.greenwood.plus.data.ai.DécisionÉvénement
import school.greenwood.plus.data.ai.OrigineClassification
import school.greenwood.plus.data.ai.TypeDevoir
import school.greenwood.plus.data.cache.CacheDécisionsIA
import school.greenwood.plus.data.cache.DevoirÀClasser
import school.greenwood.plus.data.cache.ÉvénementÀClasser
import java.time.LocalDate
import java.util.concurrent.atomic.AtomicInteger

/*
 * Cache de classification IA (issue #232) : hit/miss par contenu et type,
 * isolation par compte/enfant, sérialisation sans texte brut, parallélisme
 * borné, annulation propre et rafraîchissement inchangé sans nouvelle
 * classification.
 */
class CacheDécisionsIATest {

    private val décisionDevoir = DécisionDevoir(TypeDevoir.Examen, 0.92, OrigineClassification.Jev)

    @Test
    fun `cache hit et miss par contenu et par type`() = runBlocking {
        val cache = CacheDécisionsIA(parallélisme = 2)
        var appelsDevoirs = 0
        var appelsÉvénements = 0
        val élément = DevoirÀClasser("Contrôle de SVT", "Chapitre 2", "SVT")

        val premier = cache.classerDevoirs("u1/e1/0", listOf(élément)) {
            appelsDevoirs++
            décisionDevoir
        }
        val second = cache.classerDevoirs("u1/e1/0", listOf(élément)) {
            appelsDevoirs++
            décisionDevoir
        }
        assertEquals(1, appelsDevoirs)
        assertEquals(premier, second)

        // Un champ de contenu différent invalide l'entrée.
        cache.classerDevoirs("u1/e1/0", listOf(élément.copy(matière = "Physique"))) {
            appelsDevoirs++
            décisionDevoir
        }
        assertEquals(2, appelsDevoirs)

        // Le même texte en événement est un autre type : pas de collision.
        val événement = ÉvénementÀClasser("Contrôle de SVT", "Chapitre 2", null)
        val décisionÉvénement = DécisionÉvénement(
            CatégorieÉvénement.Examens,
            0.9,
            LocalDate.of(2027, 1, 15),
            OrigineClassification.Jev,
        )
        cache.classerÉvénements("u1/e1/0", listOf(événement)) {
            appelsÉvénements++
            décisionÉvénement
        }
        val relu = cache.classerÉvénements("u1/e1/0", listOf(événement)) {
            appelsÉvénements++
            décisionÉvénement
        }
        assertEquals(1, appelsÉvénements)
        assertEquals(listOf(décisionÉvénement), relu)
    }

    @Test
    fun `deux éléments de même contenu dans un lot ne sont classés qu'une fois`() = runBlocking {
        val cache = CacheDécisionsIA(parallélisme = 3)
        var appels = 0
        val élément = DevoirÀClasser("Lecture", "page 12", "Français")
        val décisions = cache.classerDevoirs("u1/e1/0", listOf(élément, élément, élément)) {
            appels++
            DécisionDevoir(TypeDevoir.Devoir, 0.85, OrigineClassification.Jev)
        }
        assertEquals(1, appels)
        assertEquals(3, décisions.size)
        assertEquals(setOf(décisions.first()), décisions.toSet())
    }

    @Test
    fun `isolation par compte, par enfant, par vidage et hors session`() = runBlocking {
        val cache = CacheDécisionsIA()
        var appels = 0
        val élément = DevoirÀClasser("Exercices", null, "Mathématiques")
        val classer: suspend (DevoirÀClasser) -> DécisionDevoir = {
            appels++
            DécisionDevoir(TypeDevoir.Devoir, 0.9, OrigineClassification.Jev)
        }

        cache.classerDevoirs("parent-a/enfant-1/0", listOf(élément), classer)
        assertEquals(1, appels)
        cache.classerDevoirs("parent-a/enfant-1/0", listOf(élément), classer)
        assertEquals(1, appels)

        // Autre enfant du même parent.
        cache.classerDevoirs("parent-a/enfant-1/1", listOf(élément), classer)
        assertEquals(2, appels)
        // Autre compte.
        cache.classerDevoirs("parent-b/enfant-1/0", listOf(élément), classer)
        assertEquals(3, appels)
        // Même clé que la dernière : hit, la mémoire de l'ancienne session a été purgée.
        cache.classerDevoirs("parent-b/enfant-1/0", listOf(élément), classer)
        assertEquals(3, appels)

        cache.vider()
        cache.classerDevoirs("parent-b/enfant-1/0", listOf(élément), classer)
        assertEquals(4, appels)

        // Hors session : aucune lecture ni écriture en cache.
        cache.classerDevoirs(null, listOf(élément), classer)
        cache.classerDevoirs(null, listOf(élément), classer)
        assertEquals(6, appels)
    }

    @Test
    fun `export disque estampillé session, sans texte brut, et importé uniquement pour la même session`() = runBlocking {
        val source = CacheDécisionsIA()
        val élément = DevoirÀClasser("Contrôle de SVT", "Chapitre secret", "SVT")
        val événement = ÉvénementÀClasser("Réunion parents", "Salle polyvalente", "15 janvier 2027")
        val décisionÉvénement = DécisionÉvénement(
            CatégorieÉvénement.Réunion,
            0.88,
            LocalDate.of(2027, 1, 15),
            OrigineClassification.Jev,
        )
        source.classerDevoirs("u1/e1/0", listOf(élément)) { décisionDevoir }
        source.classerÉvénements("u1/e1/0", listOf(événement)) { décisionÉvénement }

        val json = source.exporter("u1/e1/0")!!
        assertFalse("le texte scolaire ne doit pas apparaître dans l'export", json.toString().contains("Contrôle"))
        assertFalse("la description ne doit pas apparaître dans l'export", json.toString().contains("Chapitre secret"))
        assertNull("une autre clé ne peut pas exporter la session courante", source.exporter("u1/e1/1"))

        // Redémarrage simulé : une nouvelle instance importe et sert sans rappeler le classifieur.
        val relue = CacheDécisionsIA()
        relue.préparer("u1/e1/0")
        relue.importer("u1/e1/0", json)
        var appels = 0
        val devoirs = relue.classerDevoirs("u1/e1/0", listOf(élément)) {
            appels++
            décisionDevoir
        }
        val événements = relue.classerÉvénements("u1/e1/0", listOf(événement)) {
            appels++
            décisionÉvénement
        }
        assertEquals(0, appels)
        assertEquals(listOf(décisionDevoir), devoirs)
        assertEquals(listOf(décisionÉvénement), événements)

        // Autre enfant : l'import est refusé, rien n'est servi.
        val autreEnfant = CacheDécisionsIA()
        autreEnfant.préparer("u1/e1/1")
        autreEnfant.importer("u1/e1/1", json)
        var appelsAutre = 0
        autreEnfant.classerDevoirs("u1/e1/1", listOf(élément)) {
            appelsAutre++
            décisionDevoir
        }
        assertEquals(1, appelsAutre)
    }

    @Test
    fun `parallélisme borné - jamais plus d'appels simultanés que la limite`() = runBlocking {
        val cache = CacheDécisionsIA(parallélisme = 3)
        val actifs = AtomicInteger(0)
        val maximum = AtomicInteger(0)
        val terminés = AtomicInteger(0)
        val éléments = (1..12).map { DevoirÀClasser("Devoir $it", null, "Mathématiques") }

        val résultats = cache.classerDevoirs("u1/e1/0", éléments) {
            val maintenant = actifs.incrementAndGet()
            maximum.updateAndGet { maxOf(it, maintenant) }
            delay(40)
            actifs.decrementAndGet()
            terminés.incrementAndGet()
            DécisionDevoir(TypeDevoir.Devoir, 0.9, OrigineClassification.Jev)
        }

        assertEquals(12, résultats.size)
        assertEquals(12, terminés.get())
        assertTrue("le lot doit utiliser plusieurs appels en parallèle", maximum.get() >= 2)
        assertTrue("le parallélisme doit rester borné à 3 (vu ${maximum.get()})", maximum.get() <= 3)
    }

    @Test
    fun `annulation - interrompt le classifieur et n'écrit aucune décision partielle`() = runBlocking {
        val cache = CacheDécisionsIA(parallélisme = 2)
        val élément = DevoirÀClasser("Contrôle", null, "SVT")
        val démarré = CompletableDeferred<Unit>()
        var terminés = 0

        val travail = launch {
            cache.classerDevoirs("u1/e1/0", listOf(élément)) {
                démarré.complete(Unit)
                delay(5_000)
                terminés++
                décisionDevoir
            }
        }
        démarré.await()
        travail.cancelAndJoin()

        assertTrue("l'annulation doit être propagée", travail.isCancelled)
        assertEquals("aucune décision ne doit survivre à l'annulation", 0, terminés)

        // Le contenu annulé n'a pas été mis en cache : le prochain appel reclasse.
        var rappels = 0
        val résultat = cache.classerDevoirs("u1/e1/0", listOf(élément)) {
            rappels++
            DécisionDevoir(TypeDevoir.Examen, 0.9, OrigineClassification.Jev)
        }
        assertEquals(1, rappels)
        assertEquals(TypeDevoir.Examen, résultat.single().type)
    }

    @Test
    fun `rafraîchissement inchangé - seuls les nouveaux ou modifiés sont classés`() = runBlocking {
        val cache = CacheDécisionsIA(parallélisme = 2)
        val a = DevoirÀClasser("DS de maths", null, "Mathématiques")
        val b = DevoirÀClasser("Exercices", "p. 42", "Français")
        val appels = mutableListOf<String>()
        val classer: suspend (DevoirÀClasser) -> DécisionDevoir = { d ->
            appels += d.titre
            DécisionDevoir(
                if (d.titre.startsWith("DS")) TypeDevoir.Examen else TypeDevoir.Devoir,
                0.9,
                OrigineClassification.Jev,
            )
        }
        val clé = "u1/e1/0"

        cache.classerDevoirs(clé, listOf(a, b), classer)
        assertEquals(2, appels.size)
        assertEquals(setOf("DS de maths", "Exercices"), appels.toSet())

        // Deuxième rafraîchissement identique : aucun nouvel appel.
        cache.classerDevoirs(clé, listOf(a, b), classer)
        assertEquals(2, appels.size)

        // Un seul nouvel élément : seul celui-ci est classé.
        val c = DevoirÀClasser("Contrôle d'histoire", "Chapitre 3", "Histoire")
        cache.classerDevoirs(clé, listOf(a, b, c), classer)
        assertEquals(3, appels.size)
        assertEquals("Contrôle d'histoire", appels.last())

        // Contenu modifié : nouvelle classification pour cet élément seulement.
        cache.classerDevoirs(clé, listOf(a.copy(description = "Chapitre 5"), b, c), classer)
        assertEquals(4, appels.size)
        assertEquals("DS de maths", appels.last())
    }

    @Test
    fun `lot serveur - contenus identiques classes une fois et absents seulement envoyes`() = runBlocking {
        val cache = CacheDécisionsIA()
        val a = DevoirÀClasser("DS de maths", "Chapitre 1", "Mathématiques")
        val b = DevoirÀClasser("Exercices", "Chapitre 2", "SVT")
        val décisionB = DécisionDevoir(TypeDevoir.Devoir, 0.8, OrigineClassification.Heuristique)
        val lots = mutableListOf<List<DevoirÀClasser>>()
        val classerLot: suspend (List<DevoirÀClasser>) -> List<DécisionDevoir> = { lot ->
            lots += lot
            lot.map { d -> if (d.titre.startsWith("DS")) décisionDevoir else décisionB }
        }

        val premier = cache.classerDevoirsEnLot("u1/e1/0", listOf(a, b, a), classerLot)
        assertEquals(listOf(a, b), lots.single())
        assertEquals(listOf(décisionDevoir, décisionB, décisionDevoir), premier)

        val deuxième = cache.classerDevoirsEnLot("u1/e1/0", listOf(a, b), classerLot)
        assertEquals("aucun nouvel appel pour un contenu déjà classé", 1, lots.size)
        assertEquals(listOf(décisionDevoir, décisionB), deuxième)
    }

    @Test
    fun `lot serveur - un resultat indisponible n'est pas mis en cache`() = runBlocking {
        val cache = CacheDécisionsIA()
        val a = DevoirÀClasser("DS de maths", "Chapitre 1", "Mathématiques")
        val neutre = DécisionDevoir(TypeDevoir.Devoir, 0.0, OrigineClassification.Indisponible)
        var appels = 0
        suspend fun classerLot(lot: List<DevoirÀClasser>): List<DécisionDevoir> {
            appels++
            return lot.map { neutre }
        }

        assertEquals(listOf(neutre), cache.classerDevoirsEnLot("u1/e1/0", listOf(a)) { classerLot(it) })
        assertEquals(listOf(neutre), cache.classerDevoirsEnLot("u1/e1/0", listOf(a)) { classerLot(it) })
        assertEquals("le serveur est réessayé au rafraîchissement suivant", 2, appels)
    }
}
