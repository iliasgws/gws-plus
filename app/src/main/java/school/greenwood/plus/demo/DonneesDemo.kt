package school.greenwood.plus.demo

import java.time.DayOfWeek
import java.time.LocalDate
import java.time.YearMonth

/*
 * Données fictives de la démonstration « GWS+ Élève ».
 *
 * Tout est calculé en mémoire autour du jour courant : la démonstration ne
 * contacte aucun serveur, ne lit aucun cache et n'écrit rien sur le disque.
 * Les dates sont relatives à aujourd'hui pour que l'aperçu reste vivant,
 * quelle que soit la date d'installation.
 *
 * Les identifiants sont stables et lisibles : ils servent de clés de liste
 * Compose, pas d'identifiants serveur.
 */

data class ProfilÉlèveDémo(
    val prénom: String,
    val nom: String,
    val classe: String,
    val établissement: String,
) {
    val nomComplet: String get() = "$prénom $nom"
}

/** Un devoir à rendre, avec sa matière et une consigne courte. */
data class DevoirDémo(
    val id: String,
    val matière: String,
    val titre: String,
    val consigne: String,
    val échéance: LocalDate,
    val fait: Boolean = false,
    val piècesJointes: List<PièceJointeDémo> = emptyList(),
)

/**
 * Une pièce jointe fictive : un nom de fichier crédible et une page lisible
 * dans l'application. Aucun octet n'est écrit sur le disque.
 */
data class PièceJointeDémo(
    val id: String,
    val nom: String,
    val type: String,
    val taille: String,
    val page: PageDémo,
)

/** Une page de document, dessinée à l'écran (pas un vrai PDF). */
data class PageDémo(
    val titre: String,
    val entête: String,
    val blocs: List<BlocPageDémo>,
)

/** Un bloc d'une page : consigne, question corrigée, encadré. */
sealed interface BlocPageDémo {
    data class Texte(val texte: String) : BlocPageDémo
    data class Question(
        val numéro: String,
        val énoncé: String,
        val réponse: String? = null,
        val juste: Boolean? = null,
        val remarque: String? = null,
    ) : BlocPageDémo
    data class Encadré(val texte: String) : BlocPageDémo
}

/** Une copie d'examen corrigée, consultable dans la démonstration. */
data class CopieDémo(
    val id: String,
    val examenId: String,
    val matière: String,
    val titre: String,
    val date: LocalDate,
    val note: Double,
    val barème: Double = 20.0,
    val appréciation: String,
    val page: PageDémo,
)

/** Un examen planifié (contrôle, évaluation, oral). */
data class ExamenDémo(
    val id: String,
    val matière: String,
    val titre: String,
    val date: LocalDate,
    val heure: String,
    val durée: String,
    val salle: String,
    val chapitres: List<String>,
    /** Copie corrigée associée, quand elle existe (examen passé). */
    val copieId: String? = null,
)

/** Une évaluation déjà notée, avec son coefficient. */
data class ÉvaluationDémo(
    val titre: String,
    val note: Double,
    val barème: Double = 20.0,
    val coefficient: Int = 1,
    /** Copie corrigée à ouvrir depuis la note, quand elle existe. */
    val copieId: String? = null,
)

/** Les notes d'une matière et la moyenne qui en découle. */
data class MatièreNotesDémo(
    val matière: String,
    val professeur: String,
    val évaluations: List<ÉvaluationDémo>,
) {
    /** Moyenne sur 20, pondérée par les coefficients. */
    val moyenne: Double
        get() {
            val coefficients = évaluations.sumOf { it.coefficient }
            if (coefficients == 0) return 0.0
            val points = évaluations.sumOf { it.note / it.barème * 20.0 * it.coefficient }
            return points / coefficients
        }
}

/** Un événement de la vie de l'école. */
data class ÉvénementDémo(
    val id: String,
    val titre: String,
    val date: LocalDate,
    val heure: String?,
    val lieu: String,
    val catégorie: String,
    val description: String,
)

