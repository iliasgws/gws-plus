package school.greenwood.plus.ui.components

import android.app.ActivityManager
import android.content.Context

/*
 * Capacité de l'appareil pour le rendu Liquid Glass.
 *
 * Le verre coûte cher : chaque surface crée une couche hors écran, une passe
 * de flou et, depuis Android 13, un shader de lentille (réfraction, aberration
 * chromatique, effet de profondeur). Sur un téléphone à mémoire vive limitée,
 * ces passes saturent le processeur graphique et l'interface saccade.
 *
 * Trois niveaux, décidés une seule fois au démarrage :
 * - Plat : Android « low RAM » ou 4 Gio et moins. Aucun flou, aucune lentille,
 *   aucun échantillonnage du fond ; les surfaces restent teintées et lisibles.
 * - Intermédiaire : plus de 4 Gio mais 6 Gio ou moins. Les contrôles clés
 *   (barre d'onglets, boutons, icônes) gardent le verre, mais les surfaces de
 *   contenu (cartes, panneaux) deviennent des teintes opaques sans couche GPU.
 * - Complet : plus de 6 Gio. Le rendu verre complet est conservé.
 *
 * La décision est prise une seule fois au démarrage et ne dépend pas de la
 * composition : elle ne peut donc pas changer pendant qu'un écran s'affiche.
 */
internal enum class NiveauVerre { Plat, Intermediaire, Complet }

internal fun niveauVerre(lowRam: Boolean, memoireTotaleOctets: Long): NiveauVerre = when {
    lowRam || memoireTotaleOctets <= CapaciteVerre.SeuilMémoireFaibleOctets -> NiveauVerre.Plat
    memoireTotaleOctets <= CapaciteVerre.SeuilMémoireConfortableOctets -> NiveauVerre.Intermediaire
    else -> NiveauVerre.Complet
}

internal object CapaciteVerre {
    /** Seuil de mémoire vive : 4 Gio (en octets). */
    internal const val SeuilMémoireFaibleOctets = 4L * 1024L * 1024L * 1024L

    /** Seuil des appareils intermédiaires : 6 Gio (en octets). */
    internal const val SeuilMémoireConfortableOctets = 6L * 1024L * 1024L * 1024L

    @Volatile
    private var niveau = NiveauVerre.Complet

    /** Vrai quand le rendu complet (flou + lentille) est raisonnable. */
    val effetsActifs: Boolean
        get() = niveau != NiveauVerre.Plat

    /** Vrai quand les surfaces de contenu peuvent aussi échantillonner le fond. */
    val surfacesVerreActives: Boolean
        get() = niveau == NiveauVerre.Complet

    /** À appeler une fois au démarrage, avant toute composition. */
    fun initialiser(context: Context) {
        val gestionnaire = context.getSystemService(ActivityManager::class.java)
        if (gestionnaire == null) {
            niveau = NiveauVerre.Complet
            return
        }
        val mémoire = ActivityManager.MemoryInfo()
        gestionnaire.getMemoryInfo(mémoire)
        niveau = niveauVerre(gestionnaire.isLowRamDevice, mémoire.totalMem)
    }
}
