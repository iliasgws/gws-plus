package school.greenwood.plus.data.local

import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.firstOrNull
import kotlinx.coroutines.withContext
import school.greenwood.plus.data.ai.AiClassifier
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.data.ai.DemandeDevoir
import school.greenwood.plus.data.ai.DemandeÉvénement
import school.greenwood.plus.data.ai.DécisionDevoir
import school.greenwood.plus.data.ai.DécisionÉvénement
import school.greenwood.plus.data.ai.OrigineClassification
import school.greenwood.plus.data.ai.TypeDevoir
import school.greenwood.plus.data.cache.CachesSession
import school.greenwood.plus.data.cache.DevoirÀClasser
import school.greenwood.plus.data.cache.ÉvénementÀClasser
import school.greenwood.plus.data.api.BotiClient
import school.greenwood.plus.data.repo.CommunauteRepository
import school.greenwood.plus.data.repo.DevoirsRepository
import school.greenwood.plus.data.repo.NouveautesRepository
import school.greenwood.plus.data.session.SessionStore
import school.greenwood.plus.logic.cléTravail
import school.greenwood.plus.logic.examenDepuisAnnonceÉcole
import school.greenwood.plus.logic.examenDepuisÉvénementCommunautaire
import school.greenwood.plus.logic.fusionnerTravaux
import school.greenwood.plus.logic.parserExamens
import school.greenwood.plus.logic.parserNotes
import school.greenwood.plus.model.ActualitéÉtudiante
import school.greenwood.plus.model.Devoir
import school.greenwood.plus.model.DevoirSuggéré
import school.greenwood.plus.model.ExamenScolaire
import school.greenwood.plus.model.NoteÉtudiante
import school.greenwood.plus.model.NoteScolaire
import school.greenwood.plus.model.Post
import school.greenwood.plus.model.SourceDonnée
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
import school.greenwood.plus.model.ÉvénementCommunautaire
import school.greenwood.plus.model.ÉvénementÉtudiant
import java.time.LocalDate

/**
 * Dépôt unique de l'espace élève : rafraîchit les données école (Boti) et
 * communauté (gws-community-server), fait passer les classifications par
 * [AiClassifier], fusionne/dédoublonne puis écrit dans la base SQLite locale
 * ([StudentDb]). Les six onglets de données élève ne lisent QUE cette base ;
 * l'onglet Documents reprend la vue parent.
 */