/** Un créneau de l'emploi du temps hebdomadaire. */
data class CréneauDémo(
    val jour: DayOfWeek,
    val début: String,
    val fin: String,
    val matière: String,
    val salle: String,
    val professeur: String,
)

/** Un élément affiché dans le calendrier, quel que soit son type. */
sealed interface ÉlémentCalendrier {
    val date: LocalDate

    data class Devoir(val devoir: DevoirDémo) : ÉlémentCalendrier {
        override val date: LocalDate get() = devoir.échéance
    }

    data class Examen(val examen: ExamenDémo) : ÉlémentCalendrier {
        override val date: LocalDate get() = examen.date
    }

    data class Événement(val événement: ÉvénementDémo) : ÉlémentCalendrier {
        override val date: LocalDate get() = événement.date
    }
}

/**
 * Le jeu de données complet de la démonstration.
 *
 * [aujourdhui] est injectable pour les tests : la même instance produit
 * toujours les mêmes dates relatives.
 */
class DonneesDémo(val aujourdhui: LocalDate = LocalDate.now()) {

    val profil = ProfilÉlèveDémo(
        prénom = "Léa",
        nom = "Martin",
        classe = "4e B",
        établissement = "Collège Greenwood",
    )

    val devoirs: List<DevoirDémo> = listOf(
        DevoirDémo(
            id = "d-maths",
            matière = "Mathématiques",
            titre = "Exercices 12 à 15 page 84",
            consigne = "Théorème de Pythagore : rédiger la démonstration complète.",
            échéance = aujourdhui,
            piècesJointes = listOf(
                PièceJointeDémo(
                    id = "pj-maths",
                    nom = "exercices-pythagore.pdf",
                    type = "PDF",
                    taille = "148 Ko",
                    page = PageDémo(
                        titre = "Exercices 12 à 15 — page 84",
                        entête = "Mathématiques · 4e B · Mme Rousseau",
                        blocs = listOf(
                            BlocPageDémo.Texte(
                                "Exercice 12. Le triangle ABC est rectangle en A, avec AB = 6 cm et AC = 8 cm. Calcule la longueur BC.",
                            ),
                            BlocPageDémo.Texte(
                                "Exercice 13. Un mât de 5 m est soutenu par un câble fixé à 3 m de sa base. Quelle est la longueur du câble ?",
                            ),
                            BlocPageDémo.Texte(
                                "Exercice 14. Le triangle DEF est-il rectangle ? DF = 9 cm, DE = 12 cm, EF = 15 cm.",
                            ),
                            BlocPageDémo.Encadré(
                                "Rappel : dans un triangle rectangle, le carré de l'hypoténuse est égal à la somme des carrés des deux autres côtés.",
                            ),
                        ),
                    ),
                ),
            ),
        ),
        DevoirDémo(
            id = "d-francais",
            matière = "Français",
            titre = "Lire le chapitre 4",
            consigne = "Surligner les passages qui décrivent le personnage principal.",
            échéance = aujourdhui.plusDays(1),
            piècesJointes = listOf(
                PièceJointeDémo(
                    id = "pj-francais",
                    nom = "chapitre-4-extrait.pdf",
                    type = "PDF",
                    taille = "96 Ko",
                    page = PageDémo(
                        titre = "Chapitre 4 — extrait",
                        entête = "Français · 4e B · M. Bernard",
                        blocs = listOf(
                            BlocPageDémo.Texte(
                                "Le jour se levait à peine quand il poussa la porte de la vieille maison. " +
                                    "Une odeur de bois mouillé et de cire flottait dans le couloir.",
                            ),
                            BlocPageDémo.Texte(
                                "Il avança sans bruit, les mains le long du corps, comme s'il craignait " +
                                    "de réveiller les murs eux-mêmes. Au bout du couloir, une lumière pâle " +
                                    "dessinait le contour d'une silhouette immobile.",
                            ),
                            BlocPageDémo.Encadré(
                                "Consigne : relève deux adjectifs qui décrivent l'atmosphère et explique ton choix.",
                            ),
                        ),
                    ),
                ),
            ),
        ),
        DevoirDémo(
            id = "d-histoire",
            matière = "Histoire-Géographie",
            titre = "Fiche de révision",
            consigne = "Les causes de la Révolution française : trois paragraphes.",
            échéance = aujourdhui.plusDays(2),
            piècesJointes = listOf(
                PièceJointeDémo(
                    id = "pj-histoire",
                    nom = "fiche-revision-revolution.pdf",
                    type = "PDF",
                    taille = "122 Ko",
                    page = PageDémo(
                        titre = "Fiche de révision — la Révolution",
                        entête = "Histoire-Géographie · 4e B · Mme Petit",
                        blocs = listOf(
                            BlocPageDémo.Texte("1. Une société d'ordres inégale : clergé, noblesse, tiers état."),
                            BlocPageDémo.Texte("2. Une crise financière : les dépenses de la cour et les guerres."),
                            BlocPageDémo.Texte("3. Les idées des Lumières : égalité, liberté, souveraineté du peuple."),
                            BlocPageDémo.Encadré("À retenir : les états généraux s'ouvrent à Versailles le 5 mai 1789."),
                        ),
                    ),
                ),
            ),
        ),
        DevoirDémo(
            id = "d-anglais",
            matière = "Anglais",
            titre = "Vocabulaire de l'unité 5",
            consigne = "Apprendre les vingt mots de la liste et les réutiliser dans deux phrases.",
            échéance = aujourdhui.plusDays(3),
        ),
        DevoirDémo(
            id = "d-svt",
            matière = "SVT",
            titre = "Compléter le schéma de la cellule",
            consigne = "Légender les organites, puis colorier selon la légende.",
            échéance = aujourdhui.plusDays(4),
            piècesJointes = listOf(
                PièceJointeDémo(
                    id = "pj-svt",
                    nom = "schema-cellule.png",
                    type = "Image",
                    taille = "64 Ko",
                    page = PageDémo(
                        titre = "Schéma de la cellule",
                        entête = "SVT · 4e B · M. Moreau",
                        blocs = listOf(
                            BlocPageDémo.Texte(
                                "Légende à compléter : membrane, cytoplasme, noyau, mitochondrie.",
                            ),
                            BlocPageDémo.Encadré(
                                "Colorie le noyau en violet, la membrane en bleu et le cytoplasme en jaune pâle.",
                            ),
                        ),
                    ),
                ),
            ),
        ),
        DevoirDémo(
            id = "d-physique",
            matière = "Physique-Chimie",
            titre = "Exercices sur les circuits",
            consigne = "Série et dérivation : deux exercices au choix parmi quatre.",
            échéance = aujourdhui.plusDays(5),
        ),
        DevoirDémo(
            id = "d-techno",
            matière = "Technologie",
            titre = "Avancer le projet robot",
            consigne = "Préparer le plan du châssis et la liste du matériel.",
            échéance = aujourdhui.plusDays(7),
        ),
        DevoirDémo(
            id = "d-espagnol",
            matière = "Espagnol",
            titre = "Préparer l'oral",
            consigne = "Se présenter en une minute, sans note.",
            échéance = aujourdhui.minusDays(1),
            fait = true,
        ),
    )

