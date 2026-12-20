# AGENTS.md

Guidance for AI agents (and humans) working in the **gws-plus** repository — the home of **Greenwood School +**, an enhanced version of the Greenwood School app.

## Project overview

Greenwood School + is an application that lets parents of pupils follow their children's school activity in real time:

- 📔 Cahier de liaison et de devoirs (homework & liaison notebook)
- 📰 Actualités de l'école (school news)
- 📁 Espace documents (document space)
- 📝 Suivi des demandes administratives (administrative request tracking)
- ✉️ Contacter l'administration de l'école en ligne (online contact with school administration)

**Current status:** the first application milestone exists — a Kotlin/Jetpack Compose app (single `:app` module) implementing the `docs/product/DESIGN.md` foundation: « Le registre » theme, session + network layer for the Boti API, 4-tab navigation with per-tab back stacks, login/onboarding, and the Registre/Devoirs/Documents/Messages/Demandes screens, plus a dedicated Conversation screen (issue #10, PR 1) and the message composer (PR 2): reply in a thread, new thread (sujet + category from server `themes[]`), attachments (SAF, 1 MB limit on the new-thread path) and voice messages (RECORD_AUDIO at runtime, MediaRecorder m4a), optimistic send with failed-retry. Since issue #99 both send paths offer the server's message categories (`themes[]` of `GET messages`): the choice is mandatory whenever the server proposes any (the block always renders, with « Réessayer » instead of silently disappearing on a fetch failure), and a reply displays and can change the thread's category — it never posts an empty `theme`. since 0.8.5 (the Messages title-bar on/off switch was removed — the toggle state itself was dropped from `SessionStore`). Since issue #56 the composer can also carry an **AI panel** (Apple-Writing-Tools style: describe-your-change field, Relire/Réécrire, tones, Résumé/Points clés/Tableau/Liste) driven by a BYOK OpenAI-compatible provider configured in Paramètres — the ✨ button only appears when the feature is switched on and fully configured. The POST `nouveau-message` fields are statically verified from the official bundle and now exercised live (see `docs/product/ROADMAP.md` issue-#10 section). Creating demandes remains unwired (write-path fields unverified). The Documents tab filters by nature (Tout / Quiz / Documents) and quizzes open a play screen (issue #17): GET `quiz` live-probed read-only 2026-09-19 and the POST score submit validated live the same day (server scores and records the play itself; see `docs/product/ROADMAP.md` issue-#17 section). Since issue #43 the Documents tab also renders the **Bibliothèque** (`bibliotheque` + `ressource_details?ressource=<id>`, probed read-only 2026-09-22): teacher documents grouped by matière ahead of the exercises, downloadable through their detail's signed media URL — the list's bare filename is not a server path (see `docs/api/ENDPOINT-MAP.md`). Sections open with useful structure immediately (issue #21): first loads draw pulsing skeletons shaped like the final content, warm opens show the last known data from a session-stamped memory cache (`data/cache/`, keyed by userId/eleveId, purged on login/logout) while the network refreshes in the background without flicker, and network failures never hide — known content stays under a non-blocking « Réessayer » banner. Since issue #145 the Registre also fetches those four sources in parallel (`chargerRegistre()` orchestrator, per-source failure tolerance) and, after a process restart, prefills instantly from an **encrypted on-disk snapshot of the last displayed screen** (`SnapshotRegistre.kt`: `noBackupFilesDir`, session-keyed, purged at login/logout, never written when « Rester connecté » is off) under an explicit « Contenu du dernier affichage — actualisation en cours… » banner while the network refreshes. When all four sources fail together (offline) the load throws instead of returning an empty registre — the known content stays under a « Connexion impossible — vérifie ta connexion internet » + « Réessayer » banner — and one failing source keeps its known entries while the banner names the sections that could not be refreshed. Since the warm-up (`data/repo/Chauffage.kt`), opening the app or refreshing any screen also refreshes every section's cache in the background (Cours, Devoirs, Documents, Bibliothèque, Demandes, Messages, Actualités) and prefetches visible images/attachments/voice clips into the binary caches — with a default-on Paramètres switch « Actualiser toutes les sections en arrière-plan ». Since issue #145 (offline persistence) the whole app opens fully usable without a network: every section list (Cours, Devoirs, Documents, Bibliothèque, Demandes, Messages, Actualités, Boutique per rubrique, Repas invité, order history, contact card, community first pages) and every already-opened detail (conversation via the page cache, actuality, homework, library sheet, product) keeps its last raw server response in a **sealed disk cache** (`CacheDisque.kt` — `noBackupFilesDir`, session-stamped envelope, purged with the session, never written when « Rester connecté » is off) and prefills from it before the network call; sending, quiz play and content newer than the last visit still need the network and stay announced. Data also refreshes itself when the app returns to the foreground after an absence longer than the duration set in the new Paramètres panel (default 5 minutes) — the known content stays visible during the silent refresh, while the quiz in play, the composer and login stay untouched. Since issue #108 the **binary media caches** are coherent too: image (Coil), attachment and voice-message caches are keyed on a stable resource identity (the signed URL minus its disposable signature), reused across screens and app restarts, and purged on login/logout alongside the data caches — with atomic downloads (no partial files) and no duplicate copies in `Download/gws-plus` (see `docs/product/ROADMAP.md` issue-#108 section). The app ships outside any store: since issue #46 it checks its own **GitHub Releases** (public repo, unauthenticated, throttled 12 h), shows a « Mise à jour disponible » card on the Registre, offers a one-click download → system installer flow (direct asset link, `REQUEST_INSTALL_PACKAGES` + « apps inconnues » guidance), posts a local notification when the permission is granted, and has an opt-in « Participer aux bêtas » channel in Paramètres (stable-only by default; versions compared semantically, not by list order).

Since issue #109 the images of Actualités (list and post detail, cover + gallery) open in a **fullscreen image viewer** (pinch zoom, gallery swipe with a « 2 / 5 » indicator, close by button or system back) with a long-press quick preview first — both surfaces are dialogs above the screen, so no route or back-stack change.

**Current priority (from README):** fix Android back-gesture navigation — opening the homework section and then using the Android system back gesture must behave correctly in every section of the app. Do not regress this behaviour.

## Language rules

- **User-facing text is French.** Every French word MUST keep its proper accents: é, è, ê, ë, à, â, ç, î, ï, ô, û, ù, ü, ÿ, œ. Never strip accents from French text — not in UI strings, not in documentation, not in commit messages, not in PR titles. This includes capitalized words: write « École », not « Ecole »; « élèves », not « eleves ».
- **Agent-facing documentation (including this file) is English**, so any agent can work with it regardless of locale.
- When editing existing French content, preserve existing accents and fix any that are missing. Before submitting, re-read all French text you touched and check every word for correct accents.

## Repository structure

Current contents (update this section whenever files are added or removed):

| Path | Purpose |
| --- | --- |
| `README.md` | The front door — what the app is, screenshots, how to run it (French) |
| `CONTRIBUTING.md`, `CHANGELOG.md`, `LICENSE` | Standard project files (MIT) |
| `AGENTS.md` | This file — rules for AI agents |
| `docs/README.md` | Documentation index — start any doc dive here |
| `docs/product/` | `OVERVIEW.md` (what & why), `DESIGN.md` (« Le registre » design system), `ROADMAP.md` (living milestone + roadmap checklist) |
| `docs/development/` | `SETUP.md` (toolchain), `ARCHITECTURE.md` (layers), `NAVIGATION.md` (back-stack contract), `REGISTRE-BANNER.md` (banner scroll/pin threshold, fade, layering, status bar) |
| `docs/api/` | `BOTI-API.md` (protocol), `ENDPOINT-MAP.md` (observed shapes), `ENDPOINTS.md` (100-endpoint inventory) |
| `docs/security/` | `SECURITY-NOTES.md` |
| `settings.gradle.kts`, `build.gradle.kts`, `gradle.properties`, `gradlew`, `gradle/wrapper/` | Gradle 9.6 build (AGP 9.4.1, Kotlin 2.4.20, built-in Kotlin — no `kotlin.android` plugin) |
| `app/` | The Android application (`:app` module), namespace `school.greenwood.plus` |
| `…/documents/Wordcraft{Activity,Intents,Policy,Sandbox,Settings}.kt`, `app/src/main/assets/wordcraft/`, `third_party/wordcraft/` | Default-off WordCraft beta attachment preview; bounded local document, bundled pinned WASM engine, strict offline WebView allowlist and external fallback; upstream licenses/attribution and Android adaptation retained |
| `docs/development/WORDCRAFT.md`, `app/src/test/java/school/greenwood/plus/WordcraftPolicyTest.kt`, `app/src/androidTest/java/school/greenwood/plus/WordcraftViewerTest.kt` | WordCraft scope/privacy/build contract, routing/allowlist tests and synthetic DOCX Android smoke check |
| `app/src/main/res/drawable/ic_launcher_monochrome.xml`, `app/src/main/res/mipmap-anydpi-v26/` | Adaptive launcher icons; alpha-only tree, shield and plus for Android 13+ Monet themed icons |
| `app/src/main/java/school/greenwood/plus/` | Sources — key entries below |
| `…/GwsApplication.kt` | Manual DI container (`AppContainer`), including homework refresh signals |
| `…/MainActivity.kt` | Single activity, edge-to-edge, Compose |
| `…/ui/AppNav.kt` | Root state (onboarding → connexion → registre) + 6-tab shell (Actualité — labeled « L'actualité du jour » on onboarding since issue #177 —, Cours, Devoirs, Documents, Messages, Plus — secondary sections live under Plus), back-stack contract; shared paper destination surfaces with seekable rounded/fading/scaled back exits and explicit linear predictive-pop callbacks (issue #124); per-entry accents preserve each predictive preview's section color (issue #127) |
| `…/ui/screens/LoginScreen.kt` | Login form with the existing app icon beside the GWS+ title; header and form use 78%-opaque theme surfaces over the supplied illustration |
| `app/src/main/res/drawable-nodpi/login_background.png` | Supplied school illustration used as the login background, cropped to fill the screen |
| `app/src/main/res/drawable-nodpi/registre_banner.png` | Supplied school entrance illustration for the Registre banner |
| `app/src/main/res/drawable-nodpi/cours_banner.png` | Supplied timetable-desk illustration for the independently configurable Cours banner |
| `app/src/main/res/drawable-nodpi/{devoirs,documents,actualites}_banner.png` | Supplied illustrations for the independently configurable Devoirs, Documents, and Actualités banners |
| `…/ui/components/BanniereOnglet.kt` | Shared banner artwork, 140/40 dp dimensions and 64 dp fade for Registre, Cours, Devoirs, Documents, and Actualités |
| `…/ui/components/EcranBanniere.kt` | Shared collapsing-banner list viewport for Devoirs, Documents, and Actualités; optional pull-to-refresh and status-bar appearance lifecycle |
| `…/ui/components/GwsLoadingIndicator.kt` | Shared official AndroidX Material 3 Expressive morphing loader for circular loading states; `GwsPullToRefreshBox` uses the native expressive refresh indicator, including drag-driven morphing, offset below enabled banners; Apache-2.0 dependency, no Metrolist source copied |
| `…/ui/components/GlassScene.kt`, `GlassControls.kt`, `GlassPolicy.kt` | Liquid Glass (issue #155): owner-local sibling-gradient sampling, shared surfaces/actions/dialogs/menus/picker and API fallback; shell screen capture is sampled only by the external bottom tabs |
| `…/ui/components/GlassFloatingScaffold.kt` | Fixed transparent chrome above a separately recorded scrolling sibling; measured header insets belong inside scroll content, preserving live refraction and reachable final actions in Boutique and post/homework/product details |
| `…/ui/components/GlassScene.kt` (`MessagingGlass`), `GlassFloatingScaffold.kt` footer | Scoped 32 dp frosting for Messages/composers/account; measured floating composer footer reserves scroll padding without shortening the viewport; account sheet uses a window-local glass scene and spring corner/scale morph |
| `…/ui/components/GlassMotion.kt`, `app/src/test/java/school/greenwood/plus/GlassMotionTest.kt` | Shared original Kyant-template deformation applied to whole buttons, icon actions and clickable surfaces; bottom tabs retain stable theme tints (adaptive bitmap probing removed) |
| `app/src/main/java/com/kyant/backdrop/catalog/`, `third_party/kyant-backdrop/` | Adapted Kyant liquid buttons/tabs/toggles and interaction utilities; upstream revision, Apache-2.0 license and modifications recorded alongside the vendored sources |
| `docs/development/LIQUID-GLASS.md`, `app/src/test/java/school/greenwood/plus/GlassPolicyTest.kt`, `app/src/androidTest/java/school/greenwood/plus/GlassControlsTest.kt` | Rendering/interaction contract, API policy tests and Compose component checks; real-handset authenticated smoke review remains required |
| `…/ui/screens/devoirs/CalendrierDevoirs.kt` | Monday-first monthly homework calendar, due-date status dots, month navigation and today shortcut; grid edge cases covered by `CalendrierDevoirsTest.kt` |
| `…/ui/screens/registre/BanniereRegistre.kt` | Full school banner that scrolls up, then pins at its reduced lower strip; 64 dp bottom paper fade and content scrolling behind it, no fullscreen viewer action; persisted on/off switch under Settings → Appearance |
| `…/ui/AppViewModels.kt` | One ViewModel per screen; Registre loads refresh signed profile-photo URLs through `acces_check` |
| `…/ui/theme/` | « École vivante » tokens: colors + per-tab accents, Bricolage/Public Sans type, 24/16/10 shapes, motion springs (Mouvement.kt) |
| `…/ui/components/` | Shared composables (Components.kt: GwsCard, Puce, EmptyState, skeletons…, SqueletteCommunaute (issue #88); CarteActualite.kt (optional long-press for the quick preview, issue #107, plus optional image tap/long-press callbacks, issue #109); VisualiseurImages.kt: fullscreen image viewer + long-press quick preview, issue #109; CarteMiseAJour.kt: GitHub update card; BadgeIA.kt: « Généré par IA » icon + badge, issue #58; BarreOnglets.kt: custom accent bottom bar; DialogueDéconnexion.kt: sign-out confirmation, issue #101; DialogueOublierCompte.kt: irreversible community-account forget confirmation, issue #139) |
| `…/ui/screens/` | Login, Onboarding, registre (+ drawer menu, Post detail — cover/gallery open the image viewer, issue #109, `RegistreAccueil.kt` — header, « Ce soir », dernière actualité, accès rapides, issue #101; `PullToRefreshBox` for the pull-to-refresh gesture, issue #104 — no refresh button anywhere in the app; `Apercu.kt` — long-press preview model + bottom sheet, issue #107; « Mon compte » sheet — child switch, settings, sign-out, issue #101), actualites (+ viewer/preview wiring, issue #109), plus (secondary sections menu), boutique (catalogue, product detail, order history), cours (Emploi du temps), devoirs (incl. community shortcut and community-proposal cards), documents (+ Quiz play), messages (+ Conversation + composer + AI panel; shared category module `Catégories.kt`, issue #99), demandes, communaute (public lists + forms, issue #88; one-shot proposal shortcut survives neither rotation nor tab restoration), parametres (settings panel, incl. optional hosted MCP account-management link + AI settings + community server URL/test/revoke + sign-out) |
| `…/ui/screens/` | Login, Onboarding, registre (+ drawer menu, Post detail — cover/gallery open the image viewer, issue #109, `RegistreAccueil.kt` — header, « Ce soir », dernière actualité, accès rapides, issue #101; `PullToRefreshBox` for the pull-to-refresh gesture, issue #104 — no refresh button anywhere in the app; `Apercu.kt` — long-press preview model + bottom sheet, issue #107; « Mon compte » sheet — child switch, settings, sign-out, issue #101), actualites (+ viewer/preview wiring, issue #109), plus (secondary sections menu, incl. parent « Discipline » entry, issue #195), discipline (`DisciplineScreen.kt` — parent summary entries, honest empty details state, retry/banner, issue #195), boutique (catalogue, product detail, order history), cours (Emploi du temps), devoirs (incl. community shortcut and community-proposal cards), documents (+ Quiz play), messages (+ Conversation + composer + AI panel; shared category module `Catégories.kt`, issue #99), demandes, communaute (public lists + forms, issue #88; one-shot proposal shortcut survives neither rotation nor tab restoration), parametres (settings panel, incl. AI settings + community server URL/test/revoke + sign-out) |
| `…/ui/components/` | Shared composables (Components.kt: GwsCard, Puce, EmptyState, skeletons…, SqueletteCommunaute (issue #88); CarteActualite.kt (optional long-press for the quick preview, issue #107, plus optional image tap/long-press callbacks, issue #109); VisualiseurImages.kt: fullscreen image viewer + long-press quick preview, issue #109; CarteMiseAJour.kt: GitHub update card; BadgeIA.kt: « Généré par IA » icon + badge, issue #58; BarreOnglets.kt: custom accent bottom bar; DialogueDéconnexion.kt: sign-out confirmation, issue #101; DialogueOublierCompte.kt: irreversible community-account forget confirmation, issue #139; BoutonOuvrirChatGPT.kt: « Ouvrir dans ChatGPT » button beside Copy, builds the prompt on tap (async, issue #150)) |
| `…/ui/screens/` | Login, Onboarding, registre (+ drawer menu, Post detail — cover/gallery open the image viewer, issue #109, `RegistreAccueil.kt` — header, « Ce soir », dernière actualité, accès rapides, issue #101; `PullToRefreshBox` for the pull-to-refresh gesture, issue #104 — no refresh button anywhere in the app; `Apercu.kt` — long-press preview model + bottom sheet, issue #107; « Mon compte » sheet — child switch, settings, sign-out, issue #101), actualites (+ viewer/preview wiring, issue #109), plus (secondary sections menu), boutique (catalogue, product detail, order history), cours (Emploi du temps), devoirs (incl. community shortcut and community-proposal cards), documents (+ Quiz play), messages (+ Conversation + composer + AI panel; shared category module `Catégories.kt`, issue #99), demandes, communaute (public lists + forms, issue #88; one-shot proposal shortcut survives neither rotation nor tab restoration), parametres (settings panel, incl. AI settings + community server URL/test/revoke + sign-out) |
| `…/data/api/` | BotiApi/BotiClient (generic GET/POST multipart + envelope), BotiEnvelope, MediaUrls (single-decode), CommunApi (community server client: jeton auth, rate-limit 429, plain-text errors, 10 Ko JSON body cap, multipart homework attachments up to 5 MiB, URL normalization — issues #88/#16 server) |
| `app/src/main/res/xml/network_security_config.xml` and `app/src/debug/res/xml/network_security_config.xml` | HTTPS-only release network policy and debug-only cleartext access for LAN-hosted community servers (issue #94) |
| `…/data/ai/ComposeurIA.kt` | AI composer (issue #56): OpenAI-compatible client (BYOK, provider presets), actions/tones with French labels, system-prompt builder |
| `…/data/session/SessionStore.kt` | DataStore session (Keystore-sealed keyToken via SessionSecrets, user, eleves; never passwords; « Rester connecté » off → in-memory-only session, issues #138/#140) + actualisation-au-retour duration + community account/jeton/mentions + server URL + local vote records (issue #88) |
| `…/data/session/SessionSecrets.kt` | Keystore AES-GCM encryption and legacy-secret migration for stored Boti/community/AI credentials |
| `app/src/main/res/xml/{backup_rules,data_extraction_rules}.xml` | Exclude session secrets, private documents and the public-download registry from legacy and Android 12+ backups/transfers (issue #137) |
| `app/src/test/java/school/greenwood/plus/TéléchargementBornéTest.kt`, `TéléchargementHttpTest.kt` (MockWebServer), `RèglesSauvegardeTest.kt`, `SecretsSessionTest.kt`, `SessionÉcoleTest.kt` | Unit tests for bounded download streaming + HTTP paths (#141), backup-rule XML (#137), sealed-secret format/migration (#138) and school-session purge/write helpers (#139/#140) |
| `app/src/androidTest/` | Instrumented tests: real-Keystore round-trip + key-invalidation recovery (`SessionSecretsKeystoreTest`, #138) and SessionStore on real DataStore — ephemeral vs persisted, A→logout→B, community survival (`SessionStoreTest`, #138–#140) |
| `…/data/session/CompteCommunautaire.kt` | Community account contract (issue #88): jeton lifecycle, mentions-notice flags |
| `…/data/session/Veille.kt` | VeilleSession — foreground-return refresh signal (absence ≥ duration chosen in Paramètres) |
| `…/data/repo/` | Repositories + Normalizers (raw JSON → domain models); `UpdatesRepository.kt` — GitHub Releases update checker (issue #46); `CommunauteRepository.kt` + `CommunauteNormalizers.kt` — community server lists/writes/notice flow (issue #88); `Chauffage.kt` — global cache warm-up: all sections refreshed in the background at app open / any refresh, visible media prefetched (default-on Paramètres switch); `RegistreRepository.kt` — pure `chargerRegistre()` orchestrator fetches the four dashboard sources concurrently with per-source failure tolerance and cancellation propagation (issue #145); `DisciplineRepository.kt` — parent `GET discipline?page=1` bare JSON array read, session memory + sealed disk cache (issue #195) |
| `…/data/repo/` | Repositories + Normalizers (raw JSON → domain models); `UpdatesRepository.kt` — GitHub Releases update checker (issue #46); `CommunauteRepository.kt` + `CommunauteNormalizers.kt` — community server lists/writes/notice flow (issue #88); `Chauffage.kt` — global cache warm-up: all sections refreshed in the background at app open / any refresh, visible media prefetched (default-on Paramètres switch); `RegistreRepository.kt` — pure `chargerRegistre()` orchestrator fetches the four dashboard sources concurrently with per-source failure tolerance and cancellation propagation (issue #145); `ChatGPTRepository.kt` — builds the ChatGPT share prompt on demand: full selected item, complete homework/actualités indexes (paginated, honesty-labelled) and the actualité's real media downloaded for `EXTRA_STREAM` — declared attachments plus cover, gallery and HTML-inline images, deduped by stable identity, failures announced as « NON joints » (issue #150) |
| `…/data/cache/` | Last-known-data memory caches, session-stamped (`MemoireSession`, `CachesSession` — issue #21); sealed per-section raw-JSON disk cache for offline use (`CacheDisque.kt` — session-stamped envelope, `noBackupFilesDir`, purged with the session, issue #145); binary media purge + shared Coil loader with stable keys (`PurgeMedias`, `ConfigImages` — issue #108); encrypted on-disk registre snapshot of the last displayed screen (`SnapshotRegistre.kt` — session-keyed, `noBackupFilesDir`, versioned, purged with the session, issue #145) |
| `…/logic/CeSoir.kt` | The focal card's due-date window (Friday → Monday), remaining-homework count and local-time heading (18:00–midnight evening, issue #126) |
| `…/logic/ProchainJourCours.kt` | Pure end-of-day timetable rule (issue #144): after 17:00 local time on today, next day with slots in the loaded week or next-week navigation target; `ProchainJourCoursTest` covers thresholds, weekends and empty days |
| `…/logic/VacancesScolairesMaroc.kt`, `app/src/test/java/school/greenwood/plus/VacancesScolairesMarocTest.kt` | Moroccan school off days (issue #199): weekends, official 2025-2026 and 2026-2027 vacation periods and fixed civil holidays, rendered grey in both calendar components; unit tests cover each category |
| `…/logic/DroitsCommunaute.kt`, `app/src/test/java/school/greenwood/plus/DroitsCommunauteTest.kt` | Community permissions per account mode (issue #193): parent mode read-only with reporting, student mode full writes; unit tests cover both modes |
| `…/logic/AlerteDevoirDatePassee.kt` | Pure rule for issue #188: newly added official homework whose due date is before today (skips already-known ids) |
| `…/logic/AnnoncesExamens.kt` | Exam announcements (issue #181): formats and reads community `POST /evenements` announcements (category « Examens », lessons in description), maps AI-classified school news and community events to `TravailÉtudiant` exams, and dedupes work by type/source/id; tested by `AnnoncesExamensTest` |
| `…/logic/ExamensÀVenir.kt` | Parent home « Examens » brick logic (issue #180): filters upcoming exams from the #181 local data, sorts dated exams first, and formats the honest « prévu pour l'année prochaine » label when the exact date is unknown; tested by `ExamensAccueilTest` |
| `…/logic/CalendrierÉtudiant.kt` | Student calendar three views (issue #187): Examens, Devoirs and Actualités / Événements day marks and per-day details; wired in the student Aperçu calendar; tested by `CalendrierÉtudiantTest` |
| `…/logic/NuméroTéléphoneMarocain.kt`, `app/src/test/java/school/greenwood/plus/NuméroTéléphoneMarocainTest.kt` | Local Moroccan phone format for login (issue #176): `0` prefix, `+212`/`00212`/`212` normalization, unit tests |
| `…/logic/TitresDuSoir.kt` | 100 French evening headings, uniform random selection without immediate repeats, and the 12-second rotation interval; rendered with a 450 ms fade while the Registre card is resumed |
| `…/logic/TitresDuJour.kt` | 100 French daytime variations with the remaining count and correct singular/plural, using the same random rotation and fade as evening headings |
| `…/logic/PlanningRévision.kt` | Pure student-view revision plan (issue #191) from timetable `cahier_text` lessons gated by `show_cahier_text`: 15 min per subject, 30 min maximum per subject and day, 2 h maximum per day, overflow to the next day, HTML flattening |
| `…/ui/screens/etudiant/` | Student space: Aperçu (incl. the revision plan cards, issue #191), Devoirs, Examens, Notes, Actualités, Événements; six tabs, shared view-model and components |
| `…/util/` | Dates (tolerant parsing), Html, Fichiers (download + FileProvider + SAF staging, reuse + atomic writes + public-download registry — issue #108), Audio (playback), EnregistreurAudio (MediaRecorder), IdentiteMedias (stable media cache keys), CacheAudio (voice-message cache), RegistrePublics (public download registry core) |
| `app/src/test/` | Unit tests (dates, CeSoir, media URLs, envelope, message normalizers, composer data, message-category rules (issue #99), quiz normalizers, post normalizers, cours normalizers, revision plan rules (`PlanningRévisionTest`, issue #191), document filters, gallery image rules (issue #109), boutique, session cache, veille, fait local des devoirs, community params/API/account/normalizers, media identity/registry/audio cache (issue #108), backup rules/secrets/session-lifecycle/downloads (issues #137–#141), registre parallel-load orchestration, offline/partial-failure honesty, on-disk snapshot and section disk-cache round-trip/isolation (issues #145, `CacheDisqueTest`), warm-up orchestration and media-selection bounds (issues #145, #21)) |
| `…/logic/ParseursScolaires.kt`, `…/logic/FusionÉtudiant.kt` | Tolerant school JSON parsers (`examens_dynamic` parent notes, `examens_v2`) and pure student-space rules (merge, weighted averages, subject/exam coefficients with single-count dedup, issue #186) |
| `app/src/test/` | Unit tests (dates, CeSoir, media URLs, envelope, message normalizers, composer data, message-category rules (issue #99), quiz normalizers, post normalizers, cours normalizers, document filters, gallery image rules (issue #109), boutique, session cache, veille, fait local des devoirs, note coefficients and weighted average (issue #186, `FusionÉtudiantTest`), community params/API/account/normalizers, media identity/registry/audio cache (issue #108), backup rules/secrets/session-lifecycle/downloads (issues #137–#141), registre parallel-load orchestration, offline/partial-failure honesty, on-disk snapshot and section disk-cache round-trip/isolation (issues #145, `CacheDisqueTest`), warm-up orchestration and media-selection bounds (issues #145, #21)) |
| `app/src/test/` | Unit tests (dates, CeSoir, media URLs, envelope, message normalizers, composer data, message-category rules (issue #99), quiz normalizers, post normalizers, cours normalizers, document filters, gallery image rules (issue #109), boutique, session cache, veille, fait local des devoirs, community params/API/account/normalizers, media identity/registry/audio cache (issue #108), backup rules/secrets/session-lifecycle/downloads (issues #137–#141), registre parallel-load orchestration, offline/partial-failure honesty, on-disk snapshot and section disk-cache round-trip/isolation (issues #145, `CacheDisqueTest`), warm-up orchestration and media-selection bounds (issues #145, #21), parent discipline normalizer and bare-array envelope (issue #195, `DisciplineTest`)) |
| `app/src/test/` | Unit tests (dates, CeSoir, media URLs, envelope, message normalizers, composer data, message-category rules (issue #99), quiz normalizers, post normalizers, cours normalizers, absence stats and verified list normalizer (issue #194, `AbsencesBilanTest`), document filters, gallery image rules (issue #109), boutique, session cache, veille, fait local des devoirs, community params/API/account/normalizers, media identity/registry/audio cache (issue #108), backup rules/secrets/session-lifecycle/downloads (issues #137–#141), registre parallel-load orchestration, offline/partial-failure honesty, on-disk snapshot and section disk-cache round-trip/isolation (issues #145, `CacheDisqueTest`), warm-up orchestration and media-selection bounds (issues #145, #21)) |
| `…/util/` | Dates (tolerant parsing), Html, Fichiers (download + FileProvider + SAF staging, reuse + atomic writes + public-download registry — issue #108), TexteDevoir / TexteActualite (clipboard text builders, issues #85/#148), TexteChatGPT (ChatGPT prompt: school profile, full item, complete indexes, honest truncation, « NON joints » reporting, intelligent-UI instructions — issue #150), MediasPartagés (actualité media union: attachments + HTML `<img>` + cover + gallery, deduped by IdentiteMedias, relative-URL resolution — issue #150 v3), OuvrirChatGPT (`ACTION_SEND`/`ACTION_SEND_MULTIPLE` to ChatGPT + ClipData multi-URI grants + share-sheet fallback, issue #150), Audio (playback), EnregistreurAudio (MediaRecorder), IdentiteMedias (stable media cache keys), CacheAudio (voice-message cache), RegistrePublics (public download registry core) |
| `app/src/test/` | Unit tests (dates, CeSoir, media URLs, envelope, message normalizers, composer data, message-category rules (issue #99), quiz normalizers, post normalizers, cours normalizers, document filters, gallery image rules (issue #109), boutique, session cache, veille, fait local des devoirs, copyable homework/news text (`DevoirsTexteÀCopierTest`, `ActualitesTexteÀCopierTest`, issues #85/#148), ChatGPT prompt structure (`ChatGPTTexteTest`) and media discovery/dedup (`MediasPartagésTest`, issue #150), community params/API/account/normalizers, media identity/registry/audio cache (issue #108), backup rules/secrets/session-lifecycle/downloads (issues #137–#141), registre parallel-load orchestration, offline/partial-failure honesty, on-disk snapshot and section disk-cache round-trip/isolation (issues #145, `CacheDisqueTest`), warm-up orchestration and media-selection bounds (issues #145, #21)) |
| `app/fonts-licenses/` | OFL texts for the bundled fonts |
| `mcp-server/` | Separate Node.js hosted Streamable HTTP MCP service (issue #159): OAuth authorization-code + PKCE with student-bound grants, modern and authenticated sessionful legacy MCP protocol routing, signed single-use action confirmations, encrypted Boti account storage with read-session refresh, persistent keyed rate limits, encrypted account/student-bound reminders, bounded read tools in `src/read-tools.ts` (attendance returned raw because non-empty item fields are unverified), PDF download in `src/document-tools.ts`, elicitation-gated homework-done (`src/homework-write-tools.ts`, no attachments), messaging/quizzes/shop/reminder writes (`src/action-confirmation.ts`), account login/revocation, detailed agent instructions and `greenwood_agent_guide` prompt, per-tool titles/annotations/OAuth policy and `offline_access` for ChatGPT-style hosts, browser pages styled as the app's connexion screen (`src/pages.ts` shell plus the `public/` illustration, logo, OFL fonts and `site.css`, served under `/assets` with no script and a restrictive CSP; only the final consent page permits its registered callback origin in `form-action`), Dockerfile and example environment; not yet production-ready |
| `mcp-server/src/agent-instructions.ts`, `src/notices.ts`, `public/icon-512.png` | Shared operational agent guide, French technical privacy/terms notices and official square launcher-derived connector identity |
| `mcp-server/src/media-download.ts`, `src/document-tools.ts`, `test/` | Public-IP-pinned bounded media transport, scoped homework attachment/library PDF tools and download/OAuth/confirmation regression checks |
| `mcp-server/ops/` | Encrypted SQLite backup/restore, grant invalidation on recovery, health checks, narrowly scoped proxy firewall examples, systemd timers and isolated operational tests |

## Ground rules for agents

1. **Verify, don't invent.** Base every statement and change on the actual repository state. If something isn't in the repo yet, say so instead of guessing.
2. **Respect the language rules above.** French content keeps its accents; agent-facing docs stay in English.
3. **Naming.** The project is called « Greenwood School » (renamed from the legacy name in commit `2c372fc`). Use the current name everywhere.
4. **Branch + pull request workflow.** Make every change on a feature branch and open a pull request — this matches the existing history (PRs #1, #2, #3). Never commit directly to `main`.
5. **Commit and PR style.** Short, imperative messages, consistently in one language per commit (French or English), e.g. « Corriger la navigation par geste de retour Android » or "Fix Android back-gesture navigation".
6. **No secrets.** Never commit credentials, API keys, tokens, or other sensitive data.
7. **Stay surgical.** Make precise, complete changes that fully address the task; avoid unrelated changes and do not fix unrelated pre-existing issues.
8. **Keep documentation in sync.** When you add or change features, update `docs/product/ROADMAP.md` (living checklist), `CHANGELOG.md`, and this file's structure section in the same PR.
9. **Never merge, publish, or release without explicit user confirmation.** Branch + PR + beta as above, but the actual `gh pr merge` (and any stable release) waits for the user's explicit go-ahead — a beta `--prerelease` from the feature branch is the only publication that may happen as part of the requested work itself.

## How to verify work

The app builds. These commands must pass before a PR can be merged (JDK 17+, Android SDK with platform 37, `local.properties` pointing at the SDK):

```bash
./gradlew :app:assembleDebug       # must succeed
./gradlew :app:testDebugUnitTest   # must pass, zero failures
```

Additional checks before opening a PR:

- **Accent audit** on every French string you touched (see Language rules) — UI strings live in Kotlin sources, screens under `ui/screens/`.
- **No secrets / no personal data** in the tree; never log tokens or request params (see `docs/security/SECURITY-NOTES.md`, F3).
- **Protocol facts** must come from `docs/api/BOTI-API.md` / `docs/api/ENDPOINT-MAP.md`; anything marked UNVERIFIED there needs a live check before being wired into a user-facing path.
- Reviewing the diff for accidental scope creep.

## Releasing a version

Releases are **signed with the debug keystore** — every version ever published uses that same certificate (SHA-256 `775498f7…`), so an update installs over any previous one without uninstalling. Never switch keystores.

**Mandatory: a beta build before every stable.** No stable `X.Y.Z` goes out
without a `X.Y.Z-beta.1` (or higher) published first — built from the
feature branch (or `main` if the work is already merged), released with
`--prerelease` and `--target <branch>`, and installed on the test device
before the stable is built and published. This is not optional: the
on-device check catches what the Gradle build cannot (crashes, « opens
Chrome » symptoms, layout on a real screen).

**Standing user preference (2026-10-03): always publish as beta first,
including hotfixes.** Every change intended for a stable release must be
included in a published beta of that version. If new changes land after the
latest beta, publish another beta before preparing the stable. A hotfix
request starts with `X.Y.Z-beta.1`; publishing the beta does not authorize
publishing the stable or merging its PR.

**Scoped exception (2026-10-19):** the user explicitly authorized a different
signature for `0.10.2-beta.1` in PR #156 after the historical-key mismatch was
reported. This beta may use the local `4ff056a3…` certificate, with a prominent
uninstall/local-session-and-cache-loss warning. This is not blanket permission
to change future signing keys, merge the PR, or publish a stable release.
Follow-up `0.10.2` betas retain this same local identity so they update beta.1
without another uninstall; this does not authorize any additional key change.

```bash
# 1. Version bump on a feature branch + PR titled « Préparer la version X.Y.Z »
#    (versionCode increment, versionName, CHANGELOG's « Non publié » section
#    becomes the dated entry) — never commit the bump directly to main.

# 2. Build, align, sign (build-tools binaries are NOT on PATH — use full paths)
./gradlew :app:assembleRelease
~/Android/Sdk/build-tools/37.0.0/zipalign -f 4 app/build/outputs/apk/release/app-release.apk /tmp/aligned.apk
~/Android/Sdk/build-tools/37.0.0/apksigner sign \
    --ks ~/.android/debug.keystore --ks-key-alias androiddebugkey \
    --ks-pass pass:android --key-pass pass:android \
    --out GWS-vX.Y.Z.apk /tmp/aligned.apk

# 3. Verify before publishing
~/Android/Sdk/build-tools/37.0.0/aapt dump badging GWS-vX.Y.Z.apk | head -2   # versionCode / versionName
~/Android/Sdk/build-tools/37.0.0/apksigner verify --print-certs GWS-vX.Y.Z.apk
sha256sum GWS-vX.Y.Z.apk
```

4. Publish with `gh`:

```bash
gh release create vX.Y.Z --target <branch-built-from> \
    --title "GWS+ X.Y.Z — <sous-titre français avec accents>" \
    --notes-file /tmp/notes.md GWS-vX.Y.Z.apk
```

- Notes follow the v0.2.2 format: built-from commit + PRs, feature bullets, « s'installe au-dessus de la X.Y.Z sans désinstallation », SHA-256.
- Write notes to a **temp file** and pass `--notes-file` (a long heredoc on the command line can fail silently).
- **After creating, always check the body is not empty** (`gh release view vX.Y.Z --json body --jq '.body | length'`); if it is, repair with `gh release edit vX.Y.Z --notes-file /tmp/notes.md`.
- Betas of unmerged branches are released with `--target <branch>`,
  **`--prerelease`** (the update checker of issue #46 reads that flag to
  keep betas out of the stable channel — all beta releases were re-flagged
  on 2026-09-22 after being published without it) and a
  « Préversion (bêta) » header; see v0.6.0-beta.1…3 for examples.

## Delegation preferences

- Delegate when work is difficult, genuinely parallel, or repetitive enough that parallel judgment materially helps. Keep short, sequential tasks in the root agent.
- Before dispatch, choose the smallest useful orchestration plan. Prefer one worker that can own a coherent task through investigation and a concise handoff; avoid duplicate scouts, overlapping file edits, tiny follow-up workers, and delegation done only by habit.
- For repetitive work, batch related items where that saves setup and context. Honor an explicit request for one worker per chat or item across the full requested set, respecting provider limits and batching dispatches as needed. For identical mechanical edits, use deterministic automation when it is more reliable and economical.
- Prefer Codex Luna when available for bounded implementation, analysis, and repetitive work. Use the normal/default service tier; do not choose Fast or priority mode unless the user asks. Choose the lowest reasoning effort that fits: low for extraction or routine checks, medium for normal work, and higher effort only when complexity or risk warrants it. Avoid xhigh for routine read-only work.
- Before fan-out, estimate worker count and context volume, define each worker's objective, ownership, acceptance criteria, and stop condition, then keep its prompt to the relevant context. Ask workers for concise handoffs with status, evidence, changes made, checks actually run, and blockers.
- Treat delegated workers as leaf agents: do not ask them to spawn more agents. Keep write ownership separate; parallelize read-only work freely when scopes are independent, and serialize or split write work to avoid file conflicts.
- Use the current orchestration capability catalog to choose valid provider and model IDs. In T3, use its native delegation tool for child work and prefer async execution for longer tasks. Reuse completed results and rely on completion notifications instead of frequent status polling.
- Control usage by reusing existing context and results, narrowing task packets, reducing unnecessary concurrency, and avoiding repeated full-transcript or log dumps. If a request explicitly requires broad fan-out, cover the requested set while staying within concurrency limits.
- If a worker fails, inspect the cause before acting. Retry a transient failure once or route exact failure evidence to the same owner; do not blindly start a replacement worker. If the main task remains genuinely blocked after focused attempts, send exactly one Codex Astra agent for a narrow independent diagnosis or review, using the normal/default service tier and no Fast/priority mode. Do not let that Astra agent spawn more agents.
- Incorporate useful findings and continue. If the blocker remains, state the specific limitation instead of escalating to more agents.
