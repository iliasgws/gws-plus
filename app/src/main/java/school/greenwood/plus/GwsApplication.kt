package school.greenwood.plus

import android.app.Application
import android.content.Context
import coil3.SingletonImageLoader
import kotlinx.coroutines.flow.first
import school.greenwood.plus.data.ai.ClassifieurIA
import school.greenwood.plus.data.ai.OpenAiCompatibleLlm
import school.greenwood.plus.data.ai.ProxyJev
import school.greenwood.plus.data.api.BotiClient
import school.greenwood.plus.data.api.BotiHttp
import school.greenwood.plus.data.api.CommunApi
import school.greenwood.plus.data.cache.CacheDisque
import school.greenwood.plus.data.cache.CachesSession
import school.greenwood.plus.data.cache.PurgeMedias
import school.greenwood.plus.data.cache.SnapshotsRegistre
import school.greenwood.plus.data.cache.fabriquerChargeur
import school.greenwood.plus.data.local.StudentDb
import school.greenwood.plus.data.local.StudentRepository
import school.greenwood.plus.data.repo.AuthRepository
import school.greenwood.plus.data.repo.BoutiqueRepository
import school.greenwood.plus.data.repo.ChauffageTout
import school.greenwood.plus.data.repo.ChatGPTRepository
import school.greenwood.plus.data.repo.CommunauteRepository
import school.greenwood.plus.data.repo.CoursRepository
import school.greenwood.plus.data.repo.DevoirsRepository
import school.greenwood.plus.data.repo.DemandesRepository
import school.greenwood.plus.data.repo.DisciplineRepository
import school.greenwood.plus.data.repo.DocumentsRepository
import school.greenwood.plus.data.repo.MessagesRepository
import school.greenwood.plus.data.repo.NouveautesRepository
import school.greenwood.plus.data.repo.RegistreRepository
import school.greenwood.plus.data.repo.UpdatesRepository
import school.greenwood.plus.data.session.SessionStore
import school.greenwood.plus.data.session.VeilleSession
import school.greenwood.plus.ui.components.CapaciteVerre
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow

/*
 * Conteneur manuel — un module :app, pas de framework DI (docs/product/DESIGN.md §5).
 */
class AppContainer(context: Context) {
    val session = SessionStore(context)

    // Les dépendances réseau, disque et dépôts sont construites à la demande
    // (issue #232) : l'écran de connexion n'ouvre ni OkHttp, ni Keystore, ni
    // base locale, et la variante élève ne construit jamais le chauffage.
    // `lazy` est synchronisé : la première utilisation hors fil principal
    // (IO des dépôts) reste sûre.
    private val api by lazy { BotiHttp.api() }
    private val client by lazy { BotiClient(api, session) }

    // Caches de dernière donnée connue, isolés par session (issue #21) :
    // mémoire + dernière réponse JSON scellée sur disque (hors-ligne).
    val caches by lazy { CachesSession(session, CacheDisque(context)) }

    // Signal « un quiz est en cours de jeu » (issue #17) : piloté par le
    // QuizViewModel, observé par la coquille — sortie d'un quiz en jeu
    // (onglet, retour) doit être confirmée, le score d'un quiz abandonné
    // n'est pas enregistré.
    val quizEnJeu = MutableStateFlow(false)

    // Signal « un devoir vient d'être modifié » (issue #68) : émis par le
    // détail après une soumission, collecté par DevoirsViewModel pour
    // rafraîchir la liste — le marquage « fait » se voit au retour.
    val devoirsModifiés = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val devoirsCommunautairesModifiés = MutableSharedFlow<school.greenwood.plus.model.DevoirSuggéré>(extraBufferCapacity = 1)
    val examensCommunautairesModifiés = MutableSharedFlow<Unit>(extraBufferCapacity = 1)

    // Veille de l'app : au retour au premier plan après une absence plus
    // longue que la durée réglée dans les Paramètres, chaque écran chargé
    // rafraîchit en silence — le contenu connu reste affiché, jamais de
    // remise à zéro.
    val veille = VeilleSession()

    // Instantané disque du registre (issue #145) : dernier écran affiché,
    // chiffré, hors sauvegardes, purgé comme les caches de session.
    internal val snapshots by lazy { SnapshotsRegistre(context) }

    val auth by lazy {
        AuthRepository(client, session, caches, { PurgeMedias(context).purger() }) {
            snapshots.vider()
        }
    }
    val registre by lazy { RegistreRepository(client, session, caches) }
    val cours by lazy { CoursRepository(client, caches) }
    val devoirs by lazy { DevoirsRepository(client, caches, session) }
    val nouveautes by lazy { NouveautesRepository(client, session, caches) }
    val messages by lazy { MessagesRepository(client, session, caches) }
    val demandes by lazy { DemandesRepository(client, caches) }
    val discipline by lazy { DisciplineRepository(client, caches) }
    val documents by lazy { DocumentsRepository(client, session, caches) }
    val boutique by lazy { BoutiqueRepository(client, session, caches) }

    // Chauffage des caches (prefetch) : à l'ouverture et à chaque
    // actualisation, toutes les sections se rafraîchissent en arrière-plan
    // — réglage des Paramètres, activé par défaut.
    // Serveur communautaire (issue #88) — URL réglée dans les Paramètres,
    // relue à chaque appel ; le jeton du compte vit dans la session.
    val communaute by lazy {
        CommunauteRepository(
            CommunApi(base = { session.urlCommunautaire.first() }),
            session,
            caches,
        )
    }

    // Espace élève : classifieur Jev (via le proxy du serveur communautaire,
    // clé côté serveur) → LLM de repli (réglages IA) → heuristique locale ;
    // toutes les données passent par la base SQLite locale.
    private val classifieurIA by lazy {
        ClassifieurIA(
            jev = ProxyJev(base = { session.urlCommunautaire.first() }),
            llm = OpenAiCompatibleLlm(réglages = { session.réglagesIA.first() }),
        )
    }

    val etudiant by lazy {
        StudentRepository(
            db = StudentDb(context),
            session = session,
            boti = client,
            devoirs = devoirs,
            nouveautes = nouveautes,
            communaute = communaute,
            classifieur = classifieurIA,
            caches = caches,
        )
    }

    val chauffage by lazy {
        ChauffageTout(
            context, session, cours, devoirs, documents, demandes, messages, nouveautes,
            boutique = boutique, communaute = communaute, discipline = discipline,
        )
    }

    // Partage vers ChatGPT (issue #150) : prompt bâti à la volée (élément
    // complet + index complets) et pièces jointes téléchargées pour partir
    // en flux Android.
    val chatgpt by lazy { ChatGPTRepository(context.applicationContext, devoirs, nouveautes) }

    // Mises à jour de l'app — GitHub Releases, sans serveur (issue #46).
    val misesÀJour by lazy { UpdatesRepository(context, session) }
}

class GwsApplication : Application() {
    lateinit var container: AppContainer
        private set

    override fun onCreate() {
        super.onCreate()
        // Chargeur d'images aux clés de cache stables hors URL signée (issue #108).
        SingletonImageLoader.setSafe { context -> fabriquerChargeur(context) }
        // Capacité de rendu du verre, lue une seule fois (téléphones modestes).
        CapaciteVerre.initialiser(this)
        // La démonstration « élève » ne construit pas le conteneur : aucun
        // client HTTP, aucun cache de session, aucune préférence n'est ouvert.
        if (!BuildConfig.DEMO_ELEVE) {
            container = AppContainer(this)
        }
    }
}