    /**
     * Les copies corrigées. Une copie est une page dessinée à l'écran :
     * réponses de l'élève en bleu, corrections du professeur en rouge.
     */
    val copies: List<CopieDémo> = listOf(
        CopieDémo(
            id = "copie-maths-fractions",
            examenId = "x-maths-fractions",
            matière = "Mathématiques",
            titre = "Contrôle de mathématiques — fractions",
            date = aujourdhui.minusDays(15),
            note = 17.0,
            appréciation = "Très bon travail. Pense à écrire la conclusion de chaque calcul.",
            page = PageDémo(
                titre = "Contrôle de mathématiques — fractions",
                entête = "4e B · Mme Rousseau · durée : 1 h · calculatrice interdite",
                blocs = listOf(
                    BlocPageDémo.Question(
                        numéro = "1.",
                        énoncé = "Simplifie la fraction 12/18.",
                        réponse = "12/18 = (12 ÷ 6)/(18 ÷ 6) = 2/3",
                        juste = true,
                    ),
                    BlocPageDémo.Question(
                        numéro = "2.",
                        énoncé = "Calcule 3/4 + 1/6.",
                        réponse = "3/4 + 1/6 = 9/12 + 2/12 = 11/12",
                        juste = true,
                    ),
                    BlocPageDémo.Question(
                        numéro = "3.",
                        énoncé = "Un gâteau est coupé en 8 parts égales. Léa en mange 3. Quelle fraction du gâteau reste-t-il ?",
                        réponse = "8/8 − 3/8 = 5/8. Il reste 5/8 du gâteau.",
                        juste = true,
                        remarque = "Bien rédigé.",
                    ),
                    BlocPageDémo.Question(
                        numéro = "4.",
                        énoncé = "Compare 2/3 et 3/5.",
                        réponse = "2/3 > 3/5",
                        juste = true,
                        remarque = "Justifie avec un dénominateur commun la prochaine fois.",
                    ),
                ),
            ),
        ),
        CopieDémo(
            id = "copie-francais-grammaire",
            examenId = "x-francais-grammaire",
            matière = "Français",
            titre = "Évaluation de grammaire",
            date = aujourdhui.minusDays(9),
            note = 12.0,
            appréciation = "Des progrès en analyse. Reprends les accords du participe passé.",
            page = PageDémo(
                titre = "Évaluation de grammaire",
                entête = "4e B · M. Bernard · durée : 45 min",
                blocs = listOf(
                    BlocPageDémo.Question(
                        numéro = "1.",
                        énoncé = "Accorde le participe passé : « Les feuilles que j'ai (ramasser) sont jaunes. »",
                        réponse = "ramassées",
                        juste = true,
                    ),
                    BlocPageDémo.Question(
                        numéro = "2.",
                        énoncé = "Accorde : « Les enfants sont (partir) tôt ce matin. »",
                        réponse = "partis",
                        juste = true,
                    ),
                    BlocPageDémo.Question(
                        numéro = "3.",
                        énoncé = "Analyse le sujet de : « Dans la cour, les élèves attendent la sonnerie. »",
                        réponse = "Les élèves",
                        juste = false,
                        remarque = "Le groupe sujet est correct, mais il faut donner sa nature et son accord.",
                    ),
                    BlocPageDémo.Question(
                        numéro = "4.",
                        énoncé = "Réécris la phrase à la forme passive : « Le maître corrige les copies. »",
                        réponse = "Les copies sont corrigées par le maître.",
                        juste = true,
                    ),
                ),
            ),
        ),
        CopieDémo(
            id = "copie-histoire-revolution",
            examenId = "x-histoire-revolution",
            matière = "Histoire-Géographie",
            titre = "Contrôle d'histoire — la Révolution",
            date = aujourdhui.minusDays(21),
            note = 15.0,
            appréciation = "Bon trimestre. Développe davantage les causes économiques.",
            page = PageDémo(
                titre = "Contrôle d'histoire — la Révolution",
                entête = "4e B · Mme Petit · durée : 1 h",
                blocs = listOf(
                    BlocPageDémo.Question(
                        numéro = "1.",
                        énoncé = "Cite les trois ordres de la société d'Ancien Régime.",
                        réponse = "Le clergé, la noblesse et le tiers état.",
                        juste = true,
                    ),
                    BlocPageDémo.Question(
                        numéro = "2.",
                        énoncé = "Explique une cause financière de la Révolution.",
                        réponse = "La France a dépensé beaucoup d'argent dans les guerres et à la cour.",
                        juste = true,
                        remarque = "Complète avec le déficit et les impôts.",
                    ),
                    BlocPageDémo.Question(
                        numéro = "3.",
                        énoncé = "Que se passe-t-il le 14 juillet 1789 ?",
                        réponse = "Le peuple de Paris prend la Bastille.",
                        juste = true,
                    ),
                ),
            ),
        ),
    )

