package school.greenwood.plus

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.repo.Normalizers

/*
 * GET absences (issue #194) : seuls les décomptes `stats_absences` et
 * `stats_retards` ont été observés sur le vrai serveur (docs/api/ENDPOINT-MAP.md).
 * `stats_retards.total` arrive en chaîne, `stats_absences.total` en entier.
 */
class AbsencesBilanTest {

    @Test
    fun `les décomptes vérifiés sont lus et total retard en chaîne est normalisé`() {
        val rep = Json.parseToJsonElement(
            """
            {
              "data": { "justifiees": [], "non_justifiees": [] },
              "stats_absences": { "total": 5, "justifie": 3, "nonjustifie": 2 },
              "stats_retards": { "total": "4", "justifie": 1, "nonjustifie": 3 },
              "justifiees": { "empty": true },
              "non_justifiees": { "empty": true }
            }
            """.trimIndent(),
        ).jsonObject

        val bilan = Normalizers.bilanAbsences(rep)

        assertEquals(5, bilan.total)
        assertEquals(3, bilan.absencesJustifiees)
        assertEquals(2, bilan.absencesNonJustifiees)
        assertEquals(4, bilan.retards)
        assertEquals(1, bilan.retardsJustifies)
        assertEquals(3, bilan.retardsNonJustifies)
        assertTrue(bilan.justifiees.isEmpty())
        assertTrue(bilan.nonJustifiees.isEmpty())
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
}
