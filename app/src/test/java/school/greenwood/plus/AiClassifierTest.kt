package school.greenwood.plus

import kotlinx.coroutines.runBlocking
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.data.ai.ClassifieurIA
import school.greenwood.plus.data.ai.DemandeDevoir
import school.greenwood.plus.data.ai.DemandeÉvénement
import school.greenwood.plus.data.ai.OrigineClassification
import school.greenwood.plus.data.ai.TypeDevoir
import java.time.LocalDate

class AiClassifierTest {

    private lateinit var serveur: MockWebServer

    @Before
    fun avant() {
        serveur = MockWebServer()
        serveur.start()
    }

    @After
    fun après() {
        serveur.shutdown()
    }

    private fun base(): String = serveur.url("/").toString().trimEnd('/')

    private fun repondre(corps: String, code: Int = 200) {
        serveur.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse = MockResponse()
                .setResponseCode(code)
                .addHeader("Content-Type", "application/json")
                .setBody(corps)
        }
    }

    @Test
    fun `les decisions du serveur sont decodees pour devoirs et evenements`() = runBlocking {
        repondre(
            """
            {
              "devoirs":[
                {"id":"o:d1","type":"Examen","confiance":0.91,"origine":"Jev"},
                {"id":"s:7","type":"Devoir","confiance":0.6,"origine":"Heuristique"}
              ],
              "evenements":[
                {"id":"a:12","categorie":"Réunion","confiance":0.9,"date":"2027-01-15","origine":"Jev"}
              ]
            }
            """.trimIndent(),
        )
        val classifieur = ClassifieurIA(base = { base() })
        val résultat = classifieur.classifier(
            devoirs = listOf(
                DemandeDevoir("o:d1", "Chapitre 4", "Exercices 1 à 5", "Mathématiques"),
                DemandeDevoir("s:7", "Sortie au musée", null, "Histoire"),
            ),
            événements = listOf(
                DemandeÉvénement("a:12", "Réunion parents-professeurs", "Salle polyvalente", "15 janvier 2027"),
            ),
        )
        val d1 = résultat.devoirs["o:d1"]!!
        assertEquals(TypeDevoir.Examen, d1.type)
        assertEquals(0.91, d1.confiance, 0.0001)
        assertEquals(OrigineClassification.Jev, d1.origine)
        assertEquals(TypeDevoir.Devoir, résultat.devoirs["s:7"]!!.type)
        assertEquals(OrigineClassification.Heuristique, résultat.devoirs["s:7"]!!.origine)
        val ev = résultat.événements["a:12"]!!
        assertEquals(CatégorieÉvénement.Réunion, ev.catégorie)
        assertEquals(LocalDate.of(2027, 1, 15), ev.date)
        assertEquals(OrigineClassification.Jev, ev.origine)

        val requête = serveur.takeRequest()
        assertEquals("/ia/classer", requête.path)
        val envoyé = Json.parseToJsonElement(requête.body.readUtf8()).jsonObject
        val devoir = envoyé["devoirs"]!!.jsonArray[0].jsonObject
        assertEquals("Chapitre 4", devoir["titre"]!!.jsonPrimitive.content)
        assertEquals("Mathématiques", devoir["matiere"]!!.jsonPrimitive.content)
        val événement = envoyé["evenements"]!!.jsonArray[0].jsonObject
        assertEquals("15 janvier 2027", événement["date"]!!.jsonPrimitive.content)
    }

    @Test
    fun `les lots sont fractionnes et envoyes en parallele au serveur`() = runBlocking {
        serveur.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest): MockResponse {
                val envoyé = Json.parseToJsonElement(request.body.readUtf8()).jsonObject
                val devoirs = buildJsonArray {
                    envoyé["devoirs"]!!.jsonArray.forEach { élément ->
                        val id = élément.jsonObject["id"]!!.jsonPrimitive.content
                        add(buildJsonObject {
                            put("id", kotlinx.serialization.json.JsonPrimitive(id))
                            put("type", kotlinx.serialization.json.JsonPrimitive("Examen"))
                            put("confiance", kotlinx.serialization.json.JsonPrimitive(0.9))
                            put("origine", kotlinx.serialization.json.JsonPrimitive("Jev"))
                        })
                    }
                }
                val corps = buildJsonObject {
                    put("devoirs", devoirs)
                    put("evenements", buildJsonArray { })
                }
                return MockResponse().setResponseCode(200).addHeader("Content-Type", "application/json").setBody(corps.toString())
            }
        }
        val classifieur = ClassifieurIA(base = { base() }, tailleLot = 2)
        val demandes = (1..3).map { DemandeDevoir("d$it", "Titre $it", null, "Maths") }
        val résultat = classifieur.classifier(demandes, emptyList())
        assertEquals(3, résultat.devoirs.size)
        assertTrue(résultat.devoirs.values.all { it.type == TypeDevoir.Examen && it.origine == OrigineClassification.Jev })
        assertEquals(2, serveur.requestCount)
    }

    @Test
    fun `serveur indisponible ou en erreur ne classe rien localement`() = runBlocking {
        repondre("", 503)
        val classifieur = ClassifieurIA(base = { base() })
        val résultat = classifieur.classifier(
            devoirs = listOf(DemandeDevoir("d1", "DS n°3", "Devoir surveillé", "Mathématiques")),
            événements = listOf(DemandeÉvénement("e1", "Sortie au musée", null, "2027-02-05")),
        )
        assertTrue(résultat.devoirs.isEmpty())
        assertTrue(résultat.événements.isEmpty())

        val sansServeur = ClassifieurIA(base = { "" })
        assertTrue(sansServeur.classifier(listOf(DemandeDevoir("d1", "DS", null, "Maths")), emptyList()).devoirs.isEmpty())
    }

    @Test
    fun `origine inconnue et date invalide restent neutres`() = runBlocking {
        repondre(
            """
            {
              "devoirs":[{"id":"d1","type":"Examen","confiance":0.8,"origine":"Inconnue"}],
              "evenements":[
                {"id":"e1","categorie":"Sortie","confiance":0.8,"date":"pas-une-date","origine":"Heuristique"},
                {"id":"e2","categorie":"Inconnue","confiance":0.8,"origine":"Jev"}
              ]
            }
            """.trimIndent(),
        )
        val classifieur = ClassifieurIA(base = { base() })
        val résultat = classifieur.classifier(
            listOf(DemandeDevoir("d1", "T", null, "M")),
            listOf(DemandeÉvénement("e1", "T", null, null), DemandeÉvénement("e2", "T", null, null)),
        )
        assertEquals(OrigineClassification.Indisponible, résultat.devoirs["d1"]!!.origine)
        assertNull(résultat.événements["e1"]!!.date)
        assertNull(résultat.événements["e2"])
    }
}
