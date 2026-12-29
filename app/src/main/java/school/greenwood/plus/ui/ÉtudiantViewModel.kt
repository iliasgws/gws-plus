package school.greenwood.plus.ui

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import school.greenwood.plus.AppContainer
import school.greenwood.plus.model.ActualitéÉtudiante
import school.greenwood.plus.model.NoteÉtudiante
import school.greenwood.plus.model.SemaineCours
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
import school.greenwood.plus.model.ÉvénementÉtudiant

/**
 * État des six onglets de données de l'espace élève (l'onglet Documents
 * reprend la vue parent). Toutes les listes viennent de la base SQLite locale
 * ([school.greenwood.plus.data.local.StudentDb]) — jamais directement du
 * réseau : [rafraichir] met la base à jour puis relit.
 */
data class ÉtudiantÉtat(
    val chargement: Boolean = true,
    val rafraichissement: Boolean = false,
    val erreur: String? = null,
    val devoirs: List<TravailÉtudiant> = emptyList(),
    val examens: List<TravailÉtudiant> = emptyList(),
    val notes: List<NoteÉtudiante> = emptyList(),
    val événements: List<ÉvénementÉtudiant> = emptyList(),
    val actualités: List<ActualitéÉtudiante> = emptyList(),
    /** Emploi du temps courant, source du planning de révision (#191). */
    val semaineCours: SemaineCours? = null,
    val dernièreSynchroOk: Boolean? = null,
    /** Un devoir vient d'être ajouté avec une date déjà passée (issue #188). */
    val alerteDatePassee: Boolean = false,
)

class ÉtudiantViewModel(private val container: AppContainer) : ViewModel() {
    private val _état = MutableStateFlow(ÉtudiantÉtat())
    val état: StateFlow<ÉtudiantÉtat> = _état.asStateFlow()
    private val garde = GardeRafraîchissement()

    init {
        rafraichir()
        viewModelScope.launch {
            container.caches.alerteDevoirsDatesPassees.collect { alerte ->
                _état.update { it.copy(alerteDatePassee = alerte.isNotEmpty()) }
            }
        }
        viewModelScope.launch {
            container.veille.retoursPérimés.collect { rafraichir() }
        }
        viewModelScope.launch {
            container.examensCommunautairesModifiés.collect { rafraichir() }
        }
    }

    fun fermerAlerteDatePassee() = container.caches.fermerAlerteDevoirsDatesPassees()

    fun rafraichir() {
        // Un seul rafraîchissement base + classifieur à la fois : le retour au
        // premier plan ou un signal pendant qu'il tourne rejoint celui en cours
        // au lieu de lancer un second travail en parallèle.
        if (!garde.démarrer()) return
        viewModelScope.launch {
            try {
                _état.update { it.copy(rafraichissement = it.devoirs.isNotEmpty() || it.examens.isNotEmpty(), erreur = null) }
                // Ouverture à chaud : l'emploi du temps en cache alimente le
                // planning de révision sans attendre le réseau.
                runCatching { container.cours.semaineEnCache() }.getOrNull()?.let { semaine ->
                    _état.update { it.copy(semaineCours = semaine) }
                }
                val résultat = runCatching { container.etudiant.rafraichir() }.getOrElse { Result.failure(it) }
                val semaine = runCatching { container.cours.semaine() }.getOrNull()
                relire()
                _état.update {
                    it.copy(
                        chargement = false,
                        rafraichissement = false,
                        semaineCours = semaine ?: it.semaineCours,
                        dernièreSynchroOk = résultat.isSuccess,
                        erreur = résultat.exceptionOrNull()?.let { err ->
                            "Certaines données n'ont pas pu être actualisées (${err.message ?: "hors ligne"})"
                        },
                    )
                }
            } finally {
                garde.terminer()
            }
        }
    }

    private suspend fun relire() {
        val tous = runCatching { container.etudiant.lireTousTravaux() }.getOrDefault(emptyList())
        _état.update {
            it.copy(
                devoirs = tous.filter { t -> t.type == TypeTravail.Devoir }.sortedWith(compareBy({ it.date ?: java.time.LocalDate.MAX }, { it.matière })),
                examens = tous.filter { t -> t.type == TypeTravail.Examen }.sortedWith(compareBy({ it.date ?: java.time.LocalDate.MAX }, { it.matière })),
                notes = runCatching { container.etudiant.lireNotes() }.getOrDefault(emptyList()),
                événements = runCatching { container.etudiant.lireÉvénements() }.getOrDefault(emptyList()),
                actualités = runCatching { container.etudiant.lireActualités() }.getOrDefault(emptyList()),
            )
        }
    }
}
