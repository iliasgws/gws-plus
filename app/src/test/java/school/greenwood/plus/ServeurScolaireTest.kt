package school.greenwood.plus

import kotlinx.coroutines.runBlocking
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import school.greenwood.plus.data.api.GestionnaireServeurScolaire
import school.greenwood.plus.data.api.RésultatChangementServeur
import school.greenwood.plus.data.api.ServeurScolaire
import school.greenwood.plus.util.IdentiteMedias
import school.greenwood.plus.util.imagesHTML
import school.greenwood.plus.util.résoudreURL

/*
 * Sélection et validation de l'adresse du serveur scolaire, résolution des
 * médias relatifs sur la base configurée, identité stable des médias signés
 * quel que soit l'hôte, et purge cohérente lors d'un changement de serveur.
 */
class ServeurScolaireTest {

    @After
    fun après() {
        ServeurScolaire.réinitialiserPourTests()
    }

    @Test
    fun `adresse par défaut Boti et normalisation avec slash final`() {
        assertEquals(
            "https://boti.education/p/greenwood/botiapi/",
            ServeurScolaire.baseParDéfaut,
        )
        assertEquals(
            "https://school.example/p/ecole/botiapi/",
            ServeurScolaire.normaliser("https://school.example/p/ecole/botiapi", allowInsecure = false),
        )
        assertEquals(
            "https://school.example/",
            ServeurScolaire.normaliser("  https://school.example  ", allowInsecure = false),
        )
    }

    @Test
    fun `validation refuse les schémas, identifiants, requêtes et fragments invalides`() {
        assertNull(ServeurScolaire.normaliser("", allowInsecure = false))
        assertNull(ServeurScolaire.normaliser("ftp://school.example/botiapi/", allowInsecure = false))
        assertNull(ServeurScolaire.normaliser("https://user:pass@school.example/botiapi/", allowInsecure = false))
        assertNull(ServeurScolaire.normaliser("https://school.example/botiapi/?x=1", allowInsecure = false))
        assertNull(ServeurScolaire.normaliser("https://school.example/botiapi/#frag", allowInsecure = false))
        assertNull(ServeurScolaire.normaliser("https:///botiapi/", allowInsecure = false))
        assertNull(ServeurScolaire.normaliser("https://school.example/a b/", allowInsecure = false))
    }

    @Test
    fun `HTTP clair seulement avec opt-in explicite et hôte privé ou local`() {
        assertNull(ServeurScolaire.normaliser("http://192.168.1.50:8080/botiapi/", allowInsecure = false))
        assertNull(ServeurScolaire.normaliser("http://school.example/botiapi/", allowInsecure = true))
        assertEquals(
            "http://192.168.1.50:8080/botiapi/",
            ServeurScolaire.normaliser("http://192.168.1.50:8080/botiapi", allowInsecure = true),
        )
        assertEquals(
            "http://localhost:3000/botiapi/",
            ServeurScolaire.normaliser("http://localhost:3000/botiapi/", allowInsecure = true),
        )
        assertEquals(
            "http://10.0.2.2:8080/botiapi/",
            ServeurScolaire.normaliser("http://10.0.2.2:8080/botiapi/", allowInsecure = true),
        )
        assertTrue(ServeurScolaire.hoteLocalOuPrive("fd00::10"))
        assertFalse(ServeurScolaire.hoteLocalOuPrive("8.8.8.8"))
    }

    @Test
    fun `surcharge mémoire appliquée et réinscriptible`() {
        ServeurScolaire.définirSurcharge("https://school.example/botiapi/")
        assertEquals("https://school.example/botiapi/", ServeurScolaire.baseActuelle)
        ServeurScolaire.définirSurcharge(null)
        assertEquals(ServeurScolaire.baseParDéfaut, ServeurScolaire.baseActuelle)
    }

    @Test
    fun `URL relatives résolues contre la base configurée`() {
        val base = "https://school.example/p/ecole/botiapi/"
        assertEquals("https://school.example/asset.jpg", résoudreURL("/asset.jpg", base))
        assertEquals(
            "https://school.example/p/ecole/botiapi/images/photo.jpg",
            résoudreURL("images/photo.jpg", base),
        )
        val signée = "https://school.example/view/jeton.1700000000/320/photo.jpg"
        assertEquals(signée, résoudreURL(signée, base))
        val html = """<img src="/asset.jpg"><img src="images/photo.jpg">"""
        assertEquals(
            listOf(
                "https://school.example/asset.jpg",
                "https://school.example/p/ecole/botiapi/images/photo.jpg",
            ),
            imagesHTML(html, base),
        )
    }

