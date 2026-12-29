# Self-hosted school REST API (`/api/`)

Contract of the clean REST API exposed by the `serveur/` service for the
teacher/administration web client (`web-ecole/`). The Boti-compatible facade
used by the Android app lives under `/p/<school-slug>/botiapi/` and is
described in [`../development/SCHOOL-SERVER.md`](../development/SCHOOL-SERVER.md).

Base URL: `${PUBLIC_URL}/api` (default `http://localhost:3000/api`).
All request and response bodies are JSON (UTF-8) unless stated otherwise.
Resource identifiers are opaque strings. Dates are `YYYY-MM-DD`; timestamps
are ISO 8601 strings (UTC). Numbers are JSON numbers. Booleans are JSON
booleans.

## Authentication and sessions

Staff accounts live in `staff_users` with one of three roles:
`enseignant`, `vie_scolaire`, `administration`. Parent and student app
sessions (`keyToken`) are **not** accepted on `/api/`.

### `POST /api/auth/login`

Body: `{ "login": "email or phone", "password": "…" }`.

- `login` matches `staff_users.email` (case-insensitive) or `telephone`
  (Moroccan local or international format is normalised).
- Success `200`:
  ```json
  {
    "data": {
      "token": "<64 hex chars>",
      "expires_at": "2026-12-30T00:00:00.000Z",
      "user": {
        "id": "staff-prof-math",
        "email": "prof.maths@example.test",
        "telephone": "0600000012",
        "nom": "Exemple",
        "prenom": "Camille",
        "role": "enseignant",
        "matiere_id": "mat-math",
        "actif": true
      },
      "permissions": {
        "classes": ["read"],
        "devoirs": ["read", "write"],
        "boutique": ["read"]
      }
    }
  }
  ```
- The same `token` is also sent as an HttpOnly cookie `gws_session`
  (`SameSite=Lax`, `Path=/`; `Secure` when `COOKIE_SECURE=true`).
- Failure `401`: `{ "error": "invalid_credentials", "message": "Identifiants incorrects" }`.
- Tokens are stored hashed (SHA-256) in `staff_sessions`; expiry defaults to
  12 hours (`STAFF_SESSION_TTL_HOURS`).

### `POST /api/auth/logout`

Reads the bearer token or cookie, revokes the session (`revoked_at`), clears
the cookie, and answers `204` with no body. Works even with an already
expired/missing token.

### `GET /api/auth/me`

Requires authentication. Returns:
```json
{ "data": { "user": { … }, "role": "enseignant", "permissions": { … } } }
```

### Sending the session

Send either header `Authorization: Bearer <token>` or the `gws_session`
cookie. The cookie is convenient for same-origin deployments and local
development on `localhost`; the bearer token works in all cases.

CORS: origins listed in `CORS_ORIGINS` (comma-separated) receive
`Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials: true`, and
the allowed methods/headers. State-changing `/api/` requests carrying an
`Origin` header that is not in `CORS_ORIGINS` are rejected with `403
forbidden_origin`. For a different-site deployment, serve the web client and
API from the same origin behind a reverse proxy (or configure HTTPS and
`COOKIE_SECURE=true`).

## Roles and permissions

- Reads: every authenticated staff role can `GET` every resource, except
  `/api/utilisateurs` which is reserved to `administration`.
- Writes (`POST`, `PATCH`, `DELETE`) are checked per resource:
  | Resource | Roles allowed to write |
  | --- | --- |
  | `classes`, `eleves`, `enseignants`, `utilisateurs`, `matieres`, `emploi-du-temps` | `administration` |
  | `devoirs`, `actualites`, `notes`, `examens`, `documents`, `bibliotheque`, `quiz` | `enseignant`, `administration` |
  | `messages` | `enseignant`, `vie_scolaire`, `administration` (delete conversation: `administration`) |
  | `absences` | `enseignant`, `vie_scolaire`, `administration` |
  | `discipline` | `vie_scolaire`, `administration` |
  | `demandes` | `vie_scolaire`, `administration` |
  | `boutique` | `administration` |
  | `medias` upload/list/content | all staff roles |

