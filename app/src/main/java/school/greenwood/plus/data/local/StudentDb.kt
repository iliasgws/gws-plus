package school.greenwood.plus.data.local

import android.content.ContentValues
import android.content.Context
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import school.greenwood.plus.data.ai.CatégorieÉvénement
import school.greenwood.plus.logic.normaliserClé
import school.greenwood.plus.model.ActualitéÉtudiante
import school.greenwood.plus.model.NoteÉtudiante
import school.greenwood.plus.model.SourceDonnée
import school.greenwood.plus.model.TravailÉtudiant
import school.greenwood.plus.model.TypeTravail
import school.greenwood.plus.model.ÉvénementÉtudiant
import java.time.LocalDate

/*
 * Base locale de l'élève (SQLite via SQLiteOpenHelper — aucune dépendance
 * propriétaire, minSdk 26). Une seule source pour les six onglets de données
 * de l'espace élève (l'onglet Documents reprend la vue parent) : chaque table
 * porte eleve_id, source (école/communauté), source_id,
 * matière et date ; la table `matieres` sert de référentiel par élève et
 * chaque ligne y renvoie par (eleve_id, matière normalisée).
 *
 * Les écritures se font en transaction par enfant (`remplacer...`) : un
 * rafraîchissement école + communauté remplace proprement les lignes de
 * l'élève, sans laisser de doublons d'un import précédent. Les identifiants
 * source_id sont uniques par (eleve_id, source, source_id) — dédoublonnage
 * garanti par la base en plus de la fusion côté logique.
 */
class StudentDb(context: Context) : SQLiteOpenHelper(context.applicationContext, NOM_BASE, null, 2) {

    private val contexteApplication = context.applicationContext

    /**
     * Accès défensif : une base locale corrompue ou incomplète (arrêt brutal
     * pendant une écriture, migration future) ne doit jamais bloquer l'app —
     * on la supprime et on la recrée, les données étant re-synchronisables
     * depuis l'école et la communauté.
     */
    private fun baseSûre(écriture: Boolean): SQLiteDatabase =
        try {
            if (écriture) writableDatabase else readableDatabase
        } catch (e: Exception) {
            runCatching { close() }
            runCatching { contexteApplication.deleteDatabase(NOM_BASE) }
            if (écriture) writableDatabase else readableDatabase
        }

