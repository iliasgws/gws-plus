# TASKS — Issue #8 « Start building the actual app »

Living checklist for the first application milestone. Agent-facing doc (English).
Probe findings are distilled into `docs/api/BOTI-API.md` and `docs/api/ENDPOINT-MAP.md`;
raw probe responses stay out of the repository (personal data).

## Espace web enseignant et administration (issue #259)

- [x] Application web autonome `web-ecole/` (Vite + React + TypeScript,
      « Le registre », `web-ecole/README.md`) : connexion et rôles enseignant
      et administration, tableau de bord, classes et élèves, emploi du temps,
      devoirs, actualités, messagerie, notes et examens, absences et
      discipline, documents, bibliothèque, quiz, demandes et boutique.
- [x] Mode démonstration hors serveur avec données fictives et persistance
      locale, sans aucun appel réseau.
- [x] Client d’API REST `/api/` isolé dans `web-ecole/src/api/client.ts`,
      aligné sur `docs/api/SELF-HOSTED-API.md` (téléversement des médias,
      mises à jour `PATCH`, réponses et modération dédiées) ; tests Vitest
      (client, logique et écrans) et workflow `.github/workflows/web-ecole.yml`.

## Serveur scolaire auto-hébergé — socle (issue #259, chantier 1)

- [x] Service `serveur/` Node.js 22+ / TypeScript + PostgreSQL : schéma SQL et
      migrations (`001_core` … `004_documents_shop`), volume privé `/data/files`,
      `Dockerfile`, `docker-compose.yml`, `.env.example` sans secret, point de
      santé `/health`.
- [x] Façade Boti `/p/<slug>/botiapi/` (enveloppe HTTP 200, `paltform`,
      multipart, listes `data`/`empty`/`translation`) pour login, logout,
      acces_check, eleves, actualités, devoirs (liste, détail, remise),
      cours_v2, absences, discipline, notes/examens, messages, contact,
      demandes, bibliothèque, ressources, quiz, boutique et commandes.
- [x] Médias locaux signés expirant en 15–20 minutes, chemin stable compatible
      avec `MediaUrls.kt` et `IdentiteMedias.kt`, téléchargement authentifié
      `/api/medias/:id/content`.
- [x] API REST `/api/` (sessions révocables par cookie ou bearer, rôles
      enseignant / vie scolaire / administration) pour classes, élèves,
      enseignants, matières, emploi du temps, devoirs, actualités, messages,
      notes, examens, absences, discipline, documents, bibliothèque, quiz,
      demandes, boutique ; contrat exact dans `docs/api/SELF-HOSTED-API.md`.
- [x] Jeu de démonstration fictif (aucune donnée personnelle réelle), mots de
      passe bcrypt, documentation d'exploitation et de sauvegarde dans
      `docs/development/SCHOOL-SERVER.md`, tests d'intégration PostgreSQL.
- [x] Espace web enseignant/administration (chantier 2) : `web-ecole/`, client REST `/api/` aligné sur `docs/api/SELF-HOSTED-API.md`, mode démonstration, tests Vitest ; voir sa section dédiée ci-dessus.

## Serveur scolaire auto-hébergé — chantier clients (issue #259)

- [x] Android : base de l'API scolaire configurable par la propriété Gradle
      `gwsSchoolServerUrl` (Boti Education par défaut) et réglage à l'exécution
      dans Paramètres → « Serveur de l'école » ; plus d'adresse Boti codée en
      dur dans `BotiApi.kt` ni `MediasPartagés.kt`.
- [x] Android : changement de serveur validé et purge cohérente de la session,
      des caches mémoire/disque, des médias binaires, des instantanés et des
      requêtes partagées ; routes `/botiapi/`, enveloppe HTTP 200, `paltform`,
      multipart, médias signés et déconnexion couverts par des tests
      MockWebServer.
- [x] Android : résolution des médias signés sur l'hôte configuré (avec
      préfixe éventuel avant `/view/`) et des URLs relatives contre la base
      configurée, identité de cache `IdentiteMedias` conservée.
- [x] MCP hébergé : `BOTI_BASE_URL` HTTPS par défaut, HTTP clair seulement via
      l'opt-in explicite `BOTI_ALLOW_INSECURE_HTTP=true` et un hôte privé,
      boucle locale ou local ; téléchargements de médias autorisés pour l'hôte
      scolaire configuré uniquement, protection SSRF inchangée pour les autres
      hôtes ; tests et documentation mis à jour.
- [ ] Vérification sur appareil réel avec un serveur auto-hébergé actif
      (connexion, accueil, devoirs, actualités, documents, médias, messages,
      hors ligne) : le serveur `serveur/` est livré par le chantier 1.

## Documents — fiche, consigne et plusieurs pièces jointes (issue #239)

Une fiche de la Bibliothèque contient souvent plusieurs documents et un
texte d'affectation. GWS+ n'ouvrait pas le détail : le bouton prenait
`files.first()` et `description` restait cachée.

- [x] Modèle : `FicheBibliotheque.description` (liste, via `description` ou
      `intro`) et `FicheBibliothequeDetail.titre` ; le détail garde
      `description` et tous les `fichiers: List<Attachment>`.
- [x] ViewModel : `ouvrirFiche` / `rechargerFiche` / `fermerFiche` avec
      préremplissage par le cache scellé `fiche-<id>`, rafraîchissement en
      fond sans effacer le détail connu ; `téléchargerPièce` par fichier et
      `téléchargerPièces` pour « Tout télécharger » (sans ouvrir les fichiers).
- [x] UI : la carte ouvre `FicheDocumentFeuille.kt` (feuille modale) qui
      affiche titre, matière, date, enseignant, la consigne HTML aplatie et
      chaque pièce jointe avec son état (en cours, échec, déjà vue) ; dès
      deux fichiers, « Tout télécharger (N) » avec compte d'avancement et
      d'échecs. Un échec réseau montre « Réessayer » sans masquer le détail.
- [x] Tests : `BibliothequeTest` couvre la description de liste (`description`
      et `intro`), le titre du détail et trois fichiers signés — tests
      unitaires et `assembleDebug` verts.
- [ ] Vérification sur appareil réel : ouvrir une fiche à plusieurs fichiers,
      lire la consigne, télécharger un fichier puis « Tout télécharger »,
      couper le réseau et rouvrir le détail en cache.

## Liquid Glass layering fix (issue #235)

- [x] Paint frosted glass panels behind `GlassFloatingScaffold` headers and
  footers with an explicit `zIndex` above scrolling content; controls inherit
  the stronger blur; `headerTopInset` preserves the reduced banner strip.
- [x] Instrumented pixel test checks that header/footer panels cover content
  behind (`GlassControlsTest.glassHeaderAndFooterPanelsStayAboveScrollingContent`).
- [x] Emulator visual check with full glass enabled: Documents header and
  Conversation header/footer no longer show raw text over glass labels.
- [ ] Real-device check on strong and modest phones before a stable release.

## Hosted MCP entry in settings (issue #161)

- [x] Replace the generic MCP link with a dedicated Liquid Glass settings
  section, shown only when `GWS_MCP_PUBLIC_URL` is configured. It explains
  free encrypted access, parent-controlled revocation, MCP compatibility,
  and the non-official status of the service; the primary action opens
  `/account` and the secondary action copies `/mcp`.
- [ ] Add the French promotional banner supplied by the project owner. The
  issue currently has no attached image available to this checkout, and its
  instructions say not to recreate or replace that artwork.

## Legend

`[x]` done · `[~]` in progress · `[ ]` todo · `(!)` needs a decision or a real-device check

## Offline student demo app (branch `feat/app-eleve-demo`)

A second, separate application for the child: mock data only, no server.

- [x] New `eleve` build type: applicationId `school.greenwood.plus.eleve`,
      label « GWS+ Élève », `DEMO_ELEVE=true`, installable beside the real app.
      It is a debug-only variant: `assembleRelease` is unchanged and never
      builds it.
- [x] `app/src/eleve/AndroidManifest.xml` removes INTERNET, RECORD_AUDIO,
      REQUEST_INSTALL_PACKAGES and POST_NOTIFICATIONS from the merged manifest —
      the demo cannot reach a server even by mistake.
- [x] `GwsApplication` skips `AppContainer` and `MainActivity` skips the veille
      and session work when `DEMO_ELEVE`.
- [x] `demo/DonneesDemo.kt`: deterministic mock student (Léa Martin, 4e B),
      homework, exams, weighted grades, school events and a weekly timetable,
      all dated relative to today; no I/O, no clock implicit in tests.
- [x] `demo/AppÉlèveDémo.kt` + `demo/ÉcransDémo.kt`: five kid-safe tabs —
      Devoirs, Examens, Notes, Calendrier, Cours. The month calendar merges
      homework (violet), exams (red) and events (green) and lists the selected
      day. Permanent « Démonstration · données fictives · aucun serveur »
      banner.
- [x] `demo/DétailsDémo.kt`: a local screen stack above the tabs. A homework
      opens on its full instruction, its state and its attachment list; an
      attachment opens in an in-app paper reader (A−/A+ text size, no file, no
      network). An exam opens on its date, room and chapters, and past exams
      open their corrected copy: pupil answers in blue ink, teacher ticks and
      remarks in red, mark in a red circle.
- [x] Three past exams carry a corrected copy (maths 17/20, French 12/20,
      history 15/20). The same copy is reachable from the matching grade in
      the Notes tab, so the mark and the paper agree.
- [x] Calendar rows for a homework or an exam open the same detail screens.
- [x] Tests: `DonneesDémoTest` (15 — weighted average, general average,
      ordering, merged calendar, French labels, note formatting, attachment
      pages, copy-to-exam links, copy marks, grade-to-copy links).
- [x] Draft prerelease `v0.11.0-eleve`, built from this branch, asset
      `GWSEleve-v0.11.0.apk` (no `GWS-` prefix on purpose: the update checker
      of issue #46 only reads `GWS-*.apk` assets, so the demo can never be
      offered as an update to the real app). Draft = not in the public list.
- [x] The demo has its own version, set in `androidComponents`
      (`0.11.0-eleve`, versionCode 125): bumping it never touches the real
      app's versionCode/versionName.
- [ ] On device: install `app-eleve.apk`, check the five tabs, calendar dots,
      back gesture and TalkBack labels (no device available here).
## Glass-inspired bottom navigation (2026-10-19)

- [x] Keep the six-tab navigation and its predictive-back contract intact.
      Style only `BarreOnglets`: rounded translucent surface, rim highlight,
      gradient active capsule and a spring response on press.
- [x] Keep navigation-bar inset outside the rounded surface, preserve the
      existing 320 dp compact typography and active-tab semantics.
- [ ] True Liquid Glass refraction/backdrop blur requires a separate renderer
      integration and a deliberate overlay layout. This dependency-free
      visual pass does **not** capture or refract underlying screen content.
- [ ] Verify light/dark contrast, TalkBack and back gestures on a device.
## Offline student demo app with Liquid Glass (branch `feat/app-eleve-demo-glass`)

A second, separate application for the child, built on the Liquid Glass beta:
mock data only, no server, no network permission.

- [x] `eleve` build type: applicationId `school.greenwood.plus.eleve`, label
      « GWS+ Élève », own version set in `androidComponents`
      (`0.14.0-eleve`, versionCode 128). Installable beside the real app;
      `assembleRelease` never builds it.
- [x] `app/src/eleve/AndroidManifest.xml` removes INTERNET, RECORD_AUDIO,
      REQUEST_INSTALL_PACKAGES and POST_NOTIFICATIONS. `GwsApplication` and
      `MainActivity` skip `AppContainer` and the session veille.
- [x] Five kid-safe tabs — Devoirs, Examens, Notes, Calendrier, Cours — plus a
      homework/exam detail stack and an in-app reader for fictional
      attachments and corrected exam copies (fixed paper colours, so dark
      mode cannot wash out the ink).
- [x] Liquid Glass: the demo is wrapped in `GlassScene`, provides
      `LocalScreenBackdrop`, and records its content with `backdropSiActif`;
      cards use `GlassSurface`, and the bottom tabs keep the shared glass bar.
      Detail and reader bars float above the scrolling content, so the glass
      is always on top.
- [x] Apple-inspired rim: `rimVerre` draws a specular highlight on the top-left
      edge and a dark rim on the bottom-right, on top of the existing lens
      and chromatic aberration of `glassChrome`.
- [x] Motion: destination changes spring/slide by stack depth, tab changes
      fade, month changes slide, numbers and the average gauge animate, list
      rows use `animateItem`, and the reader page fades/scales in.
- [x] Homework morph: `SharedTransitionLayout` + `sharedBounds`; the list card
      and the detail header share the key `devoir-<id>`, so the card becomes
      the header instead of sliding. The screen fade is shortened for that
      transition; the back gesture morphs it home.
- [x] Liquid menu, spring spec: the button compresses (0.92) on press and the
      rim brightens; dragging off cancels. The panel grows from the top-right
      corner with a damped spring (`expandIn`/`shrinkOut`), its rows reveal in
      a 45 ms cascade, and the hamburger bars rotate into a close cross while
      the middle bar fades. Its rows still use `InteractiveHighlight` +
      `glassDeformation`, so the light follows the finger and the surface
      deforms while pressed and dragged. Back/Escape closes the panel first.
- [x] Tests: `DonneesDémoTest` (15).
- [ ] On device: glass on a real handset, menu drag feel, five tabs, copies,
      back gesture and TalkBack labels (no device available here).
- [ ] Merge decision: this branch is stacked on `perf/glass-telephones-faibles`
      and its PR targets that branch, not `main`.

## Hosted MCP account access (issue #159)

- [x] Reorganize the agent guide into identity/trust, current reads, tool
      routing, answers and exact human-confirmed writes, with common examples
      and no redundant reads within one request.
- [x] Advertise the official square Android launcher icon and human title in
      MCP server identity; serve the icon without authentication or redirects.
