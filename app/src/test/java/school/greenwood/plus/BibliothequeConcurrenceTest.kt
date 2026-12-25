package school.greenwood.plus

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.repo.CONCURRENCE_BIBLIOTHEQUE
import school.greenwood.plus.data.repo.collecterAvecConcurrenceBornée
import java.util.concurrent.atomic.AtomicInteger

/*
 * Bibliothèque : la N+1 séquentielle est remplacée par des groupes bornés.
 * Le test vérifie la borne, l'ordre d'entrée, la tolérance à une matière en
 * panne et la propagation de l'annulation.
 */
class BibliothequeConcurrenceTest {

    @Test
    fun `les matières partent en parallèle borné et dans l ordre`() = runBlocking {
        val enVol = AtomicInteger(0)
        val maximum = AtomicInteger(0)
        val matières = (1..10).map { "u$it" }

        val résultat = collecterAvecConcurrenceBornée(
            éléments = matières,
            concurrence = CONCURRENCE_BIBLIOTHEQUE,
            source = { u ->
                val actuel = enVol.incrementAndGet()
                maximum.updateAndGet { maxOf(it, actuel) }
                try {
                    delay(60)
                    listOf("$u-fiche")
                } finally {
                    enVol.decrementAndGet()
                }
            },
        )

        assertEquals(matières.map { "$it-fiche" }, résultat)
        assertTrue("au moins deux appels simultanés", maximum.get() >= 2)
        assertTrue("jamais plus de $CONCURRENCE_BIBLIOTHEQUE à la fois", maximum.get() <= CONCURRENCE_BIBLIOTHEQUE)
    }

    @Test
    fun `une matière en panne n efface pas les autres`() = runBlocking {
        val résultat = collecterAvecConcurrenceBornée(
            éléments = listOf("ok1", "ko", "ok2"),
            concurrence = 2,
            source = { u ->
                if (u == "ko") error("panne matière")
                listOf(u)
            },
        )
        assertEquals(listOf("ok1", "ok2"), résultat)
    }

    @Test
    fun `une annulation traverse le groupement`() = runBlocking {
        val job = launch(Dispatchers.Default) {
            collecterAvecConcurrenceBornée<Int, String>(
                éléments = listOf(1),
                concurrence = 1,
                source = { throw CancellationException("session remplacée") },
            )
        }
        job.join()
        assertTrue("une annulation remonte intacte", job.isCancelled)
    }
}
