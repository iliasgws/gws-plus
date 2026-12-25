package school.greenwood.plus

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.repo.Normalizers
import school.greenwood.plus.model.BilanAbsences
import school.greenwood.plus.ui.screens.registre.dateAbsence
import school.greenwood.plus.ui.screens.registre.résuméAbsences
import java.time.LocalDate

/*
 * GET absences (issue #194), forme vérifiée en direct le 2026-12-20
 * (docs/api/ENDPOINT-MAP.md) : listes justifiees / non_justifiees, actions
 * (retard vrai = retard), séances et décomptes.
 */
class AbsencesBilanTest {

    private val reponseVerifiee = """
        {
          "data": {
            "justifiees": [
              {
                "date": "07/10/2026",
                "nombreseances": 2,
                "justifie": true,
                "id": "a1",
                "justificationmotif": "Maladie",
                "button": true,
                "image": null,
                "seances": [
                  { "matiere": "Mathématiques", "enseignant": "M. Dupont", "seance": "08:00 - 09:00" }
                ]
              }
            ],
            "non_justifiees": [
              {
                "date": "2026-10-08",
                "nombreseances": 1,
                "justifie": false,
                "id": "a2",
                "justificationmotif": null,
                "button": false,
                "image": null,
                "seances": [
                  { "matiere": "Français", "enseignant": "Mme Martin", "seance": "09:00 - 10:00" }
                ]
              }
            ],
            "empty": false,
            "empty_icon": null,
            "certif_icon": null,
            "empty_text": "Aucune absence enregistrée",
            "translation": {},
            "actions": [
              {
                "date": "09/10/2026",
                "year": "2026",
                "month": 10,
                "day": "09",
                "nombreseances": 1,
                "justifie": false,
                "retard": true,
                "id": "r1",
                "justificationmotif": null,
                "justificationfile": null,
                "button": false,
                "image": null,
                "seances": [
                  { "matiere": "Anglais", "enseignant": "M. Smith", "seance": "10:00 - 11:00" }
                ]
              },
              {
                "date": "10/10/2026",
                "year": "2026",
                "month": 10,
                "day": "10",
                "nombreseances": 1,
                "justifie": true,
                "retard": false,
                "id": "x1",
                "justificationmotif": "Autre",
                "justificationfile": null,
                "button": false,
                "image": null,
                "seances": []
              }
            ],
            "stats_absences": { "total": "5", "justifie": "3", "nonjustifie": "2" },
            "stats_retards": { "total": "4", "justifie": 1, "nonjustifie": 3 },
            "hide_tabs": true,
            "can_justify": true,
            "number_absences": "2",
            "show_number_absences": true,
            "color_number_absences": "red",
            "show_number_retards": true
          },
          "justifiees": { "empty": false },
          "non_justifiees": { "empty": false }
        }
    """.trimIndent()

    @Test
    fun `les décomptes vérifiés sont lus en chaînes ou en entiers`() {
        val bilan = Normalizers.bilanAbsences(Json.parseToJsonElement(reponseVerifiee).jsonObject)

        assertEquals(5, bilan.total)
        assertEquals(3, bilan.absencesJustifiees)
        assertEquals(2, bilan.absencesNonJustifiees)
        assertEquals(4, bilan.retards)
        assertEquals(1, bilan.retardsJustifies)
        assertEquals(3, bilan.retardsNonJustifies)
    }

    @Test
    fun `les listes d'absences et de retards ne lisent que les champs vérifiés`() {
        val bilan = Normalizers.bilanAbsences(Json.parseToJsonElement(reponseVerifiee).jsonObject)

        assertEquals(1, bilan.justifiees.size)
        val justifiee = bilan.justifiees.single()
        assertEquals("a1", justifiee.id)
        assertEquals("Maladie", justifiee.motif)
        assertEquals(LocalDate.of(2026, 10, 7), justifiee.du)
        assertEquals("07/10/2026", justifiee.dateServeur)
        assertEquals(true, justifiee.justifiee)
        assertEquals(2, justifiee.nombreSeances)
        assertEquals(1, justifiee.seances.size)
        assertEquals("Mathématiques", justifiee.seances[0].matiere)
        assertEquals("M. Dupont", justifiee.seances[0].enseignant)
        assertEquals("08:00 - 09:00", justifiee.seances[0].seance)
        assertEquals(false, justifiee.retard)

        val nonJustifiee = bilan.nonJustifiees.single()
        assertEquals("a2", nonJustifiee.id)
        assertNull(nonJustifiee.motif)
        assertEquals(LocalDate.of(2026, 10, 8), nonJustifiee.du)
        assertEquals(false, nonJustifiee.justifiee)
        assertEquals(1, nonJustifiee.nombreSeances)
        assertEquals("Français", nonJustifiee.seances.single().matiere)

        // Seul l'item d'actions dont retard vaut vrai devient un retard.
        val retard = bilan.listeRetards.single()
        assertEquals("r1", retard.id)
        assertEquals(true, retard.retard)
        assertEquals(false, retard.justifiee)
        assertEquals(LocalDate.of(2026, 10, 9), retard.du)
        assertEquals(1, retard.nombreSeances)
        assertEquals("Anglais", retard.seances.single().matiere)
        assertEquals("M. Smith", retard.seances.single().enseignant)
        assertEquals("10:00 - 11:00", retard.seances.single().seance)
    }

    @Test
    fun `des statistiques absentes ne sont jamais inventées`() {
        val bilan = Normalizers.bilanAbsences(
            Json.parseToJsonElement("""{"data": {}}""").jsonObject,
        )

        assertEquals(0, bilan.total)
        assertEquals(0, bilan.retards)
        assertEquals(0, bilan.absencesJustifiees)
        assertEquals(0, bilan.absencesNonJustifiees)
        assertEquals(0, bilan.retardsJustifies)
        assertEquals(0, bilan.retardsNonJustifies)
        assertTrue(bilan.justifiees.isEmpty())
        assertTrue(bilan.nonJustifiees.isEmpty())
        assertTrue(bilan.listeRetards.isEmpty())
    }

    @Test
    fun `des valeurs non numériques retombent à zéro sans planter`() {
        val bilan = Normalizers.bilanAbsences(
            Json.parseToJsonElement(
                """{"stats_absences":{"total":"?"},"stats_retards":{"total":"beaucoup"}}""",
            ).jsonObject,
        )

        assertEquals(0, bilan.total)
        assertEquals(0, bilan.retards)
    }

    @Test
    fun `une date non reconnue reste disponible telle quelle sans être inventée`() {
        val bilan = Normalizers.bilanAbsences(
            Json.parseToJsonElement(
                """{"data":{"justifiees":[{"id":"a3","date":"demain","nombreseances":1,"justifie":false}]}}""",
            ).jsonObject,
        )

        val absence = bilan.justifiees.single()
        assertNull(absence.du)
        assertEquals("demain", absence.dateServeur)
        assertEquals("demain", dateAbsence(absence))
    }

    @Test
    fun `la pilule repliée résume les absences et les retards`() {
        assertEquals(
            "2 absences · 1 retard",
            résuméAbsences(BilanAbsences(total = 2, retards = 1)),
        )
        assertEquals(
            "1 absence",
            résuméAbsences(BilanAbsences(total = 1, retards = 0)),
        )
        assertEquals(
            "2 retards",
            résuméAbsences(BilanAbsences(total = 0, retards = 2)),
        )
        assertEquals(
            "Aucune absence ni retard",
            résuméAbsences(BilanAbsences()),
        )
    }
}
