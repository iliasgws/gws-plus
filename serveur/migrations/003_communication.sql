-- Communication : actualités, messagerie, demandes.

CREATE TABLE IF NOT EXISTS actualites (
  id text PRIMARY KEY,
  titre text NOT NULL,
  categorie text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  intro text,
  image_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  epingle boolean NOT NULL DEFAULT false,
  permit_comments boolean NOT NULL DEFAULT false,
  permit_new_comments boolean NOT NULL DEFAULT false,
  permit_quiz boolean NOT NULL DEFAULT false,
  date_publication timestamptz NOT NULL DEFAULT now(),
  date_expiration timestamptz,
  visible boolean NOT NULL DEFAULT true,
  auteur_id text REFERENCES staff_users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS actualites_date_idx ON actualites (date_publication DESC);

CREATE TABLE IF NOT EXISTS actualite_medias (
  actualite_id text NOT NULL REFERENCES actualites(id) ON DELETE CASCADE,
  media_id text NOT NULL REFERENCES medias(id) ON DELETE CASCADE,
  label text,
  ordre int NOT NULL DEFAULT 0,
  PRIMARY KEY (actualite_id, media_id)
);

CREATE TABLE IF NOT EXISTS actualite_images (
  actualite_id text NOT NULL REFERENCES actualites(id) ON DELETE CASCADE,
  media_id text NOT NULL REFERENCES medias(id) ON DELETE CASCADE,
  ordre int NOT NULL DEFAULT 0,
  PRIMARY KEY (actualite_id, media_id)
);

CREATE TABLE IF NOT EXISTS actualite_lectures (
  actualite_id text NOT NULL REFERENCES actualites(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  vu_le timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (actualite_id, student_id)
);

CREATE TABLE IF NOT EXISTS actualite_commentaires (
  id text PRIMARY KEY,
  actualite_id text NOT NULL REFERENCES actualites(id) ON DELETE CASCADE,
  parent_comment_id text REFERENCES actualite_commentaires(id) ON DELETE CASCADE,
  auteur text NOT NULL DEFAULT '',
  eleve_id text REFERENCES students(id) ON DELETE SET NULL,
  texte text NOT NULL DEFAULT '',
  date timestamptz NOT NULL DEFAULT now(),
  visible boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS actualite_questions (
  id text PRIMARY KEY,
  actualite_id text NOT NULL REFERENCES actualites(id) ON DELETE CASCADE,
  label text NOT NULL,
  alias text NOT NULL DEFAULT '',
  reponses jsonb NOT NULL DEFAULT '[]'::jsonb,
  permit_answer boolean NOT NULL DEFAULT true,
  ordre int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS actualite_reponses (
  id text PRIMARY KEY,
  question_id text NOT NULL REFERENCES actualite_questions(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  res text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (question_id, student_id)
);

CREATE TABLE IF NOT EXISTS message_themes (
  id text PRIMARY KEY,
  label text NOT NULL,
  description text,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS conversations (
  id text PRIMARY KEY,
  sujet text NOT NULL DEFAULT '',
  theme_id text REFERENCES message_themes(id) ON DELETE SET NULL,
  parent_id text NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conversations_parent_idx ON conversations (parent_id, student_id);

CREATE TABLE IF NOT EXISTS messages (
  id text PRIMARY KEY,
  conversation_id text NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  auteur_type text NOT NULL CHECK (auteur_type IN ('parent', 'eleve', 'staff')),
  auteur_id text,
  texte text NOT NULL DEFAULT '',
  datetime timestamptz NOT NULL DEFAULT now(),
  vu_le timestamptz,
  audio_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON messages (conversation_id, datetime);

CREATE TABLE IF NOT EXISTS message_medias (
  message_id text NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
  media_id text NOT NULL REFERENCES medias(id) ON DELETE CASCADE,
  filename text NOT NULL,
  ordre int NOT NULL DEFAULT 0,
  PRIMARY KEY (message_id, media_id)
);

CREATE TABLE IF NOT EXISTS demande_types (
  id text PRIMARY KEY,
  label text NOT NULL,
  icon text,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS demandes (
  id text PRIMARY KEY,
  type_id text REFERENCES demande_types(id) ON DELETE SET NULL,
  parent_id text NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  statut text NOT NULL DEFAULT 'En Cours',
  cree text NOT NULL DEFAULT 'Demande',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS demandes_parent_idx ON demandes (parent_id, student_id);

CREATE TABLE IF NOT EXISTS demande_reponses (
  id text PRIMARY KEY,
  demande_id text NOT NULL REFERENCES demandes(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT '',
  reponse text NOT NULL DEFAULT '',
  media_id text REFERENCES medias(id) ON DELETE SET NULL,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