    companion object { private const val NOM_BASE = "etudiant.db" }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE matieres (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                eleve_id TEXT NOT NULL,
                nom_key TEXT NOT NULL,
                nom TEXT NOT NULL,
                UNIQUE(eleve_id, nom_key)
            )
            """.trimIndent(),
        )
        listOf("devoirs", "examens").forEach { table ->
            db.execSQL(
                """
                CREATE TABLE $table (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    eleve_id TEXT NOT NULL,
                    source TEXT NOT NULL,
                    source_id TEXT NOT NULL,
                    matiere_key TEXT NOT NULL,
                    matiere TEXT NOT NULL,
                    titre TEXT NOT NULL,
                    description TEXT,
                    date TEXT,
                    confiance REAL NOT NULL DEFAULT 0,
                    origine TEXT NOT NULL DEFAULT 'Heuristique',
                    confirme_communaute INTEGER NOT NULL DEFAULT 0,
                    note_communaute TEXT,
                    lecons TEXT,
                    UNIQUE(eleve_id, source, source_id)
                )
                """.trimIndent(),
            )
            db.execSQL("CREATE INDEX idx_${table}_eleve_date ON $table (eleve_id, date)")
        }
        db.execSQL(
            """
            CREATE TABLE notes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                eleve_id TEXT NOT NULL,
                source TEXT NOT NULL,
                source_id TEXT NOT NULL,
                matiere_key TEXT NOT NULL,
                matiere TEXT NOT NULL,
                titre TEXT NOT NULL,
                valeur REAL,
                bareme REAL NOT NULL DEFAULT 20,
                coefficient REAL NOT NULL DEFAULT 1,
                date TEXT,
                appreciation TEXT,
                UNIQUE(eleve_id, source, source_id)
            )
            """.trimIndent(),
        )
        db.execSQL(
            """
            CREATE TABLE evenements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                eleve_id TEXT NOT NULL,
                source TEXT NOT NULL,
                source_id TEXT NOT NULL,
                titre TEXT NOT NULL,
                description TEXT,
                date TEXT,
                categorie TEXT NOT NULL DEFAULT 'Autre',
                confiance REAL NOT NULL DEFAULT 0,
                origine TEXT NOT NULL DEFAULT 'Heuristique',
                UNIQUE(eleve_id, source, source_id)
            )
            """.trimIndent(),
        )
        db.execSQL(
            """
            CREATE TABLE actualites (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                eleve_id TEXT NOT NULL,
                source TEXT NOT NULL,
                source_id TEXT NOT NULL,
                titre TEXT NOT NULL,
                resume TEXT,
                date TEXT,
                categorie TEXT,
                publie_le TEXT,
                UNIQUE(eleve_id, source, source_id)
            )
            """.trimIndent(),
        )
        db.execSQL("CREATE INDEX idx_notes_eleve_matiere ON notes (eleve_id, matiere_key)")
        db.execSQL("CREATE INDEX idx_evenements_eleve_date ON evenements (eleve_id, date)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        // v2 (issue #181) : leçons concernées par un examen annoncé.
        if (oldVersion < 2) {
            listOf("devoirs", "examens").forEach { table ->
                db.execSQL("ALTER TABLE $table ADD COLUMN lecons TEXT")
            }
        }
    }

    private fun référencerMatière(db: SQLiteDatabase, eleveId: String, matière: String) {
        val nom = matière.ifBlank { "Divers" }
        db.insertWithOnConflict(
            "matieres",
            null,
            ContentValues().apply {
                put("eleve_id", eleveId)
                put("nom_key", normaliserClé(nom))
                put("nom", nom)
            },
            SQLiteDatabase.CONFLICT_IGNORE,
        )
    }

    fun remplacerTravaux(eleveId: String, travaux: List<TravailÉtudiant>) {
        val db = baseSûre(écriture = true)
        db.beginTransaction()
        try {
            db.delete("devoirs", "eleve_id = ?", arrayOf(eleveId))
            db.delete("examens", "eleve_id = ?", arrayOf(eleveId))
            travaux.forEach { t ->
                val table = if (t.type == TypeTravail.Examen) "examens" else "devoirs"
                référencerMatière(db, eleveId, t.matière)
                db.insertWithOnConflict(
                    table,
                    null,
                    ContentValues().apply {
                        put("eleve_id", eleveId)
                        put("source", t.source.name)
                        put("source_id", t.sourceId)
                        put("matiere_key", normaliserClé(t.matière.ifBlank { "Divers" }))
                        put("matiere", t.matière.ifBlank { "Divers" })
                        put("titre", t.titre)
                        put("description", t.description)
                        put("date", t.date?.toString())
                        put("confiance", t.confiance)
                        put("origine", t.origine)
                        put("confirme_communaute", t.confirmeCommunaute)
                        put("note_communaute", t.noteCommunaute)
                        put("lecons", t.lecons)
                    },
                    SQLiteDatabase.CONFLICT_REPLACE,
                )
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun remplacerNotes(eleveId: String, notes: List<NoteÉtudiante>) {
        val db = baseSûre(écriture = true)
        db.beginTransaction()
        try {
            db.delete("notes", "eleve_id = ?", arrayOf(eleveId))
            notes.forEach { n ->
                référencerMatière(db, eleveId, n.matière)
                db.insertWithOnConflict(
                    "notes",
                    null,
                    ContentValues().apply {
                        put("eleve_id", eleveId)
                        put("source", n.source.name)
                        put("source_id", n.sourceId)
                        put("matiere_key", normaliserClé(n.matière.ifBlank { "Divers" }))
                        put("matiere", n.matière.ifBlank { "Divers" })
                        put("titre", n.titre)
                        put("valeur", n.valeur)
                        put("bareme", n.barème)
                        put("coefficient", n.coefficient)
                        put("date", n.date?.toString())
                        put("appreciation", n.appréciation)
                    },
                    SQLiteDatabase.CONFLICT_REPLACE,
                )
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun remplacerÉvénements(eleveId: String, événements: List<ÉvénementÉtudiant>) {
        val db = baseSûre(écriture = true)
        db.beginTransaction()
        try {
            db.delete("evenements", "eleve_id = ?", arrayOf(eleveId))
            événements.forEach { e ->
                référencerMatière(db, eleveId, e.catégorie.libellé)
                db.insertWithOnConflict(
                    "evenements",
                    null,
                    ContentValues().apply {
                        put("eleve_id", eleveId)
                        put("source", e.source.name)
                        put("source_id", e.sourceId)
                        put("titre", e.titre)
                        put("description", e.description)
                        put("date", e.date?.toString())
                        put("categorie", e.catégorie.name)
                        put("confiance", e.confiance)
                        put("origine", e.origine)
                    },
                    SQLiteDatabase.CONFLICT_REPLACE,
                )
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    fun remplacerActualités(eleveId: String, actualités: List<ActualitéÉtudiante>) {
        val db = baseSûre(écriture = true)
        db.beginTransaction()
        try {
            db.delete("actualites", "eleve_id = ?", arrayOf(eleveId))
            actualités.forEach { a ->
                référencerMatière(db, eleveId, a.catégorie ?: "Actualités")
                db.insertWithOnConflict(
                    "actualites",
                    null,
                    ContentValues().apply {
                        put("eleve_id", eleveId)
                        put("source", a.source.name)
                        put("source_id", a.sourceId)
                        put("titre", a.titre)
                        put("resume", a.résumé)
                        put("date", a.date?.toString())
                        put("categorie", a.catégorie)
                        put("publie_le", a.publiéLe?.toString())
                    },
                    SQLiteDatabase.CONFLICT_REPLACE,
                )
            }
            db.setTransactionSuccessful()
        } finally {
            db.endTransaction()
        }
    }

    private fun <T> lire(table: String, eleveId: String, mapper: (Cursor) -> T): List<T> {
        val db = baseSûre(écriture = false)
        val curseur = db.query(table, null, "eleve_id = ?", arrayOf(eleveId), null, null, "date ASC, id ASC")
        return curseur.use { c -> buildList { while (c.moveToNext()) add(mapper(c)) } }
    }

    fun lireTravaux(eleveId: String, type: TypeTravail): List<TravailÉtudiant> {
        val table = if (type == TypeTravail.Examen) "examens" else "devoirs"
        return lire(table, eleveId) { c ->
            TravailÉtudiant(
                id = c.long("id"),
                eleveId = eleveId,
                source = SourceDonnée.entries.firstOrNull { it.name == c.text("source") } ?: SourceDonnée.Ecole,
                sourceId = c.text("source_id"),
                matière = c.text("matiere"),
                titre = c.text("titre"),
                description = c.textOrNull("description"),
                date = c.textOrNull("date")?.let { LocalDate.parse(it) },
                type = type,
                confiance = c.getDouble(c.getColumnIndexOrThrow("confiance")),
                origine = c.text("origine"),
                confirmeCommunaute = c.getInt(c.getColumnIndexOrThrow("confirme_communaute")),
                noteCommunaute = c.textOrNull("note_communaute"),
                lecons = c.textOrNull("lecons"),
            )
        }
    }

    fun lireNotes(eleveId: String): List<NoteÉtudiante> = lire("notes", eleveId) { c ->
        NoteÉtudiante(
            id = c.long("id"),
            eleveId = eleveId,
            source = SourceDonnée.entries.firstOrNull { it.name == c.text("source") } ?: SourceDonnée.Ecole,
            sourceId = c.text("source_id"),
            matière = c.text("matiere"),
            titre = c.text("titre"),
            valeur = c.textOrNull("valeur")?.toDoubleOrNull()
                ?: c.getDouble(c.getColumnIndexOrThrow("valeur")).takeIf { !c.isNull(c.getColumnIndexOrThrow("valeur")) },
            barème = c.getDouble(c.getColumnIndexOrThrow("bareme")),
            coefficient = c.getDouble(c.getColumnIndexOrThrow("coefficient")),
            date = c.textOrNull("date")?.let { LocalDate.parse(it) },
            appréciation = c.textOrNull("appreciation"),
        )
    }

    fun lireÉvénements(eleveId: String): List<ÉvénementÉtudiant> = lire("evenements", eleveId) { c ->
        ÉvénementÉtudiant(
            id = c.long("id"),
            eleveId = eleveId,
            source = SourceDonnée.entries.firstOrNull { it.name == c.text("source") } ?: SourceDonnée.Ecole,
            sourceId = c.text("source_id"),
            titre = c.text("titre"),
            description = c.textOrNull("description"),
            date = c.textOrNull("date")?.let { LocalDate.parse(it) },
            catégorie = CatégorieÉvénement.entries.firstOrNull { it.name == c.text("categorie") } ?: CatégorieÉvénement.Autre,
            confiance = c.getDouble(c.getColumnIndexOrThrow("confiance")),
            origine = c.text("origine"),
        )
    }

    fun lireActualités(eleveId: String): List<ActualitéÉtudiante> =
        lire("actualites", eleveId) { c ->
            ActualitéÉtudiante(
                id = c.long("id"),
                eleveId = eleveId,
                source = SourceDonnée.entries.firstOrNull { it.name == c.text("source") } ?: SourceDonnée.Ecole,
                sourceId = c.text("source_id"),
                titre = c.text("titre"),
                résumé = c.textOrNull("resume"),
                date = c.textOrNull("date")?.let { LocalDate.parse(it) },
                catégorie = c.textOrNull("categorie"),
                publiéLe = null,
            )
        }

    fun compterMatières(eleveId: String): Int {
        baseSûre(écriture = false).rawQuery("SELECT COUNT(*) FROM matieres WHERE eleve_id = ?", arrayOf(eleveId)).use { c ->
            return if (c.moveToFirst()) c.getInt(0) else 0
        }
    }

    private fun Cursor.long(col: String) = getLong(getColumnIndexOrThrow(col))
    private fun Cursor.text(col: String) = getString(getColumnIndexOrThrow(col)) ?: ""
    private fun Cursor.textOrNull(col: String) = getString(getColumnIndexOrThrow(col))
}
