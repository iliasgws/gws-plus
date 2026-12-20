package school.greenwood.plus

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.api.BotiEnvelope
import school.greenwood.plus.data.repo.Normalizers

/*
 * GET discipline (issue #195, sonde lecture-seule du 20/12/2026) : tableau
 * JSON nu d'entrées résumées (docs/api/ENDPOINT-MAP.md). Les éléments de
 * `details.dis[]` / `details.comp[]` n'ont jamais été observés ; seuls leurs
 * compteurs sont lus et aucun sous-champ n'est inventé.
 */
class DisciplineTest {

    private val tableauVérifié = Json.parseToJsonElement(
        """
        [
          {
            "label": "Comportement",
            "description": "<p>Suivi du trimestre</p>",
            "score": null,
            "icone": "https://ecole.example/icone.png",
            "color": "#1BA58A",
            "actions": {
              "data": [],
              "empty": true,
              "empty_icon": "https://ecole.example/vide.png",
              "empty_text": "Aucune action",
              "title": "Actions"
            },
            "details": { "dis": [], "comp": [] },
            "compensation": null,
            "disciplineNbr": 2,
            "real_score": 15,
            "translation": {
              "title": "Discipline",
              "label_score_discipline": "Note de discipline"
            },
            "initVAL": [],
            "KSORTVAL": []
          }
        ]
        """.trimIndent(),
    ).let { it as kotlinx.serialization.json.JsonArray }

    @Test
    fun `la forme vérifiée est lue et les détails vides restent vides`() {
        val entrées = Normalizers.disciplines(tableauVérifié)

        assertEquals(1, entrées.size)
        val d = entrées.single()
        assertEquals("Comportement", d.label)
        assertEquals("<p>Suivi du trimestre</p>", d.description)
        assertNull(d.score)
        assertEquals("https://ecole.example/icone.png", d.icone)
        assertEquals("#1BA58A", d.couleur)
        assertNull(d.compensation)
        assertEquals(2, d.nombreDiscipline)
        assertEquals(15, d.scoreReel)
        assertEquals("Discipline", d.titreTraduit)
        assertEquals("Note de discipline", d.libelleScoreDiscipline)
        assertEquals(0, d.detailsDiscipline)
        assertEquals(0, d.detailsCompensation)
        assertTrue(d.detailsVides)
    }

    @Test
    fun `un score en chaîne et une compensation sont conservés tels quels`() {
        val tableau = Json.parseToJsonElement(
            """
            [{
              "label": "Retard",
              "description": "",
              "score": "3",
              "compensation": "Travail supplémentaire",
              "details": { "dis": [], "comp": [ { "champ": "inconnu" } ] },
              "disciplineNbr": 1,
              "real_score": 2,
              "translation": { "title": "Retard", "label_score_discipline": "Score" }
            }]
            """.trimIndent(),
        ) as kotlinx.serialization.json.JsonArray

        val d = Normalizers.disciplines(tableau).single()

        assertEquals("3", d.score)
        assertEquals("Travail supplémentaire", d.compensation)
        assertEquals(0, d.detailsDiscipline)
        assertEquals(1, d.detailsCompensation)
        assertFalse(d.detailsVides)
    }

    @Test
    fun `des clés absentes ne sont pas inventées`() {
        val tableau = buildJsonArray {
            add(buildJsonObject { put("label", "Seul le libellé") })
        }

        val d = Normalizers.disciplines(tableau).single()

        assertEquals("Seul le libellé", d.label)
        assertEquals("", d.description)
        assertNull(d.score)
        assertNull(d.nombreDiscipline)
        assertNull(d.scoreReel)
        assertNull(d.titreTraduit)
        assertTrue(d.detailsVides)
    }

    @Test
    fun `les entrées non-objet du tableau sont ignorées`() {
        val tableau = buildJsonArray {
            add(kotlinx.serialization.json.JsonPrimitive("bruit"))
            add(
                buildJsonObject {
                    put("label", "Valide")
                    putJsonObject("translation") { put("title", "Valide") }
                    putJsonObject("details") {}
                },
            )
        }

        val entrées = Normalizers.disciplines(tableau)
        assertEquals(1, entrées.size)
        assertEquals("Valide", entrées.single().label)
    }

    @Test
    fun `l'enveloppe accepte un tableau JSON nu et garde disconnect et erreur`() {
        val données = BotiEnvelope.analyserTableau("""[{"label":"Comportement"}]""", "discipline")
        assertTrue(données is BotiEnvelope.RésultatTableau.Données)
        assertEquals(1, (données as BotiEnvelope.RésultatTableau.Données).tableau.size)

        val déconnecté = BotiEnvelope.analyserTableau("""{"disconnect":true}""", "discipline")
        assertEquals(BotiEnvelope.RésultatTableau.Déconnecté, déconnecté)

        val erreur = BotiEnvelope.analyserTableau("""{"error":true,"msg":"Refusé"}""", "discipline")
        assertEquals("Refusé", (erreur as BotiEnvelope.RésultatTableau.Erreur).message)
        assertFalse(erreur.illisible)
    }

    @Test
    fun `un corps non JSON reste illisible avec extrait`() {
        val r = BotiEnvelope.analyserTableau("<br /><b>Notice</b>: PHP notice", "discipline")
            as BotiEnvelope.RésultatTableau.Erreur
        assertTrue(r.illisible)
        assertTrue(r.message.contains("discipline"))
    }
}
