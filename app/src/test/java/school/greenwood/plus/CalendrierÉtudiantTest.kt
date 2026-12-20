package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.logic.ÉlémentCalendrierÉtudiant
import school.greenwood.plus.logic.VueCalendrierÉtudiant
import school.greenwood.plus.logic.élémentsDuJourCalendrier
import school.greenwood.plus.logic.marquesCalendrierÉtudiant
import school.greenwood.plus.model.ActualitéÉtudiante
import school.greenwood.plus.model.SourceDonnée
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
import school.greenwood.plus.model.ÉvénementÉtudiant
import java.time.LocalDate

class CalendrierÉtudiantTest {

    private val jour = LocalDate.of(2026, 12, 20)
    private val autreJour = LocalDate.of(2026, 12, 22)

    private val devoirs = listOf(
        TravailÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "d1", matière = "Français", titre = "Lire", date = jour),
        TravailÉtudiant(eleveId = "e", source = SourceDonnée.Communaute, sourceId = "d2", matière = "SVT", titre = "Schéma", date = autreJour),
    )
    private val examens = listOf(
        TravailÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "e1", matière = "Maths", titre = "Contrôle", date = jour, type = TypeTravail.Examen),
        TravailÉtudiant(eleveId = "e", source = SourceDonnée.Communaute, sourceId = "e2", matière = "PC", titre = "Examen blanc", date = jour, type = TypeTravail.Examen),
    )
    private val événements = listOf(
        ÉvénementÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "ev1", titre = "Sortie", date = jour, catégorie = CatégorieÉvénement.Sortie),
        ÉvénementÉtudiant(eleveId = "e", source = SourceDonnée.Communaute, sourceId = "ev2", titre = "Sans date", catégorie = CatégorieÉvénement.Autre),
    )
    private val actualités = listOf(
        ActualitéÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "a1", titre = "Réunion parents", date = jour),
        ActualitéÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "a2", titre = "Ancienne nouvelle", date = autreJour),
    )

    @Test fun `chaque vue ne marque que sa propre categorie`() {
        val marquesDevoirs = marquesCalendrierÉtudiant(VueCalendrierÉtudiant.Devoirs, devoirs, examens, actualités, événements)
        assertEquals(mapOf(jour to 1, autreJour to 1), marquesDevoirs)

        val marquesExamens = marquesCalendrierÉtudiant(VueCalendrierÉtudiant.Examens, devoirs, examens, actualités, événements)
        assertEquals(mapOf(jour to 2), marquesExamens)

        val marquesActus = marquesCalendrierÉtudiant(VueCalendrierÉtudiant.ActualitésÉvénements, devoirs, examens, actualités, événements)
        assertEquals(mapOf(jour to 2, autreJour to 1), marquesActus)
    }

    @Test fun `le detail d'un jour separe devoirs, examens et actualites-evenements`() {
        val détailDevoirs = élémentsDuJourCalendrier(VueCalendrierÉtudiant.Devoirs, jour, devoirs, examens, actualités, événements)
        assertEquals(1, détailDevoirs.size)
        assertEquals("d1", (détailDevoirs.single() as ÉlémentCalendrierÉtudiant.Travail).travail.sourceId)

        val détailExamens = élémentsDuJourCalendrier(VueCalendrierÉtudiant.Examens, jour, devoirs, examens, actualités, événements)
        assertEquals(listOf("e1", "e2"), détailExamens.map { (it as ÉlémentCalendrierÉtudiant.Travail).travail.sourceId })
        assertTrue(détailExamens.all { (it as ÉlémentCalendrierÉtudiant.Travail).travail.type == TypeTravail.Examen })

        val détailActus = élémentsDuJourCalendrier(VueCalendrierÉtudiant.ActualitésÉvénements, jour, devoirs, examens, actualités, événements)
        assertEquals(2, détailActus.size)
        assertTrue(détailActus.any { it is ÉlémentCalendrierÉtudiant.Événement && it.événement.titre == "Sortie" })
        assertTrue(détailActus.any { it is ÉlémentCalendrierÉtudiant.Actualité && it.actualité.titre == "Réunion parents" })
        // Un événement sans date n'apparaît jamais dans le détail d'un jour.
        assertTrue(détailActus.none { it is ÉlémentCalendrierÉtudiant.Événement && it.événement.titre == "Sans date" })
    }

    @Test fun `un jour sans element retourne une liste vide`() {
        val vide = LocalDate.of(2027, 1, 1)
        VueCalendrierÉtudiant.entries.forEach { vue ->
            assertTrue(élémentsDuJourCalendrier(vue, vide, devoirs, examens, actualités, événements).isEmpty())
        }
    }
}
