package school.greenwood.plus.logic

import school.greenwood.plus.data.session.ModeCompte

/**
 * Issue #193 : en mode parent, la communauté se consulte et se signale,
 * sans ajouter de proposition ni modifier le contenu partagé. Le mode élève
 * garde toutes les écritures.
 */
data class DroitsCommunaute(
    val peutProposer: Boolean,
    val peutVoter: Boolean,
    val peutSupprimer: Boolean,
    val peutSignaler: Boolean,
)

fun droitsCommunaute(mode: ModeCompte): DroitsCommunaute = when (mode) {
    ModeCompte.Parent -> DroitsCommunaute(
        peutProposer = false,
        peutVoter = false,
        peutSupprimer = false,
        peutSignaler = true,
    )
    ModeCompte.Élève -> DroitsCommunaute(
        peutProposer = true,
        peutVoter = true,
        peutSupprimer = true,
        peutSignaler = true,
    )
}