    /** La copie corrigée d'un examen, si elle existe. */
    fun copieDe(examen: ExamenDémo): CopieDémo? =
        examen.copieId?.let { id -> copies.firstOrNull { it.id == id } }

    fun copie(id: String): CopieDémo? = copies.firstOrNull { it.id == id }

    val examens: List<ExamenDémo> = listOf(
        ExamenDémo(
            id = "x-maths",
            matière = "Mathématiques",
            titre = "Contrôle de mathématiques",
            date = aujourdhui.plusDays(3),
            heure = "8 h 30",
            durée = "1 h",
            salle = "Salle 204",
            chapitres = listOf("Théorème de Pythagore", "Calcul littéral"),
        ),
        ExamenDémo(
            id = "x-francais",
            matière = "Français",
            titre = "Évaluation de français",
            date = aujourdhui.plusDays(6),
            heure = "10 h 30",
            durée = "2 h",
            salle = "Salle 112",
            chapitres = listOf("Grammaire", "Rédaction"),
        ),
        ExamenDémo(
            id = "x-histoire",
            matière = "Histoire-Géographie",
            titre = "Contrôle d'histoire",
            date = aujourdhui.plusDays(10),
            heure = "14 h",
            durée = "1 h",
            salle = "Salle 205",
            chapitres = listOf("La Révolution française", "Les Lumières"),
        ),
        ExamenDémo(
            id = "x-anglais",
            matière = "Anglais",
            titre = "Oral d'anglais",
            date = aujourdhui.plusDays(13),
            heure = "9 h",
            durée = "10 min",
            salle = "Salle 301",
            chapitres = listOf("Se présenter", "Parler de ses loisirs"),
        ),
        ExamenDémo(
            id = "x-svt",
            matière = "SVT",
            titre = "Contrôle de SVT",
            date = aujourdhui.plusDays(17),
            heure = "11 h",
            durée = "45 min",
            salle = "Labo 2",
            chapitres = listOf("La cellule", "La division cellulaire"),
        ),

        // Examens passés : leur copie corrigée est consultable.
        ExamenDémo(
            id = "x-maths-fractions",
            matière = "Mathématiques",
            titre = "Contrôle de mathématiques — fractions",
            date = aujourdhui.minusDays(15),
            heure = "8 h 30",
            durée = "1 h",
            salle = "Salle 204",
            chapitres = listOf("Fractions", "Proportionnalité"),
            copieId = "copie-maths-fractions",
        ),
        ExamenDémo(
            id = "x-francais-grammaire",
            matière = "Français",
            titre = "Évaluation de grammaire",
            date = aujourdhui.minusDays(9),
            heure = "10 h 30",
            durée = "45 min",
            salle = "Salle 112",
            chapitres = listOf("Accords", "Analyse de phrase"),
            copieId = "copie-francais-grammaire",
        ),
        ExamenDémo(
            id = "x-histoire-revolution",
            matière = "Histoire-Géographie",
            titre = "Contrôle d'histoire — la Révolution",
            date = aujourdhui.minusDays(21),
            heure = "14 h",
            durée = "1 h",
            salle = "Salle 205",
            chapitres = listOf("La Révolution française", "Les Lumières"),
            copieId = "copie-histoire-revolution",
        ),
    )

