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
 * - Plat : Android « low RAM » ou 4 Gio et moins. Aucun effet de verre.
 * - Intermédiaire : plus de 4 Gio mais 6 Gio ou moins. Aucun effet de verre
 *   non plus : rendu plat comme Plat, sans flou, sans lentille et sans
 *   déformation, pour préserver les téléphones modestes.
 * - Complet : plus de 6 Gio. Le rendu verre complet est conservé.
 *
 * La décision est prise une seule fois au démarrage et ne dépend pas de la
 * composition : elle ne peut donc pas changer pendant qu'un écran s'affiche.
 */
internal enum class NiveauVerre { Plat, Intermediaire, Complet }

internal fun effetsVerreActifsPour(niveau: NiveauVerre): Boolean =
    niveau == NiveauVerre.Complet

internal fun surfacesVerreActivesPour(niveau: NiveauVerre): Boolean =
    niveau == NiveauVerre.Complet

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

    /** Vrai quand le rendu complet (flou + lentille + mouvement) est raisonnable. */
    val effetsActifs: Boolean
        get() = effetsVerreActifsPour(niveau)

    /** Vrai quand les surfaces de contenu peuvent aussi échantillonner le fond. */
    val surfacesVerreActives: Boolean
        get() = surfacesVerreActivesPour(niveau)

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
