package school.greenwood.plus.logic

import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.data.ai.DécisionÉvénement
import school.greenwood.plus.model.ÉvénementCommunautaire
import school.greenwood.plus.model.SourceDonnée
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
import java.time.LocalDate

/*
 * Annonces d'examens (issue #181). Elles viennent de trois sources :
 *  - les devoirs de l'école et de la communauté que le classifieur lit comme
 *    des examens (déjà fusionnés dans `fusionnerTravaux`) ;
 *  - les annonces de l'école (actualités) que le classifieur range dans la
 *    catégorie « Examens » ;
 *  - les événements de la communauté de catégorie « Examens ».
 *
 * Le serveur communautaire ne porte que `titre`, `description`, `categorie`
 * et `date` (POST /evenements vérifié) : la matière et les leçons sont donc
 * écrites dans ces champs, sans inventer de clé serveur.
 */

const val CATÉGORIE_ANNONCE_EXAMEN = "Examens"
private const val PRÉFIXE_TITRE_EXAMEN = "Examen de "
private const val PRÉFIXE_LEÇONS = "Leçons concernées : "
private const val PRÉFIXE_MATIÈRE = "Matière : "

fun titreAnnonceExamen(matière: String): String =
    (PRÉFIXE_TITRE_EXAMEN + matière.trim()).take(120)

fun descriptionAnnonceExamen(leçons: String): String =
    (PRÉFIXE_LEÇONS + leçons.trim()).take(1000)

fun estCatégorieExamen(libellé: String): Boolean =
    normaliserClé(libellé) == normaliserClé(CATÉGORIE_ANNONCE_EXAMEN)

private fun ligneAprèsPréfixe(texte: String?, préfixe: String): String? =
    texte?.lineSequence()
        ?.map { it.trim() }
        ?.firstOrNull { it.startsWith(préfixe, ignoreCase = true) }
        ?.substring(préfixe.length)
        ?.trim()
        ?.takeIf { it.isNotEmpty() }

private fun matièreDepuisTitreOuDescription(titre: String, description: String?): String {
    val t = titre.trim()
    if (t.startsWith(PRÉFIXE_TITRE_EXAMEN, ignoreCase = true)) {
        t.substring(PRÉFIXE_TITRE_EXAMEN.length).trim().takeIf { it.isNotEmpty() }?.let { return it }
    }
    return ligneAprèsPréfixe(description, PRÉFIXE_MATIÈRE) ?: "Divers"
}

fun leçonsDepuisDescription(description: String?): String? =
    ligneAprèsPréfixe(description, PRÉFIXE_LEÇONS)

/** Un événement communautaire de catégorie « Examens » devient un examen local. */
fun examenDepuisÉvénementCommunautaire(
    eleveId: String,
    événement: ÉvénementCommunautaire,
): TravailÉtudiant? {
    if (!estCatégorieExamen(événement.catégorie)) return null
    val leçons = leçonsDepuisDescription(événement.description)
    return TravailÉtudiant(
        eleveId = eleveId,
        source = SourceDonnée.Communaute,
        sourceId = "evenement-${événement.id}",
        matière = matièreDepuisTitreOuDescription(événement.titre, événement.description),
        titre = événement.titre,
        description = if (leçons != null) null else événement.description,
        date = événement.date,
        type = TypeTravail.Examen,
        confiance = 1.0,
        origine = "Communaute",
        lecons = leçons,
    )
}

/**
 * Une actualité de l'école que le classifieur juge « Examens » devient un
 * examen dans la rubrique Examens (sans retirer l'événement de l'onglet
 * Événements).
 */
fun examenDepuisAnnonceÉcole(
    eleveId: String,
    sourceId: String,
    titre: String,
    description: String?,
    date: LocalDate?,
    décision: DécisionÉvénement,
): TravailÉtudiant? {
    if (décision.catégorie != CatégorieÉvénement.Examens) return null
    return TravailÉtudiant(
        eleveId = eleveId,
        source = SourceDonnée.Ecole,
        sourceId = sourceId,
        matière = "Divers",
        titre = titre,
        description = description,
        date = date ?: décision.date,
        type = TypeTravail.Examen,
        confiance = décision.confiance,
        origine = décision.origine.name,
        lecons = leçonsDepuisDescription(description),
    )
}

/**
 * Clé de dédoublonnage des travaux : deux sources distinctes peuvent porter
 * le même identifiant numérique sans désigner le même contenu.
 */
fun cléTravail(travail: TravailÉtudiant): Triple<TypeTravail, SourceDonnée, String> =
    Triple(travail.type, travail.source, travail.sourceId)