    val matières: List<MatièreNotesDémo> = listOf(
        MatièreNotesDémo(
            matière = "Mathématiques",
            professeur = "Mme Rousseau",
            évaluations = listOf(
                ÉvaluationDémo("Contrôle Pythagore", 16.0, coefficient = 2),
                ÉvaluationDémo("DM calcul littéral", 14.0),
                ÉvaluationDémo("Interrogation fractions", 17.0, copieId = "copie-maths-fractions"),
            ),
        ),
        MatièreNotesDémo(
            matière = "Français",
            professeur = "M. Bernard",
            évaluations = listOf(
                ÉvaluationDémo("Rédaction", 14.0, coefficient = 2),
                ÉvaluationDémo("Grammaire", 12.0, copieId = "copie-francais-grammaire"),
                ÉvaluationDémo("Récitation", 16.0),
            ),
        ),
        MatièreNotesDémo(
            matière = "Histoire-Géographie",
            professeur = "Mme Petit",
            évaluations = listOf(
                ÉvaluationDémo("Contrôle Révolution", 15.0, coefficient = 2, copieId = "copie-histoire-revolution"),
                ÉvaluationDémo("Carte de France", 13.0),
            ),
        ),
        MatièreNotesDémo(
            matière = "Anglais",
            professeur = "Mrs Clarke",
            évaluations = listOf(
                ÉvaluationDémo("Compréhension", 17.0, coefficient = 2),
                ÉvaluationDémo("Expression écrite", 16.0),
            ),
        ),
        MatièreNotesDémo(
            matière = "SVT",
            professeur = "M. Moreau",
            évaluations = listOf(
                ÉvaluationDémo("Schéma de la cellule", 12.0),
                ÉvaluationDémo("Contrôle", 14.0, coefficient = 2),
            ),
        ),
        MatièreNotesDémo(
            matière = "Physique-Chimie",
            professeur = "Mme Girard",
            évaluations = listOf(
                ÉvaluationDémo("Compte rendu de TP", 15.0),
                ÉvaluationDémo("Contrôle", 11.0, coefficient = 2),
            ),
        ),
        MatièreNotesDémo(
            matière = "Technologie",
            professeur = "M. Leroy",
            évaluations = listOf(
                ÉvaluationDémo("Projet robot", 18.0, coefficient = 2),
                ÉvaluationDémo("Exercice", 15.0),
            ),
        ),
        MatièreNotesDémo(
            matière = "Espagnol",
            professeur = "Mme Alvarez",
            évaluations = listOf(
                ÉvaluationDémo("Oral", 15.0),
                ÉvaluationDémo("Vocabulaire", 14.0),
            ),
        ),
    )

