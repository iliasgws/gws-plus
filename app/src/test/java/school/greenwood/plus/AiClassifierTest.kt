package school.greenwood.plus

import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.data.ai.ClassifieurIA
import school.greenwood.plus.data.ai.Heuristiques
import school.greenwood.plus.data.ai.JevTransport
import school.greenwood.plus.data.ai.LlmTransport
import school.greenwood.plus.data.ai.OrigineClassification
import school.greenwood.plus.data.ai.ProxyJev
import school.greenwood.plus.data.ai.RéponseJev
import school.greenwood.plus.data.ai.TypeDevoir
import java.io.IOException
import java.time.LocalDate

class AiClassifierTest {

    private val json = Json { ignoreUnknownKeys = true }

    private fun transport(confiance: Double, label: String) = JevTransport { _, _, _ ->
        RéponseJev(label, confiance, mapOf(label to confiance))
    }

    @Test fun `le parseur Jev lit label confidence et probabilites`() {
        val obj = json.parseToJsonElement(
            """{"label":"Examen","confidence":0.93,"probabilities":{"Devoir":0.07,"Examen":0.93}}""",
        ).jsonObject
        val r = ProxyJev.parseRéponseJev(obj)!!
        assertEquals("Examen", r.label)
        assertEquals(0.93, r.confiance, 0.0001)
        assertEquals(0.93, r.probabilités["Examen"]!!, 0.0001)
    }

    @Test fun `le parseur Jev tolere choice et un tableau de probabilites sans confidence`() {
        val obj = json.parseToJsonElement(
            """{"choice":"Devoir","probabilities":[{"label":"Devoir","probability":0.88},{"label":"Examen","probability":0.12}]}""",
        ).jsonObject
        val r = ProxyJev.parseRéponseJev(obj)!!
        assertEquals("Devoir", r.label)
        assertEquals(0.88, r.confiance, 0.0001)
        assertNull(ProxyJev.parseRéponseJev(json.parseToJsonElement("""{"confidence":0.5}""").jsonObject))
    }

    @Test fun `devoir ou examen - Jev avec confiance suffisante l'emporte`() = runBlocking {
        var llmAppelé = false
        val llm = LlmTransport { _, _, _ -> llmAppelé = true; "Devoir" }
        val c = ClassifieurIA(jev = transport(0.91, "Examen"), llm = llm)
        val d = c.classifierDevoir("Chapitre 4", "Exercices 1 à 5", "Mathématiques")
        assertEquals(TypeDevoir.Examen, d.type)
        assertEquals(OrigineClassification.Jev, d.origine)
        assertEquals(0.91, d.confiance, 0.0001)
        assertTrue("le LLM ne doit pas être appelé", !llmAppelé)
    }

    @Test fun `confiance Jev sous 0,75 - le LLM de repli tranche`() = runBlocking {
        var llmAppelé = false
        val llm = LlmTransport { _, _, _ -> llmAppelé = true; "Examen" }
        val c = ClassifieurIA(jev = transport(0.55, "Devoir"), llm = llm)
        val d = c.classifierDevoir("Contrôle de SVT", "Chapitre 2", "SVT")
        assertEquals(TypeDevoir.Examen, d.type)
        assertEquals(OrigineClassification.Llm, d.origine)
        assertTrue(llmAppelé)
    }

    @Test fun `sans Jev ni LLM l'heuristique locale classe devoirs et examens`() = runBlocking {
        val c = ClassifieurIA(jev = null, llm = null)
        assertEquals(TypeDevoir.Examen, c.classifierDevoir("DS n°3", "Devoir surveillé", "Mathématiques").type)
        assertEquals(OrigineClassification.Heuristique, c.classifierDevoir("DS n°3", null, "Mathématiques").origine)
        assertEquals(TypeDevoir.Devoir, c.classifierDevoir("Exercices p. 42", "À rendre lundi", "Français").type)
    }

