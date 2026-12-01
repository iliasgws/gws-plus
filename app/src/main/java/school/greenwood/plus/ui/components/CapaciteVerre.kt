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
 * Règle : Android classe lui-même les appareils « low RAM »
 * (`ActivityManager.isLowRamDevice`), et tout appareil à 4 Gio de mémoire ou
 * moins est traité comme modeste. Sur ces appareils, la politique de verre
 * (`glassPolicy`) coupe le flou et la lentille : les surfaces restent teintées
 * et lisibles, sans passe graphique coûteuse. Sur un appareil puissant, le
 * rendu complet est conservé.
 *
 * La décision est prise une seule fois au démarrage et ne dépend pas de la
 * composition : elle ne peut donc pas changer pendant qu'un écran s'affiche.
 */
internal object CapaciteVerre {
    /** Seuil de mémoire vive : 4 Gio (en octets). */
    internal const val SeuilMémoireFaibleOctets = 4L * 1024L * 1024L * 1024L

    @Volatile
    private var faible = false

    /** Vrai quand le rendu complet (flou + lentille) est raisonnable. */
    val effetsActifs: Boolean
        get() = !faible

    /** À appeler une fois au démarrage, avant toute composition. */
    fun initialiser(context: Context) {
        faible = estAppareilModeste(context.applicationContext)
    }

    private fun estAppareilModeste(context: Context): Boolean {
        val gestionnaire = context.getSystemService(ActivityManager::class.java) ?: return false
        if (gestionnaire.isLowRamDevice) return true
        val mémoire = ActivityManager.MemoryInfo()
        gestionnaire.getMemoryInfo(mémoire)
        return mémoire.totalMem in 1..SeuilMémoireFaibleOctets
    }
}