    /** Moyenne générale : moyenne simple des moyennes par matière. */
    val moyenneGénérale: Double
        get() = if (matières.isEmpty()) 0.0 else matières.sumOf { it.moyenne } / matières.size

    val événements: List<ÉvénementDémo> = listOf(
        ÉvénementDémo(
            id = "e-repas",
            titre = "Repas à thème",
            date = aujourdhui.plusDays(1),
            heure = "12 h",
            lieu = "Restaurant scolaire",
            catégorie = "Vie scolaire",
            description = "Cuisine italienne au menu. Les élèves peuvent venir avec un accessoire rouge et vert.",
        ),
        ÉvénementDémo(
            id = "e-photo",
            titre = "Photo de classe",
            date = aujourdhui.plusDays(2),
            heure = "10 h",
            lieu = "Cour d'honneur",
            catégorie = "Vie scolaire",
            description = "Tenue correcte demandée. Les photos seront proposées à la vente par l'association des parents.",
        ),
        ÉvénementDémo(
            id = "e-parents",
            titre = "Réunion parents-professeurs",
            date = aujourdhui.plusDays(5),
            heure = "17 h 30",
            lieu = "CDI",
            catégorie = "Familles",
            description = "Rencontre avec les professeurs principaux, sur rendez-vous de dix minutes.",
        ),
        ÉvénementDémo(
            id = "e-musee",
            titre = "Sortie au musée",
            date = aujourdhui.plusDays(8),
            heure = "9 h",
            lieu = "Musée des Beaux-Arts",
            catégorie = "Sortie",
            description = "Départ en bus à 9 h, retour prévu à 16 h 30. Pique-nique à prévoir.",
        ),
        ÉvénementDémo(
            id = "e-cross",
            titre = "Cross du collège",
            date = aujourdhui.plusDays(12),
            heure = "13 h 30",
            lieu = "Stade municipal",
            catégorie = "Sport",
            description = "Course de 2 km pour les 4e. Certificat médical ou autorisation à rendre avant le jour J.",
        ),
        ÉvénementDémo(
            id = "e-conseil",
            titre = "Conseil de classe",
            date = aujourdhui.plusDays(20),
            heure = "18 h",
            lieu = "Salle du conseil",
            catégorie = "Familles",
            description = "Second trimestre. Les délégués de classe y représentent les élèves.",
        ),
        ÉvénementDémo(
            id = "e-bulletins",
            titre = "Remise des bulletins",
            date = aujourdhui.plusDays(25),
            heure = null,
            lieu = "Espace numérique",
            catégorie = "Familles",
            description = "Les bulletins du second trimestre sont disponibles dans l'espace des familles.",
        ),
        ÉvénementDémo(
            id = "e-photo-passee",
            titre = "Journée portes ouvertes",
            date = aujourdhui.minusDays(4),
            heure = "14 h",
            lieu = "Collège Greenwood",
            catégorie = "Familles",
            description = "Visite des ateliers et rencontre des équipes pédagogiques.",
        ),
    )

