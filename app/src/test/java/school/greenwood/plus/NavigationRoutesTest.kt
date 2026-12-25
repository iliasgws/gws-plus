package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.session.ModeCompte
import school.greenwood.plus.ui.TransitionOnglet
import school.greenwood.plus.ui.estRouteOngletInterdite
import school.greenwood.plus.ui.ongletActifDe
import school.greenwood.plus.ui.routesOngletsPour
import school.greenwood.plus.ui.sensChangementOnglet

class NavigationRoutesTest {

    @Test fun `en mode parent actualites est un ecran de detail sans redirection`() {
        assertFalse("actualites" in routesOngletsPour(ModeCompte.Parent))
        assertFalse(estRouteOngletInterdite("actualites", ModeCompte.Parent))
        assertEquals("plus", ongletActifDe(listOf("registre", "plus", "actualites"), ModeCompte.Parent))
        assertEquals("registre", ongletActifDe(listOf("registre", "actualites"), ModeCompte.Parent))
    }

    @Test fun `en mode eleve actualites reste un onglet racine`() {
        assertTrue("actualites" in routesOngletsPour(ModeCompte.Élève))
        assertFalse(estRouteOngletInterdite("actualites", ModeCompte.Élève))
        assertEquals("actualites", ongletActifDe(listOf("registre", "actualites"), ModeCompte.Élève))
        assertEquals(
            "actualites",
            ongletActifDe(listOf("registre", "actualites", "post/9"), ModeCompte.Élève),
        )
    }

    @Test fun `le garde de changement de mode ferme les racines interdites`() {
        assertTrue(estRouteOngletInterdite("messages", ModeCompte.Élève))
        assertTrue(estRouteOngletInterdite("plus", ModeCompte.Élève))
        assertTrue(estRouteOngletInterdite("cours", ModeCompte.Élève))
        assertTrue(estRouteOngletInterdite("examens", ModeCompte.Parent))
        assertTrue(estRouteOngletInterdite("notes", ModeCompte.Parent))
        assertTrue(estRouteOngletInterdite("evenements", ModeCompte.Parent))

        assertFalse(estRouteOngletInterdite("registre", ModeCompte.Parent))
        assertFalse(estRouteOngletInterdite("plus", ModeCompte.Parent))
        assertFalse(estRouteOngletInterdite("devoirs", ModeCompte.Parent))
        assertFalse(estRouteOngletInterdite("registre", ModeCompte.Élève))
        assertFalse(estRouteOngletInterdite("examens", ModeCompte.Élève))
        assertFalse(estRouteOngletInterdite("post/42", ModeCompte.Parent))
        assertFalse(estRouteOngletInterdite("boutique", ModeCompte.Parent))
        assertFalse(estRouteOngletInterdite(null, ModeCompte.Parent))
        assertFalse(estRouteOngletInterdite(null, ModeCompte.Élève))
    }

    @Test fun `l'onglet actif suit le dernier ecran racine du mode courant`() {
        assertEquals(
            "plus",
            ongletActifDe(listOf("registre", "plus", "boutique"), ModeCompte.Parent),
        )
        assertEquals(
            "plus",
            ongletActifDe(listOf("registre", "plus", "actualites", "post/9"), ModeCompte.Parent),
        )
        assertEquals(
            "messages",
            ongletActifDe(listOf("registre", "messages", "conversation/3"), ModeCompte.Parent),
        )
        assertEquals(
            "actualites",
            ongletActifDe(listOf("registre", "actualites", "post/9"), ModeCompte.Élève),
        )
        assertEquals(null, ongletActifDe(listOf("actualites"), ModeCompte.Parent))
        assertEquals(null, ongletActifDe(emptyList(), ModeCompte.Parent))
    }

    @Test fun `le sens du glissement suit l'ordre des onglets parent`() {
        assertEquals(1, sensChangementOnglet(ModeCompte.Parent, "registre", "cours"))
        assertEquals(1, sensChangementOnglet(ModeCompte.Parent, "cours", "plus"))
        assertEquals(-1, sensChangementOnglet(ModeCompte.Parent, "plus", "cours"))
        assertEquals(-1, sensChangementOnglet(ModeCompte.Parent, "devoirs", "registre"))
        assertEquals(0, sensChangementOnglet(ModeCompte.Parent, "cours", "cours"))
        assertEquals(0, sensChangementOnglet(ModeCompte.Parent, "conversation/4", "devoirs"))
        assertEquals(0, sensChangementOnglet(ModeCompte.Parent, "cours", "examens"))
    }

    @Test fun `le sens du glissement suit l'ordre des onglets eleve`() {
        assertEquals(1, sensChangementOnglet(ModeCompte.Élève, "registre", "evenements"))
        assertEquals(1, sensChangementOnglet(ModeCompte.Élève, "devoirs", "documents"))
        assertEquals(-1, sensChangementOnglet(ModeCompte.Élève, "evenements", "devoirs"))
        assertEquals(0, sensChangementOnglet(ModeCompte.Élève, "notes", "plus"))
    }

    @Test fun `la direction retenue couvre aussi une sortie de sous-page`() {
        val transition = TransitionOnglet()
        transition.préparer(depart = "messages", arrivee = "devoirs", mode = ModeCompte.Parent)
        assertTrue(transition.actif)
        assertEquals(-1, transition.directionPour(ModeCompte.Parent, "conversation/{conversationId}", "devoirs"))
        assertEquals(1, transition.directionPour(ModeCompte.Parent, "cours", "devoirs"))
        assertEquals(0, transition.directionPour(ModeCompte.Parent, "conversation/{conversationId}", "cours"))

        transition.terminer()
        assertFalse(transition.actif)
        assertEquals(0, transition.directionPour(ModeCompte.Parent, "conversation/{conversationId}", "devoirs"))
    }

    @Test fun `un changement vers le meme onglet ne glisse pas`() {
        val transition = TransitionOnglet()
        transition.préparer(depart = "devoirs", arrivee = "devoirs", mode = ModeCompte.Parent)
        assertFalse(transition.actif)
        assertEquals(0, transition.directionPour(ModeCompte.Parent, "devoirs", "devoirs"))
    }
}
