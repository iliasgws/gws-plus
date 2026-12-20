package school.greenwood.plus.logic

/**
 * Décide si la demande de création de devoir portée par la route doit ouvrir
 * le formulaire. Chaque appui sur « Proposer un devoir manquant » fournit un
 * identifiant neuf : le même identifiant restauré après rotation ou changement
 * d'onglet est ignoré, un nouvel identifiant rouvre toujours le formulaire
 * (issue #196).
 */
internal fun doitOuvrirCréationDevoir(
    demande: String?,
    dernièreDemandeTraitée: String?,
): Boolean = !demande.isNullOrBlank() && demande != dernièreDemandeTraitée