    val emploiDuTemps: List<CréneauDémo> = listOf(
        CréneauDémo(DayOfWeek.MONDAY, "8 h 30", "9 h 25", "Mathématiques", "Salle 204", "Mme Rousseau"),
        CréneauDémo(DayOfWeek.MONDAY, "9 h 30", "10 h 25", "Français", "Salle 112", "M. Bernard"),
        CréneauDémo(DayOfWeek.MONDAY, "10 h 45", "11 h 40", "Histoire-Géographie", "Salle 205", "Mme Petit"),
        CréneauDémo(DayOfWeek.MONDAY, "13 h 30", "14 h 25", "Anglais", "Salle 301", "Mrs Clarke"),
        CréneauDémo(DayOfWeek.MONDAY, "15 h 30", "16 h 25", "SVT", "Labo 2", "M. Moreau"),

        CréneauDémo(DayOfWeek.TUESDAY, "8 h 30", "9 h 25", "Physique-Chimie", "Salle 210", "Mme Girard"),
        CréneauDémo(DayOfWeek.TUESDAY, "9 h 30", "10 h 25", "Mathématiques", "Salle 204", "Mme Rousseau"),
        CréneauDémo(DayOfWeek.TUESDAY, "10 h 45", "11 h 40", "Technologie", "Atelier", "M. Leroy"),
        CréneauDémo(DayOfWeek.TUESDAY, "13 h 30", "14 h 25", "Espagnol", "Salle 308", "Mme Alvarez"),
        CréneauDémo(DayOfWeek.TUESDAY, "15 h 30", "16 h 25", "Français", "Salle 112", "M. Bernard"),

        CréneauDémo(DayOfWeek.WEDNESDAY, "8 h 30", "9 h 25", "Français", "Salle 112", "M. Bernard"),
        CréneauDémo(DayOfWeek.WEDNESDAY, "9 h 30", "10 h 25", "Anglais", "Salle 301", "Mrs Clarke"),
        CréneauDémo(DayOfWeek.WEDNESDAY, "10 h 45", "11 h 40", "Histoire-Géographie", "Salle 205", "Mme Petit"),
        CréneauDémo(DayOfWeek.WEDNESDAY, "13 h 30", "15 h 25", "EPS", "Gymnase", "M. Diallo"),

        CréneauDémo(DayOfWeek.THURSDAY, "8 h 30", "9 h 25", "SVT", "Labo 2", "M. Moreau"),
        CréneauDémo(DayOfWeek.THURSDAY, "9 h 30", "10 h 25", "Mathématiques", "Salle 204", "Mme Rousseau"),
        CréneauDémo(DayOfWeek.THURSDAY, "10 h 45", "11 h 40", "Physique-Chimie", "Salle 210", "Mme Girard"),
        CréneauDémo(DayOfWeek.THURSDAY, "13 h 30", "14 h 25", "Espagnol", "Salle 308", "Mme Alvarez"),
        CréneauDémo(DayOfWeek.THURSDAY, "15 h 30", "16 h 25", "Technologie", "Atelier", "M. Leroy"),

        CréneauDémo(DayOfWeek.FRIDAY, "8 h 30", "9 h 25", "Anglais", "Salle 301", "Mrs Clarke"),
        CréneauDémo(DayOfWeek.FRIDAY, "9 h 30", "10 h 25", "Français", "Salle 112", "M. Bernard"),
        CréneauDémo(DayOfWeek.FRIDAY, "10 h 45", "11 h 40", "Histoire-Géographie", "Salle 205", "Mme Petit"),
        CréneauDémo(DayOfWeek.FRIDAY, "13 h 30", "15 h 25", "Arts plastiques", "Salle 401", "Mme Colin"),
        CréneauDémo(DayOfWeek.FRIDAY, "15 h 30", "16 h 25", "EPS", "Gymnase", "M. Diallo"),
    )

