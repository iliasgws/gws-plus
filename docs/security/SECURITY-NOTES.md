# Security notes from the official app analysis

Findings from static analysis of the publicly distributed
`com.botieducation.greenwood` 2.4.14 APK. Original write-up:
<https://gitea.oimcloud.myaddr.tools/Omarchy-Big-PC/greenwood-school-re>
(`docs/FINDINGS.md`). We track them here for two reasons: to know how the
vendor backend behaves around us, and to make sure gws-plus does better.

| # | Severity | Finding |
|---|---|---|
| F1 | HIGH | Hardcoded demo account shipped in the production build |
| F2 | MEDIUM | Plaintext password transmitted as a form field |
| F3 | LOW | Verbose production logging of params/headers/tokens |
| F4 | INFO | No certificate pinning, no obfuscation |
| F5 | INFO | Broad but plausible permissions |

## F1 — Hardcoded credentials in the shipped production build [HIGH]

The login page component (`assets/public/1028.js`) contains a leftover
dev/biometric-reconnect account compiled into the production bundle:

```
reconnectUser = {id:12745, phone:"0649014703", password:"0649014703"}
```

It is present in every public copy of the APK. Anyone with the app has a
phone number + password pair for the vendor backend. Whether the account is
still active server-side is unknown — that is the vendor's to fix, and
testing it against the live server would cross into unauthorized access.

**Lessons for gws-plus:** never ship credentials or "reconnect" demo
accounts in the bundle; nothing secret belongs in client code.

## F2 — Plaintext credential transmission [MEDIUM]

`POST /login` sends the password as a plaintext form field. TLS protects the
transport, but the credential sits in plaintext in any intermediary that
logs form data. Same pattern in forgot-password / change-password. No
client-side hashing.

**Lessons for gws-plus:** we must use the same protocol to talk to the same
backend, but we can (a) never persist the password beyond what login
requires, (b) prefer the platform keystore/keychain for any stored secret,
(c) not add our own half-baked client-side hashing that would break the
protocol.

## F3 — Verbose production logging [LOW]

The official ApiService logs request payloads, headers and the access token
to `console.log` in the release build (visible via `adb logcat` and remote
WebView debugging if enabled).

**Lessons for gws-plus:** strip logs of tokens and personal data in release
builds; never log the session key.

## F4 — No certificate pinning, no obfuscation [INFO]

No pinning configuration, default network security config, fully readable JS
bundle — the whole protocol was mapped in about an hour.

**Lessons for gws-plus:** security through obscurity doesn't exist here; the
backend must be treated as hostile to unknown clients (rate limits, error
handling), and our own client must fail gracefully when the vendor changes
or blocks responses.

## F5 — Broad but plausible permissions [INFO]

CAMERA, fine+coarse LOCATION, microphone, external storage, FCM. Location is
for bus tracking; camera for photo upload. No SMS/contacts/accessibility
abuse observed.

**Lessons for gws-plus:** request only what a feature actually uses, and
document the use case next to the permission.

## Responsible disclosure context

- The vendor is Boti Education (boti.education); the school (Green Wood
  School) can escalate. A ready-to-send French disclosure email exists in the
  source repo (`french` branch, `docs/DISCLOSURE.md`).
- gws-plus should not test F1 against the live server beyond its existence in
  the bundle — that would cross into unauthorized access.

## GWS+ note — update checker (issue #46, added 2026-09-22)

The update checker talks to one third-party host beyond the school API:
`api.github.com` (public repo `iliasgws/gws-plus`), unauthenticated GET,
throttled to once per 12 h. No token, no personal data is sent — only the
device's IP, like any HTTP client. APK downloads come from the release's
direct `browser_download_url`. `REQUEST_INSTALL_PACKAGES` is declared for
that single flow; `POST_NOTIFICATIONS` is runtime-requested from Paramètres
only. Everything else in the permission list is still intentionally absent.

## GWS+ note — release signing policy (issue #136, added 2026-10-08)

