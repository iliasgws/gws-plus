package school.greenwood.plus.data.api

import android.content.Context
import school.greenwood.plus.BuildConfig
import java.net.URI

/*
 * Adresse du serveur scolaire (façade /botiapi/ de Boti par défaut, ou serveur
 * auto-hébergé). Valeur par défaut fournie à la compilation par la propriété
 * Gradle `gwsSchoolServerUrl` (BuildConfig), surchargeable à l'exécution
 * depuis les Paramètres. Le HTTP en clair n'est accepté qu'avec l'opt-in de
 * compilation ou en debug, et seulement pour un hôte privé/boucle locale.
 */
object ServeurScolaire {

    /** Opt-in explicite (compilation ou debug) pour un serveur HTTP local. */
    val autoriserClair: Boolean
        get() = BuildConfig.DEBUG || BuildConfig.GWS_ALLOW_INSECURE_SCHOOL_SERVER

    val baseParDéfaut: String =
        normaliser(BuildConfig.GWS_SCHOOL_SERVER_URL, autoriserClair)
            ?: BuildConfig.GWS_SCHOOL_SERVER_URL

    @Volatile
    private var surcharge: String? = null

    /** Base effective, toujours terminée par « / ». */
    val baseActuelle: String
        get() = surcharge ?: baseParDéfaut

    /** Charge la surcharge persistée (préférences d'appareil) au démarrage. */
    fun chargerSurcharge(url: String?) {
        surcharge = url?.let { normaliser(it, autoriserClair) }
    }

    /** Applique une surcharge déjà normalisée (null = serveur par défaut). */
    fun définirSurcharge(url: String?) {
        surcharge = url
    }

    /** Réinitialise l'état mémoire — réservé aux tests JVM. */
    internal fun réinitialiserPourTests() {
        surcharge = null
    }

    /**
     * Normalise et valide une URL de base d'API (sans le nom du point d'accès).
     * Rend null si le schéma, l'hôte, les identifiants, la requête ou le
     * fragment sont invalides, ou si le HTTP clair n'est pas explicitement
     * autorisé pour un hôte local/privé.
     */
    fun normaliser(url: String, allowInsecure: Boolean = autoriserClair): String? {
        val brut = url.trim()
        if (brut.isEmpty() || brut.any { it.isWhitespace() }) return null
        val uri = runCatching { URI(brut) }.getOrNull() ?: return null
        val schéma = uri.scheme?.lowercase() ?: return null
        if (schéma != "https" && schéma != "http") return null
        if (schéma == "http" && (!allowInsecure || !hoteLocalOuPrive(uri.host))) return null
        if (uri.host.isNullOrBlank() || uri.rawUserInfo != null || uri.rawQuery != null || uri.rawFragment != null) {
            return null
        }
        if (uri.port != -1 && uri.port !in 1..65535) return null
        val cheminBrut = uri.rawPath.orEmpty()
        val chemin = when {
            cheminBrut.isEmpty() || cheminBrut == "/" -> "/"
            cheminBrut.endsWith("/") -> cheminBrut
            else -> "$cheminBrut/"
        }
        return buildString {
            append(schéma)
            append("://")
            append(uri.host.lowercase())
            if (uri.port != -1) append(':').append(uri.port)
            append(chemin)
        }
    }

    /** Hôtes autorisés au HTTP clair : boucle locale, LAN, noms locaux. */
    fun hoteLocalOuPrive(hôte: String?): Boolean {
        if (hôte.isNullOrBlank()) return false
        val h = hôte.lowercase().trim('[', ']')
        if (h == "localhost" || h.endsWith(".localhost") || h.endsWith(".local") ||
            h.endsWith(".lan") || h.endsWith(".internal") || h.endsWith(".home.arpa")
        ) return true
        val parts = h.split('.')
        if (parts.size == 4) {
            val octets = parts.map { it.toIntOrNull() ?: return false }
            if (octets.any { it !in 0..255 }) return false
            val (a, b) = octets
            return a == 10 || a == 127 || (a == 169 && b == 254) ||
                (a == 172 && b in 16..31) || (a == 192 && b == 168)
        }
        return h == "::1" || h.startsWith("fc") || h.startsWith("fd")
    }
}

/** Persistance légère (sans secret) de l'adresse personnalisée du serveur. */
class PreferencesServeurScolaire(context: Context) {
    private val prefs = context.applicationContext
        .getSharedPreferences(FICHIER, Context.MODE_PRIVATE)

    fun lire(): String? = prefs.getString(CLÉ_URL, null)

    fun écrire(url: String?) {
        prefs.edit().apply {
            if (url == null) remove(CLÉ_URL) else putString(CLÉ_URL, url)
        }.apply()
    }

    private companion object {
        const val FICHIER = "gws_serveur_scolaire"
        const val CLÉ_URL = "url"
    }
}
