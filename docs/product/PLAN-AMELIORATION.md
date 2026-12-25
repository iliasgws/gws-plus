# Improvement action plan — 2026-12-25

Four improvement axes for Greenwood School +, ordered by expected value.
They come from the performance audit of issue #232 and the open GitHub
issues. Status boxes live in [`ROADMAP.md`](ROADMAP.md); this file holds
the steps and the acceptance criteria. Agent-facing document (English).

Work rule for every step: one issue (or one PR per axis), tests
`./gradlew :app:assembleDebug` and `./gradlew :app:testDebugUnitTest`
green, and no regression on back-gesture navigation, offline states,
session/child switch or logout.

## Axis 1 — Speed and fluidity (recommended first)

**Why:** slowness was reported directly by users, and it touches every
screen. Issue #232 lists seven probable causes. That audit is a code
review, not a measurement.

Steps, in order:

- [ ] **1.1 Measure first.** Pick one mid-range phone and one network.
      Record cold start, warm start, time to full content, scroll
      smoothness and the number of network calls per open and per
      refresh. Put the numbers in the issue or PR, not in the repository.
- [ ] **1.2 Cache and limit the AI classification.** Do not reclassify
      every homework and news item on each refresh. Cache decisions, run
      requests in parallel with a small limit, allow cancellation, and
      never block the home screen.
- [ ] **1.3 Remove duplicate requests.** Share requests already in
      flight, add a freshness window to the global warm-up, stop a call
      from cancelling and restarting the same work, and never call the
      default community server when no community account is configured.
- [ ] **1.4 Move JSON decoding and normalisation off the UI thread.**
      Large responses must not cause stutter during transitions.
- [ ] **1.5 Reduce the glass cost.** Keep glass on the key surfaces. Turn
      it off on more mid-range devices. Resize the large banner images and
      decode them off the UI thread.
- [ ] **1.6 Bound and parallelise media pre-downloads.** One slow file
      must not block the others, and the total cache size needs a cap.
- [ ] **1.7 Remove the remaining costs.** Skip encrypted disk writes when
      the content did not change. Fix the fallback that downloads about
      19 MB of `admin_nouveautes`. Fix the one-request-per-subject
      pattern in the library. Restore the update-check throttle. Do not
      reload every screen on each return to the foreground.

**Done when:** before/after numbers on the same device and network show
a clear gain in startup and scrolling. The network call count per open
and per refresh is lower. No AI call runs in an uncached loop.

## Axis 2 — Finished core screens

**Why:** open bugs break basic trust, and the student space still misses
several expected pieces.

Steps:

- [ ] **2.1 Fix saved grades not showing** (issue #185) and remove the
      grades calendar.
- [ ] **2.2 Fix the « + » button that stops working** after a back
      gesture (issue #196).
- [ ] **2.3 Clarify « Actualité » and « Événement »** (issue #200).
- [ ] **2.4 Sort lists from newest to oldest** (issue #183).
- [ ] **2.5 Finish the student space:** grades coefficient and weighted
      average (#186), exam announcements (#181), home « Examens » brick
      (#180), events that concern the student (#198).
- [ ] **2.6 Adjust onboarding labels and space choice** (issue #175).

**Done when:** each issue is closed with a real-device check and green
build and unit tests.

## Axis 3 — Background alerts

**Why:** the app checks for new homework, messages and news only when
the user opens it or returns to it. A school app should tell the parent
when an important item arrives.

Owner decisions needed before code:

1. Which events deserve an alert: new grade, new homework, new message,
   school news?
2. Should the text appear on the lock screen, or only a neutral notice?
3. Alerts off by default, or asked once during onboarding?

Steps:

- [ ] **3.1** Write the event list and the privacy rule for notification
      text.
- [ ] **3.2** Add a low-power periodic check with a local notification,
      inside Android background limits.
- [ ] **3.3** Add one settings switch per alert category, with a clear
      off state.
- [ ] **3.4** Test on a real phone: one new item gives exactly one
      notification, and battery use stays acceptable.

**Done when:** a new item produces one notification, each category can
be switched off, and the battery test result is documented.

## Axis 4 — Release trust and device coverage

**Why:** release builds still use the debug signing key (issue #136),
and many real-device checks in `ROADMAP.md` remain undone. The
repository also has no app screenshots yet.

Steps:

- [ ] **4.1 Real-device pass:** TalkBack labels, light/dark contrast and
      glass smoothness on a low-end phone. Tick roadmap boxes or file
      issues for what fails.
- [ ] **4.2 Screenshots** for the README and docs, with no personal data.
- [ ] **4.3 Stable signing key plan** (issue #136). This needs the
      owner's explicit confirmation. A key change prevents in-place
      updates unless certificate continuity is verified first. Store the
      key outside the repository.
- [ ] **4.4 Baseline profile and startup metrics** for the release build.

**Done when:** the device checks are ticked or turned into issues, and
the signing decision is written down.
