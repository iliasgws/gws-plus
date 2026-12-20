package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.logic.coefficientMatière
import school.greenwood.plus.logic.compteParJour
import school.greenwood.plus.logic.filtrerÉvénements
import school.greenwood.plus.logic.formatCoefficient
import school.greenwood.plus.logic.notesSansDoublons
import school.greenwood.plus.logic.fusionnerTravaux
import school.greenwood.plus.logic.moyenneGénérale
import school.greenwood.plus.logic.moyenneMatière
import school.greenwood.plus.logic.notesParMatière
import school.greenwood.plus.logic.travauxDuMois
import school.greenwood.plus.logic.parserExamens
import school.greenwood.plus.logic.parserNotes
import school.greenwood.plus.logic.prochainsÉvénementsAffichés
import school.greenwood.plus.logic.trierActualitésRécentes
import school.greenwood.plus.logic.trierTravauxRécents
import school.greenwood.plus.model.ActualitéÉtudiante
import school.greenwood.plus.model.Devoir
import school.greenwood.plus.model.DevoirSuggéré
import school.greenwood.plus.model.NoteÉtudiante
import school.greenwood.plus.model.SourceDonnée
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
import school.greenwood.plus.model.ÉvénementÉtudiant
import java.time.LocalDate
import java.time.YearMonth

class FusionÉtudiantTest {

    private val jour = LocalDate.of(2026, 12, 18)

    @Test fun `une suggestion communautaire qui recoupe un devoir officiel le confirme sans doublon`() {
        val officiel = Devoir(id = "d1", title = "Exercices 12 à 18", matiere = "Mathématiques", dateRemise = jour)
        val suggestion = DevoirSuggéré(
            id = 7, auteurId = "a", matière = "mathematiques", contenu = "Exercices 12-18 p. 84",
            dateRemise = jour, votes = 2, crééÀ = 0,
        )
        val lignes = fusionnerTravaux(
            eleveId = "e1", officiels = listOf(officiel), suggestions = listOf(suggestion),
            typeOfficiel = { TypeTravail.Devoir }, typeSuggestion = { TypeTravail.Devoir },
        )
        assertEquals(1, lignes.size)
        val l = lignes.single()
        assertEquals(SourceDonnée.Ecole, l.source)
        assertEquals(1, l.confirmeCommunaute)
        assertEquals("Exercices 12-18 p. 84", l.noteCommunaute)
    }

    @Test fun `une suggestion de matiere ou date differente reste une ligne communaute, et un type different ne fusionne pas`() {
        val officiel = Devoir(id = "d1", title = "Exercices", matiere = "Français", dateRemise = jour)
        val autreDate = DevoirSuggéré(1, "a", "Français", "Lire ch. 4", jour.plusDays(1))
        val examenSuggere = DevoirSuggéré(2, "a", "Français", "Contrôle de lecture", jour)
        val lignes = fusionnerTravaux(
            eleveId = "e1", officiels = listOf(officiel), suggestions = listOf(autreDate, examenSuggere),
            typeOfficiel = { TypeTravail.Devoir },
            typeSuggestion = { s -> if (s.contenu.contains("Contrôle")) TypeTravail.Examen else TypeTravail.Devoir },
        )
        assertEquals(3, lignes.size)
        assertEquals(0, lignes.first().confirmeCommunaute)
        assertEquals(2, lignes.count { it.source == SourceDonnée.Communaute })
        assertTrue(lignes.any { it.type == TypeTravail.Examen && it.source == SourceDonnée.Communaute })
    }

