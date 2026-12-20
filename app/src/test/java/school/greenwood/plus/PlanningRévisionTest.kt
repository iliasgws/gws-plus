package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.logic.MINUTES_REVISION_JOUR_MAX
import school.greenwood.plus.logic.MINUTES_REVISION_MATIÈRE
import school.greenwood.plus.logic.MINUTES_REVISION_MATIÈRE_MAX
import school.greenwood.plus.logic.minutesRévisionMatière
import school.greenwood.plus.logic.planifierRévisions
import school.greenwood.plus.logic.texteLeçon
import school.greenwood.plus.model.Créneau
import school.greenwood.plus.model.JournéeCours
import school.greenwood.plus.model.SemaineCours
import java.time.LocalDate

class PlanningRévisionTest {

    private val lundi = LocalDate.of(2026, 12, 14)

    private fun créneau(matière: String, texte: String?) =
        Créneau(matière = matière, cahierTexte = texte)

    private fun semaine(
        montrer: Boolean = true,
        journées: List<JournéeCours>,
    ) = SemaineCours(
        lundi = lundi,
        montrerCahierTexte = montrer,
        journées = journées,
    )

    private fun jour(jour: Int, vararg créneaux: Créneau) = JournéeCours(
        jour = jour,
        date = lundi.plusDays((jour - 1).toLong()),
        créneaux = créneaux.toList(),
    )

    @Test
    fun `sans drapeau cahier de texte ou sans semaine, aucun planning`() {
        val avecNotes = semaine(
            montrer = false,
            journées = listOf(jour(1, créneau("Mathématiques", "<p>Leçon 3</p>"))),
        )
        assertTrue(planifierRévisions(avecNotes).isEmpty())
        assertTrue(planifierRévisions(null).isEmpty())
        assertTrue(planifierRévisions(semaine(journées = emptyList())).isEmpty())
    }

    @Test
    fun `une leçon notée donne 15 minutes pour la matière`() {
        val planning = planifierRévisions(
            semaine(
                journées = listOf(
                    jour(
                        1,
                        créneau("Mathématiques", "<p>Leçon 3 : les fractions.</p>"),
                        créneau("Français", "  "),
                        créneau("SVT", null),
                    ),
                ),
            ),
        )
        val jour1 = planning.single()
        assertEquals(lundi, jour1.date)
        val séance = jour1.séances.single()
        assertEquals("Mathématiques", séance.matière)
        assertEquals(MINUTES_REVISION_MATIÈRE, séance.minutes)
        assertEquals(listOf("Leçon 3 : les fractions."), séance.leçons)
        assertEquals(15, jour1.minutesTotales)
    }

    @Test
    fun `deux leçons de la même matière plafonnent à 30 minutes`() {
        val planning = planifierRévisions(
            semaine(
                journées = listOf(
                    jour(
                        1,
                        créneau("Mathématiques", "<p>Chapitre 2</p>"),
                        créneau("mathematiques", "<p>Chapitre 3</p>"),
                        créneau("MATHEMATIQUES", "<p>Chapitre 4</p>"),
                    ),
                ),
            ),
        )
        val séance = planning.single().séances.single()
        assertEquals(MINUTES_REVISION_MATIÈRE_MAX, séance.minutes)
        assertEquals(3, séance.leçons.size)
        assertEquals(30, minutesRévisionMatière(2))
        assertEquals(30, minutesRévisionMatière(5))
        assertEquals(15, minutesRévisionMatière(1))
    }

    @Test
    fun `deux heures maximum par jour, le surplus passe au jour suivant`() {
        val matières = (1..9).map { "Matière $it" }
        val planning = planifierRévisions(
            semaine(
                journées = listOf(
                    jour(1, *matières.map { créneau(it, "Leçon $it") }.toTypedArray()),
                ),
            ),
        )
        assertEquals(2, planning.size)
        assertEquals(MINUTES_REVISION_JOUR_MAX, planning[0].minutesTotales)
        assertEquals(8, planning[0].séances.size)
        assertEquals(lundi.plusDays(1), planning[1].date)
        assertEquals(15, planning[1].minutesTotales)
        assertEquals("Matière 9", planning[1].séances.single().matière)
        assertTrue(planning.all { it.minutesTotales <= MINUTES_REVISION_JOUR_MAX })
        assertTrue(planning.flatMap { it.séances }.all { it.minutes <= MINUTES_REVISION_MATIÈRE_MAX })
    }

    @Test
    fun `une séance de 30 minutes se répartit quand il reste 15 minutes dans la journée`() {
        val matières = (1..7).map { "Matière $it" }
        val planning = planifierRévisions(
            semaine(
                journées = listOf(
                    jour(
                        1,
                        *matières.map { créneau(it, "Leçon $it") }.toTypedArray(),
                        créneau("Mathématiques", "Leçon A"),
                        créneau("Mathématiques", "Leçon B"),
                    ),
                ),
            ),
        )
        assertEquals(MINUTES_REVISION_JOUR_MAX, planning[0].minutesTotales)
        assertEquals(15, planning[0].séances.last { it.matière == "Mathématiques" }.minutes)
        assertEquals(15, planning[1].séances.single().minutes)
        assertEquals("Mathématiques", planning[1].séances.single().matière)
        assertTrue(planning.all { it.minutesTotales <= MINUTES_REVISION_JOUR_MAX })
        val mathsJour1 = planning[0].séances.first { it.matière == "Mathématiques" }
        assertTrue(mathsJour1.minutes <= MINUTES_REVISION_MATIÈRE_MAX)
    }

    @Test
    fun `les jours sans leçon notée ne produisent aucune entrée et les dates sont celles de la semaine`() {
        val planning = planifierRévisions(
            semaine(
                journées = listOf(
                    jour(1),
                    jour(3, créneau("Physique-Chimie", "<div>TP :<br>dosage</div>")),
                    jour(5, créneau("Anglais", "Unit 4")),
                ),
            ),
        )
        assertEquals(listOf(lundi.plusDays(2), lundi.plusDays(4)), planning.map { it.date })
        assertEquals("TP : dosage", planning.first().séances.single().leçons.single())
    }

    @Test
    fun `le HTML du cahier de texte est aplati sans balises ni espaces multiples`() {
        assertEquals("Leçon 3 : les fractions.", texteLeçon("<p>Leçon&nbsp;3 : <b>les</b> fractions.</p>"))
        assertEquals("A & B", texteLeçon("A &amp; B"))
        assertEquals("", texteLeçon("<p>   </p>"))
    }
}
