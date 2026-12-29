-- Socle : médias, comptes, classes, matières, élèves, sessions.

CREATE TABLE IF NOT EXISTS medias (
  id text PRIMARY KEY,
  storage_key text NOT NULL UNIQUE,
  original_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes bigint NOT NULL DEFAULT 0,
  sha256 text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS classes (
  id text PRIMARY KEY,
  nom text NOT NULL,
  niveau text,
  cycle text,
  annee_scolaire text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS matieres (
  id text PRIMARY KEY,
  nom text NOT NULL,
  couleur text,
  icone_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS staff_users (
  id text PRIMARY KEY,
  email text NOT NULL,
  telephone text UNIQUE,
  nom text NOT NULL,
  prenom text NOT NULL,
  role text NOT NULL CHECK (role IN ('enseignant', 'vie_scolaire', 'administration')),
  password_hash text NOT NULL,
  matiere_id text REFERENCES matieres(id) ON DELETE SET NULL,
  actif boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS staff_users_email_lower_idx ON staff_users (lower(email));

CREATE TABLE IF NOT EXISTS parents (
  id text PRIMARY KEY,
  nom text NOT NULL,
  prenom text NOT NULL,
  telephone text NOT NULL UNIQUE,
  email text,
  sexe text,
  password_hash text NOT NULL,
  image_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS students (
  id text PRIMARY KEY,
  nom text NOT NULL,
  prenom text NOT NULL,
  prenom_ar text,
  nom_ar text,
  date_naissance date,
  sexe text,
  niveau text,
  classe_id text REFERENCES classes(id) ON DELETE SET NULL,
  login text UNIQUE,
  password_hash text,
  actif boolean NOT NULL DEFAULT true,
  image_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS parent_students (
  parent_id text NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  PRIMARY KEY (parent_id, student_id)
);

CREATE TABLE IF NOT EXISTS account_sessions (
  id text PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  account_kind text NOT NULL CHECK (account_kind IN ('parent', 'student')),
  account_id text NOT NULL,
  default_eleve_id text REFERENCES students(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS account_sessions_token_idx ON account_sessions (token_hash);

CREATE TABLE IF NOT EXISTS staff_sessions (
  id text PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  staff_user_id text NOT NULL REFERENCES staff_users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS staff_sessions_token_idx ON staff_sessions (token_hash);

CREATE TABLE IF NOT EXISTS school_settings (
  id int PRIMARY KEY CHECK (id = 1),
  slug text NOT NULL DEFAULT 'greenwood',
  name text NOT NULL DEFAULT 'Greenwood School',
  cycle text NOT NULL DEFAULT 'lycee',
  color_main text NOT NULL DEFAULT '#1ba58a',
  color_rgb jsonb NOT NULL DEFAULT '[27, 165, 138]'::jsonb,
  lang text NOT NULL DEFAULT 'fr',
  dir text NOT NULL DEFAULT 'ltr',
  contact jsonb NOT NULL DEFAULT '{}'::jsonb,
  translation jsonb NOT NULL DEFAULT '{}'::jsonb,
  show_cahier_text boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO school_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE INDEX IF NOT EXISTS students_classe_idx ON students (classe_id);
CREATE INDEX IF NOT EXISTS parent_students_student_idx ON parent_students (student_id);
