package school.greenwood.plus.data.local

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.firstOrNull
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.JsonObject
import school.greenwood.plus.data.ai.AiClassifier
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.data.ai.DemandeDevoir
import school.greenwood.plus.data.ai.DemandeÉvénement
import school.greenwood.plus.data.ai.DécisionDevoir
import school.greenwood.plus.data.ai.OrigineClassification
import school.greenwood.plus.data.ai.RésultatClassification
import school.greenwood.plus.data.ai.TypeDevoir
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
import school.greenwood.plus.model.NoteÉtudiante
import school.greenwood.plus.model.SourceDonnée
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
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
) {

    private suspend fun eleveIdCourant(): String =
        session.state.firstOrNull()?.eleveId?.takeIf { it.isNotBlank() } ?: "eleve"

    /** Tire école + communauté, classe, fusionne et remplace la base de l'élève. */
    suspend fun rafraichir(): Result<Unit> = withContext(Dispatchers.IO) {
        runCatching {
            val eleveId = eleveIdCourant()

            val devoirsOfficiels = runCatching { devoirs.liste() }.getOrDefault(emptyList())
            val suggestions = runCatching { communaute.devoirs(limite = 200).éléments }.getOrDefault(emptyList())
            val posts = runCatching { nouveautes.liste(départ = 0, limite = 30) }.getOrDefault(emptyList())
            val événementsComm = runCatching { communaute.événements(limite = 100) }.getOrDefault(emptyList())
            // Côté parent, les notes sont servies par `examens_dynamic` (blocs
            // `list_examens` avec objet `note`) ; `note_matieres` est l'endpoint
            // enseignant et ne renvoie rien avec une session parent.
            val notesBrutes = runCatching { boti.get("examens_dynamic") }.getOrNull()?.let { parserNotes(it.toString()) } ?: emptyList()
            val examensBruts = runCatching { boti.get("examens_v2") }.getOrNull()?.let { parserExamens(it.toString()) } ?: emptyList()

            // Classification IA : un seul lot par le serveur communautaire
            // (Jev + replis + dates côté serveur). Sans serveur, aucune
            // décision inventée localement : type neutre « Devoir » et
            // origine « Indisponible ».
            val demandesDevoirs = buildList {
                devoirsOfficiels.forEach { d ->
                    add(DemandeDevoir("o:${d.id}", d.title, d.description, d.matiere))
                }
                suggestions.forEach { s ->
                    add(DemandeDevoir("s:${s.id}", s.contenu.take(120), s.contenu, s.matière))
                }
            }
            val demandesÉvénements = posts.map { post ->
                DemandeÉvénement("a:${post.id}", post.title, post.intro ?: post.description, null)
            }
            val résultat = runCatching {
                classifieur.classifier(demandesDevoirs, demandesÉvénements)
            }.getOrDefault(RésultatClassification())
            val décisionsOfficielles = devoirsOfficiels.associate { d ->
                d.id to (résultat.devoirs["o:${d.id}"]
                    ?: DécisionDevoir(TypeDevoir.Devoir, 0.0, OrigineClassification.Indisponible))
            }
            val décisionsSuggestions = suggestions.associate { s ->
                s.id to (résultat.devoirs["s:${s.id}"]
                    ?: DécisionDevoir(TypeDevoir.Devoir, 0.0, OrigineClassification.Indisponible))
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
            val postsClassés = posts.mapNotNull { post ->
                résultat.événements["a:${post.id}"]?.let { dé -> post to dé }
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
}
