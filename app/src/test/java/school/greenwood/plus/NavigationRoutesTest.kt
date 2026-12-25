package school.greenwood.plus

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.session.ModeCompte
import school.greenwood.plus.ui.estRouteOngletInterdite
import school.greenwood.plus.ui.ongletActifDe
import school.greenwood.plus.ui.routesOngletsPour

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
}