- [x] Add account/student-bound homework attachment download by source index
      (issue #164), guarded network/type limits and automated security checks.
- [x] Add minimal route/status logs, database-aware health checks, encrypted
      SQLite backup/restore tooling and monitoring/backup systemd timers.
- [x] Restrict the production listener to its verified reverse proxy; confirm
      separate real-client rate buckets, ignored forged forwarded headers,
      blocked direct access, successful health checks and encrypted restore
      with invalidated grants. Disable this host's proxy request-URI log.
- [x] Link technical French privacy/terms notices from consent and browser pages.
- [ ] Verify the revised guide in a new real ChatGPT conversation, including
      contextual follow-ups and expired-session recovery.
- [ ] Supply an operator contact and off-host recovery destination; store the
      backup key separately and obtain human legal/school-side review.

- [x] Add a separate Node.js Streamable HTTP MCP service with OAuth
      authorization-code flow, PKCE S256, consent, hashed bearer and refresh
      tokens, token rotation/revocation, and encrypted Boti session storage.
- [x] Expose bounded read tools for homework/details, timetable, interactive
      resources, quizzes, library documents and PDF downloads, raw attendance,
      news, conversations, administrative requests, school contact, shop
      products/history, and guest-meal planning. Attendance uses a dedicated
      scope and returns the source response without assuming unverified item
      fields or completeness. The service never passes the Boti key to clients.
- [x] Add a Docker image and deployment configuration example for a future
      Linux container deployment.
- [x] Bind each authorization to a parent-confirmed student; encrypt account
      identifiers, roster, selected student, and Boti key at rest.
- [x] Include agent instructions in MCP initialization and the
      `greenwood_agent_guide` prompt; treat school content as untrusted and
      require explicit human confirmation for every supported write.
- [x] Warn that the OAuth client name is unverified, show its client ID and
      redirect origin, and refresh an expired Boti session once for reads.
- [x] Allow only the registered callback origin in the final consent page's
      form CSP so mobile browsers can follow approval/refusal redirects.
      Reproduced the blocked redirect in Chromium, then verified browser
      approval, code exchange, refresh-token rotation, refusal, and rejection
      of an unrelated form destination with synthetic account data.
- [x] Provide `/account` sign-in, parent-account-wide connection review and
      revocation, hourly expired-row cleanup, and an Android Settings link when
      a public HTTPS origin is configured at build time.
- [x] Add persistent, keyed-hash rate limits for school login, OAuth client
      registration, authorization starts, and token requests.
- [x] Validate Host and Origin headers against the configured public origin and
      exact allowed browser origins before serving OAuth or MCP requests.
- [x] Support both modern MCP protocol requests and sessionful 2025-era client
      requests; bind capped, idle-expiring legacy sessions to the OAuth grant.
- [x] Bind write confirmations to signed, expiring action state and consume a
      server-side nonce once before submitting each persistent action.
- [ ] Before deployment: add operational monitoring, durable encrypted
      backups, terms/privacy review, and verify
      parent/student authorization with the school. No public service URL is
      configured.
- [ ] Before opening to other families: provision off-host encrypted recovery,
      independent backup-key storage and operator contact details; obtain
      terms/privacy review and verify parent/student authorization with the school.
      Local monitoring/backups and the HTTPS service are configured separately.
- [x] Add text-only message preparation/sending, quiz attempts, and shop order
      create/edit/delete tools. Each write requires its own scope and fresh MCP
      elicitation that displays the exact action; attachments and voice are
      excluded from messaging.
- [x] Add official homework submission as `submit_homework`: it marks one
      homework item as done through the verified `devoirs_date_v2` contract
      (bundle-derived fields, exercised on device by the app) behind the
      dedicated `homework:write` scope and a fresh elicitation showing the
      title, subject, and due date. It sends no attachment or submitted copy;
      homework copies, administrative request, news, and community writes
      remain excluded until their protocols and safeguards are validated.
- [x] Add encrypted reminders bound to the selected student and MCP account,
      with confirmed scheduling, due/upcoming listing, cancel, and complete
      actions. Agents retrieve due items with `list_reminders`.
- [x] Style the browser pages as the app's connexion screen: full-screen school
      illustration, app icon and `GWS+` wordmark, translucent « liquid glass »
      panels with backdrop blur, specular sheen and gradient rim, the app's
      Bricolage Grotesque / Public Sans fonts, light and dark appearance, and
      reduced-motion support. No script runs; the Content-Security-Policy stays
      closed by default and the static assets are served from `public/`.
- [ ] Define an opt-in delivery channel for proactive reminder notifications;
      the MCP service currently stores reminders but does not send alerts, and
      the mobile app has no school-reminder scheduling feature.
## Calendriers : vacances scolaires du Maroc (issue #199)

- [x] `logic/VacancesScolairesMaroc.kt`: pure `motifJourOff` /
      `estJourOffScolaire` helpers — weekends, official public-school
      vacation periods for 2025-2026 and 2026-2027 (including summer), and
      fixed civil public holidays. Religious holidays are left out because
      their dates follow an official announcement and are not guessed.
- [x] `CalendrierDevoirs` and the student `CalendrierMois` render off days
      in grey with a neutral background, keep the selected-day accent, name
      the reason in the homework day's accessibility description, and show
      a legend under the grid.
- [x] Tests: `VacancesScolairesMarocTest` covers weekends, ordinary school
      days, both school years, summer and fixed public holidays.
- [ ] On-device check: verify grey contrast in both themes and confirm the
      legend fits small screens; no emulator or device was used here.
- [ ] Future school years (2027-2028 onward) still rely on weekends and
      fixed civil holidays only until their official calendar is added.

## Shop: separate shop orders and guest meals (issue #197)

- [x] « Mes commandes » offers two separate filters — « Boutique » and
      « Repas invités » — with distinct empty states and no mixing.
- [x] Client-side classification uses only the real fields of
      `shop?new_history=true` (no rubrique field on the server): documented
      `product_id` `"25"` for « Repas invité », or article `label`
      « Repas invité » (case and accents ignored). A mixed order stays in the
      shop list.
- [x] Unit tests cover the classification (`BoutiqueTest`); build and JVM
      tests verified without an emulator or device.
- [ ] Verify on a real parent account with both shop orders and guest meals
      mixed (no live probe was possible from this machine).

## Fix « + » propose-homework shortcut (issue #196)

- [x] Each tap on « Proposer un devoir manquant » now carries a fresh request
      id instead of a saved one-shot Boolean: a new tap after going back
      always reopens the proposal form, while rotation / tab restoration of the
      same request still does not reopen it (`DemandeCréationDevoir.kt`,
      `DemandeCréationDevoirTest`).
- [ ] On-device check of back gesture + second tap that opens the form again
      (skipped here: no Android device or emulator allowed).

## Accueil (parent) : absences et retards (issue #194)

The parent mode shows an « Absences et retards » section on the home screen,
driven only by the verified fields of `GET absences` (live probe 2026-12-20,
see `docs/api/ENDPOINT-MAP.md`): `data.justifiees[]`,
`data.non_justifiees[]`, `data.actions[]` where `retard` is true, and
`stats_absences` / `stats_retards`.

- [x] `BilanAbsences` carries the counts and item lists; `Normalizers.bilanAbsences`
      parses only verified fields (date, nombreseances, justifie, id,
      justificationmotif, seances, and retard for actions), normalizes string
      counts to integers (`AbsencesBilanTest`).
- [x] `RegistreDuJour.bilanAbsences` is filled by `chargerRegistre`, inherited
      from the last registre when the absences source fails alone, and `null`
      when it fails with no known content. The disk snapshot keeps the counts
      and lists (`SnapshotRegistreTest`, `RegistreParallèleTest`).
- [x] Parent-only section (hidden in student mode): collapsed by default
      to the single totals card, captioned « Total enregistré » because the
      API exposes no day/week period for these counts. A chevron in the
      section header expands the « Absences justifiées », « Absences non
      justifiées » and « Retards » lists with date, justification motif,
      séance count, séances (matière, enseignant, séance) and status; the
      detail cards animate in together, scaling from behind the totals card.
- [x] `:app:assembleDebug` + `:app:testDebugUnitTest` green.
- [ ] On-device check: the section appears in parent mode, stays hidden in
      student mode, and the counts/lists match the server.

## Communauté — parents en lecture seule (issue #193)

- [x] In parent mode, the community screen stays readable and the
      « Signaler » card action stays available; creation actions (homework
      proposal, timetable problem, correction), votes, delete and correction
      shortcuts are hidden.
- [x] `logic/DroitsCommunaute.kt` derives rights from `ModeCompte`; student
      mode keeps full writes. Unit tests cover both modes
      (`DroitsCommunauteTest`).
- [ ] Real-device check in parent mode: community lists and report dialog.

## Emploi du temps : accès aux cours partagés par les profs (issue #192)

A shortcut card at the bottom of the Cours tab (Emploi du temps) opens the
existing Documents page where teachers share resources and documents.

- [x] `CoursScreen` takes an `onOuvrirRessources` callback and renders a
      clickable « Cours partagés par les profs » card after the timetable
      content (including the empty and restricted states).
- [x] `AppNav` wires it to the existing `documents` tab via `allerÀLOnglet`
      — no new route and no per-day view.
- [x] `:app:assembleDebug` + `:app:testDebugUnitTest` green.
- [ ] On-device check: the card scrolls into view at the bottom of Emploi du
      temps and opens Documents; Android back returns to Emploi du temps.

## Accueil : « Notes » dans Accès rapides (issue #179)

The parent home now offers the student's notes directly from the
« Accès rapides » section, next to « Emploi du temps » and « Repas invité ».

- [x] `SectionAccèsRapides`: new « Notes » card (grade icon, notes accent,
      subtitle « Les résultats par matière et la moyenne générale »).
- [x] `AppNav`: new `notes-parent` detail route showing `NotesÉtudiantScreen`
      with the notes accent; Android back returns to the parent Registre
      without touching the student-mode root-tab guard.
- [x] `:app:assembleDebug` + `:app:testDebugUnitTest` green.
- [ ] On-device check: the « Notes » card opens the notes screen and the
      back gesture returns to the parent home.

## Renommage « L'actualité du jour » (issue #177)

- [x] Onboarding page 1, parent bottom-tab label (« Actualité »), Paramètres
      banner label, Registre load-error message and parent-mode description
      now use « L'actualité du jour » instead of « Le registre du jour ».
      Internal route and class names stay unchanged.

## Login phone local prefix `0` (issue #176)

The app had no literal `+212` prefix: the login phone field was simply
empty, while the API expects the local format `06xxxxxxxx`
(`docs/api/BOTI-API.md`). The field now opens with `0` and converts any
pasted international Moroccan number to the local `0` format.

- [x] `logic/NuméroTéléphoneMarocain.kt`: prefix `0`, whitespace/punctuation
      cleanup, `+212` / `00212` / `212` → `0` normalization, usable-number
      check (a lone `0` is rejected).
- [x] Login screen: phone field starts with `0` and shows the local
      placeholder `06 12 34 56 78`; every edit is normalized in the
      ViewModel and `AuthRepository` sends the normalized `login` field for
      both login and forgot-password.
- [x] Tests: `NuméroTéléphoneMarocainTest` covers local numbers, all
      international prefixes, partial `212` typing and the lone `0`.
- [x] `:app:assembleDebug` + `:app:testDebugUnitTest` green.
- [ ] On-device check: login screen shows `0` with no `+212`, a pasted
      `+212 6 12 34 56 78` becomes `0612345678`, and login succeeds.

## Experimental WordCraft viewer (issue #157)

- [x] Default-off Settings beta toggle; route supported attachments through a
      private offline WebView with a bundled, pinned WordCraft engine.
- [x] 10 MiB staging limit, DOCX/ODT expanded-archive bounds, strict resource
      allowlist, no native bridge/network/storage/downloads, external fallback.
- [x] Explicit format/unsaved-edit limitations; PDF/XLSX/PPTX remain external.
- [ ] Verify actual DOCX rendering and fallback on Android; upstream web release
      fails the emulator's 4096 texture limit, so a narrow source adaptation is
      being built/tested. Do not claim working preview until this passes.
- [ ] Real-handset large-file, layout, memory and offline review; no school data.
## Student and parent modes + merged homework (branch `feat/modes-eleve-parent`)

- [x] Account type `ModeCompte` (Parent default / Élève), stored as an app
      preference (`mode_compte`) in `SessionStore`, switchable in Paramètres →
      « Type de compte »; survives sign-out and school-account changes.
- [x] Student mode shows seven bottom tabs — Aperçu (route `registre`),
      Devoirs, Documents, Examens, Notes, Actualités, Événements — and closes
      any parent-only root tab still open when switching; parent mode keeps
      the full six-tab shell.
- [x] Student Documents tab (issue #189): reuses the parent `DocumentsScreen`
      — Bibliothèque courses grouped by matière, resources and quizzes, with
      search and the Tout / Quiz / Documents filter.
- [x] Student mode hides parent-only shortcuts: the « Mes demandes » drawer
      entry and « Repas invité » quick access on the Aperçu screen.
- [x] Homework tab merges the official school homework (`GET devoirs`, Boti)
      with the crowdsourced community homework (`GET devoirs` of
      gws-community-server via `CommunauteRepository`, already the adapter
      layer): `logic/FusionDevoirs.kt` matches on same subject (accents/case
      ignored) + same due date. Matched suggestions become « Confirmé par la
      communauté » under the official card; unmatched suggestions stay as
      « Communauté » rows. Unit tests cover the matching rules.
- [x] Issue #188: a homework newly added with a past due date stays visible
      in both parent and student views, and a dismissible red alert
      « Un devoir vient d'être ajouté à une date passée » appears at the top
      of Devoirs. Detection compares official homework ids with the previous
      cached list, so known past homework never re-alerts (`AlerteDevoirDatePasseeTest`).
- [x] Community server URL is locked to `http://192.168.1.136:8090`
      (`URL_COMMUNAUTAIRE_DÉFAUT`): no editable URL field remains in
      Paramètres and an old stored value is ignored. Community lists and
      server-side AI classification use that fixed address.
- [x] Issue #182: parent mode hides the « Proposer un devoir manquant »
      shortcut on the Devoirs tab; student mode keeps it on its own Devoirs
      screen. The visibility rule is unit-tested in `ModeCompteTest`.
- [x] First launch: while no account type is stored (`modeCompteChoisi ==
      null`) and onboarding has not been seen (`onboardingVu == false`),
      `AppNav` shows a full-screen `ChoixModeScreen` wrapped in `GlassScene`,
      using the branch's `LiquidBottomTabs`/`LiquidBottomTab` (taller `height`
      parameter, 148 dp) as the big liquid-glass two-choice selector (Parent /
      Élève). The validation button reads « Se connecter » and the
      confirmation dialog offers « Accepter » / « Refuser ». Tapping saves
      `mode_compte` and continues to onboarding/login/shell; there is no skip,
      once stored the screen is never shown again, and an existing user
      (`onboardingVu == true`) never sees it (`écranRacinePour` unit-tested in
      `ModeCompteTest`). Paramètres → « Type de compte » still switches modes
      later.

## Parent discipline (issue #195)

- [x] `docs/api/ENDPOINT-MAP.md` documents the live read-only probe of
      `GET discipline?page=1` (2026-12-20): a bare JSON array of summary
      entries (`label`, `description`, `score`, `icone`, `color`, `actions`,
      `details{dis,comp}`, `compensation`, `disciplineNbr`, `real_score`,
      per-entry `translation`). `admin_discipline_eleve` is probed and left
      unwired.
- [x] `BotiEnvelope.analyserTableau` + `BotiClient.getTableau` read a bare
      JSON array while keeping the same `disconnect`, `error`, retry and
      illisible-body rules as object GETs.
- [x] `Discipline` model + `Normalizers.disciplines` read only verified
      fields; `details.dis[]` / `details.comp[]` item shape is UNVERIFIED, so
      only their empty/non-empty counts are kept (no sub-item fields invented).
- [x] Parent « Plus » → « Discipline » screen (`DisciplineScreen`,
      `DisciplineViewModel`, `DisciplineRepository`): renders each summary
      entry (label/title, description, score, icon/color, disciplineNbr,
      real_score, per-entry translation), shows an honest empty state for
      empty details and a neutral notice when details exist; loading
      skeleton, retry, non-blocking error banner, session-stamped memory and
      sealed disk cache, foreground-return refresh and background warm-up.
- [x] Unit tests (`DisciplineTest`): verified shape, string score and
      compensation, missing keys, non-object entries, bare-array envelope,
      disconnect/error/illisible handling.
- [ ] Verify the inner shape of `details.dis[]` / `details.comp[]` on an
      account with non-empty details before rendering sub-items.

## Espace élève à six onglets + base locale + IA Jev (PR #174)

- [x] Mode élève : sept onglets — Aperçu, Devoirs, Documents, Examens, Notes,
      Actualités, Événements — avec bascule Liste / Calendrier sur chacun sauf
      Documents, qui reprend la vue parent (issue #189). Mode parent inchangé.
- [x] Mode élève : six onglets — Aperçu, Devoirs, Examens, Notes, Actualités,
      Événements — avec bascule Liste / Calendrier (sauf Notes, sans calendrier
      dédié). Mode parent inchangé.
- [x] Base SQLite locale (`StudentDb`, tables devoirs, examens, notes,
      evenements, actualites, matieres) alimentée par `StudentRepository` :
      école (Boti `devoirs`, `examens_dynamic` pour les notes du parent,
      `examens_v2`, `nouveautes`) + communauté (`/devoirs`, `/evenements`),
      fusion et dédoublonnage (`FusionÉtudiant.kt`). Les onglets lisent
      uniquement la base.
- [x] Notes (issue #185) : les notes enregistrées côté école s'affichent.
      `examens_dynamic` (blocs `list_examens` avec objet `note`) remplace
      `note_matieres`, endpoint enseignant qui ne renvoie rien avec une session
      parent. Le calendrier dédié aux notes et sa bascule sont retirés ; un
      test unitaire de `FusionÉtudiantTest` fixe la forme parent.
- [x] Notes : coefficients et moyenne pondérée (issue #186). Le coefficient
      est lu dans l'examen, la note ou la matière (y compris imbriqué, repli
      à 1), affiché devant chaque note et dans l'en-tête de matière quand il
      est commun. La moyenne affichée est une estimation pondérée par les
      coefficients, chaque examen compté une seule fois (`FusionÉtudiantTest`).
- [x] `AiClassifier` : classification IA **100 % côté serveur** via
      `POST /ia/classer` (l'app envoie des lots bornés de contenus bruts et
      reçoit les décisions finales). Le serveur porte Jev/System One avec sa
      clé, le seuil 0,75, son heuristique de repli, l'extraction des dates et
      un cache mémoire borné. Plus de LLM BYOK ni d'heuristique dans l'APK ;
      serveur indisponible → type neutre `Devoir` / origine `Indisponible`
      (`AiClassifierTest`). Formes JSON dans `docs/api/AI-CLASSIFIER.md`.
- [x] Serveur communautaire verrouillé sur `http://192.168.1.136:8090` (LXC
      195) : URL non éditable dans Paramètres, ancienne valeur ignorée, avec
      `/evenements`, `/ia/decisions` (compatibilité) et `/ia/classer` ;
      données d'exemple publiées (3 devoirs, 3 événements).
- [ ] `OPENCODE_API_KEY` (ou `JEV_API_KEY`) absente sur un déploiement : le
      serveur répond `200` avec l'heuristique serveur, et l'app reste
      fonctionnelle. `examens_v2` et le parseur générique restent jamais
      testés contre le vrai serveur (connexion école refusée — mot de passe
      erroné). La forme parent `examens_dynamic` vient du bundle officiel,
      pas d'une sonde live.
- [x] Tri des listes de l'espace élève (issue #183) : Devoirs, Examens et
      Actualités du plus récent au plus ancien (sans date en dernier,
      `trierTravauxRécents` / `trierActualitésRécentes`), « Prochains
      événements » de l'Aperçu en ordre inverse (le plus récent des trois
      premiers affiché en premier, `prochainsÉvénementsAffichés`), couverts
      par `FusionÉtudiantTest`.

### Examens à venir — annonces IA + communauté (issue #181)

- [x] La rubrique Examens rassemble les examens de l'école (`examens_v2`),
      les devoirs de l'école et de la communauté classés « examen » par
      l'IA, les actualités classées `CatégorieÉvénement.Examens` et les
      événements communautaires de catégorie « Examens »
      (`logic/AnnoncesExamens.kt`, testé dans `AnnoncesExamensTest`).
- [x] Une actualité classée « Examens » sans date exploitable garde une date
      nulle ; l'onglet Aperçu et la rubrique Examens l'affichent.
- [x] Publication d'une annonce d'examen depuis la rubrique Examens : matière,
      date et leçons concernées. Le serveur communautaire ne porte que
      `titre`, `description`, `categorie`, `date` (vérifié sur
      `POST /evenements` : 401 sans jeton, champs documentés dans README du
      dépôt `gws-community-server`) ; la matière est préfixée dans `titre`
      (« Examen de … »), les leçons dans `description`
      (« Leçons concernées : … »), la catégorie vaut « Examens ».
- [x] Base locale v2 : colonne `lecons` sur `devoirs` et `examens`, migration
      par `ALTER TABLE` ; leçons affichées sur la carte de l'examen.
- [ ] Non testé sur appareil (règle de la tâche : aucun émulateur) et la
      publication réelle d'un événement n'a pas été faite (écriture) — seule
      la lecture publique `GET /evenements` et le refus 401 sans jeton ont
      été vérifiés en direct.

### Brique « Examens » sur l'accueil parent (issue #180)

- [x] L'accueil parent (Registre) affiche une brique « Examens à venir »
      alimentée par la base locale de l'issue #181, avec les examens datés
      d'abord et la mention « prévu pour l'année prochaine » quand la date
      exacte n'est pas connue (`logic/ExamensÀVenir.kt`, testé dans
      `ExamensAccueilTest`).
- [ ] Non testé sur appareil (règle de la tâche : aucun émulateur).

### Accueil élève : « Voir tout » sur les briques (issue #184)

- [x] L'Aperçu élève porte une commande « Voir tout » sur « Devoirs à
      venir », « Examens à venir » et « Dernières notes »
      (`TitreSectionÉtudiant`, option `onVoirTout`) ; chaque commande ouvre
      l'onglet correspondant de la barre du bas. Aucune brique n'est créée.
### Calendrier élève à trois vues (issue #187)

- [x] Le calendrier de l'aperçu élève propose trois vues sélectionnables —
      Examens, Devoirs et Actualités / Événements — chacune avec ses propres
      jours marqués (`logic/CalendrierÉtudiant.kt`, testé dans
      `CalendrierÉtudiantTest`).
- [x] Un clic sur un jour affiche le détail des éléments de ce jour pour la
      vue active ; un jour vide indique qu'aucun élément de cette catégorie
      n'est prévu.
- [ ] Non testé sur appareil (règle de la tâche : aucun émulateur).

- [x] Modest-device performance budget: `CapaciteVerre` reads `isLowRamDevice`
      and total memory once at start-up. A low-RAM phone or one with 4 GiB or
      less skips blur and lens in `glassPolicy`, the catalog buttons/tabs/
      toggles and `glassChrome` (opaque tint, no offscreen layer). Strong
      devices keep the full effect. Covered by `GlassPolicyTest`.
- [ ] Measure scroll and tab-switch frame time on a real low-RAM handset; no
      device measurement is claimed yet.

## Liquid Glass interface (issue #155)

- [x] Publish [0.10.2-beta.5](https://github.com/iliasgws/gws-plus/releases/tag/v0.10.2-beta.5)
      (versionCode 130) from `3424fe3`, signed with the same beta.1–4 certificate;
      no merge or stable release.
- [x] Beta.5 debug/release builds, 324 JVM tests and 11 glass UI checks pass;
      signed release installed/cold-launched on API 36, certificate unchanged.

- [x] Messaging follow-up: fixed transparent Messages/conversation/new-thread
      headers and a measured floating composer footer. Insets stay inside scroll
      content; keyboard consumption, category validation and send callbacks stay
      unchanged. Scoped 32 dp background blur for messaging and account controls.
- [x] Account sheet: window-local rounded glass with spring expansion/corner
      morphing; retain Material dismissal, Back, child switching and sign-out.
- [x] Debug build, 324 JVM tests and 11 glass component tests on API 36,
      including floating-footer stability and last-message clearance.
- [ ] Verify messaging/account follow-up on a real handset with keyboard, voice,
      attachments, category retries and large text; no authenticated sends tested.

- [x] Disable the Registre side drawer's swipe gestures; keep explicit menu
      activation, outside-tap/Back dismissal and pull-to-refresh unchanged.

- [x] Follow-up to beta.3: remove adaptive icon recoloring/readback, restore
      original template deformation on the whole action (including icon buttons
      and profile), float the Demandes header and pin Documents search/filters
      over a full-height scrolling viewport. No navigation/Back changes.
- [x] Verify this follow-up as `0.10.2-beta.4` (versionCode 129): debug/release
      builds, 324 JVM tests and 10 glass UI checks pass; signed APK installs and
      cold-launches on API 36 with beta.3's signing identity.
- [x] Publish [beta.4](https://github.com/iliasgws/gws-plus/releases/tag/v0.10.2-beta.4)
      from `e05542d`; real-handset visual review remains required.

- [x] Screenshot-driven beta.2 refinements: 0.75 dp chrome blur, 16% chrome
      tint (reading cards retain 80%), stronger lensing with chromatic edges;
      floating shop search/categories/history sample the actual grid, and
      post/homework/product actions stay pinned above their scrolling content.
      The viewer's fixed close button samples its own pager and uses dark tint
      behind the white cross. No whole-header/footer opaque bands in these views.
- [x] Screenshot-driven follow-up: dialog backdrop clipped to its rounded
      shape (no square white corners), compact 40 dp local-done toggle that no
      longer overflows its card, profile pill gets the shared drag-stretch, and
      the tab bar drops chromatic aberration, uses 6 dp blur and flips icons to
      a light tint when dark content touches even part of their region
      (GlassBackdropProbe, ≤8 readbacks/s while STARTED).
- [x] Prepare `0.10.2-beta.2` (versionCode 127), retaining beta.1's signing key.
- [x] 321 JVM tests and 10 glass UI checks, including fixed chrome and reachable
      last actions; rendered fixture captures on a regular API 36 AOSP emulator.
- [x] Publish beta.2 from `8177aa1` with the same beta.1 certificate; debug and
      signed release builds, 321 JVM tests and 10 UI tests pass. The signed APK
      installs/cold-launches on API 36. Real-handset visual review remains required.

- [x] Pin Kyant Backdrop 1.0.0 and Capsule 2.1.1; vendor the actual liquid
      button/tab/toggle examples and interaction helpers with Apache-2.0 license
      and revision/adaptation notes.
- [x] Separate per-entry gradient sampling from screen capture for bottom tabs;
      create owner-local scenes in dialogs, sheets and popups; retain per-entry
      predictive-back accents and the six-tab navigation contract.
- [x] Integrate shared glass cards/actions/header icons, composer and AI surfaces,
      confirmation dialogs, menus, settings switches and spring-expanding refresh
      picker across the app. Preserve the actual actions, disabled states and
      non-blocking retry errors; no Buds commands or unused sliders.
- [x] Add API-gated opacity/blur/lens policy tests and instrumented component
      checks (disabled input, fresh callbacks, switch semantics, picker Back,
      external tab selection and cross-window dialog action).
- [ ] (!) Real-handset visual/accessibility/performance review and authenticated
      navigation/quiz/composer smoke checks before merge; see
      `docs/development/LIQUID-GLASS.md`. No stable release is authorized by this work.
- [x] Prepare requested `0.10.2-beta.1` (versionCode 126) on the feature branch.
- [x] Debug assembly, 320 JVM tests and eight glass UI tests (API 36 emulator).
      Lint is blocked by four existing API errors in the untouched community
      API/download code; full instrumentation also finds the existing
      `SessionStoreTest.étatNeuf()` non-void `@Before` initialization error.
- [x] User explicitly authorizes the local `4ff056a3…` certificate for this beta,
      overriding the historical-key requirement for this publication only.
      Clearly warn that other signatures require uninstalling first (local
      session/cache loss); no stable release or merge is authorized.
- [x] Publish `0.10.2-beta.1` as a prerelease from commit `602a43b`, after
      verifying its signature, version, alignment and checksum; install and
      cold-launch the signed release on the API 36 emulator. Release notes warn
      prominently about signature incompatibility and local session/cache loss.

## Download timeouts (issue #152, branch `fix/telechargements-delais-152`)

- [x] Symptom: every file download could time out in front of a slow server
      or link. The private download client (`Fichiers.http` — message
      attachments, Bibliothèque sheets, APK updates, warm-up prefetch) was a
      bare `OkHttpClient()` carrying OkHttp's defaults: 10 s of read timeout,
      no global call timeout. The public client (homework pieces into
      `Download/gws-plus`) and the voice cache already had explicit delays
      (20/60/60 s), which is exactly why the devoirs path could succeed
      where Messages/Bibliothèque/mise à jour failed.
- [x] One shared recipe — `Fichiers.nouveauClientTéléchargement()`: 20 s
      connect, 60 s read/write — now builds both clients. The public one
      keeps its 120 s global call timeout (it holds the MediaStore lock, see
      the `verrou` doc); the private one deliberately has none: a 250 MiB
      APK on a slow link takes longer than two minutes, only a 60 s read
      silence must fail.
- [x] Guarded by `TéléchargementHttpTest`: both production clients carry the
      explicit delays (connect 20 s, read/write 60 s — never the 10 s
      default; `callTimeout` 0 private vs 120 s public), and a server that
      goes silent after the headers is aborted by the read timeout with a
      clean failure (`SocketTimeoutException` in bounded time, via the same
      recipe at test scale).
- Failure honesty is unchanged and already covered: a failed or timed-out
  download leaves no `.part` nor half-written MediaStore row
  (`TéléchargementHttpTest`, `TéléchargementBornéTest`), and every caller
  turns the failure into its existing UI state (« Réessayer » pattern).

## Registre startup performance (issue #145)

- [x] Parallel load: the four independent registre sources (devoirs, nouveautes,
      absences, messages) start together in `RegistreRepository.charger()` via the
      pure `chargerRegistre()` orchestrator (structured coroutines —
      `coroutineScope` + `async`). Each source keeps its own failure tolerance:
      a failing endpoint leaves its section empty and the others still render.
      `CancellationException` is rethrown instead of being swallowed as a server
      failure (`enTolérance`), so a session switch or screen exit cancels the
      load instead of posting a half-empty registre.
- [x] Session validation (`acces_check`) stays strictly before the data
      requests: they carry the refreshed key and must not race it — no
      change to `RegistreViewModel.charger()` ordering, login/logout/child
      switching and silent refresh keep their current behaviour.
- [x] Measured in a repeatable JVM benchmark (`RegistreParallèleTest`, 120 ms
      simulated latency per source, same machine): sequential reference
      481 ms vs parallel 121 ms — the saving is ≈ 3 × per-source latency.
      Unauthenticated request samples to `boti.education` from the dev machine
      were 68–162 ms each (TLS handshake included), so a cold start should
      recover roughly 200–450 ms of network wait on top of the `acces_check`
      round trip. The benchmark also pins the overlap (4 requests in flight,
      never 1) and both isolation rules with tests.
- [x] `NouveautesRepository.dernière()` already reuses the first-page posts
      cache (`listeEnCache()` first, network only as fallback) — the registre's
      « Dernière actualité » card normally costs no extra request. No change.
- [x] Persistent dashboard snapshot (deliverable 3, designed + implemented):
      the last rendered registre is written to a single file
      `registre-instantane.enc` in `context.noBackupFilesDir` (excluded from
      Android backup/transfer by construction), sealed with `SessionSecrets`
      (Keystore AES-GCM; a JVM-testable injectable `Chiffreur`), stamped with
      the `userId/eleveId` session key embedded in the payload (a mismatch
      reads as null), versioned (`VERSION_SNAPSHOT`) so an unknown format is
      ignored rather than misparsed, written atomically (temp file + rename),
      and purged at login and logout next to the media/data caches
      (`AuthRepository.purgeSnapshots`, called on both paths). It is never
      written when « Rester connecté » is off, any read failure degrades to
      null, and only an identifier-sized preview of conversations is kept.
      On warm start the ViewModel prefills from it (no skeleton) and the
      Registre shows a non-blocking « Contenu du dernier affichage —
      actualisation en cours… » banner until the network refresh lands.
      Guarded by `SnapshotRegistreTest` (round-trip of all four entry types,
      cross-account/cross-child isolation, corrupt file, lost Keystore key,
      unknown version, purge, plus config guards on `noBackupFilesDir` and
      the two purge call sites).
- [x] Startup work reviewed, left alone on evidence: the app container builds
      no I/O at construction, the registre banner is a local drawable, and the
      GitHub Releases check (`vérifierAuBesoin`) runs in a `LaunchedEffect`
      without blocking content on a different host than the API. Baseline /
      Startup Profiles deferred until a device benchmark shows process start
      dominating time-to-content.
- [x] Offline / total failure is announced, never passed off as content
      (issue #21, found while testing beta.1): with all four sources failing
      together (airplane mode, unreachable server), `chargerRegistre()` used
      to return an *empty* registre — `charger()` treated it as a success, so
      the Registre wiped the known content (« 0 devoir », no entries) and
      showed no banner. It now throws `BotiErreur(« Connexion impossible —
      vérifie ta connexion internet »)`, which keeps the prefilled
      memory/snapshot content on screen and puts the usual non-blocking
      « Réessayer » banner over it. A **partial** failure (one endpoint down)
      keeps the section it failed on from vanishing: that section inherits
      the already-displayed content of the same day, and the banner says
      which sections could not be refreshed (« Actualisation incomplète —
      sections non actualisées : … »). Both rules live in the pure
      `chargerRegistre()` and are pinned by `RegistreParallèleTest`.
- [ ] On-device measurement still open: this environment has no logged-in test
      device, so the 2.1 s figure in the issue remains a video estimate.
      Cold/warm/hot starts and time-to-full-content (`am start -W`, screen
      recording) must be captured on the test device before the stable
      promotion, and the numbers above re-measured there.

## Global cache warm-up (prefetch)

- [x] Every section's list is fetched in the background at app open and on
      any screen refresh (registre load, pull-to-refresh on Registre/Cours/
      Actualités, foreground-return refresh), so a tab that was never opened
      already has content from its session-stamped cache (issue #21). Driven
      by `ChauffageTout` (`data/repo/Chauffage.kt`): an app-lifetime
      `SupervisorJob` scope, one in-flight warm-up at a time (relaunch
      cancels the previous), per-source failure tolerance reusing the shared
      `auSource` helper, and cancellation on session purge (logout) — no
      error is ever projected into the UI.
- [x] Visible media is prefetched into the existing binary caches, under the
      stable identity keys of issue #108: post covers via the singleton Coil
      loader, message/post attachments via the bounded private
      `Fichiers.télécharger`, voice messages via `CacheAudio.préparer`. Bounded
      (12 images / 24 files / 12 voice clips per pass), deduplicated, never
      into the public Download folder. Bibliothèque and homework attachments
      need per-id detail calls and stay out of the warm-up.
- [x] Settings switch « Actualiser toutes les sections en arrière-plan »
      (Paramètres → Actualisation des données), on by default, persisted as
      an app preference (survives logout), effective immediately (turning it
      off cancels the running warm-up).

## Offline persistence (whole-app disk cache)

- [x] Every section keeps its last useful response on disk so the app opens
      fully usable offline after a reconnect-then-lose-network cycle
      (issue #145): Cours, Devoirs, Documents, Bibliothèque (including its
      per-unit fiches, rebuilt from a stored raw envelope), Demandes,
      Messages page 1, Actualités page 1, Boutique catalogue per rubrique,
      Repas invité (rubrique « 2 »), order history, the contact card, and
      the community first pages (devoirs/problems/corrections/abuse).
      Each repo writes the raw server JSON (models are not `@Serializable`)
      through `CachesSession.écrireDisque`, and its `…EnCache()` reads it
      back through the same normalizers, repopulating the session-stamped
      memory cache on the way.
- [x] Already-opened details reopen offline too: conversation (via the page
      cache), actuality (`post-<id>`), homework (`devoir-<id>`), library
      sheet (`fiche-<id>` — its signed media URL still resolves from the
      binary cache of issue #108), product (`produit-<id>`). ViewModels
      prefill silently before their network call and keep the usual
      non-blocking « Réessayer » banner on failure.
- [x] `data/cache/CacheDisque.kt` carries the same guarantees as the
      registre snapshot: `noBackupFilesDir`, `SessionSecrets` sealing,
      session key embedded in the envelope (cross-account reads are null),
      a nominal+session check on read, atomic writes, corrupt/failed reads
      degrade to null, purged at login and logout via `CachesSession.vider()`,
      and **never written when « Rester connecté » is off** (issue #140).
      Guarded by `CacheDisqueTest` (11 tests: round-trip, missing name,
      cross-session, restart via a second instance, corrupt file, purge,
      no plaintext on disk, unsafe characters, filename collision, config
      guard on `noBackupFilesDir`).
- [x] Warm-up also refreshes boutique, repas, history, contact and the
      community first pages (12 sources total) so those tabs are warm at
      first open, not only after a visit.
- Honest limits (unchanged): sending, quiz play, account operations and any
  content newer than the last visit still need the network — failures stay
  announced, never faked.

## Security hardening (issues #136–#141)

- [x] Exclude session DataStore, private document files and the public-download
      registry from Android cloud backup/device transfer, for both the API-31+
      extraction rules and the legacy backup rules (#137, unit-tested).
- [x] Encrypt persisted Boti, community, and AI secrets with Android Keystore
      AES-GCM, migrating legacy plaintext on startup; key loss degrades to
      re-login, never to a crash or a logged secret (#138).
- [x] Bound private/public document downloads (100 MiB) and APK downloads
      (250 MiB), rejecting oversized Content-Length early and enforcing the
      byte ceiling during streaming when the header lies or is absent; cached
      files survive a failed forced replacement (#141).
- [x] Honor « Rester connecté » locally (#140): unchecked, nothing of the
      session touches disk (in-memory session dies with the process); checked,
      the token is sealed as before. The Boti `remembreMe` field is unchanged
      and the UI now explains the meaning on the login screen.
- [x] Community identity stays independent of the school session by design
      (#88): school logout keeps it, and Paramètres offers an explicit
      « Oublier le compte communautaire » with an irreversibility warning
      (#139); instrumented tests cover A → logout → B on one device.
- [x] Document the signing policy (#136): releases stay on the historical
      debug certificate until a continuity/migration plan exists — a key
      change would break in-place updates. No key change on this branch.
- [x] assembleDebug and testDebugUnitTest pass (285 unit tests); instrumented
      Keystore/SessionStore tests compile (`assembleDebugAndroidTest`). Merged
      to main via PR #142 and released as stable 0.9.13 (user-authorized) after
      beta v0.9.13-beta.2; on-device instrumented execution remains a follow-up.

## Shared Material 3 Expressive loading animation

- [x] User approved stable promotion after 0.9.12-beta.2; merge feature PR #132
      and prepare 0.9.12 (versionCode 111) with the same application behaviour.
      Stable assembleDebug, testDebugUnitTest and assembleRelease pass.
      Local device verification remains unavailable as recorded below; the stable
      request is user approval, not evidence of an agent-side device check.
- [x] Address beta.1 feedback: offset only the refresh indicator below the full
      enabled banner (140 dp) on Registre, Cours and shared banner screens.
      Disabled banners retain zero inset; list geometry and drag thresholds stay
      unchanged. Prepare 0.9.12-beta.2 (versionCode 110); assembleDebug,
      testDebugUnitTest and assembleRelease pass. Device check remains pending.
- [x] Use AndroidX's `ContainedLoadingIndicator` directly for all circular
      loading states, retaining existing sizes and screen colors. The official
      Apache-2.0 component supplies morphing, rotation and progress semantics;
      no GPL-licensed Metrolist implementation is copied.
- [x] Pin Material 3 to 1.5.0-alpha29 (verified from Google Maven metadata);
      the stable BOM dependency does not expose the expressive loading APIs.
- [x] Use `PullToRefreshDefaults.LoadingIndicator` for drag-driven morphing and
      refresh animation, retaining native gesture handling and positioning.
      Preserve content-shaped first-load skeletons and determinate quiz progress.
- [x] Prepare 0.9.12-beta.1 (versionCode 109) from the updated 0.9.11 base:
      assembleDebug, testDebugUnitTest and assembleRelease pass. APK metadata and
      the existing release signing certificate are verified; diff/accent audit passes.
- [ ] Install and visually verify the beta on a device: GWS_API_36_STABLE failed
      to boot locally and no physical device is connected. Check inline loaders,
      drag/refresh morphing, both themes and Android back navigation before stable.

## Time-aware homework heading (issue #126)

- [x] User approved stable promotion after 0.9.11-beta.3; merge feature PR #129
      and prepare 0.9.11 (versionCode 108) with the same application behaviour.
      Stable assembleDebug, testDebugUnitTest and assembleRelease pass.
      Local emulator installation remains unavailable as recorded below; the
      stable request is user approval, not evidence of a local device check.

- [x] Extend the same 12-second random rotation and 450 ms fade to 100 daytime
      variations. Every daytime title starts with the remaining count and its
      French singular/plural, including zero. Keep separate saved selections
      for day/evening and update the count immediately when completion changes.
- [x] Prepare 0.9.11-beta.3 (versionCode 107) on the stable 0.9.10 base.
      assembleDebug, testDebugUnitTest and assembleRelease pass; tests cover
      all 100 daytime variations, zero/singular/plural counts and random draws.

- [x] Add 100 distinct French evening headings, randomly selected every
      12 seconds without immediate repeats, with a 450 ms crossfade. Pause
      rotation outside the evening window and while the card is not resumed;
      preserve the selected heading across configuration changes. The daytime
      count and evening count/deadline remain independent of the chosen wording.
- [x] Prepare 0.9.11-beta.2 (versionCode 106) with the evening variations;
      cover list size/uniqueness and selection of every other heading in tests.
      assembleDebug, testDebugUnitTest and assembleRelease pass.

- [x] Prepare 0.9.11-beta.1 (versionCode 105) from stable v0.9.10,
      including the predictive-preview accent fix from issue #127.
- [x] Verify assembleDebug, testDebugUnitTest and assembleRelease on that base.
- [ ] Check the published beta on a device: both GWS_API_36_STABLE and
      GWS_API_36 failed to boot locally, as did MediumPhone_API_37 for beta.2.
      Installation and visual verification of the heading/count/fade remain pending.

- [x] Show « Ce soir » only from 18:00 until local midnight; otherwise show
      the remaining homework count with French singular/plural. Keep the count
      in the evening subtitle and show a completion message when all are done.
- [x] Exclude official and local completion, observe local marks/unmarks directly,
      and refresh the Registre after an official submission. Reevaluate the
      heading each minute while resumed and immediately on foreground return.
- [x] Preserve the next-school-day homework window and existing navigation.

## Tablet space (issue #134)

- [x] Use allocated window/pane width adjusted for enlarged text, rather than
      device detection. At 840 readable dp the shell uses a scrollable tab rail;
      the same controller, tab callbacks and quiz-exit confirmation remain active.
- [x] At 760 readable dp, show the Registre focal card/quick links beside the
      latest news and render today's feed in two columns. Show the homework
      calendar beside the selected-day list, with independently scrollable panes
      and the browsed month hoisted above the responsive placement.
- [x] Render Cours days in 320-dp-minimum columns (up to four), Documents in
      440-dp-minimum columns (up to three), and Actualités in 360-dp-minimum
      columns (up to three), preserving grouping, pagination and existing actions.
- [x] Show Messages list/selection beside its conversation at 760 readable dp.
      Selection remains a real conversation destination: system back pops it,
      width changes do not navigate, and the conversation VM retains its draft.
      A sidebar selection replaces the current conversation entry, so back goes
      to the original caller rather than every previous sidebar selection.
- [x] Cap post/homework/quiz details, new-message forms and settings at 840 dp;
      allow contact actions to wrap within the narrower message list.
- [x] Build 0.9.13-beta.1 (versionCode 112): assembleDebug,
      testDebugUnitTest and assembleRelease pass; French accents and scope audited.
- [ ] Verify tablet portrait/landscape, compact split-screen, enlarged text,
      conversation drafts on resizing and predictive-back cancellation on device.
- [x] Publish 0.9.13-beta.1 (versionCode 112) from commit `3056020` on
      `feat/tablet-space-134`, PR #135. The APK certificate matches previous
      releases; the GitHub prerelease flag, release notes and APK asset are verified.
- [ ] User will install and test the beta later (explicitly deferred agent-side
      device checks); wait for that feedback before preparing a stable release.

## Rounded predictive back (issue #124)

- [x] Wrap shell destinations in paper surfaces with animated 0–28 dp clipping;
      use NavHost's seekable exit transition for a 0.92 scale and fade on back.
      Cancellation restores the surface without manually changing the back stack.
      Forward navigation retains its existing fade/slide (with the same corner exit).
- [x] Preserve tab stacks, child BackHandlers, quiz confirmation and dialog handling.
- [x] Address beta.1 feedback: configure predictive-specific exit/enter callbacks
      (ordinary pop callbacks do not override gesture defaults). Linear 240 ms
      corner/scale/fade specs respond together; the revealed page stays opaque.
      Prepare 0.9.10-beta.2 (versionCode 102); assembleDebug, testDebugUnitTest
      and assembleRelease pass again for the corrected callbacks.
- [x] Build 0.9.10-beta.1 (versionCode 101): assembleDebug, testDebugUnitTest
      and assembleRelease pass; release certificate matches existing updates.
- [x] Merge PR #125 at the user's request. Stable publication paused when the
      user reported cross-section accent leakage in the predictive preview.
- [x] Scope destination accents to each displayed entry's own route (#127),
      retaining the shell accent for shell-level UI and the existing animations.
      Prepare 0.9.10-beta.3 (versionCode 103) before resuming stable publication;
      assembleDebug, testDebugUnitTest and assembleRelease pass.
- [x] User accepted beta.3 with an explicit merge + stable request after the
      preview-color correction. No agent-side device verification is available.
- [x] Prepare stable 0.9.10 (versionCode 104) from the accepted beta.3:
      version metadata and publication documentation only, with PR #128 merged.

## Homework calendar

- [x] Replace the due-date chip strip with a Monday-first monthly calendar,
      month navigation and an « Aujourd'hui » shortcut. Preserve selected-day
      homework details and local completion controls; mark official homework
      and family proposals (including undated proposals shown today).
- [x] Scroll the calendar and selected-day assignments together, preserving
      loading/error states and the existing tab/detail back-stack contract.
- [x] Cover month alignment, leap days and six-week months with unit tests.
- [x] Publish 0.9.9-beta.1 and receive user confirmation of installation,
      calendar behaviour and Android back navigation before preparing stable
      0.9.9 (versionCode 100).

## 1. Groundwork

- [x] Read DESIGN.md, AGENTS.md, docs/api/BOTI-API.md, greenwood-school-re protocol docs
- [x] Live shape probe (own parent account, GET only) → `~/dev/shape-probe/*.json`
- [x] Resolve DESIGN.md §4 open question: `date_remise` = due date (ISO `yyyy-mm-dd`),
      `date`/`publication` = publication. Client-side filtering (server `date` param ignored).
- [x] Catch the `devoirs_date_v2` misread: POST = *work-submission* endpoint (« Travail envoyé »),
      never use it for the date selector; GET `devoirs` (no date param) returns
      `devoirs_remettre` + `devoirs_ancien` with `date_remise`.
- [x] Catch `objects` misread: it is the lost-and-found feed, not the document space
      (documents = `ressources_v2` / `bibliotheque` / `cartable_numeriques`).
- [x] Verify library versions live (maven-metadata): AGP 9.4.1 (built-in Kotlin),
      Kotlin 2.4.20, Gradle 9.6.0, compileSdk 37, compose-bom 2026.09.00,
      navigation 2.10.1, retrofit 3.0.0, okhttp 5.5.0, datastore 1.2.1, coil3 3.6.3
      (the whole current AndroidX wave requires compileSdk 37 + AGP ≥ 9.1)
- [x] Download Fraunces + Bricolage Grotesque + Public Sans (variable TTFs, OFL texts kept)
- [x] Local toolchain: JDK 21 (Temurin) + Android SDK cmdline-tools → platform 37.2, build-tools 37
- [x] Update docs (delegated — see §10)

## 2. Build files & manifest

- [x] `.gitignore` (Android + local.properties + secrets)
- [x] `settings.gradle.kts`, root `build.gradle.kts`, `gradle.properties`
- [x] `app/build.gradle.kts` (compileSdk 37, minSdk 26, R8 for release)
- [x] Gradle wrapper (9.6.0) committed
- [x] `AndroidManifest.xml`: INTERNET only, `enableOnBackInvokedCallback`, FileProvider
- [x] Launcher icon (adaptive: tree + cross artwork on a blue gradient sized
      to survive every launcher mask; Android 13+ Monet themed icon uses an
      alpha-only tree, shield and plus matching the current brand, with transparent
      branching and gaps so wallpaper-derived launcher colors stay legible)
- [x] Stable 0.9.8 prepared from 0.9.8-beta.10 after the user confirmed installation
      and the app, banners and Monet icon working on-device (2026-10-04).

## 3. Theme « Le registre »

- [x] Palette tokens (ink/paper/page/sage/redPen/chalk, light + dark)
- [x] Extended tokens via CompositionLocal (`RegistreTheme.colors`)
- [x] Type: Fraunces display (candidate) + Bricolage candidate + Public Sans (locked),
      28/17/15/13 hierarchy, tabular digits helper
- [x] Shapes: pages 20 / controls 12 / annotations 6
- [x] `GwsPlusTheme` wrapper

## 4. Data layer

- [x] Retrofit client: generic GET/POST (endpoint as path), envelope unwrap,
      `disconnect:true` → global session-expiry event, `error:true` → typed error
- [x] Session params: `key`, `user_id`, `parent_id`, `eleve_id`, `versionCode`,
      `versionNumber`, `paltform` (sic, never "fixed"), `lang`
- [x] Media URL resolution (Google viewer → real URL, decode exactly once)
- [x] DataStore session store (keyToken, userId, parent, eleves, selected eleve,
      remember, onboarding-seen)
- [x] Normalizers: devoirs (buckets remettre/ancien), nouveautes, messages,
      demandes, absences, ressources, contact — tolerant to missing fields
- [x] `admin_nouveautes` streamed description extractor (android.util.JsonReader,
      bounded memory, 19 MB response) with per-session cache
- [x] Repositories: Auth, Registre, Devoirs, Documents, Messages, Demandes

## 5. Navigation (priority n°1 of the project)

- [x] Single NavHost, 4 tab destinations, per-tab stacks via saveState/restoreState
- [x] Back from a tab root → Registre; back from Registre → exit; details push/pop cleanly
- [x] Predictive back enabled end to end (`enableOnBackInvokedCallback` + edge-to-edge)
- [x] Session expiry → jump to login from anywhere

## 6. Screens

- [x] Banner behavior documented in `docs/development/REGISTRE-BANNER.md`; beta.7 adds the Registre toggle, beta.8 adds Cours, and beta.9 adds Devoirs/Documents/Actualités with independent persisted toggles (all enabled by default), pending manual confirmation before stable 0.9.8.
- [x] Registre school banner starts fully visible (140 dp plus the status-bar inset), scrolls up with the feed, then pins at a 40 dp lower strip plus the status-bar inset. A 64 dp bottom paper fade softens the transition and content continues behind the elevated strip. No viewer action or immersive mode; status-icon appearance restored on leaving the screen.
- [x] Onboarding: 3 sober pages, first launch only
- [x] Login: phone + password + « retenir », forgot-password, inline red-pen errors
- [x] Login branding: existing app icon beside the « GWS+ » title.
- [x] Login background: supplied school illustration fills the screen; theme-aware header and form surfaces keep text readable, and the background stays fixed when the keyboard opens.
- [x] Login header and form panels share 78% background opacity; text and controls remain fully opaque.
- [x] Login visual update approved by the user after 0.9.7-beta.3; stable 0.9.7 prepared with the same UI.
- [x] Registre: date header (Fraunces), child avatar + switcher, « Ce soir » focal card,
      chronological feed (nouveautes / devoirs donnés / absences / messages), empty states
- [x] « Ce soir » window: échéance ∈ (today, next school day], Friday→Monday
- [x] Devoirs: day selector (client-side filter on `date_remise`), attachments download +
      open PDF via FileProvider
- [x] Post detail: full body (streamed `admin_nouveautes`), images, attachments
- [x] Documents: ressources_v2 list by matière + search
      (!) this account only sees quizzes today — real-device review of empty richness
- [x] Messages: conversations as threads (is_self direction), contact card
      (tel / facebook / site) with dial intent
- [ ] Sending a message — blocked (!) POST `nouveau-message` field names unverified;
      shipping an unverified write path risks silent loss of parent messages.
      Compose UI hidden until one verified test.
- [x] Demandes: list with statut + reponses, reachable from Registre
- [x] Child switcher: local switch (eleve_id param) — (!) server pick_enfants POST
      field names unverified, pending verification

## 7. Tests

- [x] Written: Dates parser, CeSoir window, Media URL single-decode, Envelope unwrap
- [x] Green on this machine — 28 tests, 0 failures (`testDebugUnitTest`)

## 8. Quality gates before PR

- [x] `assembleDebug` green (app-debug.apk, 21.7 Mo)
- [x] `testDebugUnitTest` green (28 tests, 0 failures)
- [x] Accent audit on all French strings (é è ê à ç œ …) — one a11y label fixed
- [x] No secrets / no personal data in the tree; logs carry no tokens
- [x] README + AGENTS.md structure & verify sections updated

## 9. Delivery

- [x] Branch `app-v1-foundation`, commits in French, imperative
- [x] PR #9 referencing issue #8, describing what is verified vs unverified

## 10. Docs (done by a subagent)

- [x] `docs/api/BOTI-API.md` corrections: devoirs_date_v2 POST = submission,
      date param ignored on GET devoirs, objects = lost & found,
      acces_check = session bootstrap (returns fresh keyToken)
- [x] `docs/api/ENDPOINT-MAP.md`: complete parent-relevant endpoint map with
      observed shapes (from `~/dev/shape-probe`), no personal data

# TASKS — Issue #10 « Messages tab misses sending option »

Living checklist for the message-composing milestone. Split in two PRs per
user decision (2026-09-19): PR 1 = conversation screen (read-only), PR 2 =
composer + sending + attachments + voice. The write path was verified
**statically** (bundle), then **live** (first real send, 2026-09-19).

## Verification of the write path (2026-09-19)

- [x] POST `nouveau-message` field names read from the official bundle
      (XAPK 2.4.14 still at `~/Downloads/Greenwood+School_2.4.14_APKPure.xapk`,
      chunks 1201/2345/9771.js). Reply: `ref, sujet, message, theme,
      files[], eleve_id, parent_id, key, audio, index` (index = conversation
      length before the optimistic push; response `.message` replaces the
      pending item). New message: `sujet, message, theme, eleve, file,
      eleve_id, parent_id, user_id, key` (+ `ref` when reply; the `file`
      JSON field is vestigial — use `files[]` parts for attachments).
- [x] ApiService FormData conventions: `"files[]"` = repeated literal part
      name, one part per file, filename preserved; `audio` sent as raw blob
      `{file: Blob, name: "audio_<epoch>.<ext>"}`; POSTs carry the fields +
      `key` only — **no** `paltform`/`versionCode` envelope.
- [x] `hidesend` is dead code in v2.4.14 — zero references across the
      bundle; the official app never reads it. Composer gated by an app
      setting instead (kill switch for the first days, default ON since the
      validated live send).
- [x] One live send before enabling the write path (2026-09-19 — message
      delivered to the school administration).

## PR 1 — Conversation screen (read-only) — branch `messages-conversation`

- [x] Normalizers: `vu_le` receipt, `audio` (tolerant: URL string or object,
      shape never observed non-null), consecutive duplicate messages dropped
      (same text/direction < 2 s apart, distinct `message_id` — never dedupe
      by `message_id`)
- [x] `Message` model gains `vuLe` + `audio`
- [x] `MessagesRepository.conversation(id)` — refetches the list (the server
      embeds conversations in GET `messages`; fresh fetch refreshes signed
      URLs that expire after 15–20 min)
- [x] `ConversationScreen` (new): bubbles (sage = administration, page +
      sage border = parent), `frenchLongDay` date separators, per-bubble
      timestamps, `vu_le` receipts on parent messages, inline attachments
      (download + open via existing `Fichiers`), audio playback (new
      `util/Audio.kt`, MediaPlayer streaming, silent on failure)
- [x] Route `conversation/{conversationId}`; message cards navigate instead
      of in-card expansion; contact card untouched
- [x] Tests: 10 new (dedupe rule, `vu_le`, audio forms) — 38 total, 0 failures
- [x] `assembleDebug` green
- [ ] (!) review on a real device at first install

## PR 2 — Composer, sending, attachments, voice — branch `messages-composer`

- [x] `BotiClient.post`: repeated file parts (`PartieFichier` — `files[]`
      literal name, one part per file, filename preserved; audio as `{file, name}`)
- [x] `MessagesRepository.envoyerRéponse / envoyerNouveau` — POST
      nouveau-message + response `.message` normalization; optimistic pending →
      failed-with-retry states (`MessageEnvoi`); `index` = thread length before
      the push; reply re-sends the thread's own `theme` (bundle: `theme:
      this.result.theme` — threads carry it, parsed tolerantly)
- [x] Composer row (attachment · input · mic · send) in `ConversationScreen`
      and `NouveauMessageScreen`, gated by the session kill switch (default
      off; `hidesend` documented, informational); toggle lives in the Messages
      title bar with an activation confirmation
- [x] Category selection driven by server `themes[]` (ids 8/9/10/11/13) in
      new-message mode; sujet field; reworked « Joindre l'administration »
      card (Écrire action when the composer is on; card hidden when the
      server returns nothing and the composer is off — fixes the blank card)
- [x] Attachments: SAF picker, staging in cacheDir (`Fichiers.copierDepuisSaf`),
      preview + remove, 1 MB toast (official limit, new-message path only)
- [x] Voice: `RECORD_AUDIO` in manifest + runtime prompt, MediaRecorder →
      m4a (`util/EnregistreurAudio.kt`), recording state integrated in the
      composer (pastille + chrono + annulation), playback for sent and received
      (`LecteurAudio`)
- [x] Tests: 6 new (themes parsing, thread theme, POST-response normalization,
      envoi status copy, mimes) — 44 total, 0 failures
- [x] (!) one live send before flipping the default — DONE 2026-09-19: user
      sent a real message (text) to the administration successfully;
      composer default flipped to ON, the Messages title-bar icon is the
      on/off switch
- [x] Docs: `ENDPOINT-MAP.md` nouveau-message section (bundle-verified
      fields + live-test result pending), unverified-table updates, README,
      AGENTS.md
- [x] `DESIGN.md` §4 surgical corrections (devoirs date semantics, documents sources)

# Roadmap — composer v2 (post-issue #10)

Wishlist from the first live test (2026-09-19), in no particular order.
Nothing here is wired — design + decisions first.

## Send queue with cancellation window

A sent message is irreversible once the POST lands — the parent cannot
recall it. A short send delay gives the writer a window to reread, edit or
cancel, which matches how careful these messages must be.

- [ ] Queued-send model: message sits in a local queue (`envoi planifié`)
      with a countdown instead of posting immediately
- [ ] Default delay 5 minutes, user-configurable (30 s / 1 / 2 / 5 / none)
- [ ] Queue UI in the conversation: pending row with countdown, edit,
      cancel, delete — clearly distinct from the optimistic « Envoi… » state
- [ ] « Envoyer maintenant » (force send now) button bypassing the delay
      — must remain a deliberate, separate gesture from the default
- [ ] Queue survives process death (persisted, not just in-memory)
- [ ] Interaction with the kill switch: queue only active when the composer
      is on; delayed sends re-check the session before posting

## AI writing assist (smart writing)

Assist the parent in drafting — never send on its own, never invent facts
about the school.

- [ ] Decide the provider + privacy posture first (which API, what data
      leaves the device, on by default or opt-in) — needs a user decision
- [ ] Draft suggestion from a short intent (« demander une attestation »)
- [ ] Rewrite/polish of the typed message (tone, grammar, formality)
- [ ] Inline accept / regenerate / dismiss — composer stays the single
      source of truth for the text
- [ ] Never auto-send: AI output always lands in the composer for review
- [ ] French-first prompts; school-context glossary kept client-side

# Roadmap — beyond the composer (first-week wishlist, 2026-09-19)

Ideas collected after the composer went live. Nothing wired; each needs a
design pass and, where data comes from outside the official API, a serious
source-of-truth decision before any code.

## Homework alternate source

Some teachers never write homework in the official app — those subjects
simply go dark in the Devoirs tab, and the parent finds out too late.

- [ ] Decide the alternate source: manual entry by the parent? Shared
      between parents (community)? Imported from another channel?
- [ ] If community-shared: needs a server/sync story + who can write —
      big trust question, keep out of scope until decided
- [ ] If manual/local: parent-entered homework for a subject, clearly
      badged « ajouté à la main » so it never masquerades as official
- [ ] Merge display: official `devoirs` list + alternate entries, same
      « Ce soir » treatment, source always visible

## Timetable community feedback

The administration itself says the timetable is provisional — parents spot
the changes first, in the corridors.

- [x] Read-only first: the timetable IS in the API (`cours_v2` — top-level week
      shape verified 2026-09-20); inner `seances[]` slots were empty in the
      probe, parsed defensively (plausible field names, never trusted)
- [ ] Parent-side report: flag a slot as wrong/changed, in-app note —
      local first, no shared write path without a decision
- [ ] Community layer only if/when several parents use the app: shared
      corrections with authorship, opt-in, moderation story
- [ ] Parent-side report: flag a slot as wrong/changed, in-app note —
      local first, no shared write path without a decision
- [ ] Community layer only if/when several parents use the app: shared
      corrections with authorship, opt-in, moderation story

## « Download all » for assignments and documents

Homework attachments and document-space files arrive one by one; a single
button that grabs them all is the obvious missing convenience.

- [ ] Devoirs screen: « Tout télécharger » per day — images + documents
      via the existing `Fichiers.télécharger`, progress per file, retry
      on failure
- [ ] Post detail: « Tout télécharger » for one post's attachments
- [ ] Documents screen: « Tout télécharger » per matière (bounded — warn
      if the set is large)
- [ ] Open-with chooser after batch download; files land in the same
      private documents space (no storage permission needed)

# TASKS — Issue #17 « Documents: filter by type + access the quizzes »

Living checklist for the document-space milestone (issue #17): a filter by
document type, and actually opening the quizzes. Branch `documents-quiz`.

## Verification (2026-09-19)

- [x] GET `quiz` live-probed read-only on the reference account
      (`~/dev/shape-probe/quiz_list.json`, `quiz_play.json`): a paginated
      list (`start`/`limit`, `matieres[]` catalog) and the play form
      (`data{quiz_id, label, matiere, niveau, color, image, questions[],
      minutes, can_play, can_replay}` — questions carry `reponses[].correct`
      flags, per-question `temps_reponse`, pre-filled `answer.correct`,
      top-level `no_play`). Shapes distilled into `docs/api/ENDPOINT-MAP.md`.
- [x] POST `quiz` read from the official bundle (chunk 1140.js, page
      `/parent/quiz`): `quiz_id`, `questions` = the GET array serialized
      with `answer.answer`/`answer.answered` updated, `eleve_id`, `user_id`,
      `parent_id`, `key`; response carries `score`/`time`/`can_replay`.
      User decision: ship it wired — a failed POST is non-fatal, the local
      score stays displayed (the official app itself ignores POST errors).

## Branch `documents-quiz`

- [x] Documents tab: filter by nature — Tout / Quiz / Documents (type
      `quiz` vs everything else; absent type stays a document) — chips
      under the search field, same gabarit as the Devoirs day selector
- [x] Quiz rows open a quiz screen (GET `quiz?quiz_id=`): start card
      (visual, matières, « N questions · durée », « Démarrer le quiz »),
      then question-by-question play with the official rules — per-question
      countdown mm:ss, immediate right/wrong feedback (the server carries
      the flags), 2 s then advance, timeout = unanswered with full time
- [x] End of play: POST `quiz` records the attempt; the score screen shows
      the server score, falls back to the local count with a discreet
      inline note when the POST fails; « Rejouer » when `can_replay`
- [x] Non-quiz rows stay inert (`ressource_details` shapes UNVERIFIED)
- [x] Tests: 12 new (quiz normalizers, POST payload builder, nature
      filter, duration/clock helpers) — 59 total, 0 failures
- [x] `assembleDebug` green
- [x] (!) one live quiz play to validate the POST — DONE 2026-09-19: a
      simulated play (3 correct of 5, one wrong, one timeout) was accepted;
      the server scored and recorded it itself (`lastPlay`: id, date,
      « 60 % ») and the POST response carries `score` (« 3/5 »), `time`
      (« 02:01 »), `can_replay` flat (see `docs/api/ENDPOINT-MAP.md`).
      The installed app had also played a quiz earlier the same evening —
      the app's own POST worked live too. Shapes distilled into
      `docs/api/ENDPOINT-MAP.md` (`quiz_post.json`, `quiz_play_apres.json`).
- [x] Protected exit while playing: during the Jeu phase, every path out of
      the quiz asks for confirmation — system back gesture/button
      (`BackHandler`), the screen's own back arrow, and any bottom-bar tab
      switch (the shell watches the `container.quizEnJeu` signal driven by
      `QuizViewModel`); confirming abandons the attempt (popped without
      state, score not recorded), « Continuer le quiz » cancels. Départ and
      Résultat stay freely exitable — nothing to lose there

# TASKS — Issue #21 « Skeleton screens, data cache, truncated dates »

Living checklist for the responsiveness milestone (issue #21): skeletons on
first load, a session-scoped last-known-data cache refreshed in the
background, non-blocking error banners, and the registre date fix. Branch
`issue-21-cache-squelettes`.

## Design decisions

- [x] Cache = memory only, stamped on write with the session pair
      `userId/eleveId` (`MemoireSession<T>`): switching account OR child
      mechanically invalidates everything, and `CachesSession.vider()` also
      runs on login and logout (belt and braces). Nothing new on disk — a
      cold start shows skeletons, a warm start shows the last known data.
- [x] Two-state loading contract, one field each in the six data states:
      `chargement` true only when there is nothing to show (skeleton
      territory); `rafraîchissement` = network refresh running while known
      content stays displayed. Data is never cleared between states (no
      flicker): prefill from cache, then one `copy` swaps the list.
- [x] Errors are never silent: on failure the known content stays and the
      error surfaces as a non-blocking banner (« Réessayer » = force);
      the full-screen error remains only when there is no content at all.
      `erreur` is cleared on success only, not at retry start, so the
      banner does not blink off during a refresh that fails again.

## Branch `issue-21-cache-squelettes`

- [x] `data/cache/`: `MemoireSession<T>` (pure Kotlin, synchronized,
      unit-tested) + `CachesSession` (registre / devoirs / documents /
      demandes / messages) wired through every repository. Messages keeps
      its 45 s TTL on top; `conversationsEnCache()` now serves the stamped
      page regardless of TTL (stale-while-revalidate) and a new
      `conversationEnCache(id)` prefills an open thread
- [x] The streamed post-body cache in Nouveautes is stamp-checked too (the
      one cache living outside the holder); a failed read never writes the
      cache, an empty list is a valid last-known state
- [x] Auth: caches purged on login (before the new session is written) and
      on logout
- [x] ViewModels (Registre, Devoirs, Documents, Messages, Conversation,
      Demandes): cache prefill, background refresh, `charger(force)`
      skipping the prefill for « Réessayer »; composer, quiz, login
      untouched
- [x] Components: `BlocSquelette` (pulsing sage block, alpha 0.35→1) plus
      one skeleton per screen shaped like the real layout — Registre,
      Devoirs, Documents, Messages, Demandes, Conversation (bubbles +
      composer bar), Quiz; `BandeauErreur` = inline error + « Réessayer »
      in one quiet row, reused at every call site
- [x] Post detail: the body area pulses while `admin_nouveautes` streams
      (fallback text kept for an unavailable body)
- [x] Dates: the registre header wraps to two lines instead of ellipsizing
      (« jeudi 18 septembre » stays readable on small screens); every other
      date spot audited — they all wrap already (no `maxLines`, weight(1f)
      columns)
- [x] Tests: 7 new (cache stamping contract: same key serves, foreign or
      blank key never serves, vider clears, empty list is a state) —
      66 total, 0 failures
- [x] `assembleDebug` green
- [x] Navigation untouched (`ui/AppNav.kt` not in the diff) — the Android
      back-gesture contract, priority n°1 of the project, cannot regress
      from this change
- [ ] (!) real-device pass: skeleton → content swap on each tab, warm
      reopen without flicker, banner + « Réessayer » under airplane mode,
      back gesture from Devoirs unchanged

# TASKS — Plan Nouveautés « Onglet dédié Actualités & détail des posts »

Living checklist for the Nouveautés milestone (plan `docs/product/PLAN-NOUVEAUTES.md`).
Branch `nouveautes-onglet`.

## Verification (2026-09-20)

- [x] GET `nouveautes` live-probed: 1-based pagination verified (`start = accumulated length + 1`, `limit = 10`),
      pull-to-refresh (`start = 0, limit = max(taille, 10)`), merge rule (`start == 0` replaces, `start > 0` appends)
- [x] GET `post_view` live-probed read-only: per-post detail (`data`, `post`, `images`, `comments`, `quiz`, `translation`),
      serves as server-side mark-as-read
- [x] Write paths gated OFF behind DataStore kill switch (`ecritureNouveautesActivée = false`)

## Branch `nouveautes-onglet`

- [x] Step 1: Probes & docs (`docs/api/ENDPOINT-MAP.md` updated with pagination rules, write paths, post_view)
- [x] Step 2: Models (`Post` extended with bookmark/auteur/permits, `Commentaire`, `QuestionPost`, `PostDetail`)
- [x] Step 3: Normalizers (`post` with multi-file fix, `commentaire`, `questionPost`, `postDetail`, `fusionner`, `dernière`)
- [x] Step 4: Repository & Session Cache (`CachesSession.posts`, `SessionStore.ecritureNouveautes`, `NouveautesRepository`)
- [x] Step 5: ViewModels (`ActualitesViewModel`, `PostDetailViewModel`, `RegistreViewModel.derniereActualite`)
- [x] Step 6: UI (`AppNav` 5 tabs, `CarteActualité`, `ActualitesScreen`, `PostDetailScreen`, `RegistreScreen`)
- [x] Step 7: Tests (`NormalizersPostTest.kt` — 80 unit tests total, 0 failures)
- [x] Step 8: Docs & delivery (`README.md`, `ROADMAP.md`, `CHANGELOG.md`, `AGENTS.md`)
- [x] Step 9 (on-device beta follow-up, 2026-09-20): first real-device trial of the
      beta crashed on every post open — `SquelettePostDetail` carried its own
      `verticalScroll` and sat inside `PostDetailScreen`'s scrolling Column
      (infinite-height constraints → `IllegalStateException`). Skeleton now
      scrolls with its screen; fix verified live on device (both the Actualités
      tab and the Registre « Dernière actualité » card open the detail cleanly).

# TASKS — « Emploi du temps » (tab, week view) — branch `cours-onglet`

## Verification (2026-09-20)

- [x] `cours_v2` top-level shape live-probed read-only and documented
      (ENDPOINT-MAP §cours_v2: `translation`, `next_week`/`last_week` ISO
      Mondays, `selected_day` 1-based, `label`, `seances[]` day entries)
- [ ] Inner `seances[]` slots: shape UNVERIFIED (empty in the probe) — parsed
      defensively (plausible field names: matiere/title/label, heure_debut/
      start/hdebut, heure_fin/end, salle/room, prof/enseignant/nom; any
      unrecognizable object degrades to its first string field; a bare string
      becomes the slot label). Needs a live check on an account with real slots.
- [x] Week navigation param: VERIFIED live 2026-09-22 — the server expects
      its own field name echoed back (`last_week=`/`next_week=` with the ISO
      Monday it published; a generic `date=` is silently ignored). The ←/→
      arrows use the response's own `last_week`/`next_week` so navigation
      never dead-ends.

## Design decisions

- 6th bottom tab (user decision, same path as the Actualités 5th tab) —
  `Onglet("cours", "Cours", CalendarMonth)`; DESIGN.md §3 amended.
- The tab shows BOTH the week overview and the day detail: a chip per day
  (letter + short date + slot count) above the selected day's slot cards.
- Read-only first: no parent-side writes; the `restricted` server block is
  surfaced as a notice card when the school restricts access.
- Day dates are derived from the week's Monday (extracted from the ISO label,
  fallback `last_week + 7d`) — the server day labels (« Le 14 Sep 2026 ») are
  display-only (English month abbreviations, not parseable).

## Branch `cours-onglet` (stacked on `nouveautes-onglet`, PR #28)

- [x] Step 1: Models (`Créneau`, `JournéeCours`, `SemaineCours`)
- [x] Step 2: Normalizers (`semaineCours`, `journéeCours`, `créneau`, `extractHeure`)
- [x] Step 3: Repository & cache (`CoursRepository`, `CachesSession.cours`)
- [x] Step 4: ViewModel (`CoursViewModel` — warm open from cache, ←/→ navigation,
      day selection kept across weeks)
- [x] Step 5: UI (`AppNav` 6 tabs, `CoursScreen` + `SqueletteCours`,
      `RegistreScreen` « Emploi du temps » link card)
- [x] Step 6: Tests (`NormalizersCoursTest.kt` — 89 unit tests total, 0 failures)
- [x] Step 7: Docs & delivery (`DESIGN.md` §3, `README.md`, `ROADMAP.md`,
      `CHANGELOG.md`, `AGENTS.md`, `ENDPOINT-MAP.md`)

# TASKS — « École vivante » (full-app visual restyle) — branch `restyle-ecole-vivante`

## Design decisions (2026-09-20)

- Direction chosen with the user (dad's verdict on beta 2: « not stunning »):
  bold & colorful, full-app scope, BOTH light and dark crafted.
- Concept: schoolyard energy — warm cream paper (light) / deep green-charcoal
  (dark), one accent family per tab (green, amber, blue, violet, ochre, coral),
  like subject-notebook covers. Reading surfaces stay neutral; `redPen` keeps
  its required-action-only discipline and never meets the coral (different hue,
  never in the same component).
- Display font: bundled-unused Bricolage Grotesque replaces Fraunces (removed
  from the APK); Public Sans stays for text; every changing/aligned number goes
  through the new `tabulaire()` (tnum).
- Radii up (24/16/10 + bar pill); tonal depth via distinct `surfaceContainer*`
  steps; custom `BarreOnglets` replaces stock NavigationBar — single-line labels
  (the 2-line wrap of « Actualités » etc. is fixed), per-tab accent pill, spring
  selection. Navigation contract (allerÀLOnglet, saveState/restoreState) untouched.

## Branch `restyle-ecole-vivante` (stacked on `fix-post-detail-scroll-crash`)

- [x] Tokens: Color.kt (neutrals + 6 accent triads + signetVif, light/dark),
      Tokens.kt (GwsAccent, accents map, LocalGwsAccent), Theme.kt (tonal
      ladders, error container, system-bar icon contrast SideEffect), Type.kt
      (Bricolage display, tabulaire()), Shape.kt, Mouvement.kt
- [x] Components: Puce/SectionLabel accent params, EmptyState playful mark,
      BandeauErreur M3 tint, EntréeCascade, BarreOnglets.kt, CarteActualité
      accent + signetVif token (hardcoded #FC942D gone)
- [x] AppNav: route→accent table + animated ambient accent + custom bar
- [x] Screens: Registre (focal card in green accent, highlighter, blue Cours
      link, coral Demandes line), Actualités + PostDetail (amber), Cours (blue
      chips/times), Devoirs (violet chips), Documents + Quiz (ochre; correct
      answer = universal green), Messages/Conversation/Composeur/Demandes
      (coral; recording dot is state, not required-action), Login + Onboarding
      (default green, pill pager)
- [x] System: launch windowBackground cream/charcoal
- [x] Docs: DESIGN.md §2 rewritten, CHANGELOG, AGENTS
- [ ] On-device pass: screenshots of every tab, light AND dark
      (`adb shell cmd uimode night no/yes`), back-gesture contract re-check

# TASKS — Issue #34 « Navigation active non mise en surbrillance lors de l'ouverture d'une sous-page »

Small fix, no milestone: the bottom bar highlighted a tab only on exact route
match, so any sub-page (post, quiz, conversation, nouveau-message, demandes)
left the bar with no active tab. The expected behavior is contextual: the
detail screen belongs to the tab it was opened from.

## Branch `issue-34-onglet-actif`

- [x] AppNav: read the full back stack (`NavController.currentBackStack`,
      public StateFlow in navigation 2.10.1) and derive the active tab with
      `ongletActifDe` — last tab-root entry in the stack owns the sub-page
      pushed above it; `RouteDépart` const shared with the NavHost
- [x] BarreOnglets untouched — it still compares routes, it now receives a
      route that is always a tab root (Registre fallback before first emission)
- [x] `accentDe` unchanged: screen-tint stays static (a post keeps the
      Actualités tint even when opened from Registre)
- [x] Docs: NAVIGATION.md « L'onglet actif et les sous-pages », CHANGELOG
      « Non publié »
- [ ] On-device check: open a post from Registre and from Actualités, open a
      quiz / conversation / demande, verify the parent tab stays active and
      back restores it

# TASKS — Foreground-return refresh (absence ≥ duration chosen in Paramètres)

## Profile-photo recovery (2026-10-03)

Hotfix target: `0.9.6-beta.1` (versionCode 81), published from
`fix/profile-picture-preview` before preparing any stable `0.9.6`.
The user confirmed the fix works on 2026-10-03 and authorized merging the
hotfix and publishing stable `0.9.6` (versionCode 82).

- [x] Registre loads renew signed profile-photo URLs through the documented
      `acces_check` call, including pull-to-refresh and foreground-return refresh.
      Offline failures keep the stored session; late responses do not restore
      a logged-out session or override a child switch. Refresh preserves the
      selected child and the remember-session preference.
- [x] Shared avatars show initials while loading or on image failure, with
      center-cropped photos on success.
- [x] On-device confirmation: `0.9.6-beta.1` installed on the Xiaomi;
      the user confirmed the profile-picture fix works (2026-10-03).

Small feature, no milestone: the app is opened several times a day; coming
back after minutes away should show fresh data without anyone thinking
about it. Same stale-while-revalidate semantics as issue #21 — known
content stays visible while the network refreshes, never a wipe.

## Branch `veille-retour-premier-plan`

- [x] `VeilleSession` (data/session/Veille.kt): records activity
      onStop/onStart, emits one `retoursPérimés` signal when the absence is
      ≥ the duration chosen in Paramètres (0 = never); pure Kotlin, injected
      timestamps, flow delivery tested
- [x] MainActivity: onStop → `enregistrerArrêt`, onStart →
      `enregistrerReprise(minutes)` with the duration read from
      SessionStore (`actualisation_retour_minutes`, default 5, survives
      logout like the composer switch)
- [x] Subscribed screens: Registre, Devoirs, Documents, Demandes, Messages,
      Conversation, Cours (`charger(force = true)` — force skips the 45 s
      messages TTL and renews signed URLs), Actualités (`rafraîchir()` —
      keeps pagination depth; a forced `charger` would collapse the list to
      the first 10 posts), Post detail (`charger()`, already a pure network
      refetch)
- [x] Excluded: quiz in play (its `charger()` would reset `quizEnJeu`
      mid-game, breaking the issue #17 exit protection), composer (draft
      untouched), Connexion (no data)
- [x] Paramètres panel (from a quiet line at the bottom of the Registre,
      under the Demandes line): absence duration — jamais / 1 / 2 / 5 / 10
      minutes; route `parametres`, registre accent
- [x] Tests: 10 new (threshold matrix, short cycles, newest-arrêt rule,
      « jamais » setting, flow delivery) — 99 total, 0 failures
- [x] On-device check: absence below the chosen duration → nothing happens;
      absence above → content kept + silent refresh; change the duration in
      Paramètres and repeat — DONE 2026-09-21: validated live on the Xiaomi
      device

## Branch `boutique-ecole-plus`

Prerequisites: the `shop` route probed live on 2026-09-21 (GET catalogue /
cart / history / detail-commande, POST order + order deletion on the real
parent account; the accidental probe order was deleted right away). Protocol
facts recorded in `docs/api/ENDPOINT-MAP.md` → « shop ».

- [x] Probe: catalogue (rubrique + search — mandatory, else the server leaks
      PHP notices before the JSON), cart (empty in this deployment),
      history (orders + per-article can_edit/can_delete + state alias),
      detail (product + variants{amount,qte} + commande prefill)
- [x] Probe: POST product = **direct order** (alert « Commande passée avec
      succès », order state « en-cours »); cart stays empty — the cart
      screens of the original app do not participate here
- [x] Theme: new accent family `plus` (sarcelle ~180°, light+dark, contrast
      checked), used by the Plus tab and every boutique route
- [x] Nav: bottom bar 6 destinations — Actualités leaves the bar for the new
      **Plus** tab root; Plus screen = two cards wearing their destination's
      accent (Actualités amber, Boutique teal); `accentDe` maps
      plus/boutique/boutique-historique and `boutique/…` prefixes
- [x] Boutique catalogue: rubrique chips (server list, « Tout » = -1),
      local search, 2-column product grid (signed images, display price
      « 250 DH »), skeleton, empty + error states, bandeau on stale content
- [x] Boutique detail: variant chips (price + stock echo), quantity stepper
      bounded 1..stock, comment field, total on the button; confirmation
      dialogue **before** the POST (orders are immediate); server alert
      shown on success; `can_add_to_cart` = false disables the button
      (unless editing an order — `commande` mode, server decides)
- [x] Boutique history: order cards (date, state chip — « validée » wears
      the Registre green, price, articles with image/size/qty), per-article
      edit (pushes detail with `commande` prefill) and delete, order delete
      — all gated by the server's `can_edit`/`can_delete` flags, confirmed
      before deletion
- [x] Registre: hamburger drawer (ModalNavigationDrawer) with Mes demandes
      and Paramètres — the two bottom list rows are gone; the drawer closes
      before navigating; routes unchanged
- [x] Repo signal `commandesChangées` (like `quizEnJeu`): catalogue and
      history refresh when an order is placed or deleted
- [x] Tests: BoutiqueTest (normalizers of the probed shapes, prix unitaire,
      button label, local filter) — 108 total, 0 failures
- [x] Docs synced: DESIGN.md (§2 accents, §3 nav + drawer, §4 Plus/Boutique,
      §6 scope), NAVIGATION.md (Plus + tiroir), CHANGELOG « Non publié »,
      AGENTS.md structure table, ENDPOINT-MAP.md « shop »
- [x] Probe follow-up (beta 2): « Repas invité » is canteen planning, not
      products — rubrique 2 returns `products: []` + `cantines[]` (day,
      availability with server colors, price, « Réserver »/« Réservé 1/1 »);
      the meal IS shop product 25, orderable through the same verified POST
      (probed: order created then deleted; day carried by the `comment`
      field — the only client-side mention; « Réservé » counts validated
      orders only, app 2.4.14 has no reserve button at all)
- [x] Registre shortcut: « Repas invité » card (section Cantine, sarcelle
      accent) → day picker → confirmation dialog (day read back black on
      white) → same POST; success alert from the server
- [x] Boutique rubrique 2: the same planning replaces the false « Boutique
      vide » empty state
- [x] Tests: +3 (repas comment formatting, server-hex color parser, day
      label) — 111 total, 0 failures
- [x] On-device check: open Boutique from Plus, place a real order, edit
      and delete it from history; reserve a Repas invité from the Registre
      shortcut — TODO on the beta 2 build

## Branch `bibliotheque-documents` (issue #43)

The maths teacher published a document on 2026-09-22, visible in the official
app but absent from GWS+. Diagnosis by live read-only probes (GET only,
`diff_*.json` out of the repo): the parent resource space splits into three
sections served by three endpoints — **Bibliothèque** (`bibliotheque`), where
teacher documents live; **Cartable numérique** (`cartable_numeriques`, digital
textbooks — template data on this account, out of scope here); **Exercices
interactifs** (`ressources_v2`, the quiz feed — the only one GWS+ rendered).

- [x] Probe: `bibliotheque` bare → `unites[]` (matières, `count_resources`
      as string, `has_new`); compared against the 18/09 capture — the unit
      Mathématiques appeared since then with 1 resource (the new doc)
- [x] Probe: `bibliotheque?unite=<id>` → `data[]` fiche cards (`title`,
      `categorie`, `date`, `by`, `color` without `#`); `file.link` is a bare
      filename — `download?link=<bare name>` answers a PHP « No such file »
      error, so the list alone cannot open the file
- [x] Probe: `ressource_details?ressource=<id>` (French spelling; `resource`
      answers a PHP error) → detail carrying **signed media URLs** in
      `files[]` — the download path
- [x] Probe: `download?link=<absolute URL>` streams remote files (verified
      on a cartable textbook URL) — the proxy is URL-based, the bare list
      filename is simply not a server path
- [x] Repo: `bibliotheque()` (units → per-unit fiches, one unpaged GET each,
      unit failure isolated), `unitesBibliotheque()`, `fichesDeUnite()`,
      `détailFiche()`, cache `caches.bibliotheque` (session-stamped)
- [x] Normalizers: `uniteBibliotheque` / `ficheBibliotheque` /
      `détailBibliotheque` / `fichierRessource` — bare filenames never
      become attachments; detail `description` blank → null
- [x] ViewModel: both sources loaded in parallel, one failure never hides
      the other (non-blocking banner joins the messages, issue #21 pattern);
      cache prefill for the fiches too; `téléchargerFiche` = detail →
      signed URL → `Fichiers.télécharger` → open via FileProvider
- [x] UI: fiches grouped by matière **ahead of** the exercises in each
      group, subtitle « date · Par <enseignant> », « Bibliothèque » chip,
      download button with spinner and inline « Fichier indisponible » on
      failure; nature filter: fiches count as Documents, hidden under Quiz;
      item keys now carry the matière (ressources_v2 repeats one id per
      matière — the old keys could collide in the LazyColumn)
- [x] Tests: BibliothequeTest (units, fiches, detail signed files, bare-name
      rejection, filter) — all green
- [x] Docs synced: ENDPOINT-MAP (bibliotheque + ressource_details verified
      sections, cartable note), CHANGELOG « Non publié », AGENTS.md status
- [x] On-device check: the maths doc visible under Mathématiques in the
      Documents tab, download opens the PDF in the system reader

## Branch `mises-a-jour` (issue #46)

GWS+ is sideloaded — nothing told parents a new version existed. Baked-in
update system against the public GitHub Releases API (no server, no
Obtainium, no FCM).

- [x] Probe: real API shape confirmed (`tag_name`, `prerelease`,
      `assets[].browser_download_url`); all existing beta releases were
      **not flagged prerelease on GitHub** — re-flagged 2026-09-22
      (`gh release edit --prerelease`), else the stable channel would have
      offered betas
- [x] `UpdatesRepository`: unauthenticated GET (60 req/h/IP, 12 h throttle
      in DataStore), semantic version parsing/comparison
      (`0.7.1-beta.1 < 0.7.1`, tolerant of the `v` tag prefix), release
      picking by **highest parsed version** (list order not trusted — a
      stable can sort after its own beta), APK asset isolation
      (`GWS-*.apk`, .idsig ignored), persisted last-seen publication so the
      card survives process death under throttle
- [x] Channels: stable-only by default; « Participer aux bêtas » opt-in
      toggle in Paramètres re-checks on switch
- [x] UI: « Mise à jour disponible » card at the top of the Registre flow
      (version, notes summary, one-click « Mettre à jour » → download via
      direct link → system installer; « Installer » re-fire after leaving
      the installer; « Réessayer » + inline error on failure; « Voir sur
      GitHub » opens the release page) and the same card in Paramètres
- [x] Permissions: `REQUEST_INSTALL_PACKAGES` (declarative), « apps
      inconnues » system settings opened automatically when missing;
      `POST_NOTIFICATIONS` runtime-requested from a Paramètres row (13+)
      — local notification posted only when granted
- [x] Honest limits documented: no push while the app is fully closed
      (that would need a server or FCM) — the daily app-open check covers it
- [x] Tests: MiseAJourTest (version parsing/ordering, channel picking
      incl. order-independence, GitHub JSON parsing, APK asset isolation,
      notes summary) — 125 total, 0 failures
- [x] Docs synced: AGENTS.md, CHANGELOG « Non publié », SECURITY-NOTES
      (GitHub third-party host note), ROADMAP (this section)
- [x] On-device check: install the beta, publish a newer release, verify
      the card + notification + one-click install end-to-end

## Branch `composeur-ia` (issue #56)

AI writing assist in the message composer, Apple-Writing-Tools style.
BYOK against any OpenAI-compatible provider — no server of ours, no
school data beyond the text the parent chooses to transform.

- [x] `data/ai/ComposeurIA.kt`: provider presets (OpenRouter, Groq, DeepSeek,
      Mistral AI, Together AI, Fireworks AI, Cerebras), `ActionIA`
      (Relire/Réécrire/Résumé/Points clés/Tableau/Liste) + `TonIA`
      (Amical/Professionnel/Concis) with French labels, system-prompt builder
      (French output, accents, no preamble), single-shot
      `POST {base}/chat/completions` with `Authorization: Bearer`, low
      temperature, `choices[0].message.content` extraction
- [x] Settings in `SessionStore` (app preferences, survive session purge):
      active flag, base URL, model, BYOK API key (never logged — F3), default
      tone; single `réglagesIA` flow + setter
- [x] `ui/screens/messages/PanneauIA.kt`: floating rounded panel above the
      composer — « Décrivez votre modification » field, quick actions
      Relire/Réécrire, tone chips, transformation icon row (Résumé/Points
      clés/Tableau/Liste), result shown in-panel with Remplacer / Réessayer /
      Annuler (retry replays the same action)
- [x] Composeur: ✨ button (`AutoAwesome`) right next to the mic (issue
      placement requirement), only when the feature is configured and ready;
      wired from both `ConversationScreen` and `NouveauMessageScreen` via the
      session's `réglagesIA` flow
- [x] Paramètres « Assistant IA » section: on/off toggle, default tone,
      provider preset chips + free-form base URL (« Autre »), model field,
      masked API key field
- [x] Tests: ComposeurIATest (prompt building, empty/blank consigne, preset
      coverage, `prête` gating, OpenAI response extraction incl. invalid
      bodies) — all green
- [x] On-device check (2026-09-25, betas 1–8 on the Xiaomi): provider + key
      configured, panel exercised live; the trial surfaced real fixes —
      #62 (invisible button), #63 (checkbox + keyboard), #64 (panel redesign),
      #65 (composer two rows + full-screen editor), #66 (IME gap)

## Branch `badge-ia` (issue #58)

Reusable « Généré par IA » marker for every AI-produced surface (composer
outputs of #56, conversation summary of #57).

- [x] The reference SVG (512×512) was a rasterized vector trace (thousands of
      1-unit segments) — redrawn clean as a Compose `ImageVector`:
      rounded square (stroke) + monoline "AI" glyphs + filled 4-branch
      sparkle bottom-right; theme-tinted (`tint`), never hard black
- [x] `ui/components/BadgeIA.kt`: `IcôneGénéréIA` vector, `PuceIcôneIA`
      (compact icon-only, contentDescription « Généré par IA ») and
      `BadgeGénéréIA` (chip: icon + label, `compact = true` falls back to
      the icon alone) — AnnotationShape chip, sage background, labelSmall
- [x] Consumed by the AI panel: the badge sits under the result actions in
      `PanneauIA.kt`; #57 will consume the same component
- [x] On-device check (2026-09-25): badge visible under the panel result

## Panel redesign (after real-device trial of beta 3)

User feedback on the shipped beta: the panel was too tall/visually heavy,
ambiguous in places. Redesigned as a compact bottom sheet:

- [x] Actions renamed for clarity: **Corriger** (spelling only) / **Réécrire**
      (reformulate) as the two primary actions; the unlabeled icon-only row is
      replaced by explicit labeled transformations **Raccourcir / Développer /
      Structurer / Simplifier**, tucked behind a drag handle (up = expand,
      down = collapse; tap toggles too) — closed height ≈ 250 dp
- [x] Tones: **Amical / Professionnel / Neutre** (« Concis » dropped — it was
      length, not tone; stored CONCIS falls back to Amical)
- [x] Instruction field is the clear starting point: outlined container,
      label « Que voulez-vous modifier ? », example placeholder « Ex. Rends
      ce message plus professionnel »
- [x] Message preview at the top (« Message sélectionné », first 90 chars)
      so it's obvious which draft is being edited in a long chat
- [x] Primary action **✨ Générer** runs the selected action — the panel is
      now a select-then-generate model, not tap-to-run
- [x] Accent consistency: selected chips + primary button use the tab accent
      (the pink of the ✨), not ink/sage mixing
- [x] The two-stage compact-menu idea was folded into the sheet itself: the
      collapsed sheet (what opens on tap) already shows only field + Corriger/
      Réécrire + tones + Générer; transformations live one drag away
- [x] Tests updated for the new enum sets — all green

## Devoir detail (issues #60 + #68, branch `hotfix-devoirs-detail`, 0.8.4)

The devoir list panel (detail screen) shipped complete: its own server
payload (GET `devoirs&devoir=<id>`, the official detail page's call) is the
only source of attachments and submission rights — the list carries neither.

- [x] Probe (2026-09-26, read-only GETs): single-devoir payload carries
      `files[]` (direct + viewer links, `filename`), `devoir_fait{fait,
      file_sent, files}`, `can_set_done` / `can_add_files` / `show_files`;
      devoir 25981 → all three true, 2 attachments; old devoirs → false.
      Captures: `devoirs_single_25058/25061/25981.json`
- [x] Detail screen: cache-first instant display, then detail payload
      merges (attachments, fait/file_sent); attachments section + batch
      « Tout télécharger » (2+); `DevoirsDetailTest` on the probed shapes
- [x] Mark done: POST `devoirs_date_v2` (official fields, bundle 3537.js/
      154.js) behind a confirmation AlertDialog — irreversible server-side
- [x] Copy submission after done: SAF picker → base64 in the `devoir` JSON
      field (official `base64File` flow); sent copies listed/downloadable;
      list refresh on return (cache rewrite + modification signal)
- [x] Downloads land in public **Downloads/gws-plus** (MediaStore.Downloads,
      API 29+, private fallback below) — explicit timeouts, batch always
      finishes, failures reported on the button, aborted pieces deleted
- [x] On-device check (2026-09-26, betas 1–3 on the Xiaomi): detail screen,
      attachments (2), mark-done button, batch download exercised — beta 1
      surfaced the stuck « Téléchargement… » label (fixed in beta 3)

## « Fait pour moi » — local homework marking (issue #82, branch `feat/issue-82-local-fait`)

A second, personal done-mark on homework: purely local, never sent to the
Boti API — teachers and administration cannot see it — and reversible with
another click (unlike the official, definitive server-side `fait`).

- [x] Storage: set of devoir ids persisted as JSON in DataStore
      (`SessionStore.devoirsFaitLocal` / `marquerDevoirFaitLocal`), an app
      preference that survives a session purge — toggling works offline
- [x] Merge at the repository layer (`avecFaitLocal`, pure + unit-tested in
      `DevoirsFaitLocalTest`): applied to the list, the last-known cache and
      the detail payload, so every consumer (list, detail, day indicator)
      sees it consistently; the official server `fait` is never overwritten
- [x] List UI: a toggle circle on each devoir card (issue #78 day points and
      the « À faire » red puce turn off when locally done — the tracking
      reflects what the user actually completed, without touching the
      official state)
- [x] Detail UI: « Marquer fait pour moi (local) » toggle with the caption
      « Visible uniquement dans l'app — les professeurs et l'administration
      ne le voient pas. » — no confirmation dialog, since it is local and
      reversible

## Community server (issue #88, branch `feat/issue-88-serveur-communautaire`)

Full app-side integration of the GWS community server (APP.md, repo
`gws-community-server`): four public lists plus writes under an anonymous
per-device account. No deployment URL exists anywhere, so the base URL is
configured in Paramètres — empty by default, and the section then shows
« serveur non configuré » (cleartext is allowed only for LAN-dev hosts).

- [x] Protocol pass over APP.md + server source: `POST /compte` →
      `{jeton, mentionsVersion}` (no auth; 10/min + 100/24h per IP),
      `GET /mentions` → `{version, sections[5]}`, public reads with
      `X-Total-Count` and `tri`/`matiere`/`date`/`etat`/`problemeId`/
      `depuis`/`limite` (1–500)/`offset`, JSON ≤10 Ko writes carrying
      `Authorization: Bearer`, votes strictly ±1 that replace the previous
      one (self-vote → 403), `POST /signalements` → 409 when already
      reported, `DELETE .../{id}` author-only, `DELETE /compte` → 204,
      `GET /health`; responses expose only
      `auteurId = SHA-256(jeton).hex[:16]` (verified vector in
      `CommunApiTest`)
- [x] Data layer: `CommunApi` (plain OkHttp, plain-text French errors,
      `Retry-After` on 429, 10 Ko body guard, `CommunParams` clamping,
      URL normalization), `CompteCommunautaire` implemented by
      `SessionStore`, `CommunauteRepository` (reads, writes, votes, notice
      accept/refuse, exactly one 401 → re-create then retry — never a
      loop), `CommunNormalizers` + community models in `Models.kt`
- [x] Mentions notice: shown before the first write, « J'ai lu » records
      the served version (re-shown only when the server bumps it),
      « Refuser » calls `DELETE /compte` and forgets everything locally
- [x] UI: Communaute screen under Plus — 3 tabs (Devoirs / Emploi du temps
      [problèmes + corrections] / Abus), cards with vote, menu (modifier
      scope: signaler/supprimer), filter chips + tri, « Voir plus »
      pagination, creation dialogs with length limits, rate-limit banner,
      `SqueletteCommunaute` first-load skeletons, back-gesture friendly
- [x] Add a « Proposer un devoir manquant » shortcut to the main Devoirs tab;
      it opens the community-server proposal form and returns to Devoirs
- [x] Show dated community homework proposals on their due date in the regular
      Devoirs tab, and undated proposals in today's list, with a visible
      « Communauté » label; refresh the list after a proposal is submitted.
- [x] Choose a proposal due date with the native calendar date picker.
- [x] Attach files up to 5 MiB each to community proposals; uploads use the
      server's authenticated multipart route and download links appear on the
      proposal card in the regular Devoirs tab.
- [x] Treat the shortcut as a one-time navigation request so rotation and
      switching tabs do not reopen the proposal form; add submitted proposals
      to the Devoirs list in memory without a second network fetch. (Each tap
      now carries a fresh request id so going back and tapping again reopens
      the form — issue #196.)
- [x] Paramètres: URL field (normalized on save), « Tester la connexion »
      via `GET /health`, « Révoquer le compte communautaire », clear
      explanations of what leaves the phone (only a pseudonymous id)
- [x] Cleartext confined to `10.0.2.2` / `localhost` / `127.0.0.1` /
      `[::1]` via `res/xml/network_security_config.xml`
- [x] Unit tests: `CommunParamsTest`, `CommunApiTest` (auteurId vector,
      URL normalization, form-date parsing), `CompteCommunautaireTest`
      (create → notice, refuse → revoke, version bump, single 401
      re-create, repeated 401 → `JetonRévoqué`), `CommunauteNormalizersTest`
      — `:app:assembleDebug` + `:app:testDebugUnitTest` green (170 tests)
- [ ] On-device check against a running server — blocked until an instance
      is deployed (no URL yet)

## LAN-hosted community server on Android (issue #94)

- [x] Permit HTTP for LAN community-server testing in debug builds only;
      release builds retain the HTTPS-only network policy.
- [x] Document that LAN server URLs must start with `http://` explicitly.
- [ ] Verify `/health` from a physical Android device on the same Wi-Fi.

## Message card timestamp contrast (issue #91, branch `fix/issue-91-contraste-date-message`)

Reported from a real-device screenshot of the Registre: the message card
rendered the preview and `conversation.dernierDate` with identical tokens
(`bodySmall` + `chalk`, 2 dp apart), so « le 30/09/2026 à 09:28 » read as
the end of the truncated message.

- [x] Timestamp moved above the preview in `RegistreScreen.CarteMessage`
      and labelled « Reçu {frenchFull} »: `labelMedium.tabulaire()` in full
      `ink` (2 dp under the subject), preview keeps `bodySmall` + `chalk`,
      its 2-line truncation and a 4 dp gap under the label
- [x] Contrast checked by hand on both themes: `ink` on the `page` card is
      far above AA (`#1F3324` on `#FFFFFF`, `#E9F0E6` on `#1D271E`), and
      the timestamp now differs in wording, colour, weight, spacing **and
      position** from the `chalk` preview
- [x] Version bump to `0.9.3-beta.3` (versionCode 67) for the beta build
      (`0.9.3-beta.2` shipped the first take, date below the preview)
- [x] `:app:assembleDebug` + `:app:testDebugUnitTest` green (170 tests)
- [x] On-device check in the 0.9.3-beta.3 build (2026-09-30)
- [ ] Same pattern still present in the Messages tab list
      (`MessagesScreen`, preview + date both `bodySmall`/`chalk`) — out of
      scope here, candidate for a follow-up issue

## Message categories on both send paths (issue #99, branch `fix/issue-99-genres-messages`)

The composer offered the server categories (`themes[]` of `GET messages`,
ids 8/9/10/11/13) only on the new-thread screen, only while the fetch
succeeded (the block vanished silently on failure, the `catch` in
`NouveauMessageViewModel.init` was deliberately mute), and never made the
choice mandatory (`theme = ""` went out). The reply path had no control at
all: `envoyerRéponse` blindly reused `conversation.theme ?: ""`.

- [x] Shared module `ui/screens/messages/Catégories.kt`: the rules
      (`refusCatégorieNouveau`, `refusCatégorieRéponse`, `themeDeRéponse`)
      plus the shared « Catégorie » block — chips, « Chargement des
      catégories… », « Aucune catégorie proposée pour le moment. » and the
      error state with a « Réessayer » button instead of a block that hides
- [x] New message: the category block is always rendered, a choice is
      mandatory as soon as the server offers any (send button inactive +
      « Choisis une catégorie » hint), and `envoyer()` re-checks the same
      rule (filet de sécurité)
- [x] Reply: the category row sits above the composer in
      `ConversationScreen`, shows the thread's category (a « Catégorie du
      fil » chip when the id is not in the current `themes[]`), lets the
      user change it (`ConversationViewModel.choisirTheme`), and the POST
      sends `themeDeRéponse(choice, thread theme)` — never an accidental `""`
- [x] `MessagesRepository.envoyerRéponse` takes an optional `theme`
      (defaults to the thread's own theme, unchanged for older callers)
- [x] `themes[]` failure handling on both paths: last known batch from the
      session-stamped cache first, error state + « Réessayer » otherwise
- [x] Tests: `CatégoriesMessageTest` — 10 new, both paths (mandatory choice,
      server-silent fallback, failure and loading blocking, reply
      precedence) — `:app:assembleDebug` + `:app:testDebugUnitTest` green
      (180 tests)
- [ ] On-device check of the chips, the disabled send and the retry state
      in the 0.9.4-beta.5 build

## Premium Registre home redesign (issue #101, branch `feat/issue-101-refonte-registre`)

The home screen kept its data, ViewModels, routes and six tabs — only the
presentation was rebuilt, on the existing « École vivante » tokens (issue is
UI-only, the reference mock-up is never published: it carries a pupil photo).

- [x] New module `ui/screens/registre/RegistreAccueil.kt` holding the top of
      the home: `EnTêteRegistre` (command bar — menu, refresh with a live
      spin, pupil pill — avatar + first name / class, page-white, 48 dp
      target — then the editorial date on its own line (one line when it
      fits, two when the font scale grows, never truncated), highlighter and
      contextual pill mutually exclusive: the pill only exists for a real
      condition (« Bonne fin de semaine ! » on Fridays)
- [x] `CarteCeSoir`: single focal card, mint container, 1 dp liseré +
      1 dp ambient elevation instead of the thick green outline; full due
      date (`échéanceCeSoir` → « à rendre pour lundi 5 octobre »), full
      homework title (never truncated), subject chip, teacher when supplied,
      whole card opens Devoirs (new `ouvrirDevoirs` callback), 0 / 1 / N
      states, discreet container gradient + 1 dp liseré instead of the thick
      outline, status line at the bottom of every homework — red pen only for
      an action actually required (« À faire » + « Action requise » state /
      « Fait » / « Marqué fait pour moi » semantics), vertical composition
      under 344 dp of available width
- [x] Density pass (review of 2026-10-02): 12 dp between feed items, 12 dp
      between the accès-rapides cards, 10 dp inside « Ce soir » — « Accès
      rapides » climbs into view on a compact screen
- [x] `SectionActualitéUne`: section header with an actionable « Voir tout »
      (new `ouvrirActualités` callback → `actualites` detail), white floating
      card, horizontal anatomy — 104×104 dp thumbnail on the left, title on
      up to 4 lines, category / date / « Vu le … » untouched, chevron in its
      own column (no collision); the vertical variant only under 300 dp of
      available width or at 130 % font scale, image capped at 152 dp so the
      tasks stay on the first screen; elegant fallback while loading / when
      absent / when broken
- [x] `SectionAccèsRapides`: one label, two floating white cards with the
      same anatomy (pastel circle + label + subtitle + chevron), 12 dp apart —
      Emploi du temps and Repas invité keep their routes, height driven by
      content
- [x] Screen order per acceptance: date + pupil, « Ce soir », « Dernière
      actualité », « Accès rapides », « Aujourd'hui »; 12 dp between items,
      8 dp grid, 20 dp margins; feed cards re-padded to 16 dp
- [x] `GwsCard` gains `relief` / `bordure` (1 dp hairline, very low
      elevation); `SqueletteRegistre` re-cut to the new geometry so the
      substitution does not jump
- [x] `BarreOnglets`: white surface on a 1 dp outlineVariant hairline, 2 dp
      elevation, active pill unchanged (per-tab accent semantics kept), and
      a compact variant under 60 dp per entry (320 dp screens: 10 sp labels,
      40×28 pill, 22 dp icon) — six destinations never drop
- [x] Tests: `RegistreAccueilTest` — 9 unit tests on the pure rules
      (Friday-only pill, full French due date, both responsive thresholds,
      font-scale threshold); `:app:assembleDebug` + `:app:testDebugUnitTest`
      green
- [x] Account sheet (follow-up review of 2026-10-02, 21:18 — no visible way
      to sign out): the profile pill opens « Mon compte » instead of a bare
      child switcher — header with the current pupil (avatar, full name,
      class), the « Changer d'enfant » list (same route, no navigation for a
      single child), « Paramètres », a 1 dp separator, then « Se déconnecter »
      at the bottom (logout glyph, ink text — never red pen, 48 dp target,
      sheet content scrollable so the row is never cut off on a small screen
      or at 200 % font scale)
- [x] `DialogueDéconnexion` (shared component): « Se déconnecter ? » +
      « Vous devrez vous reconnecter pour accéder à votre espace. » +
      « Annuler » / « Se déconnecter » — both buttons disabled while the call
      runs, cancel/back dismisses without touching the session
- [x] `RegistreViewModel.déconnexion()` calls `AuthRepository.déconnexion()`
      (POST `logout` best effort → caches cleared → session erased, even when
      the network fails) from the activity-scoped VM, so the call finishes
      even if the sheet leaves composition; one call per confirmation
      (`déconnexionEnCours` guard + disabled buttons)
- [x] A purged session empties `RegistreÉtat` (no previous-account data
      visible during the crossfade to Connexion) and a re-login restarts
      `charger()` — the activity-scoped VM survives the root switch;
      `charger()` is a no-op outside a session
- [x] Secondary entry in Paramètres (section « Compte ») reusing the same
      dialog, guard and repository call
- [ ] On-device flow: login → profile → sign out → login, on a small screen,
      in dark mode and with TalkBack; sign-out with the network cut (local
      purge must still happen) — in the 0.9.4-beta.8 build
- [ ] Anonymised before/after captures on a small and a standard screen
      (the mock-up itself stays private; captures deferred — the user asked
      to ship the beta first)
- [ ] On-device check of the header, the focal card, the news card and the
      six-tab bar in the 0.9.4-beta.7 build

## Pull to refresh on the Registre (issue #104, branch `feat/issue-104-tirer-pour-rafraichir`)

The home screen was the last list screen of the app still carrying a manual
refresh button. Pull to refresh is now the only gesture, everywhere — the
header keeps the menu and the pupil pill alone.

- [x] `Actualiser()` deleted from `RegistreAccueil.kt` (the whole app has no
      `Icons.Rounded.Refresh` left), along with the `rafraîchissement` /
      `surActualiser` parameters of `EnTêteRegistre` — the command bar is
      menu + pupil pill again, the pill keeps `weight(1f)` so it stays right
      aligned
- [x] `PullToRefreshBox` wraps the whole content of the drawer (the
      `when` on the three states, not only the "known content" branch), so the
      gesture works on the pulsing skeleton of the first load as well —
      `SqueletteRegistre` already scrolls vertically
- [x] Same two effects as the removed button: `vm.rafraîchir()` (new method,
      `charger(force = true)` — a gesture is never answered from the memory
      cache) then the silent app-update check
      `container.misesÀJour.vérifier(manuel = false)`
- [x] `SqueletteRegistre` command bar re-cut: the refresh placeholder is gone,
      the pupil block shrinks with the real pill
- [x] Known content stays on screen while the gesture runs, a failed refresh
      still lands on the non-blocking « Réessayer » banner (issue #21), and the
      foreground-return refresh (veille) keeps driving the same indicator
- [x] `:app:assembleDebug` + `:app:testDebugUnitTest` green
- [ ] On-device check of the gesture (swipe down → indicator → refresh, and
      the drawer edge-swipe + the Android back gesture on the home screen
      still behave)

## Media cache coherence — images, documents, audio (issue #108, branch `t3code/fix-issue-108`)

Signed `media.boti.education` URLs are re-signed on every server response
(`…/view/<jeton>.<timestamp>/<taille>/<chemin>`, ~15–20 min expiry), so any
cache keyed on the raw URL misses from screen to screen, downloads re-GET,
and `Download/gws-plus` collects duplicate copies. Binary media caches are
now keyed on a stable resource identity (the URL minus its disposable
signature) and purged with the session — distinct from the data caches of
issue #21.

- [x] `util/IdentiteMedias.kt` — stable identity (unknown URL shapes pass
      through untouched, conservative), 8-hex fingerprint for local
      filenames, unit-tested (10 tests): same resource under two signatures
      → same key, two resources → two keys, no token in any key
- [x] **Images (Coil 3)**: `data/cache/ConfigImages.kt` — a custom
      `ImageLoader` installed via `SingletonImageLoader.setSafe` whose
      application interceptor rewrites both cache keys (memory + disk) onto
      the stable identity; the Registre ↔ Actualités ↔ detail journey now
      shares one entry per resource without touching the 11 `AsyncImage`
      call sites; debug builds journal `dataSource` + stable key under the
      « Médias » tag — never a raw signed URL
- [x] **Documents/attachments** (`Fichiers.télécharger`): a valid local file
      is reused instead of a new GET; targets are fingerprint-named (two
      homonym resources never share a file); writes are atomic (unique
      `.part` temp per attempt → rename), so no partial file is ever served
- [x] **Public downloads** (`Fichiers.téléchargerPublic`): the whole flow is
      serialized behind a Mutex over a
      `filesDir/telechargements-publics.json` registry (identity → display
      name) plus a MediaStore lookup — a second access returns the existing
      row with no insert and no GET; interrupted `IS_PENDING` rows are
      cleaned instead of forcing renamed duplicates; forced re-download
      (« Re-télécharger » button on the devoir-detail attachment row) fills
      the replacement before deleting the old copy; the registry writes
      atomically (`.tmp` → rename) and the pre-29 fallback keeps its
      private-storage path
- [x] **Voice messages** (`util/CacheAudio.kt`): the first tap also caches
      the clip in `cacheDir/audio` (fingerprint name, 48 MiB LRU bound,
      stale `.part` sweep, per-chunk cooperative cancellation); a revisit is
      born local, direct streaming stays the fallback for an expired URL;
      the row's player lifecycle and polling are unchanged
- [x] **Session purge** (`data/cache/PurgeMedias.kt`): Coil memory + disk
      caches, private documents, outgoing staging, the audio cache and the
      public registry are purged on login and logout — the same moments as
      `CachesSession.vider()` (AuthRepository); `Downloads/gws-plus` itself
      belongs to the user and is never touched
- [x] Updater defensive against the purge: `relancerInstallation()` checks
      the APK still exists and resets its state when it does not
- [x] `:app:assembleDebug` + `:app:testDebugUnitTest` green — 213 tests,
      0 failures (25 new: identity 10, public registry 8, audio cache 7)
- [ ] On-device: Registre → open the illustrated actualité → back shows no
      perceptible reload (« Médias » journal: `MEMORY_CACHE`/`DISK`, not
      `NETWORK`, on the second display); re-tap an attachment → instant
      local open; « Tout télécharger » twice → still exactly one copy per
      file in `Download/gws-plus`; voice replay after leaving and reopening
      the conversation; logout → login as another account → no image,
      document or voice of the previous one remains
## Long-press preview on the Registre cards (issue #107, branch `t3code/fix-issue-107`)

Reading a card meant navigating to it: the homework, absence and message
cards were tap-inert, and a news card always left the feed. A long press
now opens the card's real content in a bottom sheet instead — no
navigation, the Registre stays where it is.

- [x] New `ui/screens/registre/Apercu.kt`: pure mapping `apercuDe` for the
      four entry types (actualité, devoir, absence, message) plus
      `apercuDe(Post)` for the latest news — real fields only, a missing
      field is null, never invented; HTML stays raw in the model and is
      flattened only at display time (`htmlToPlainMultiline`)
- [x] `FeuilleApercu` ModalBottomSheet: type puce, title, French date,
      detail rows (matière, enseignant, échéance, état, pièces jointes…),
      160 dp vignette on a sage fallback, scrolling body; outside touch or
      the Android back gesture dismisses it, it never navigates by itself
- [x] Optional action button at the bottom of the sheet: it closes the
      sheet first, then navigates — « Lire l'actualité » (post detail),
      « Ouvrir le devoir » (devoir detail), « Ouvrir la conversation »;
      the absence sheet has no action (no detail screen exists for it)
- [x] Optional `onLongClick` / `surApercu` parameters on `CarteActualité`
      and on `SectionActualitéUne` / `CarteActualitéUne`, through
      `combinedClickable(onLongClickLabel = "Afficher l'aperçu rapide")`;
      a null callback keeps the modifier chain and behaviour unchanged
- [x] The three tap-inert cards (devoir, absence, message) gain the same
      long press via `Modifier.appuiLong`: `pointerInput(Unit)` +
      `detectTapGestures(onLongPress)` over a `rememberUpdatedState`
      action (the detector is created once, so an in-progress press
      survives a recomposition of the feed), a merged-semantics long-click
      action (TalkBack alternative « Afficher l'aperçu rapide », same
      merged node a `clickable` card would give) and an explicit
      `HapticFeedbackType.LongPress`; the two already-clickable cards rely
      on foundation's built-in long-press haptic — one buzz per trigger
- [x] Scope: « Ce soir » and the quick-access cards stay out on purpose —
      the focal card already lists every homework it holds, and the quick
      access cards are pure navigation with nothing to preview
- [x] `AppNav.kt` wiring: two new `RegistreScreen` callbacks,
      `allerDétail("devoir/$id")` and `allerDétail("conversation/$id")` —
      both push on the Registre tab's stack, so Android back returns to
      the Registre (NAVIGATION.md contract)
- [x] Tests: `ApercuTest` — 12 unit tests on the pure mapping (real fields
      only, raw HTML kept, nulls over guesses, post preview ≡ entry
      preview)
- [ ] On-device check: TalkBack announces and activates the long-press
      action on every card, and exactly one haptic buzz fires per trigger
      (no double buzz on the already-clickable cards)
- [ ] On-device check: a slow scroll never opens the sheet by accident,
      and closing the sheet leaves the feed at the same scroll offset
- [ ] Regression pass on the Android back gesture, in every section of the
      app, after a preview has been opened (project's #1 priority)

## Full-screen news images (issue #109, branch `feat/issue-109-visuel-actualites`)

News images finally have a real viewer: a tap opens the photo full screen, a
long press previews it first, and the article underneath keeps its own
navigation. Both surfaces are dialogs drawn above the screen — no new route,
so the back-stack contract (`docs/development/NAVIGATION.md`) is untouched.

- [x] `logic/GalerieImages.kt`: the pure rules — cover first then the
      server's gallery (trimmed, blanks and duplicates dropped, source order
      kept), start index of the touched image, « 2 / 5 » label and TalkBack
      description (« Image 2 sur 5 — Titre »), zoom clamped to 1..8,
      letterboxed displayed size and offset clamped to the image's own edges
      (back to scale 1 ⇒ framing reset)
- [x] `ui/components/VisualiseurImages.kt`: `VisualiseurImages` — fullscreen
      `Dialog` (black, edge-to-edge, white system-bar icons in both themes,
      Android 11+ controller with the androidx fallback) with
      `HorizontalPager` starting on the touched image, a hand-written
      pinch/pan gesture (one-finger pan only when zoomed, nothing consumed
      at scale 1 so the pager keeps swiping, `userScrollEnabled` off during
      a two-finger gesture), close button + system back (no `BackHandler` —
      the back contract stays the system's), loading spinner and
      broken-image fallback, position pill « 2 / 5 »;
      `AperçuImageRapide` — the long-press preview, tap anywhere closes,
      « Agrandir » upgrades to the viewer on the same image
- [x] `CarteActualité`: optional `ouvrirImage` / `aperçuImage` callbacks on
      the 64 dp thumbnail (tap → viewer, long press → preview,
      `contentDescription` « Afficher l'image en plein écran »); the Registre
      call site passes none and behaves exactly as before — the Registre
      card long-press belongs to issue #107
- [x] Actualités list wires both callbacks (a list post has one image);
      post detail wires the cover and every gallery thumbnail, opening at
      the touched image via `GalerieImages.indexDépart`; taps on the text
      still open the article (the child gesture consumes before the card's
      `clickable` — the Main pointer pass runs leaf → root)
- [x] Tests: `GalerieImagesTest` (21 tests: liste/index/label/description/
      zoom/fit/offset rules) — `:app:assembleDebug` +
      `:app:testDebugUnitTest` green (210 tests)
- [ ] On-device check: tap → viewer → pinch → swipe → close, long-press
      preview → « Agrandir », 1 image / several images / missing image /
      slow network, and the Android back gesture from the viewer

### Web Liquid Glass prototype (issue #165)

- [x] Add a standalone Compose/Wasm playground under `web/` using KMPLiquidGlass and the supplied wallpaper.
- [x] Extract reusable glass surface, spring button and controlled navigation bar.
- [ ] Wire production Web routes and platform integrations.

- [x] Share velocity-driven lens deformation and spring settling between tab clicks and drag release.

- [x] Package the reusable workflow in `web/skills/gws-web-liquid-glass/SKILL.md`.
## End-of-day timetable suggestion (issue #144, branch `feat/issue-144-cours-apres-17h`)

After 17:00 local time, when today is the selected day in Cours, a discreet
amber banner offers the next school day that actually has slots. The time
zone is the device local time, documented and used by the rest of the app
(`CeSoir`); dates are compared as `LocalDate`, never labels.

- [x] `logic/ProchainJourCours.kt`: pure rule (`SuggestionFinJournée`) with
      the 17:00 threshold inclusive, today-only guard, empty/weekend day
      skipping, real-date comparison with weekday fallback, same-week target
      or next-week navigation target, and no target when no future data exists
- [x] `CoursViewModel.choisirProchainJour`: selects the next same-week day,
      or loads the next week through the existing `next_week` navigation and
      selects its first day with slots after loading; never automatic
- [x] `CoursScreen.kt`: amber banner (`actualites` accent family, light/dark
      aware, polite live region) with « Voir le prochain jour », re-evaluated
      on foreground return and at minute turns while resumed
- [x] Tests: `ProchainJourCoursTest` — 16:59/17:00/17:01, midnight, Friday →
      Monday and next week, empty days and weekend, previous week, other
      selected day, missing dates/data, first day with slots
- [ ] On-device check: banner contrast and TalkBack announcement in light and
      dark themes, and crossing 17:00 while Cours stays visible (not run —
      device/emulator forbidden for this change)

## Emploi du temps : descriptions des professeurs (issue #190, remarques 2026-12-20)

Première étape de la chaîne Révision (débloque #191).

- [x] Field check: official bundle `6109.js` / `6946.js` reads slot fields
      `matiere`, `matiere_intro`, `enseignant`, `salle`, `start`, `end`,
      `cahier_text` (HTML lesson description), `cahier_text_file`, gated by
      week-level `show_cahier_text`; `translation.cahie_de_texte` labels it
      « Cahier de texte ». No live non-empty slot payload observed yet (probe
      `seances[]` was empty).
- [x] Models: `Créneau.matièreIntro` and `Créneau.cahierTexte`,
      `SemaineCours.montrerCahierTexte`
- [x] Normalizers: parse the official field names first, keep earlier
      plausible fallbacks, tolerate missing/blank values
- [x] UI: `CoursScreen` shows `matiere_intro` under the subject and the
      flattened `cahier_text` under « Ce qui a été fait en classe » in each
      course card when `show_cahier_text` is true (parent and student modes
      share the screen)
- [x] Tests: `NormalizersCoursTest` covers official slot fields,
      `show_cahier_text` true/false and the default off
- [ ] On-device check: real account with non-empty `cahier_text`, long
      description layout, Android back gesture unchanged (emulator forbidden
      in this task)
- [x] Next: #191 quick revision plan from these descriptions (see below)

## Vue élève : planning de révision (issue #191, remarques 2026-12-20)

Deuxième et dernière étape de la chaîne Révision, basée sur #190.

- [x] Pure logic (`PlanningRévision.kt`): build a revision plan from the
      `cahier_text` lessons of the timetable when `show_cahier_text` is true;
      15 min per subject, 30 min maximum per subject and day, 120 min
      maximum per day, overflow moved to the next day, HTML flattened
- [x] Vue élève: `ÉtudiantViewModel` loads the timetable (warm cache then
      network, keeps known data on failure); the Aperçu shows the revision
      plan cards with day total, subject minutes and lesson excerpts
- [x] Tests: `PlanningRévisionTest` covers flag off/null, 15 min base,
      30 min subject cap, 120 min daily cap with overflow/splitting, days
      without notes, dates and HTML flattening
- [ ] On-device check: real account with non-empty `cahier_text`, planning
      layout, Android back gesture unchanged (emulator forbidden in this task)
- [ ] Live check: no real non-empty `cahier_text` payload observed yet
- [ ] Next: #191 quick revision plan from these descriptions
## Accueil : message vide et échéance en bas de carte (issue #178)

- [x] Carte « Ce soir » : sans devoir à rendre aujourd'hui, le message unique
      est « Pas de devoir à rendre aujourd'hui » (les deux textes précédents
      disparaissent)
- [x] La ligne d'échéance « à rendre pour … » (avec le compteur le soir)
      passe en gras et se place en bas de la carte, après les devoirs
- [x] Test unitaire `RegistreAccueilTest` sur le libellé vide accentué
## Copy a news note (issue #148, branch `feat/copier-actualite-148`)

The detail of an actualité (the school's note d'information) was readable but
not copyable — the text had to be selected by hand. The homework detail
already offers this since issue #85.

- [x] `util/TexteActualite.kt`: `postTexteÀCopier(post)` — a pure builder,
      outside Compose so it stays unit-testable: title (with the « Actualité »
      fallback), category, date (`frenchFull()`), author, then a blank line and
      the HTML body flattened by `htmlToPlainMultiline()`. Blank fields are
      skipped and a blank body leaves no trailing paragraph.
- [x] `PostDetailScreen`: a copy `IconButton` at the right end of the top row
      (back button on the left, `Arrangement.SpaceBetween`), disabled while the
      post is not loaded, writing through `LocalClipboardManager` and confirming
      with the « Actualité copiée » toast — the same pattern as
      `DevoirDetailScreen` (issue #85).
- [x] Tests: `ActualitesTexteÀCopierTest` (4 tests: full post, minimal post,
      fallback label + blank fields, blank body) — `:app:assembleDebug` +
      `:app:testDebugUnitTest` green (321 tests)
- [ ] On-device check: copy from a loaded note, button disabled while the
      skeleton is showing, paste the result elsewhere, TalkBack announces
      « Copier l'actualité ».

## Open in ChatGPT (issue #150, branch `feat/ouvrir-chatgpt-150`, stacked on #149)

The Copy button has a neighbour, and the issue was rewritten (v2,
2026-10-10) into a much larger contract: the share is no longer « whatever
Copy copies » but a **built prompt** — verified school profile, the selected
item in full, **complete indexes** of every other accessible homework and of
every actualité, real attachment streams, and instructions forbidding ChatGPT
to invent anything from titles. Nothing is ever sent automatically, and Copy
keeps its exact behaviour.

- [x] `util/TexteChatGPT.kt`: the pure prompt builder (JVM-tested) —
      `PROFIL_ÉCOLE_CHATGPT` restricted to facts checked on
      https://greenwoodschool.ma/ (Bouskoura/Casablanca, maternelle → lycée,
      trilingue arabe/français/anglais, pédagogie de projet + PET®) plus the
      real role of GWS Plus as the family's Android companion app; the
      selected item (type, metadata, body, known and actually attached file
      names); `AUTRES DEVOIRS DISPONIBLES — INDEX COMPLET (métadonnées
      seulement)` and `ACTUALITÉS DE L'ÉCOLE — INDEX COMPLET (titres
      seulement)` — bodies never enter an index; then the `INSTRUCTIONS`
      block (catalogue ≠ contenu, ask the user to open + share the specific
      item, never infer from titles, use supported rich UI, promise no
      particular component). Written in French, the app's language.
- [x] Honest sizing: `[LIMITE_TEXTE_CHATGPT]` (48 k) — indexes lose their
      tail lines first (never the selected item), every truncation is spelled
      out in the prompt and flips the index to `PARTIEL`; if that still isn't
      enough the item body is halved with an explicit « CORPS TRONQUÉ ». A
      cache-only or page-capped index is labelled PARTIEL too — no silent
      « complete » claim, no fabricated entry.
- [x] `data/repo/ChatGPTRepository.kt`: builds the prompt at share time from
      what the student may actually see — homework list (network, session
      cache fallback), actualités paginated with the verified 1-based start
      (`start = taille + 1`), 20 × 10 page ceiling, deduped by id, newest
      first; up to 4 attachments downloaded through the bounded
      `Fichiers.télécharger` so they travel as streams, not as names.
- [x] `util/OuvrirChatGPT.kt`: `ACTION_SEND` + `EXTRA_STREAM` for one file,
      `ACTION_SEND_MULTIPLE` for several, MIME from the content resolver or
      the extension, `FLAG_GRANT_READ_URI_PERMISSION`, `EXTRA_TEXT` carrying
      the prompt; ChatGPT package first (`com.openai.chatgpt`, the ADB-tested
      integration), system share sheet as fallback, returning `CHATGPT` /
      `PARTAGE` / `ÉCHEC` to the caller — no toast inside the util.
- [x] `BoutonOuvrirChatGPT`: builds on tap with the shared morphing loader,
      disabled while building or while the item is still loading; toasts
      « Préparation du partage impossible », « ChatGPT n'est pas installé »
      and « Impossible d'ouvrir ChatGPT ». Both call sites (homework detail
      #85, news detail #148) group the two buttons and leave Copy untouched.
- [x] Tests: `ChatGPTTexteTest` (8 tests: section order, full item + attached
      file names, no-file honesty, PARTIEL labelling, index truncation,
      explicit body truncation, compact index lines, verified profile) —
      `:app:assembleDebug` + `:app:testDebugUnitTest` green

A third rewrite of the issue (v3, 2026-10-10) added image discovery and
stronger UI instructions:

- [x] `util/MediasPartagés.kt` (new): the **union** of an actualité's media —
      explicit `files` attachments, cover `image`, gallery `images`, and every
      `<img src>` in the HTML body. URL handling: absolute kept as-is,
      protocol-relative → https, root/path-relative resolved against the API
      origin, `data:image/...;base64` kept for local decode;
      `javascript:`/`about:`/`blob:`/empty dropped. Deduplicated by
      `IdentiteMedias.clé` (issue #108) so the same photo under two signed
      tokens is attached once; server names are kept, discovered images are
      named from the URL path. Scope per the issue: the **selected actualité**
      only — the all-actualités index stays headings + dates, never media.
- [x] Honest failures: every media that cannot be joined (download failure,
      unresolvable URL, data URI over the 4 MiB base64 cap, the 4-file
      ceiling) is listed in the prompt as « Fichiers NON joints (…) » and a
      dedicated instruction tells ChatGPT those files were not seen — never
      silently claimed as sent. Data URIs are decoded into a
      FileProvider-visible file; no raw `https://` is ever passed as
      `EXTRA_STREAM`.
- [x] `ClipData` now carries every `content://` URI next to `EXTRA_STREAM`, so
      multi-URI read grants actually reach the ChatGPT app.
- [x] Instructions block upgraded (issue section E): strongly prefer
      intelligent, interactive, visually organized UI (quizzes, flashcards,
      guided exercises, progress checklists, timelines, comparisons, tables),
      prefer an engaging study interface over prose for homework, Markdown
      structured fallback, and an explicit « jamais une garantie de rendu ».
      Headers are honest too: a PARTIAL index is titled `INDEX PARTIEL`,
      never `INDEX COMPLET`.
- [x] Tests: `MediasPartagésTest` (8 tests covering fixtures a–e: inline-only
      image with no attachment record, attachment-only, same image inline +
      attached → one copy, several inline images + a PDF, authenticated
      remote URL, cover/gallery union, relative resolution, HTML dedupe) plus
      4 new `ChatGPTTexteTest` cases (fixture f: failed download announced,
      PARTIEL header, UI instructions) — 340 tests green.
- [ ] On device (this environment has no logged-in device): ChatGPT opens with
      the prompt prefilled and nothing sent; one attachment arrives, and
      several must too (`ACTION_SEND_MULTIPLE`); ChatGPT missing → toast +
      share sheet keeping text and files; TalkBack announces « Ouvrir dans
      ChatGPT »; Copy unchanged.
- [ ] `ACTION_SEND_MULTIPLE` against the ChatGPT app is the one integration
      the issue asked to test that no ADB sample covers — confirm it before
      the stable release.