    /** Devoirs encore à faire, du plus urgent au plus lointain. */
    val devoirsÀFaire: List<DevoirDémo>
        get() = devoirs.filterNot { it.fait }.sortedBy { it.échéance }

    /** Prochain examen (null si la liste est vide). */
    fun prochainExamen(): ExamenDémo? =
        examens.filter { !it.date.isBefore(aujourdhui) }.minByOrNull { it.date }

    /** Tous les éléments du calendrier, triés par date puis par titre. */
    fun élémentsCalendrier(): List<ÉlémentCalendrier> =
        (devoirs.map(ÉlémentCalendrier::Devoir) +
            examens.map(ÉlémentCalendrier::Examen) +
            événements.map(ÉlémentCalendrier::Événement))
            .sortedWith(compareBy({ it.date }, { titreCalendrier(it) }))

    fun élémentsDuJour(date: LocalDate): List<ÉlémentCalendrier> =
        élémentsCalendrier().filter { it.date == date }

    /** Les jours du mois qui portent au moins un élément. */
    fun joursChargés(mois: YearMonth): Set<LocalDate> =
        élémentsCalendrier()
            .map { it.date }
            .filter { YearMonth.from(it) == mois }
            .toSet()
}

/** Titre lisible d'un élément, quel que soit son type. */
fun titreCalendrier(élément: ÉlémentCalendrier): String = when (élément) {
    is ÉlémentCalendrier.Devoir -> élément.devoir.titre
    is ÉlémentCalendrier.Examen -> élément.examen.titre
    is ÉlémentCalendrier.Événement -> élément.événement.titre
}

// --- Dates en français, sans dépendre de la locale du téléphone ---------

private val moisCourts = listOf(
    "janv.", "févr.", "mars", "avr.", "mai", "juin",
    "juil.", "août", "sept.", "oct.", "nov.", "déc.",
)

private val moisLongs = listOf(
    "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre",
)

private val joursLongs = listOf(
    "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche",
)

fun LocalDate.moisCourt(): String = moisCourts[monthValue - 1]

fun LocalDate.moisLong(): String = moisLongs[monthValue - 1]

fun LocalDate.jourSemaine(): String =
    joursLongs[dayOfWeek.value - 1].replaceFirstChar { it.uppercase() }

/** « 8 juin » */
fun LocalDate.dateCourte(): String = "$dayOfMonth ${moisLong()}"

/** « Lundi 8 juin » */
fun LocalDate.dateLongue(): String = "${jourSemaine()} ${dateCourte()}"

/** « Juin 2026 » */
fun YearMonth.titreMois(): String =
    "${moisLongs[monthValue - 1].replaceFirstChar { it.uppercase() }} $year"

/** Étiquette relative d'une échéance. */
fun LocalDate.échéanceRelative(aujourdhui: LocalDate): String = when (this) {
    aujourdhui -> "Aujourd'hui"
    aujourdhui.plusDays(1) -> "Demain"
    aujourdhui.minusDays(1) -> "Hier"
    else -> dateLongue()
}

/** Nombre de jours restants, négatif si la date est passée. */
fun LocalDate.joursDepuis(aujourdhui: LocalDate): Long =
    java.time.temporal.ChronoUnit.DAYS.between(aujourdhui, this)

/** Note sur 20 avec une décimale et la virgule française : « 15,8 ». */
fun formatNote(note: Double): String =
    String.format(java.util.Locale.FRANCE, "%.1f", note).replace('.', ',')