class StudentRepository(
    private val db: StudentDb,
    private val session: SessionStore,
    private val boti: BotiClient,
    private val devoirs: DevoirsRepository,
    private val nouveautes: NouveautesRepository,
    private val communaute: CommunauteRepository,
    private val classifieur: AiClassifier,
    private val caches: CachesSession,
) {

    private data class SourcesÉlève(
        val devoirsOfficiels: List<Devoir>,
        val suggestions: List<DevoirSuggéré>,
        val posts: List<Post>,
        val événementsComm: List<ÉvénementCommunautaire>,
        val notesBrutes: List<NoteScolaire>,
        val examensBruts: List<ExamenScolaire>,
    )

    private suspend fun eleveIdCourant(): String =
        session.state.firstOrNull()?.eleveId?.takeIf { it.isNotBlank() } ?: "eleve"

    /** Clé de session école complète (compte + enfant + sélection courante). */
    private suspend fun cléSessionCache(): String? {
        val état = session.state.firstOrNull() ?: return null
        if (état.userId.isBlank()) return null
        val index = session.eleveIndex.first()
        return "${état.userId}/${état.eleveId}/$index"
    }

    /** Tolère une source en panne sans jamais avaler une annulation. */
    private suspend fun <T> tolérer(bloc: suspend () -> T): T? =
        try {
            bloc()
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            null
        }

    /** Tire école + communauté, classe, fusionne et remplace la base de l'élève. */
    suspend fun rafraichir(): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            val eleveId = eleveIdCourant()

            val sources = coroutineScope {
                val devoirsOfficiels = async { tolérer { devoirs.liste() }.orEmpty() }
                val suggestions = async { tolérer { communaute.devoirs(limite = 200).éléments }.orEmpty() }
                val posts = async { tolérer { nouveautes.liste(départ = 0, limite = 30) }.orEmpty() }
                val événementsComm = async { tolérer { communaute.événements(limite = 100) }.orEmpty() }
                // Côté parent, les notes sont servies par `examens_dynamic` (blocs
                // `list_examens` avec objet `note`) ; `note_matieres` est l'endpoint
                // enseignant et ne renvoie rien avec une session parent.
                val notesBrutes = async {
                    tolérer { boti.get("examens_dynamic") }?.let { parserNotes(it.toString()) }.orEmpty()
                }
                val examensBruts = async {
                    tolérer { boti.get("examens_v2") }?.let { parserExamens(it.toString()) }.orEmpty()
                }
                SourcesÉlève(
                    devoirsOfficiels = devoirsOfficiels.await(),
                    suggestions = suggestions.await(),
                    posts = posts.await(),
                    événementsComm = événementsComm.await(),
                    notesBrutes = notesBrutes.await(),
                    examensBruts = examensBruts.await(),
                )
            }
            val (devoirsOfficiels, suggestions, posts, événementsComm, notesBrutes, examensBruts) = sources

            // Cache de décisions IA (issue #232) : estampillé session, relu
            // depuis la mémoire puis le disque chiffré, jamais partagé entre
            // comptes ou enfants.
            val cléCache = cléSessionCache()
            val cacheIA = caches.classementsIA
            val déjàEnMémoire = cacheIA.préparer(cléCache)
            if (cléCache != null && !déjàEnMémoire) {
                cacheIA.importer(cléCache, tolérer { caches.lireDisque(NOM_CACHE_CLASSEMENTS) })
            }
            val versionCacheAvant = cacheIA.version

            // Classification IA : 100 % côté serveur communautaire
            // (`POST /ia/classer`, lots bornés et parallèles). Seuls les
            // contenus absents du cache local par empreinte sont envoyés ;
            // sans serveur, aucune décision inventée localement : type neutre
            // « Devoir » et origine « Indisponible ».
            suspend fun classerDevoirsServeur(lot: List<DevoirÀClasser>): List<DécisionDevoir> {
                if (lot.isEmpty()) return emptyList()
                val demandes = lot.mapIndexed { i, d ->
                    DemandeDevoir("c:$i", d.titre, d.description, d.matière)
                }
                val résultat = tolérer { classifieur.classifier(demandes, emptyList()) }
                return lot.indices.map { i ->
                    résultat?.devoirs?.get("c:$i")
                        ?: DécisionDevoir(TypeDevoir.Devoir, 0.0, OrigineClassification.Indisponible)
                }
            }
            suspend fun classerÉvénementsServeur(lot: List<ÉvénementÀClasser>): List<DécisionÉvénement> {
                if (lot.isEmpty()) return emptyList()
                val demandes = lot.mapIndexed { i, e ->
                    DemandeÉvénement("c:$i", e.titre, e.description, e.dateBrute)
                }
                val résultat = tolérer { classifieur.classifier(emptyList(), demandes) }
                return lot.indices.map { i ->
                    résultat?.événements?.get("c:$i")
                        ?: DécisionÉvénement(CatégorieÉvénement.Autre, 0.0, null, OrigineClassification.Indisponible)
                }
            }

            val décisionsOfficielles = cacheIA.classerDevoirsEnLot(
                cléCache,
                devoirsOfficiels.map { DevoirÀClasser(it.title, it.description, it.matiere) },
            ) { lot -> classerDevoirsServeur(lot) }
                .let { décisions ->
                    devoirsOfficiels.mapIndexed { index, d -> d.id to décisions[index] }.toMap()
                }
            val décisionsSuggestions = cacheIA.classerDevoirsEnLot(
                cléCache,
                suggestions.map { DevoirÀClasser(it.contenu.take(120), it.contenu, it.matière) },
            ) { lot -> classerDevoirsServeur(lot) }
                .let { décisions ->
                    suggestions.mapIndexed { index, s -> s.id to décisions[index] }.toMap()
                }
            val décisionsPosts = cacheIA.classerÉvénementsEnLot(
                cléCache,
                posts.map { ÉvénementÀClasser(it.title, it.intro ?: it.description, null) },
            ) { lot -> classerÉvénementsServeur(lot) }

            if (cléCache != null && cacheIA.version != versionCacheAvant) {
                cacheIA.exporter(cléCache)?.let { caches.écrireDisque(NOM_CACHE_CLASSEMENTS, it) }
            }

            val travauxÉcole = fusionnerTravaux(
                eleveId = eleveId,
                officiels = devoirsOfficiels,
                suggestions = suggestions,
                typeOfficiel = { d -> décisionsOfficielles[d.id]?.let(::typeTravail) ?: TypeTravail.Devoir },
                typeSuggestion = { s -> décisionsSuggestions[s.id]?.let(::typeTravail) ?: TypeTravail.Devoir },
                confianceOfficiel = { d ->
                    val dé = décisionsOfficielles[d.id]
                    (dé?.confiance ?: 0.0) to (dé?.origine?.name ?: "Indisponible")
                },
                confianceSuggestion = { s ->
                    val dé = décisionsSuggestions[s.id]
                    (dé?.confiance ?: 0.0) to (dé?.origine?.name ?: "Indisponible")
                },
            )

            // Examens servis directement par l'école : même table que les devoirs classés Examens.
            val examensÉcole = examensBruts.map { e ->
                TravailÉtudiant(
                    eleveId = eleveId,
                    source = SourceDonnée.Ecole,
                    sourceId = e.id,
                    matière = e.matière.ifBlank { "Divers" },
                    titre = e.titre,
                    description = e.description,
                    date = e.date,
                    type = TypeTravail.Examen,
                    confiance = 1.0,
                    origine = "Ecole",
                )
            }

            // Annonces d'examens : actualités classées « Examens » par le
            // serveur (Jev/heuristique) et événements communautaires de même
            // catégorie. Une actualité sans décision serveur n'est pas classée.
            val postsClassés = posts.mapIndexedNotNull { index, post ->
                décisionsPosts[index]
                    .takeIf { it.origine != OrigineClassification.Indisponible }
                    ?.let { dé -> post to dé }
            }
            val examensAnnoncésÉcole = postsClassés.mapNotNull { (post, dé) ->
                examenDepuisAnnonceÉcole(
                    eleveId = eleveId,
                    sourceId = "actu-${post.id}",
                    titre = post.title,
                    description = (post.intro ?: post.description)?.let(::résuméTexte),
                    date = dé.date ?: post.date?.toLocalDate(),
                    décision = dé,
                )
            }
            val examensCommunauté = événementsComm.mapNotNull { e ->
                examenDepuisÉvénementCommunautaire(eleveId, e)
            }
            val travaux = (travauxÉcole + examensÉcole + examensAnnoncésÉcole + examensCommunauté)
                .distinctBy(::cléTravail)

            val notes = notesBrutes.map { n ->
                NoteÉtudiante(
                    eleveId = eleveId,
                    source = SourceDonnée.Ecole,
                    sourceId = n.id,
                    matière = n.matière,
                    titre = n.titre,
                    valeur = n.valeur,
                    barème = n.barème,
                    coefficient = n.coefficient,
                    date = n.date,
                    appréciation = n.appréciation,
                )
            }

            val actualités = posts.map { post ->
                ActualitéÉtudiante(
                    eleveId = eleveId,
                    source = SourceDonnée.Ecole,
                    sourceId = post.id,
                    titre = post.title,
                    résumé = (post.intro ?: post.description)?.let(::résuméTexte),
                    date = post.date?.toLocalDate(),
                    catégorie = post.categorie,
                )
            }

            // Événements : communauté (déjà classés côté serveur/date) + annonces
            // de l'école que le classifieur juge événementielles.
            val événementsCommunauté = événementsComm.map { e ->
                ÉvénementÉtudiant(
                    eleveId = eleveId,
                    source = SourceDonnée.Communaute,
                    sourceId = e.id.toString(),
                    titre = e.titre,
                    description = e.description,
                    date = e.date,
                    catégorie = catégorieDepuisLibellé(e.catégorie),
                    confiance = 1.0,
                    origine = "Communaute",
                )
            }
            val événementsÉcole = postsClassés.mapNotNull { (post, dé) ->
                val date = dé.date ?: post.date?.toLocalDate()
                if (dé.catégorie == CatégorieÉvénement.Autre && date == null) return@mapNotNull null
                ÉvénementÉtudiant(
                    eleveId = eleveId,
                    source = SourceDonnée.Ecole,
                    sourceId = "actu-${post.id}",
                    titre = post.title,
                    description = (post.intro ?: post.description)?.let(::résuméTexte),
                    date = date,
                    catégorie = dé.catégorie,
                    confiance = dé.confiance,
                    origine = dé.origine.name,
                )
            }

            db.remplacerTravaux(eleveId, travaux)
            db.remplacerNotes(eleveId, notes)
            db.remplacerÉvénements(eleveId, événementsCommunauté + événementsÉcole)
            db.remplacerActualités(eleveId, actualités)
            Result.success(Unit)
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            Result.failure(e)
        }
    }

    /** Écrit un jeu de données déjà chargé (tests, démo) dans la base locale. */
    suspend fun enregistrer(
        eleveId: String,
        travaux: List<TravailÉtudiant>,
        notes: List<NoteÉtudiante>,
        événements: List<ÉvénementÉtudiant>,
        actualités: List<ActualitéÉtudiante>,
    ) = withContext(Dispatchers.IO) {
        db.remplacerTravaux(eleveId, travaux)
        db.remplacerNotes(eleveId, notes)
        db.remplacerÉvénements(eleveId, événements)
        db.remplacerActualités(eleveId, actualités)
    }

    suspend fun lireTravaux(type: TypeTravail): List<TravailÉtudiant> = withContext(Dispatchers.IO) {
        db.lireTravaux(eleveIdCourant(), type)
    }

    suspend fun lireTousTravaux(): List<TravailÉtudiant> = withContext(Dispatchers.IO) {
        val eleveId = eleveIdCourant()
        db.lireTravaux(eleveId, TypeTravail.Devoir) + db.lireTravaux(eleveId, TypeTravail.Examen)
    }

    suspend fun lireExamens(): List<TravailÉtudiant> = withContext(Dispatchers.IO) {
        db.lireTravaux(eleveIdCourant(), TypeTravail.Examen)
    }

    suspend fun lireNotes(): List<NoteÉtudiante> = withContext(Dispatchers.IO) { db.lireNotes(eleveIdCourant()) }

    suspend fun lireÉvénements(): List<ÉvénementÉtudiant> = withContext(Dispatchers.IO) { db.lireÉvénements(eleveIdCourant()) }

    suspend fun lireActualités(): List<ActualitéÉtudiante> = withContext(Dispatchers.IO) { db.lireActualités(eleveIdCourant()) }

    private fun typeTravail(d: DécisionDevoir): TypeTravail =
        if (d.type == school.greenwood.plus.data.ai.TypeDevoir.Examen) TypeTravail.Examen else TypeTravail.Devoir

    private fun catégorieDepuisLibellé(libellé: String): CatégorieÉvénement =
        CatégorieÉvénement.entries.firstOrNull { it.libellé.equals(libellé.trim(), ignoreCase = true) }
            ?: CatégorieÉvénement.Autre

    private fun résuméTexte(brut: String): String =
        brut.replace(Regex("<[^>]+>"), " ").replace(Regex("\\s+"), " ").trim().take(220)

    private companion object {
        const val NOM_CACHE_CLASSEMENTS = "classements-ia"
    }
}