Missing/invalid/expired/revoked session → `401 { "error": "unauthorized", … }`.
Authenticated but insufficient role → `403 { "error": "forbidden", … }`.
Parent/student Boti tokens sent as bearer → `401` (not a staff session).

## Common conventions

- Single object responses: `{ "data": { … } }`.
- List responses: `{ "data": [ … ], "total": N }` (`total` is the number of
  rows after filters, before slicing). Every list accepts optional `limit`
  and `offset` query parameters (0-based `offset`, applied after filters,
  `limit` clamped to 500).
- Create returns `201 { "data": { … } }`; update returns `200 { "data": { … } }`;
  delete returns `204` with no body.
- Error body: `{ "error": "code", "message": "French message", "detail"?: "…" }`.
  Codes: `validation_error` (400), `bad_request` (400), `invalid_credentials`
  (401), `unauthorized` (401), `forbidden` (403), `forbidden_origin` (403),
  `not_found` (404), `conflict` (409), `server_error` (500).
- Common read/write fields marked with `*` are required on `POST`.
  On `PATCH` only supplied fields are changed.

## Media files

Private storage lives in the Docker volume mounted at `/data/files`. There is
no public static file route except signed expiring URLs.

### Upload

`POST /api/medias` — multipart/form-data with one file field named `file`
(maximum 25 MiB). All staff roles.

`201 { "data": { "id": "…", "original_name": "…", "mime_type": "…",
"size_bytes": 123, "sha256": "…", "created_at": "…", "url": "…/view/…",
"content_url": "…/api/medias/<id>/content" } }`

- `url` is a **signed URL valid 15–20 minutes** (default 18 min /
  `MEDIA_URL_TTL_SECONDS=1080`, clamped 900–1200 s). It can be used directly
  by the browser (`<img>`, `<a download>`) without a cookie. The stable path
  after the signature is unchanged across re-signings, so browser caches keyed
  by path stay valid.
- `content_url` requires a staff session and streams the file until expiry of
  the session. `GET /api/medias/:id/content?download=1` forces attachment
  disposition.

### Read

- `GET /api/medias` (optional `?mime=image/`) → list of media objects.
- `GET /api/medias/:id` → one media object.
- `GET /api/medias/:id/content` → binary stream (staff auth required).

**Upload workflow**: `POST /api/medias` first, then pass the returned `id` as
`media_id`, `media_ids`, `image_media_id`, `images_media_ids`,
`audio_media_id`, or `fichiers[].media_id` when creating/updating the resource
below. Every `url`/`image_url`/`media_url`/`fichiers[].url` returned by the
API is a freshly signed expiring URL.

All media objects returned by the API include `url` (signed) where relevant;
the response fields below list the exact keys.

## Resources

### `/api/classes`

Fields: `id, nom, niveau, cycle, annee_scolaire, effectif, created_at, updated_at`.
`effectif` is read-only (count of active students).

- `GET /api/classes`, `GET /api/classes/:id`
- `POST /api/classes` body: `{ nom*, niveau?, cycle?, annee_scolaire?, id? }`
- `PATCH /api/classes/:id` same fields
- `DELETE /api/classes/:id` (students keep `classe_id = null`; class exams are deleted)

### `/api/eleves`

List filter: `?classe_id=`.

Fields: `id, nom, prenom, nom_complet, prenom_ar, nom_ar, date_naissance,
sexe, niveau, classe_id, classe_nom, login, actif, photo_media_id, photo_url,
created_at, updated_at, parents[]` where each parent is
`{ id, nom, prenom, nom_complet, telephone, email }`.
`login` is the student app login (phone/identifier). `password` is never
returned.

- `GET /api/eleves`, `GET /api/eleves/:id`
- `POST /api/eleves` body: `{ nom*, prenom*, prenom_ar?, nom_ar?,
  date_naissance?, sexe?, niveau?, classe_id?, login?, password?, actif?,
  photo_media_id?, parent_ids?: string[], parent_id?: string, id? }`.
  `password` (if provided) is bcrypt-hashed and enables student login on the
  Boti facade (`role = eleve`). `parent_ids` links existing parents.
- `PATCH /api/eleves/:id` same fields; supplying `parent_ids`/`parent_id`
  replaces the parent links, supplying `password` changes the hash.
