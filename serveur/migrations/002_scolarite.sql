-- Scolarité : emploi du temps, devoirs, notes, examens, absences, discipline.

CREATE TABLE IF NOT EXISTS emploi_du_temps (
  id text PRIMARY KEY,
  classe_id text NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  matiere_id text NOT NULL REFERENCES matieres(id) ON DELETE CASCADE,
  enseignant_id text REFERENCES staff_users(id) ON DELETE SET NULL,
  jour int NOT NULL CHECK (jour BETWEEN 1 AND 6),
  heure_debut text NOT NULL,
  heure_fin text NOT NULL,
  salle text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS emploi_classe_idx ON emploi_du_temps (classe_id, jour);

CREATE TABLE IF NOT EXISTS cahier_texte (
  id text PRIMARY KEY,
  creneau_id text NOT NULL REFERENCES emploi_du_temps(id) ON DELETE CASCADE,
  date date NOT NULL,
  html text NOT NULL DEFAULT '',
  media_id text REFERENCES medias(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (creneau_id, date)
);

CREATE TABLE IF NOT EXISTS devoirs (
  id text PRIMARY KEY,
  titre text NOT NULL,
  description text NOT NULL DEFAULT '',
  matiere_id text REFERENCES matieres(id) ON DELETE SET NULL,
  classe_id text REFERENCES classes(id) ON DELETE SET NULL,
  enseignant_id text REFERENCES staff_users(id) ON DELETE SET NULL,
  categorie text NOT NULL DEFAULT 'Devoir individuel',
  date_publication timestamptz NOT NULL DEFAULT now(),
  date_remise date,
  publie boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS devoirs_classe_idx ON devoirs (classe_id, date_remise);

CREATE TABLE IF NOT EXISTS devoir_medias (
  devoir_id text NOT NULL REFERENCES devoirs(id) ON DELETE CASCADE,
  media_id text NOT NULL REFERENCES medias(id) ON DELETE CASCADE,
  label text,
  ordre int NOT NULL DEFAULT 0,
  PRIMARY KEY (devoir_id, media_id)
);

CREATE TABLE IF NOT EXISTS devoir_soumissions (
  id text PRIMARY KEY,
  devoir_id text NOT NULL REFERENCES devoirs(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  fait boolean NOT NULL DEFAULT false,
  file_sent boolean NOT NULL DEFAULT false,
  submitted_at timestamptz,
  UNIQUE (devoir_id, student_id)
);

CREATE TABLE IF NOT EXISTS devoir_copies (
  id text PRIMARY KEY,
  soumission_id text NOT NULL REFERENCES devoir_soumissions(id) ON DELETE CASCADE,
  media_id text NOT NULL REFERENCES medias(id) ON DELETE CASCADE,
  filename text NOT NULL,
  ordre int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS notes (
  id text PRIMARY KEY,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  matiere_id text NOT NULL REFERENCES matieres(id) ON DELETE CASCADE,
  enseignant_id text REFERENCES staff_users(id) ON DELETE SET NULL,
  titre text NOT NULL,
  note numeric(6, 2),
  bareme numeric(6, 2) NOT NULL DEFAULT 20,
  coefficient numeric(6, 2) NOT NULL DEFAULT 1,
  date date,
  appreciation text,
  visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notes_student_idx ON notes (student_id, matiere_id);

CREATE TABLE IF NOT EXISTS examens (
  id text PRIMARY KEY,
  classe_id text NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  matiere_id text NOT NULL REFERENCES matieres(id) ON DELETE CASCADE,
  enseignant_id text REFERENCES staff_users(id) ON DELETE SET NULL,
  titre text NOT NULL,
  description text,
  date date,
  heure_debut text,
  duree_minutes int,
  salle text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS examens_classe_idx ON examens (classe_id, date);

CREATE TABLE IF NOT EXISTS absences (
  id text PRIMARY KEY,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  date date NOT NULL,
  type text NOT NULL DEFAULT 'absence' CHECK (type IN ('absence', 'retard')),
  justifie boolean NOT NULL DEFAULT false,
  justification_motif text,
  justification_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS absences_student_idx ON absences (student_id, date);

CREATE TABLE IF NOT EXISTS absence_seances (
  id text PRIMARY KEY,
  absence_id text NOT NULL REFERENCES absences(id) ON DELETE CASCADE,
  matiere_id text REFERENCES matieres(id) ON DELETE SET NULL,
  enseignant_id text REFERENCES staff_users(id) ON DELETE SET NULL,
  heure_debut text,
  heure_fin text,
  ordre int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS discipline_entrees (
  id text PRIMARY KEY,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  score text,
  icone text,
  color text,
  compensation text,
  discipline_nbr int NOT NULL DEFAULT 0,
  real_score int NOT NULL DEFAULT 0,
  title text,
  label_score_discipline text,
  details_dis jsonb NOT NULL DEFAULT '[]'::jsonb,
  details_comp jsonb NOT NULL DEFAULT '[]'::jsonb,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS discipline_student_idx ON discipline_entrees (student_id);
