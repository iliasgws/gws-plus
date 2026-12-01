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
)

/** Une évaluation déjà notée, avec son coefficient. */
data class ÉvaluationDémo(
    val titre: String,
    val note: Double,
    val barème: Double = 20.0,
    val coefficient: Int = 1,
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
        ),
        DevoirDémo(
            id = "d-francais",
            matière = "Français",
            titre = "Lire le chapitre 4",
            consigne = "Surligner les passages qui décrivent le personnage principal.",
            échéance = aujourdhui.plusDays(1),
        ),
        DevoirDémo(
            id = "d-histoire",
            matière = "Histoire-Géographie",
            titre = "Fiche de révision",
            consigne = "Les causes de la Révolution française : trois paragraphes.",
            échéance = aujourdhui.plusDays(2),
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
    )

    val matières: List<MatièreNotesDémo> = listOf(
        MatièreNotesDémo(
            matière = "Mathématiques",
            professeur = "Mme Rousseau",
            évaluations = listOf(
                ÉvaluationDémo("Contrôle Pythagore", 16.0, coefficient = 2),
                ÉvaluationDémo("DM calcul littéral", 14.0),
                ÉvaluationDémo("Interrogation fractions", 17.0),
            ),
        ),
        MatièreNotesDémo(
            matière = "Français",
            professeur = "M. Bernard",
            évaluations = listOf(
                ÉvaluationDémo("Rédaction", 14.0, coefficient = 2),
                ÉvaluationDémo("Grammaire", 12.0),
                ÉvaluationDémo("Récitation", 16.0),
            ),
        ),
        MatièreNotesDémo(
            matière = "Histoire-Géographie",
            professeur = "Mme Petit",
            évaluations = listOf(
                ÉvaluationDémo("Contrôle Révolution", 15.0, coefficient = 2),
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
