package school.greenwood.plus.logic

/*
 * Téléphone marocain au format local (issue #176) : l'API de connexion
 * attend `06xxxxxxxx` (docs/api/BOTI-API.md). Le champ de connexion propose
 * donc le préfixe `0`, et un numéro collé au format international
 * (`+212…`, `00212…` ou `212…`) est ramené au format local avant l'envoi.
 */
object NuméroTéléphoneMarocain {
    /** Préfixe local marocain proposé dès l'ouverture du champ. */
    const val PRÉFIXE_LOCAL = "0"

    /** Retire espaces, points et tirets d'un numéro saisi ou collé. */
    fun nettoyer(saisie: String): String =
        saisie.filter { it.isDigit() || it == '+' }

    /**
     * Ramène les préfixes internationaux au `0` local :
     * `+212612345678`, `00212612345678`, `212612345678` et
     * `+212 6 12 34 56 78` deviennent `0612345678`. Une saisie locale est
     * seulement nettoyée. Un `212` seul n'est pas converti : l'utilisateur
     * peut encore être en train de le taper.
     */
    fun normaliser(saisie: String): String {
        val nettoyé = nettoyer(saisie)
        return when {
            nettoyé.startsWith("+212") -> "0" + nettoyé.removePrefix("+212")
            nettoyé.startsWith("00212") -> "0" + nettoyé.removePrefix("00212")
            nettoyé.startsWith("212") && nettoyé.length > 3 ->
                "0" + nettoyé.removePrefix("212")
            else -> nettoyé
        }
    }

    /** Vrai si la saisie contient un numéro exploitable (au moins un chiffre après le préfixe). */
    fun estExploitable(saisie: String): Boolean {
        val numéro = normaliser(saisie)
        val chiffres = numéro.filter { it.isDigit() }
        return chiffres.isNotEmpty() && chiffres != PRÉFIXE_LOCAL
    }
}