    @Test
    fun `identité stable des médias signés sur l'hôte configuré avec préfixe`() {
        val première = "https://school.example/p/ecole/view/ZC9RQRZSo+f0VpWF/7Ld.1788283943/original/devoir.pdf"
        val seconde = "https://school.example/p/ecole/view/AutreJeton+ailleurs=.1788284001/original/devoir.pdf"
        assertEquals(
            "https://school.example/p/ecole/view/original/devoir.pdf",
            IdentiteMedias.clé(première),
        )
        assertEquals(IdentiteMedias.clé(première), IdentiteMedias.clé(seconde))
        assertFalse(IdentiteMedias.clé(première).contains("1788283943"))
    }

    private class Journal {
        val appels = mutableListOf<String>()
    }

    @Test
    fun `changement de serveur purge session, données, médias, instantanés et requêtes`() = runBlocking {
        val journal = Journal()
        var baseAppliquée: String? = "https://boti.education/p/greenwood/botiapi/"
        var persistée: String? = "non-vide"
        val gestionnaire = GestionnaireServeurScolaire(
            baseParDéfaut = "https://boti.education/p/greenwood/botiapi/",
            baseActuelle = { baseAppliquée!! },
            allowInsecure = { false },
            persister = { persistée = it; journal.appels += "persister" },
            appliquerBase = { baseAppliquée = it ?: "https://boti.education/p/greenwood/botiapi/"; journal.appels += "appliquer" },
            viderRequêtes = { journal.appels += "requetes" },
            annulerChauffage = { journal.appels += "chauffage" },
            effacerSession = { journal.appels += "session" },
            viderDonnées = { journal.appels += "donnees" },
            purgerMédias = { journal.appels += "medias" },
            purgerSnapshots = { journal.appels += "instantanes" },
        )

        val résultat = gestionnaire.changer("https://school.example/botiapi/")

        assertEquals(
            RésultatChangementServeur.Modifié("https://school.example/botiapi/"),
            résultat,
        )
        assertEquals("https://school.example/botiapi/", baseAppliquée)
        assertEquals("https://school.example/botiapi/", persistée)
        assertEquals(
            listOf("chauffage", "requetes", "session", "donnees", "medias", "instantanes", "appliquer", "persister"),
            journal.appels,
        )
    }

    @Test
    fun `changement invalide ou identique ne purge rien`() = runBlocking {
        val journal = Journal()
        val gestionnaire = GestionnaireServeurScolaire(
            baseParDéfaut = "https://boti.education/p/greenwood/botiapi/",
            baseActuelle = { "https://school.example/botiapi/" },
            allowInsecure = { false },
            persister = { journal.appels += "persister" },
            appliquerBase = { journal.appels += "appliquer" },
            viderRequêtes = { journal.appels += "requetes" },
            effacerSession = { journal.appels += "session" },
            viderDonnées = { journal.appels += "donnees" },
            purgerMédias = { journal.appels += "medias" },
            purgerSnapshots = { journal.appels += "instantanes" },
        )

        assertEquals(RésultatChangementServeur.Invalide, gestionnaire.changer("http://school.example/botiapi/"))
        assertEquals(RésultatChangementServeur.Invalide, gestionnaire.changer("pas une url"))
        assertEquals(
            RésultatChangementServeur.Identique("https://school.example/botiapi/"),
            gestionnaire.changer("https://school.example/botiapi"),
        )
        assertTrue(journal.appels.isEmpty())
    }

    @Test
    fun `revenir au serveur par défaut retire la surcharge persistée`() = runBlocking {
        var baseAppliquée: String? = "https://school.example/botiapi/"
        var persistée: String? = "https://school.example/botiapi/"
        val gestionnaire = GestionnaireServeurScolaire(
            baseParDéfaut = "https://boti.education/p/greenwood/botiapi/",
            baseActuelle = { baseAppliquée!! },
            allowInsecure = { false },
            persister = { persistée = it },
            appliquerBase = { baseAppliquée = it ?: "https://boti.education/p/greenwood/botiapi/" },
            viderRequêtes = {},
            effacerSession = {},
            viderDonnées = {},
            purgerMédias = {},
            purgerSnapshots = {},
        )

        val résultat = gestionnaire.changer("https://boti.education/p/greenwood/botiapi/")

        assertEquals(RésultatChangementServeur.Modifié("https://boti.education/p/greenwood/botiapi/"), résultat)
        assertNull(persistée)
        assertEquals("https://boti.education/p/greenwood/botiapi/", baseAppliquée)
    }
}
