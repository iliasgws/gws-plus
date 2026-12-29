package school.greenwood.plus.data.repo

import kotlinx.serialization.json.JsonArray
import school.greenwood.plus.data.api.BotiClient
import school.greenwood.plus.data.cache.CachesSession
import school.greenwood.plus.model.Discipline

/*
 * Rubrique Discipline du compte parent (issue #195) : GET `discipline?page=1`
 * renvoie un tableau JSON nu (forme vérifiée le 20/12/2026,
 * docs/api/ENDPOINT-MAP.md). Lecture seule — le détail `details.dis[]` /
 * `details.comp[]` n'a pas de forme vérifiée et n'est pas affiché champ par
 * champ. Dernière liste connue gardée en mémoire et sur disque, estampillée
 * session comme les autres sections (issue #145).
 */
class DisciplineRepository(
    private val client: BotiClient,
    private val caches: CachesSession,
) {
    suspend fun liste(): List<Discipline> = horsThreadPrincipal {
        val rep = client.getTableau("discipline", mapOf("page" to "1"))
        val résultat = Normalizers.disciplines(rep)
        caches.clé()?.let { clé -> caches.disciplines.écrire(clé, résultat) }
        caches.écrireDisque("discipline", rep)
        résultat
    }

    /** Dernière liste connue, estampillée session — null si rien en cache ou
     *  si la session a changé depuis l'écriture. */
    suspend fun listeEnCache(): List<Discipline>? = horsThreadPrincipal {
        val clé = caches.clé() ?: return@horsThreadPrincipal null
        caches.disciplines.lire(clé)?.let { return@horsThreadPrincipal it }
        // Redémarrage hors connexion : le tableau scellé repeuple la mémoire.
        val brut = caches.lireDisque("discipline") as? JsonArray ?: return@horsThreadPrincipal null
        val liste = Normalizers.disciplines(brut)
        caches.disciplines.écrire(clé, liste)
        liste
    }
}
