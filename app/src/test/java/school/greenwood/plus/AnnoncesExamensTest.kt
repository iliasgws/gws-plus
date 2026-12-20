package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.data.ai.DécisionÉvénement
import school.greenwood.plus.data.ai.OrigineClassification
import school.greenwood.plus.logic.CATÉGORIE_ANNONCE_EXAMEN
import school.greenwood.plus.logic.cléTravail
import school.greenwood.plus.logic.descriptionAnnonceExamen
import school.greenwood.plus.logic.examenDepuisAnnonceÉcole
import school.greenwood.plus.logic.examenDepuisÉvénementCommunautaire
import school.greenwood.plus.logic.leçonsDepuisDescription
import school.greenwood.plus.logic.titreAnnonceExamen
import school.greenwood.plus.model.SourceDonnée
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
import school.greenwood.plus.model.ÉvénementCommunautaire
import java.time.LocalDate

class AnnoncesExamensTest {

    @Test fun `annonce d'examen - titre, description et relecture des lecons`() {
        val titre = titreAnnonceExamen("Mathématiques")
        val description = descriptionAnnonceExamen("Chapitre 3 : exercices 12 à 18")
        assertEquals("Examen de Mathématiques", titre)
        assertEquals("Leçons concernées : Chapitre 3 : exercices 12 à 18", description)
        assertEquals("Chapitre 3 : exercices 12 à 18", leçonsDepuisDescription(description))
        assertNull(leçonsDepuisDescription("Autre description sans leçons"))
    }

    @Test fun `evenement communautaire categorie Examens devient un examen avec matiere et lecons`() {
        val événement = ÉvénementCommunautaire(
            id = 12,
            auteurId = "a",
            titre = "Examen de SVT",
            description = "Leçons concernées : Chapitre 2 et schémas",
            catégorie = "Examens",
            date = LocalDate.of(2027, 1, 18),
        )
        val examen = examenDepuisÉvénementCommunautaire("e1", événement)!!
        assertEquals(TypeTravail.Examen, examen.type)
        assertEquals(SourceDonnée.Communaute, examen.source)
        assertEquals("evenement-12", examen.sourceId)
        assertEquals("SVT", examen.matière)
        assertEquals(LocalDate.of(2027, 1, 18), examen.date)
        assertEquals("Chapitre 2 et schémas", examen.lecons)
        assertNull(examen.description)
        assertEquals("e1", examen.eleveId)
    }

    @Test fun `evenement d'une autre categorie n'est pas un examen, et une matiere explicite est relue`() {
        val sortie = ÉvénementCommunautaire(1, "a", "Sortie au musée", "Départ 8h", "Sortie", LocalDate.of(2027, 2, 5))
        assertNull(examenDepuisÉvénementCommunautaire("e", sortie))

        val examenSansTitreStructuré = ÉvénementCommunautaire(
            id = 2,
            auteurId = "a",
            titre = "Contrôle",
            description = "Matière : Français\nLeçons concernées : Texte 4",
            catégorie = "examens",
            date = null,
        )
        val examen = examenDepuisÉvénementCommunautaire("e", examenSansTitreStructuré)!!
        assertEquals("Français", examen.matière)
        assertEquals("Texte 4", examen.lecons)
    }

    @Test fun `actualite classee Examens par l'IA devient un examen dans la rubrique`() {
        val décision = DécisionÉvénement(CatégorieÉvénement.Examens, 0.91, LocalDate.of(2027, 1, 20), OrigineClassification.Jev)
        val examen = examenDepuisAnnonceÉcole(
            eleveId = "e1",
            sourceId = "actu-42",
            titre = "Contrôles de janvier",
            description = "Les contrôles auront lieu le 20 janvier 2027.",
            date = null,
            décision = décision,
        )!!
        assertEquals(TypeTravail.Examen, examen.type)
        assertEquals(SourceDonnée.Ecole, examen.source)
        assertEquals("actu-42", examen.sourceId)
        assertEquals(LocalDate.of(2027, 1, 20), examen.date)
        assertEquals(0.91, examen.confiance, 0.0001)
        assertEquals("Jev", examen.origine)

        val autre = DécisionÉvénement(CatégorieÉvénement.Réunion, 0.8, null, OrigineClassification.Jev)
        assertNull(
            examenDepuisAnnonceÉcole("e1", "actu-3", "Réunion", null, LocalDate.of(2027, 1, 15), autre),
        )
    }

    @Test fun `identifiants identiques de sources differentes ne se dedoublonnent pas`() {
        val école = TravailÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "1", matière = "Maths", titre = "A", type = TypeTravail.Examen)
        val communauté = école.copy(source = SourceDonnée.Communaute)
        assertNotNull(cléTravail(école))
        assertTrue(cléTravail(école) != cléTravail(communauté))
        assertEquals(CATÉGORIE_ANNONCE_EXAMEN, "Examens")
    }
}
