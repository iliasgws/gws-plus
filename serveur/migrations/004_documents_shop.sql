-- Documents, bibliothèque, quiz, boutique.

CREATE TABLE IF NOT EXISTS documents (
  id text PRIMARY KEY,
  titre text NOT NULL,
  description text NOT NULL DEFAULT '',
  matiere_id text REFERENCES matieres(id) ON DELETE SET NULL,
  classe_id text REFERENCES classes(id) ON DELETE SET NULL,
  media_id text NOT NULL REFERENCES medias(id) ON DELETE CASCADE,
  visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bibliotheque_ressources (
  id text PRIMARY KEY,
  matiere_id text NOT NULL REFERENCES matieres(id) ON DELETE CASCADE,
  titre text NOT NULL,
  categorie text NOT NULL DEFAULT 'Ressource',
  description text NOT NULL DEFAULT '',
  date_publication date,
  auteur_id text REFERENCES staff_users(id) ON DELETE SET NULL,
  couleur text,
  image_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  visible boolean NOT NULL DEFAULT true,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bibliotheque_fichiers (
  ressource_id text NOT NULL REFERENCES bibliotheque_ressources(id) ON DELETE CASCADE,
  media_id text NOT NULL REFERENCES medias(id) ON DELETE CASCADE,
  filename text NOT NULL,
  ordre int NOT NULL DEFAULT 0,
  PRIMARY KEY (ressource_id, media_id)
);

CREATE TABLE IF NOT EXISTS quiz (
  id text PRIMARY KEY,
  label text NOT NULL,
  presentation text,
  matiere_id text REFERENCES matieres(id) ON DELETE SET NULL,
  niveau text,
  couleur text,
  image_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  minutes text NOT NULL DEFAULT '05:00',
  can_play boolean NOT NULL DEFAULT true,
  can_replay boolean NOT NULL DEFAULT true,
  visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id text PRIMARY KEY,
  quiz_id text NOT NULL REFERENCES quiz(id) ON DELETE CASCADE,
  ordre int NOT NULL DEFAULT 0,
  question text NOT NULL,
  alias text NOT NULL DEFAULT '',
  image_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  temps_reponse int NOT NULL DEFAULT 60,
  bonne_reponse text NOT NULL
);

CREATE TABLE IF NOT EXISTS quiz_reponses (
  id text PRIMARY KEY,
  question_id text NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
  ordre int NOT NULL DEFAULT 0,
  reponse text NOT NULL,
  correct boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS quiz_tentatives (
  id text PRIMARY KEY,
  quiz_id text NOT NULL REFERENCES quiz(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  score int NOT NULL,
  total int NOT NULL,
  percent int NOT NULL,
  time_seconds int NOT NULL DEFAULT 0,
  answers jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS quiz_tentatives_idx ON quiz_tentatives (quiz_id, student_id, created_at DESC);

CREATE TABLE IF NOT EXISTS shop_rubriques (
  id text PRIMARY KEY,
  label text NOT NULL,
  icon_link text,
  icon_bg text,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shop_produits (
  id text PRIMARY KEY,
  rubrique_id text REFERENCES shop_rubriques(id) ON DELETE SET NULL,
  label text NOT NULL,
  description text NOT NULL DEFAULT '',
  price numeric(10, 2) NOT NULL,
  barcode text,
  image_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  can_add_to_cart boolean NOT NULL DEFAULT true,
  est_cantine boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  ordre int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shop_variantes (
  id text PRIMARY KEY,
  produit_id text NOT NULL REFERENCES shop_produits(id) ON DELETE CASCADE,
  label text NOT NULL,
  color text,
  amount numeric(10, 2),
  qte int NOT NULL DEFAULT 0,
  ordre int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS shop_cantines (
  id text PRIMARY KEY,
  produit_id text NOT NULL REFERENCES shop_produits(id) ON DELETE CASCADE,
  date date NOT NULL,
  label text NOT NULL DEFAULT 'Repas invité',
  description text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  capacite int NOT NULL DEFAULT 20,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS commandes (
  id text PRIMARY KEY,
  parent_id text NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  statut text NOT NULL DEFAULT 'en-cours' CHECK (statut IN ('en-cours', 'validee', 'annulee')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS commandes_parent_idx ON commandes (parent_id, student_id, created_at DESC);

CREATE TABLE IF NOT EXISTS commande_articles (
  id text PRIMARY KEY,
  commande_id text NOT NULL REFERENCES commandes(id) ON DELETE CASCADE,
  produit_id text REFERENCES shop_produits(id) ON DELETE SET NULL,
  variante_id text REFERENCES shop_variantes(id) ON DELETE SET NULL,
  label text NOT NULL,
  size text,
  quantity int NOT NULL DEFAULT 1,
  price numeric(10, 2) NOT NULL,
  comment text,
  image_media_id text REFERENCES medias(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
