package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Test
import school.greenwood.plus.data.session.ModeCompte
import school.greenwood.plus.data.session.proposerDevoirManquantVisible
import school.greenwood.plus.ui.Onglets
import school.greenwood.plus.ui.OngletsÉlève
import school.greenwood.plus.ui.ÉcranRacine
import school.greenwood.plus.ui.ongletsPour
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
    }

    @Test fun `un utilisateur existant sans mode enregistre ne voit jamais le choix de mode`() {
        assertEquals(ÉcranRacine.Connexion, écranRacinePour(onboardingVu = true, modeChoisi = null, authentifié = false))
        assertEquals(ÉcranRacine.Registre, écranRacinePour(onboardingVu = true, modeChoisi = null, authentifié = true))
    }

    @Test fun `un mode deja enregistre ne montre plus jamais le choix`() {
        assertEquals(ÉcranRacine.Onboarding, écranRacinePour(onboardingVu = false, modeChoisi = ModeCompte.Parent, authentifié = false))
        assertEquals(ÉcranRacine.Connexion, écranRacinePour(onboardingVu = true, modeChoisi = ModeCompte.Élève, authentifié = false))
        assertEquals(ÉcranRacine.Registre, écranRacinePour(onboardingVu = true, modeChoisi = ModeCompte.Élève, authentifié = true))
    }

    @Test fun `avant le chargement des preferences l'ecran reste en chargement`() {
        assertEquals(ÉcranRacine.Chargement, écranRacinePour(onboardingVu = null, modeChoisi = null, authentifié = false))
    }

    @Test fun `l'ecran de choix - surligner ne confirme rien avant Se connecter`() {
        val initial = ÉtatChoixMode()
        assertEquals(false, initial.peutConfirmer)
        assertEquals(null, initial.approuver())

        val surligne = initial.sélectionner(ModeCompte.Parent)
        assertEquals(ModeCompte.Parent, surligne.choix)
        assertEquals(true, surligne.peutConfirmer)
        assertEquals(false, surligne.approbationDemandée)
        assertEquals("approuver sans demande ne renvoie rien", null, surligne.approuver())
    }

    @Test fun `Se connecter ouvre la demande puis Accepter renvoie le mode choisi`() {
        val demande = ÉtatChoixMode().sélectionner(ModeCompte.Élève).demanderApprobation()
        assertEquals(true, demande.approbationDemandée)
        assertEquals(ModeCompte.Élève, demande.approuver())

        // Changer de côté avant d'approuver, c'est le dernier surligné qui compte.
        val change = demande.sélectionner(ModeCompte.Parent)
        assertEquals(ModeCompte.Parent, change.approuver())
    }

    @Test fun `Refuser referme la demande sans rien enregistrer et garde le surlignage`() {
        val demande = ÉtatChoixMode().sélectionner(ModeCompte.Parent).demanderApprobation()
        val refuse = demande.refuser()
        assertEquals(false, refuse.approbationDemandée)
        assertEquals(ModeCompte.Parent, refuse.choix)
        assertEquals(null, refuse.approuver())
    }

    @Test fun `Se connecter sans avoir choisi un cote n'ouvre aucune demande`() {
        val rien = ÉtatChoixMode().demanderApprobation()
        assertEquals(false, rien.approbationDemandée)
        assertEquals(null, rien.approuver())
    }

    @Test fun `le mode eleve garde sept onglets dont Documents avec Parametres accessible et le parent ses six onglets`() {
        val eleve = ongletsPour(ModeCompte.Élève)
        assertEquals(
            listOf("registre", "devoirs", "documents", "examens", "notes", "actualites", "evenements"),
            eleve.map { it.route },
        )
        assertEquals(7, eleve.size)
        assertEquals("Documents", eleve.first { it.route == "documents" }.label)
        // Paramètres reste une route de détail hors barre dans les deux modes.
        assertEquals(6, ongletsPour(ModeCompte.Parent).size)
        assertEquals(Onglets, ongletsPour(ModeCompte.Parent))
        assertEquals(7, OngletsÉlève.size)
    }

    @Test fun `le raccourci proposer un devoir manquant est masque aux parents et garde pour les eleves`() {
        assertEquals(false, proposerDevoirManquantVisible(ModeCompte.Parent))
        assertEquals(true, proposerDevoirManquantVisible(ModeCompte.Élève))
    }

    @Test fun `une session enregistree avec mode eleve ouvre la racine Registre sans exception`() {
        val écran = runCatching {
            écranRacinePour(onboardingVu = true, modeChoisi = ModeCompte.Élève, authentifié = true)
        }.getOrThrow()
        assertEquals(ÉcranRacine.Registre, écran)
        // Relire un mode inconnu stocké (préférence corrompue) ne lève pas et retombe sur Parent.
        assertEquals(ModeCompte.Parent, ModeCompte.depuis("valeur_invalide"))
    }
}