    @Test fun `Jev en erreur reseau retombe sur l'heuristique sans appeler le LLM`() = runBlocking {
        var llmAppelé = false
        val jevEnPanne = JevTransport { _, _, _ -> throw java.io.IOException("hors ligne") }
        val llm = LlmTransport { _, _, _ -> llmAppelé = true; "Devoir" }
        val c = ClassifieurIA(jev = jevEnPanne, llm = llm)
        val d = c.classifierDevoir("Interro de géographie", null, "Géographie")
        assertEquals(TypeDevoir.Examen, d.type)
        assertEquals(OrigineClassification.Heuristique, d.origine)
        assertTrue(!llmAppelé)
    }

    @Test fun `evenement - Jev classe la categorie et la date est extraite en local`() = runBlocking {
        val c = ClassifieurIA(jev = transport(0.9, "Réunion"))
        val d = c.classifierÉvénement("Réunion parents-professeurs", "Salle polyvalente", "15 janvier 2027")
        assertEquals(CatégorieÉvénement.Réunion, d.catégorie)
        assertEquals(OrigineClassification.Jev, d.origine)
        assertEquals(LocalDate.of(2027, 1, 15), d.date)
    }

    @Test fun `evenement - categorie par heuristique quand Jev manque`() = runBlocking {
        val c = ClassifieurIA(jev = null, llm = null)
        assertEquals(CatégorieÉvénement.Sortie, c.classifierÉvénement("Sortie au musée", "Départ 8h30", "2027-02-05").catégorie)
        assertEquals(CatégorieÉvénement.Vacances, c.classifierÉvénement("Début des vacances de février", null, null).catégorie)
        assertEquals(CatégorieÉvénement.Autre, c.classifierÉvénement("Information générale", null, null).catégorie)
    }

    @Test fun `date illisible - le LLM de repli peut la retrouver`() = runBlocking {
        val llm = object : LlmTransport {
            override suspend fun choisir(question: String, choix: List<String>, état: String): String? = null
            override suspend fun extraireDate(texte: String): LocalDate? = LocalDate.of(2027, 3, 2)
        }
        val c = ClassifieurIA(jev = null, llm = llm)
        val d = c.classifierÉvénement("Concert de printemps", "au gymnase", "mardi prochain")
        assertEquals(LocalDate.of(2027, 3, 2), d.date)
    }

    @Test fun `extraction de date reconnnait ISO slash et mois francais`() {
        assertEquals(LocalDate.of(2026, 12, 18), Heuristiques.extraireDate("2026-12-18"))
        assertEquals(LocalDate.of(2027, 1, 15), Heuristiques.extraireDate("le 15/01/2027 à 18:00"))
        assertEquals(LocalDate.of(2027, 2, 3), Heuristiques.extraireDate("3 février 2027"))
        assertEquals(LocalDate.of(2026, 8, 15), Heuristiques.extraireDate("15 août 2026"))
        assertNull(Heuristiques.extraireDate("bientôt"))
    }

    @Test fun `titre accents - la categorie heuristique reste stable`() = runBlocking {
        val c = ClassifieurIA()
        assertEquals(CatégorieÉvénement.Examens, c.classifierÉvénement("Épreuve blanche du bac", null, null).catégorie)
        assertEquals(CatégorieÉvénement.Culture, c.classifierÉvénement("Théâtre : représentation", null, null).catégorie)
    }

    @Test fun `Jev en panne - disjoncteur, pas un appel par element`() = runBlocking {
        var appels = 0
        val jevEnPanne = JevTransport { _, _, _ ->
            appels++
            throw IOException("hors ligne")
        }
        val c = ClassifieurIA(jev = jevEnPanne)
        repeat(5) { i ->
            val d = c.classifierDevoir("Devoir $i", null, "Mathématiques")
            assertEquals(OrigineClassification.Heuristique, d.origine)
        }
        assertEquals("deux essais puis pause, pas cinq appels", 2, appels)
    }

    @Test fun `annulation pendant Jev - traverse le classifieur sans heuristique`() = runBlocking {
        val c = ClassifieurIA(
            jev = JevTransport { _, _, _ ->
                kotlinx.coroutines.delay(10_000)
                null
            },
        )
        var résultat: school.greenwood.plus.data.ai.DécisionDevoir? = null
        val travail = launch {
            résultat = c.classifierDevoir("Contrôle", null, "SVT")
        }
        delay(50)
        travail.cancelAndJoin()
        assertTrue(travail.isCancelled)
        assertNull(résultat)
    }
}