    @Test fun `filtre des evenements par categorie et par plage de dates`() {
        val événements = listOf(
            ÉvénementÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "1", titre = "Réunion", date = LocalDate.of(2027, 1, 15), catégorie = CatégorieÉvénement.Réunion),
            ÉvénementÉtudiant(eleveId = "e", source = SourceDonnée.Communaute, sourceId = "2", titre = "Sortie", date = LocalDate.of(2027, 2, 5), catégorie = CatégorieÉvénement.Sortie),
            ÉvénementÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "3", titre = "Sans date", catégorie = CatégorieÉvénement.Autre),
        )
        assertEquals(1, filtrerÉvénements(événements, catégorie = CatégorieÉvénement.Réunion).size)
        assertEquals(1, filtrerÉvénements(événements, du = LocalDate.of(2027, 2, 1), au = LocalDate.of(2027, 2, 28)).size)
        assertEquals(2, filtrerÉvénements(événements, du = LocalDate.of(2027, 1, 1)).size)
        assertEquals(3, filtrerÉvénements(événements).size)
    }

    @Test fun `notes - moyennes ponderees par matiere et generale`() {
        val notes = listOf(
            NoteÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "1", matière = "Maths", titre = "DS1", valeur = 15.0, barème = 20.0, coefficient = 2.0, date = LocalDate.of(2026, 11, 10)),
            NoteÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "2", matière = "Maths", titre = "DS2", valeur = 9.0, barème = 10.0, coefficient = 1.0, date = LocalDate.of(2026, 12, 1)),
            NoteÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "3", matière = "Français", titre = "Dissertation", valeur = 12.0, barème = 20.0, coefficient = 1.0, date = LocalDate.of(2026, 12, 5)),
            NoteÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "4", matière = "Anglais", titre = "Absent", valeur = null, barème = 20.0),
        )
        val parMatière = notesParMatière(notes)
        assertEquals(listOf("DS2", "DS1"), parMatière.getValue("Maths").map { it.titre })
        // Maths : 15/20 coef 2 (=15) et 9/10 coef 1 (=18/20) → (30+18)/3 = 16
        assertEquals(16.0, moyenneMatière(parMatière.getValue("Maths"))!!, 0.001)
        // Général : (16×3 + 12×1) / 4 = 15
        assertEquals(15.0, moyenneGénérale(notes)!!, 0.001)
        assertNull(moyenneMatière(parMatière.getValue("Anglais")))
    }

    @Test fun `comptage par jour et travaux du mois`() {
        val travaux = listOf(
            TravailÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "1", matière = "Maths", titre = "A", date = jour),
            TravailÉtudiant(eleveId = "e", source = SourceDonnée.Communaute, sourceId = "2", matière = "SVT", titre = "B", date = jour),
            TravailÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "3", matière = "PC", titre = "C", date = jour.plusDays(3)),
        )
        val compte = compteParJour(travaux)
        assertEquals(2, compte[jour])
        assertEquals(1, compte[jour.plusDays(3)])
        assertEquals(3, travauxDuMois(travaux, YearMonth.of(2026, 12)).size)
        assertEquals(0, travauxDuMois(travaux, YearMonth.of(2027, 1)).size)
    }

    @Test fun `analyseurs scolaires - notes et examens tolerants avec formes imbriquees`() {
        val notes = parserNotes(
            """{"status":200,"data":{"matieres":[{"matiere":"Mathématiques","evaluations":[{"id":"n1","titre":"DS 2","note":"14,5","bareme":20,"coefficient":2,"date":"2026-11-12"}]}]},"empty":false}""",
        )
        assertEquals(1, notes.size)
        val note = notes.single()
        assertEquals("Mathématiques", note.matière)
        assertEquals("DS 2", note.titre)
        assertEquals(14.5, note.valeur!!, 0.001)
        assertEquals(2.0, note.coefficient, 0.001)
        assertEquals(LocalDate.of(2026, 11, 12), note.date)

        val examens = parserExamens(
            """{"examens":[{"id":42,"matiere":"SVT","titre":"Examen blanc","date_examen":"2027-01-20","salle":"B12","duree":"2h"}]}""",
        )
        assertEquals(1, examens.size)
        assertEquals("Examen blanc", examens.single().titre)
        assertEquals(LocalDate.of(2027, 1, 20), examens.single().date)
        assertTrue(examens.single().description!!.contains("B12"))

        assertTrue(parserNotes("pas du json").isEmpty())
        assertTrue(parserNotes("""{"data":[]}""").isEmpty())
        assertTrue(parserExamens("""{"status":200}""").isEmpty())
    }

    @Test fun `examens_dynamic - les notes du parent viennent des blocs list_examens`() {
        val notes = parserNotes(
            """
            {"status":200,"data":[
              {"type":"title","value":"Trimestre 1"},
              {"type":"list_examens","value":[
                {"id":"ev1","label":"DS 2","enseignant":"M. Alami","subcontent":"Mathématiques","hasNote":true,
                 "date":{"annee":"2026","mois":"Nov","jour":"12"},
                 "note":{"note":"14,5","per":"/20","stats":{"label":"Bien"}}},
                {"label":"Contrôle","subcontent":"Français","hasNote":true,
                 "date":{"annee":"2026","mois":"Déc","jour":"5"},
                 "note":{"note":8,"per":"/10"}}
              ]},
              {"type":"list_examens","value":[
                {"label":"Oral","subcontent":"Anglais","hasNote":false,
                 "date":{"annee":"2026","mois":"Déc","jour":"9"}}
              ]},
              {"type":"stats-moyennes","title":"Moyenne","note":{"avg":"16,2","by":"/20"}},
              {"type":"chart","title":"Évolution","options":{}}
            ]}
            """.trimIndent(),
        )
        assertEquals(2, notes.size)
        val ds = notes[0]
        assertEquals("Mathématiques", ds.matière)
        assertEquals("DS 2", ds.titre)
        assertEquals(14.5, ds.valeur!!, 0.001)
        assertEquals(20.0, ds.barème, 0.001)
        assertEquals(LocalDate.of(2026, 11, 12), ds.date)
        val controle = notes[1]
        assertEquals("Français", controle.matière)
        assertEquals("Contrôle", controle.titre)
        assertEquals(8.0, controle.valeur!!, 0.001)
        assertEquals(10.0, controle.barème, 0.001)
        assertEquals(LocalDate.of(2026, 12, 5), controle.date)
    }

    @Test fun `coefficients des matieres - heritage, forme imbriquee et coefficient invalide`() {
        val notes = parserNotes(
            """
            {"matieres":[
              {"matiere":"Mathématiques","coefficient":3,"evaluations":[
                {"id":"n1","titre":"DS1","note":12,"date":"2026-11-10"},
                {"id":"n2","titre":"DS2","note":14,"coef":2,"date":"2026-11-12"}
              ]},
              {"matiere":{"nom":"Français","coefficient":4},"evaluations":[
                {"id":"n3","titre":"Dissertation","note":11,"coefficient":0}
              ]}
            ]}
            """.trimIndent(),
        )
        assertEquals(3, notes.size)
        val maths = notes.filter { it.matière == "Mathématiques" }
        assertEquals(listOf(3.0, 2.0), maths.map { it.coefficient })
        assertEquals(4.0, notes.single { it.matière == "Français" }.coefficient, 0.001)

        val dynamiques = parserNotes(
            """
            {"status":200,"data":[
              {"type":"list_examens","value":[
                {"id":"ev1","label":"DS","subcontent":"Maths","coefficient":3,
                 "date":{"annee":"2026","mois":"Nov","jour":"12"},
                 "note":{"note":"15","per":"/20"}},
                {"id":"ev1","label":"DS","subcontent":"Maths","coefficient":3,
                 "date":{"annee":"2026","mois":"Nov","jour":"12"},
                 "note":{"note":"15","per":"/20"}}
              ]},
              {"type":"list_examens","value":[
                {"id":"ev2","label":"Oral","matiere":{"nom":"Anglais","coefficient":2},
                 "date":{"annee":"2026","mois":"Déc","jour":"9"},
                 "note":{"note":8,"per":"/10"}}
              ]}
            ]}
            """.trimIndent(),
        )
        assertEquals(2, dynamiques.size)
        assertEquals(3.0, dynamiques.first { it.titre == "DS" }.coefficient, 0.001)
        assertEquals(2.0, dynamiques.first { it.titre == "Oral" }.coefficient, 0.001)
    }

    @Test fun `chaque examen compte une seule fois dans la moyenne ponderee`() {
        val note = NoteÉtudiante(
            eleveId = "e", source = SourceDonnée.Ecole, sourceId = "1", matière = "Maths",
            titre = "DS1", valeur = 15.0, barème = 20.0, coefficient = 2.0,
        )
        val autre = NoteÉtudiante(
            eleveId = "e", source = SourceDonnée.Ecole, sourceId = "2", matière = "Maths",
            titre = "DS2", valeur = 10.0, barème = 20.0, coefficient = 1.0,
        )
        val notes = listOf(note, note.copy(titre = "Doublon importé"), autre)
        assertEquals(2, notesSansDoublons(notes).size)
        assertEquals(2, notesParMatière(notes).getValue("Maths").size)
        // (15×2 + 10×1) / 3 = 13,333… ; le doublon ne pèse pas dans la moyenne.
        assertEquals(40.0 / 3.0, moyenneGénérale(notes)!!, 0.001)
        assertEquals(2.0, coefficientMatière(listOf(note, note.copy(sourceId = "3")))!!, 0.001)
        assertNull(coefficientMatière(notes))

        assertEquals("2", formatCoefficient(2.0))
        assertEquals("2,5", formatCoefficient(2.5))
        assertEquals("1,25", formatCoefficient(1.25))
    }

    @Test fun `actualites du mois et donnees de demonstration coherentes`() {
        val actus = listOf(
            ActualitéÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "1", titre = "Sortie", date = LocalDate.of(2027, 2, 5)),
            ActualitéÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "2", titre = "Réunion", date = LocalDate.of(2027, 1, 15)),
        )
        assertEquals(1, school.greenwood.plus.logic.actualitésDuMois(actus, YearMonth.of(2027, 1)).size)
        assertEquals("Réunion", school.greenwood.plus.logic.actualitésDuMois(actus, YearMonth.of(2027, 1)).single().titre)
    }

    @Test fun `tri des listes - travaux, actualites et prochains evenements du plus recent au plus ancien`() {
        val travaux = listOf(
            TravailÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "1", matière = "Français", titre = "Ancien", date = LocalDate.of(2026, 9, 28)),
            TravailÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "2", matière = "SVT", titre = "Sans date", date = null),
            TravailÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "3", matière = "Maths", titre = "Récent", date = LocalDate.of(2026, 10, 12)),
            TravailÉtudiant(eleveId = "e", source = SourceDonnée.Communaute, sourceId = "4", matière = "Anglais", titre = "Même jour", date = LocalDate.of(2026, 10, 12)),
        )
        assertEquals(
            listOf("Même jour", "Récent", "Ancien", "Sans date"),
            trierTravauxRécents(travaux).map { it.titre },
        )

        val actualités = listOf(
            ActualitéÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "1", titre = "Ancienne", date = LocalDate.of(2026, 9, 28)),
            ActualitéÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "2", titre = "Sans date", date = null),
            ActualitéÉtudiante(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "3", titre = "Récente", date = LocalDate.of(2026, 10, 12)),
        )
        assertEquals(
            listOf("Récente", "Ancienne", "Sans date"),
            trierActualitésRécentes(actualités).map { it.titre },
        )

        val événements = listOf(
            ÉvénementÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "1", titre = "Passé", date = LocalDate.of(2026, 12, 19), catégorie = CatégorieÉvénement.Réunion),
            ÉvénementÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "2", titre = "Proche", date = LocalDate.of(2026, 12, 21), catégorie = CatégorieÉvénement.Réunion),
            ÉvénementÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "3", titre = "Moyen", date = LocalDate.of(2027, 1, 10), catégorie = CatégorieÉvénement.Sortie),
            ÉvénementÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "4", titre = "Lointain", date = LocalDate.of(2027, 2, 5), catégorie = CatégorieÉvénement.Sortie),
            ÉvénementÉtudiant(eleveId = "e", source = SourceDonnée.Ecole, sourceId = "5", titre = "Plus lointain", date = LocalDate.of(2027, 3, 1), catégorie = CatégorieÉvénement.Sortie),
        )
        // Les trois plus proches restent sélectionnés, affichés du plus récent au plus ancien.
        assertEquals(
            listOf("Lointain", "Moyen", "Proche"),
            prochainsÉvénementsAffichés(événements, du = LocalDate.of(2026, 12, 20)).map { it.titre },
        )
    }

    @Test fun `la bascule Liste Calendrier expose exactement deux options dans l'ordre`() {
        val options = school.greenwood.plus.ui.screens.etudiant.VueÉtudiant.entries
        assertEquals(2, options.size)
        assertEquals(listOf("Liste", "Calendrier"), options.map { it.libellé })
    }
}
