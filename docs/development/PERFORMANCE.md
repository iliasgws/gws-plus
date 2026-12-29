# Startup and refresh performance (issue #232)

## Orchestration changes (verifiable without a device)

- One in-flight guard per data ViewModel: `RegistreViewModel` and
  `ÉtudiantViewModel` coalesce repeated `charger()` / `rafraichir()` calls
  into the load already running (pull-to-refresh, foreground return, signals)
  instead of cancelling or stacking a second network load.
- Token-safe `acces_check` ordering in `RegistreViewModel`: known data
  (local exams, memory cache, encrypted snapshot) is rendered first; a session
  not yet validated in the process runs `acces_check` strictly before any
  Boti request; an already validated session loads the four registre sources
  first and renews the session after, never during them. The local exam
  refresh also runs after validation and no longer cancels itself on every
  load.
- Foreground return only refreshes the registre: other live screens already
  reload themselves; the global warm-up stays on app open and explicit
  pull-to-refresh.
- GitHub Releases update check runs once per activity-scoped ViewModel
  (process opening) instead of on every tab entry and every pull gesture; the
  explicit Settings check is unchanged.
- `AppContainer` builds its network stack, caches, repositories, student
  database and warm-up lazily on first use; the login screen only builds the
  session store.
- `MainActivity.onStart` skips the DataStore read for the refresh duration on
  a cold start when no `onStop` was recorded.

## JVM orchestration measurement (simulated latency)

```bash
ANDROID_HOME=/path/to/Android/Sdk ./gradlew :app:testDebugUnitTest \
  --tests "school.greenwood.plus.OrchestrationRegistreTest" -i
```

`OrchestrationRegistreTest` uses 250 ms simulated `acces_check` latency and
20 ms data latency. Measured output on 2026-12-25 (JVM coroutines, not device
or network timing):

```
registre : contenu froid 270 ms (validation 250 ms avant) — contenu déjà validé 20 ms (validation après les données)
```

The four-source parallel benchmark remains in `RegistreParalleleTest`.

## On-device procedure (same device, network and account before/after)

Use a dedicated device or emulator and a dedicated test account. Never record
tokens, request parameters or personal data.

1. Build and install the branch build over the reference build (debug key,
   same signing certificate).
2. Cold start, repeated five times: force-stop the process, then measure:

   ```bash
   adb shell am force-stop school.greenwood.plus
   adb shell am start -W -n school.greenwood.plus/.MainActivity
   ```

   Record `TotalTime` and `WaitTime`; report the median.
3. Warm start, repeated five times: press Home, wait five seconds, then run
   the same `am start -W` command and record the median.
4. Time to full Registre content: record the screen at 60 fps
   (`adb shell screenrecord --bugreport`) and read the elapsed time when the
   full content is visible (the « Ce soir » card and the day's entries/absence
   summary, not the skeleton and not the cache banner). Count frames from the
   launch tap/ADB event to that frame.
5. Network starts per open and per refresh: use Android Studio's Network
   Inspector (or a local capturing proxy) filtered on the app process and
   count HTTP requests. Expected on a validated parent session: four registre
   sources (devoirs, nouveautes, absences, messages), one `acces_check` after
   them, no second `acces_check` on foreground return, one update check per
   process opening, global warm-up only on app open and pull-to-refresh.
   Report counts separately for cold start, warm start, pull-to-refresh and
   foreground return.

Report actual device numbers only when measured on the same device and
network. Do not compare a JVM simulation with device timings.

## Baseline profile

No baseline profile was added in this change. The repository has no
`:macrobenchmark` module and no `androidx.baselineprofile` plugin dependency;
a verified profile needs those plus a dedicated device/emulator run to
generate and confirm it. `androidx.profileinstaller` is already present
transitively from Compose, but adding a hand-written, unverified profile was
avoided. A follow-up can add the benchmark module and generate
`baseline-prof.txt` on a dedicated device.

## Known limits

- No on-device numbers were recorded in this change: the available emulator
  is shared and has an installed newer reference session; installing a
  different build would alter someone else's test state, and no dedicated
  test account is available here.
- The update-check guard is once per activity/process scope. A persisted
  12-hour window would require a change in `UpdatesRepository` /
  `SessionStore`, outside this change.
- Warm-up deduplication, TTL sharing and parallel media prefetch inside
  `ChauffageTout` remain in `data/repo/Chauffage.kt` and are outside the
  screen-orchestration scope of this change.
