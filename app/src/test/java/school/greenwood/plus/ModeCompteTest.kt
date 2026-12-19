package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Test
import school.greenwood.plus.data.session.ModeCompte
import school.greenwood.plus.ui.ÉcranRacine
import school.greenwood.plus.ui.screens.ÉtatChoixMode
import school.greenwood.plus.ui.écranRacinePour

class ModeCompteTest {

    @Test fun `le mode parent est le defaut quand rien n'est enregistre ou valeur inconnue`() {
        assertEquals(ModeCompte.Parent, ModeCompte.depuis(null))
        assertEquals(ModeCompte.Parent, ModeCompte.depuis(""))
        assertEquals(ModeCompte.Parent, ModeCompte.depuis("autre"))
    }

    @Test fun `les deux modes se relisent depuis leur nom stocke`() {
        assertEquals(ModeCompte.Parent, ModeCompte.depuis("Parent"))
        assertEquals(ModeCompte.Élève, ModeCompte.depuis("Élève"))
    }

    @Test fun `premier lancement sans mode enregistre montre le choix de mode`() {
        assertEquals(ÉcranRacine.ChoixMode, écranRacinePour(onboardingVu = false, modeChoisi = null, authentifié = false))
        assertEquals(ÉcranRacine.ChoixMode, écranRacinePour(onboardingVu = true, modeChoisi = null, authentifié = true))
    }

    @Test fun `un mode deja enregistre ne montre plus jamais le choix`() {
        assertEquals(ÉcranRacine.Onboarding, écranRacinePour(onboardingVu = false, modeChoisi = ModeCompte.Parent, authentifié = false))
        assertEquals(ÉcranRacine.Connexion, écranRacinePour(onboardingVu = true, modeChoisi = ModeCompte.Élève, authentifié = false))
        assertEquals(ÉcranRacine.Registre, écranRacinePour(onboardingVu = true, modeChoisi = ModeCompte.Élève, authentifié = true))
    }

    @Test fun `avant le chargement des preferences l'ecran reste en chargement`() {
        assertEquals(ÉcranRacine.Chargement, écranRacinePour(onboardingVu = null, modeChoisi = null, authentifié = false))
    }

    @Test fun `l'ecran de choix - surligner ne confirme rien avant le bouton Continuer`() {
        val initial = ÉtatChoixMode()
        assertEquals(false, initial.peutConfirmer)
        assertEquals(null, initial.confirmer())

        val surligne = initial.sélectionner(ModeCompte.Parent)
        assertEquals(ModeCompte.Parent, surligne.choix)
        assertEquals(true, surligne.peutConfirmer)

        val change = surligne.sélectionner(ModeCompte.Élève)
        assertEquals(ModeCompte.Élève, change.choix)
        assertEquals(ModeCompte.Élève, change.confirmer())
    }
}