Every APK ever distributed — every GitHub Release — is signed with the same
debug-keystore certificate (SHA-256 starts `775498f7…`, recorded in
`AGENTS.md`). `app/build.gradle.kts` deliberately points
`release.signingConfig` at the debug signing config: Android only replaces
an installed app when the new APK carries the same certificate, so swapping
keys would force every existing user to uninstall first and lose local
state. **No key change is made or planned until a continuity/migration
plan exists** (issue #136); the "replace the debug key" recommendation is
acknowledged and consciously deferred for this reason.

Before any future migration, all of the following must be true:

- The fingerprint of every shipped artifact is verified (`apksigner
  verify --print-certs`) and continuity with the historical certificate is
  recorded.
- A migration release mechanism exists that does not rely on in-place
  upgrade across certificates (Android cannot install a differently-signed
  update over an existing app): e.g. a final legacy-signed version whose
  updater side-loads the first new-certificate build with user consent.
- The new private key lives in hardware-backed or offline storage; neither
  the key nor its passwords are ever committed. Release signing stays a
  dedicated identity, separate from debug builds, once migrated.

The current debug key's exposure is not treated as an authorization
boundary: updates are trusted via the GitHub Releases source, and the
certificate only establishes install-chain continuity.

## GWS+ note — configurable self-hosted school server (issue #259)

The Android app no longer hard-codes the Boti API host in `BotiApi.kt` or
`MediasPartagés.kt`. The default remains `https://boti.education/p/greenwood/botiapi/`
(build property `gwsSchoolServerUrl`), so existing builds keep using HTTPS to
Boti. A runtime setting in Paramètres can point the app at a self-hosted
`/botiapi/` server; switching server clears the school session, memory and
disk data caches, binary media caches (images, attachments, audio, public
download registry), the registre snapshot, and the shared request cache before
persisting the new address. The preference contains only the server URL, never
credentials, and does not affect the independent community account.

Plain HTTP is refused unless explicitly opted in at build time
(`gwsAllowInsecureSchoolServer=true`, or debug builds) and only for a
private-LAN, loopback, or local host. The release network security config
still blocks cleartext outside its listed hosts, so production builds must use
HTTPS. Signed media URLs are accepted on the configured server host
(`/view/<token>.<timestamp>/…`, with or without a path prefix before `/view/`);
`IdentiteMedias` still removes the disposable token from cache keys, and
relative media URLs resolve against the configured base. No token is logged.

The hosted MCP server validates `BOTI_BASE_URL` the same way: HTTPS by default,
plain HTTP only with `BOTI_ALLOW_INSECURE_HTTP=true` and a private-LAN,
loopback, or local host; credentials, query, and fragment are rejected. Flat
`/botiapi/` route handling is preserved. Media downloads accept signed `/view/`
URLs from the configured school origin in addition to the default
`media.boti.education` host. The public-IP DNS check still applies everywhere
except that the exact configured school host may resolve to private-LAN,
ULA, or loopback addresses; every other host, including the default media
host, still requires public addresses and remains pinned to TLS. This scopes
the allowance to the configured school server only and does not weaken SSRF
protection broadly.

## GWS+ note — hosted MCP service (issue #159)

The `mcp-server/` implementation is not yet approved for family use. OAuth
bearer and refresh tokens are opaque and stored as hashes. Boti session values,
parent/student identifiers, and the student roster are encrypted in SQLite
with an operator-provided AES-256-GCM key. A keyed HMAC fingerprint groups
records for parent-account-wide revocation. The school password is sent to
Boti over TLS and is not persisted. Never enable request-body logging at the
reverse proxy, and protect the database, encryption key, backups, and host as
sensitive account data.

Each OAuth grant is bound to a student confirmed during authorization, and
request parameters cannot override that binding. `/account` supports a fresh
Boti login, lists active connections across the same parent account, and
revokes them together. Expired rows are cleaned hourly. The Android Settings
link is available only when `GWS_MCP_PUBLIC_URL` is configured at build time.

The service applies persistent rate limits to school login, OAuth client
registration, authorization starts, and token requests. Rate-limit identities
are keyed hashes, not stored IP addresses. Behind a reverse proxy, configure
`TRUSTED_PROXY_CIDRS` with only the proxy's internal addresses, block direct
access to the app port, and configure the proxy to replace forwarded-IP
headers; otherwise requests share the proxy's rate-limit identity.
The Express boundary also requires the Host header to match `PUBLIC_URL` and
rejects browser Origins outside that public origin and the exact
`ALLOWED_ORIGINS` list.

Before public deployment, add monitoring, recovery and backup procedures, and
reviewed terms/privacy disclosures; verify parent/student authorization with
the school. The service has bounded read
tools and verified PDF download from Bibliothèque attachments (15 MiB maximum;
strict host validation; no redirects; no persistence).
`list_attendance_records` is limited by the separate `attendance:read` scope
and returns the raw school response because non-empty item fields have not
been verified.
Text messages, quiz attempts, and shop order create/edit/delete operations each
require a separate scope and fresh client elicitation showing the exact action;
clients that cannot elicit cannot write. Confirmation round-trips include
signed state bound to the OAuth grant and action digest; a server-side nonce
allows one submission only. Declining or canceling has no side effect. MCP
reminders are encrypted and bound to the selected student and account, and
creation requires fresh elicitation.
They are surfaced only when an agent calls `list_reminders`; no push, email,
SMS, or proactive delivery channel exists. Outgoing attachments and voice
messaging remain unavailable. Do not treat this
implementation as a production-ready OAuth identity provider.


Hosted MCP follow-up (#159/#164): homework downloads are resolved from current
student-bound detail metadata, never a client URL. The media transport pins
validated public DNS results to TLS, rejects redirects, applies file/type and
resource budgets and never executes documents. The final consent page permits
only its registered callback origin in form-action; login forms stay self-only.
Public privacy/terms pages document the technical behavior; they do not replace
human legal review. Operational logs include fixed routes, status and duration
only. Backups encrypt the full consistent SQLite snapshot with a separate key,
retain snapshots 14 days, and invalidate grants on restore. Contact details,
an off-host backup destination and independent recovery key storage remain
operator tasks. See mcp-server/ops/README.md for installation and tests.
