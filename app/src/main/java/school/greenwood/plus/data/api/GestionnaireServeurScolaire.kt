package school.greenwood.plus.data.api

/** Résultat d'une demande de changement d'adresse du serveur scolaire. */
sealed interface RésultatChangementServeur {
    data class Modifié(val base: String) : RésultatChangementServeur
    data class Identique(val base: String) : RésultatChangementServeur
    data object Invalide : RésultatChangementServeur
}

/**
 * Orchestre le changement d'adresse du serveur scolaire : validation, purge
 * cohérente de la session, des caches de données, des médias, des
 * instantanés et des requêtes partagées, puis persistance de la nouvelle base.
 * Les dépendances sont injectées pour être testables sans Android.
 */
class GestionnaireServeurScolaire(
    private val baseParDéfaut: String,
    private val baseActuelle: () -> String,
    private val allowInsecure: () -> Boolean,
    private val persister: (String?) -> Unit,
    private val appliquerBase: (String?) -> Unit,
    private val viderRequêtes: () -> Unit,
    private val effacerSession: suspend () -> Unit,
    private val viderDonnées: suspend () -> Unit,
    private val purgerMédias: suspend () -> Unit,
    private val purgerSnapshots: suspend () -> Unit,
    private val annulerChauffage: () -> Unit = {},
) {

    suspend fun changer(urlSaisie: String): RésultatChangementServeur {
        val normalisée = ServeurScolaire.normaliser(urlSaisie, allowInsecure())
            ?: return RésultatChangementServeur.Invalide
        if (normalisée == baseActuelle()) return RésultatChangementServeur.Identique(normalisée)

        annulerChauffage()
        viderRequêtes()
        effacerSession()
        viderDonnées()
        purgerMédias()
        purgerSnapshots()
        appliquerBase(normalisée.takeUnless { it == baseParDéfaut })
        persister(normalisée.takeUnless { it == baseParDéfaut })
        return RésultatChangementServeur.Modifié(normalisée)
    }
}