- `DELETE /api/eleves/:id` cascades student-owned data (notes, absences,
  submissions, messages, orders, etc.).

### `/api/enseignants` and `/api/utilisateurs`

`/api/enseignants` manages `staff_users` rows whose role is `enseignant`.
`/api/utilisateurs` (administration only, including reads) manages all staff
accounts.

Staff fields: `id, email, telephone, nom, prenom, role, matiere_id,
matiere_nom, actif, created_at, updated_at`.

- `GET /api/enseignants`, `GET /api/enseignants/:id`
- `POST /api/enseignants` body: `{ email*, nom*, prenom*, password*,
  telephone?, matiere_id?, actif?, id? }` (role forced to `enseignant`)
- `PATCH /api/enseignants/:id` `{ email?, telephone?, nom?, prenom?,
  matiere_id?, actif?, password? }`
- `DELETE /api/enseignants/:id`
- `GET /api/utilisateurs` (administration)
- `POST /api/utilisateurs` same body plus required `role` in
  `enseignant | vie_scolaire | administration`
- `PATCH /api/utilisateurs/:id` same fields plus `role`
- `DELETE /api/utilisateurs/:id` (self-deletion returns `400`)

### `/api/matieres`

Fields: `id, nom, couleur, icone_media_id, icone_url, ordre, created_at, updated_at`.

- `GET /api/matieres`, `GET /api/matieres/:id`
- `POST /api/matieres` body: `{ nom*, couleur?, icone_media_id?, ordre?, id? }`
- `PATCH /api/matieres/:id`, `DELETE /api/matieres/:id`

### `/api/emploi-du-temps`

List filters: `?classe_id=`, `?enseignant_id=`, `?jour=` (1 = Monday … 6 = Saturday).

Fields: `id, classe_id, classe_nom, matiere_id, matiere_nom, enseignant_id,
enseignant_nom, jour, heure_debut, heure_fin, salle, created_at, updated_at`.

- `GET /api/emploi-du-temps`, `GET /api/emploi-du-temps/:id`
- `POST /api/emploi-du-temps` body: `{ classe_id*, matiere_id*, jour* (1..6),
  heure_debut*, heure_fin*, enseignant_id?, salle?, id? }`
- `PATCH /api/emploi-du-temps/:id`
- `DELETE /api/emploi-du-temps/:id`

