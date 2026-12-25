package school.greenwood.plus.data.repo

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Exécute une lecture/normalisation de dépôt hors du thread principal : le
 * décodage JSON, les normaliseurs et les parcours de listes ne bloquent plus
 * les transitions ni le défilement. Les accès réseau restent suspendus et les
 * accès disque passent par leur propre `Dispatchers.IO`.
 */
internal suspend fun <T> horsThreadPrincipal(bloc: suspend () -> T): T =
    withContext(Dispatchers.Default) { bloc() }