**Cahier de texte** (per slot and date, shown in the app's timetable):

- `GET /api/emploi-du-temps/cahier-texte?creneau_id=&date=`
- `POST /api/emploi-du-temps/cahier-texte` body:
  `{ creneau_id*, date*, html?, media_id?, id? }` (upserts on
  `creneau_id + date`)
- `PATCH /api/emploi-du-temps/cahier-texte/:id` `{ html?, media_id?, date? }`
- `DELETE /api/emploi-du-temps/cahier-texte/:id`

Cahier fields: `id, creneau_id, date, html, media_id, media_url, created_at,
updated_at`.

### `/api/devoirs`

List filters: `?classe_id=`, `?matiere_id=`.

Fields (list & single): `id, titre, description, matiere_id, matiere_nom,
classe_id, classe_nom, enseignant_id, enseignant_nom, categorie,
date_publication, date_remise, publie, medias[], created_at, updated_at`.
Each media: `{ media_id, filename, label, ordre, url, mime_type, size_bytes }`.
`GET /api/devoirs/:id` also returns `soumissions[]`:
`{ id, eleve_id, eleve_nom, fait, file_sent, submitted_at,
fichiers: [{ media_id, filename, url }] }`.

- `GET /api/devoirs`, `GET /api/devoirs/:id`
- `POST /api/devoirs` body: `{ titre*, description?, matiere_id?, classe_id?,
  enseignant_id?, categorie?, date_publication?, date_remise?, publie?,
  media_ids?: string[], id? }`. When the caller is `enseignant` and
  `enseignant_id` is omitted, the caller is used.
- `PATCH /api/devoirs/:id` same fields; `media_ids` replaces attachments.
- `DELETE /api/devoirs/:id`

### `/api/actualites`

List filters: `?epingle=true|false`, `?categorie=`, `?visible=true|false`.

Fields: `id, titre, categorie, description (HTML), intro, image_media_id,
image_url, epingle, permit_comments, permit_new_comments, permit_quiz,
date_publication, date_expiration, visible, auteur_id, auteur_nom,
fichiers[], images[], created_at, updated_at`.
`fichiers` items: `{ media_id, filename, label, ordre, url, mime_type,
size_bytes }`; `images` items: `{ media_id, filename, ordre, url }`.
`GET /api/actualites/:id` also includes `commentaires[]`:
`{ id, actualite_id, parent_comment_id, auteur, eleve_id, eleve_nom, texte,
date, visible }`.

- `GET /api/actualites`, `GET /api/actualites/:id`
- `POST /api/actualites` body: `{ titre*, categorie?, description?, intro?,
  image_media_id?, epingle?, permit_comments?, permit_new_comments?,
  permit_quiz?, date_publication?, date_expiration?, visible?,
  auteur_id?, media_ids?: string[], images_media_ids?: string[] }`
- `PATCH /api/actualites/:id` same fields; `media_ids`/`images_media_ids`
  replace attachments/gallery when supplied.
- `DELETE /api/actualites/:id`
- `GET /api/actualites/:id/commentaires`
- `PATCH /api/actualites/:id/commentaires/:cid` body `{ visible: boolean }`
- `DELETE /api/actualites/:id/commentaires/:cid`

### `/api/messages`

**Themes** (message categories):

- `GET /api/messages/themes`
- `POST /api/messages/themes` `{ label*, description?, ordre?, id? }`
- `PATCH /api/messages/themes/:id`
- `DELETE /api/messages/themes/:id`
  Theme fields: `id, label, description, ordre, created_at, updated_at`.

**Conversations**:

List filters: `?eleve_id=`, `?parent_id=`, `?theme_id=`.

Conversation fields: `id, sujet, theme_id, theme_label, parent_id, parent_nom,
eleve_id, eleve_nom, created_at, updated_at, messages[]`.
Message fields: `id, conversation_id, auteur_type (staff|parent|eleve),
auteur_id, auteur_nom, texte, datetime, vu_le, medias[] ( { media_id,
filename, url } ), audio_media_id, audio_url`.

- `GET /api/messages`, `GET /api/messages/:id`
- `POST /api/messages` creates a thread from the school side:
  `{ sujet*, parent_id*, eleve_id*, theme_id?, texte?, media_ids?: string[],
  audio_media_id?, id? }`. The student must be linked to that parent.
  Returns `201` with the conversation.
- `PATCH /api/messages/:id` `{ sujet?, theme_id? }` returns the conversation.
- `POST /api/messages/:id/reponses` adds a staff reply:
  `{ texte?, media_ids?: string[], audio_media_id? }` (at least one of text /
  attachment / audio). Returns `201` with the created message object.
- `DELETE /api/messages/:id` (administration only) deletes the thread and
  its messages.

### `/api/notes`

List filters: `?eleve_id=`, `?matiere_id=`.

Fields: `id, eleve_id, eleve_nom, matiere_id, matiere_nom, enseignant_id,
enseignant_nom, titre, note, bareme, coefficient, date, appreciation,
visible, created_at, updated_at` (`note` may be `null`).

- `GET /api/notes`, `GET /api/notes/:id`
- `POST /api/notes` body: `{ eleve_id*, matiere_id*, titre*, note?, bareme?
  (default 20), coefficient? (default 1), date?, appreciation?, visible?,
  enseignant_id?, id? }` (`enseignant_id` defaults to the caller when the
  caller is `enseignant`).
- `PATCH /api/notes/:id`, `DELETE /api/notes/:id`

### `/api/examens`

List filters: `?classe_id=`, `?matiere_id=`.

Fields: `id, classe_id, classe_nom, matiere_id, matiere_nom, enseignant_id,
enseignant_nom, titre, description, date, heure_debut, duree_minutes, salle,
created_at, updated_at`.

- `GET /api/examens`, `GET /api/examens/:id`
- `POST /api/examens` body: `{ classe_id*, matiere_id*, titre*, description?,
  date?, heure_debut?, duree_minutes?, salle?, enseignant_id?, id? }`
- `PATCH /api/examens/:id`, `DELETE /api/examens/:id`

### `/api/absences`

List filters: `?eleve_id=`, `?date=`, `?type=absence|retard`.

Fields: `id, eleve_id, eleve_nom, date, type, justifie, justification_motif,
justification_media_id, justification_url, seances[], created_at,
updated_at`. Each seance: `{ id, matiere_id, matiere_nom, enseignant_id,
enseignant_nom, heure_debut, heure_fin }`.

- `GET /api/absences`, `GET /api/absences/:id`
- `POST /api/absences` body: `{ eleve_id*, date*, type? ('absence' default),
  justifie? (false), justification_motif?, justification_media_id?,
  seances?: [{ matiere_id?, enseignant_id?, heure_debut?, heure_fin? }],
  id? }`
- `PATCH /api/absences/:id` same fields; supplying `seances` replaces the
  list.
- `DELETE /api/absences/:id`

### `/api/discipline`

List filter: `?eleve_id=`.

Fields: `id, eleve_id, eleve_nom, label, description, score, icone, color,
compensation, discipline_nbr, real_score, title, label_score_discipline,
details_dis (array), details_comp (array), ordre, created_at, updated_at`.

- `GET /api/discipline`, `GET /api/discipline/:id`
- `POST /api/discipline` body: `{ eleve_id*, label?, description?, score?,
  icone?, color?, compensation?, discipline_nbr?, real_score?, title?,
  label_score_discipline?, details_dis?, details_comp?, ordre?, id? }`
- `PATCH /api/discipline/:id`, `DELETE /api/discipline/:id`

### `/api/documents`

List filters: `?matiere_id=`, `?classe_id=`.

Fields: `id, titre, description, matiere_id, matiere_nom, classe_id,
classe_nom, media_id, filename, mime_type, taille, url, content_url, visible,
created_at, updated_at`.

- `GET /api/documents`, `GET /api/documents/:id`
- `POST /api/documents` body: `{ titre*, media_id*, description?, matiere_id?,
  classe_id?, visible?, id? }`
- `PATCH /api/documents/:id`, `DELETE /api/documents/:id`
  (deleting a document keeps the underlying media row/file; media is shared).

### `/api/bibliotheque`

List filter: `?matiere_id=`.

Fields: `id, matiere_id, matiere_nom, titre, categorie, description,
date_publication, auteur_id, auteur_nom, couleur, image_media_id, image_url,
visible, ordre, fichiers[], created_at, updated_at`.
Each fichier: `{ media_id, filename, url, mime_type, size_bytes, ordre }`.

- `GET /api/bibliotheque`, `GET /api/bibliotheque/:id`
- `POST /api/bibliotheque` body: `{ titre*, matiere_id*, categorie?,
  description?, date_publication?, auteur_id?, couleur?, image_media_id?,
  visible?, ordre?, fichiers?: [{ media_id, filename? }], media_ids?: string[],
  id? }` (`media_ids` is shorthand for `fichiers`; both replace the list).
- `PATCH /api/bibliotheque/:id` same fields; supplying `fichiers` or
  `media_ids` replaces the attachments.
- `DELETE /api/bibliotheque/:id`

### `/api/quiz`

List filter: `?matiere_id=`.

Fields: `id, label, presentation, matiere_id, matiere_nom, niveau, couleur,
image_media_id, image_url, minutes, can_play, can_replay, visible, questions[],
created_at, updated_at`.
Each question: `{ id, ordre, question, alias, image_media_id, image_url,
temps_reponse, bonne_reponse, reponses: [{ id, ordre, reponse, correct }] }`.

- `GET /api/quiz`, `GET /api/quiz/:id`
- `POST /api/quiz` body: `{ label*, presentation?, matiere_id?, niveau?,
  couleur?, image_media_id?, minutes?, can_play?, can_replay?, visible?,
  questions?: [{ question*, bonne_reponse*, alias?, image_media_id?,
  temps_reponse?, reponses?: [{ reponse*, correct? }] }], id? }`.
  When `correct` is omitted on a choice it is inferred from equality with
  `bonne_reponse`.
- `PATCH /api/quiz/:id` same fields; supplying `questions` replaces all
  questions and choices (previous attempts are kept).
- `DELETE /api/quiz/:id` (deletes attempts too)
- `GET /api/quiz/:id/tentatives` → list of
  `{ id, quiz_id, eleve_id, eleve_nom, score, total, percent, time_seconds,
  answers, created_at }` newest first.

### `/api/demandes`

**Request types** (administration / vie scolaire write):

- `GET /api/demandes/types`
- `POST /api/demandes/types` `{ label*, icon?, questions? (array), ordre?, id? }`
- `PATCH /api/demandes/types/:id`
- `DELETE /api/demandes/types/:id`
  Type fields: `id, label, icon, questions (array), ordre, created_at,
  updated_at`.

**Requests**:

List filters: `?statut=`, `?eleve_id=`, `?parent_id=`, `?type_id=`.

Fields: `id, type_id, type_label, parent_id, parent_nom, eleve_id, eleve_nom,
statut, cree, created_at, updated_at, reponses[]`.
Each reply: `{ id, label, reponse, media_id, media_url, ordre, created_at }`.

- `GET /api/demandes`, `GET /api/demandes/:id`
- `POST /api/demandes` body: `{ type_id*, parent_id*, eleve_id*, statut?,
  cree?, reponses?: [{ label?, reponse?, media_id? }], id? }`
- `PATCH /api/demandes/:id` `{ type_id?, parent_id?, eleve_id?, statut?,
  cree? }` returns the updated request.
- `DELETE /api/demandes/:id`
- `POST /api/demandes/:id/reponses` body: `{ label? ('Réponse' default),
  reponse?, media_id?, ordre?, statut? }`. Adds a reply; when `statut` is
  supplied the request status is updated in the same call. Returns `201` with
  the created reply `{ id, demande_id, label, reponse, media_id, ordre,
  created_at }`.

### `/api/boutique`

Summary: `GET /api/boutique` →
`{ data: { produits[], rubriques[], cantines[], commandes[] } }`.
All writes are reserved to `administration`; all staff can read.

**Rubriques** (`/api/boutique/rubriques`):
fields `id, label, icon_media_id, icon_url, icon_bg, ordre, produit_count,
created_at, updated_at`.
- `GET`, `GET /:id`, `POST { label*, icon_media_id?, icon_bg?, ordre?, id? }`,
  `PATCH /:id`, `DELETE /:id`.

**Produits** (`/api/boutique/produits`, filter `?rubrique_id=`):
fields `id, rubrique_id, rubrique_label, label, description, price, barcode,
image_media_id, image_url, can_add_to_cart, est_cantine, active, ordre,
variants[], created_at, updated_at`.
Each variant: `{ id, label, color, amount, qte, ordre }`.
- `GET`, `GET /:id`
- `POST { label*, price* (>= 0), rubrique_id?, description?, barcode?,
  image_media_id?, can_add_to_cart?, est_cantine?, active?, ordre?,
  variants?: [{ label*, color?, amount?, qte?, id? }], id? }`
- `PATCH /:id` same fields (supplying `variants` replaces the list)
- `DELETE /:id`

**Cantines** (`/api/boutique/cantines`, filter `?produit_id=`):
fields `id, produit_id, produit_label, date, label, description, active,
capacite, created_at, updated_at`.
- `GET`, `POST { produit_id*, date*, label?, description?, active?,
  capacite?, id? }`, `PATCH /:id`, `DELETE /:id`.

**Commandes** (`/api/boutique/commandes`, filters `?parent_id=`, `?eleve_id=`,
`?statut=en-cours|validee|annulee`):
fields `id, parent_id, parent_nom, eleve_id, eleve_nom, statut, total,
articles[], created_at, updated_at`.
Each article: `{ id, produit_id, variante_id, label, size, quantity, price,
comment, image_media_id, image_url, created_at }`.
- `GET`, `GET /:id`
- `PATCH /:id` body `{ statut*: "en-cours" | "validee" | "annulee" }`
- `POST /:id/annuler` sets `statut = annulee`
- `DELETE /:id` removes the order and its articles.

## Health check

`GET /health` (no auth) → `200 { "status": "ok", "db": "ok", "time": "…" }`,
or `503 { "status": "error", "db": "unavailable" }` when PostgreSQL is
unreachable.
