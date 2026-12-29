# Installation — construire gws-plus

## Prérequis

- **JDK 17+** (le développement de référence utilise Temurin 21).
- **SDK Android** avec la plateforme **API 37** et les build-tools 37.
- Un fichier `local.properties` à la racine pointant vers le SDK (non
  versionné) :

  ```properties
  sdk.dir=/chemin/vers/Android/Sdk
  ```

Le wrapper Gradle (9.6.0) télécharge tout le reste : AGP 9.4.1, Kotlin 2.4.20
intégré, sans plugin `kotlin.android` séparé.

Quand le serveur MCP disposera d'un domaine de production, l'accès à sa page
de gestion pourra être intégré dans Paramètres → Accès à un assistant IA. Pour
une variante configurée, fournissez uniquement son origine HTTPS :

```bash
./gradlew :app:assembleRelease -PgwsMcpPublicUrl=https://mcp.example.org
```

Sans cette propriété, la section est masquée. N'intégrez pas d'URL locale, de
préproduction ou non validée dans un APK destiné aux familles.

## Serveur scolaire auto-hébergé

L'application se connecte par défaut à l'API Boti
(`https://boti.education/p/greenwood/botiapi/`). Pour une compilation vers un
serveur scolaire auto-hébergé compatible `/botiapi/`, fournissez l'adresse
complète de l'API (le slash final est ajouté si nécessaire) :

```bash
./gradlew :app:assembleDebug -PgwsSchoolServerUrl=https://ecole.example/botiapi/
```

En développement ou sur le réseau local uniquement, le HTTP en clair exige
deux conditions : une autorisation explicite et un hôte privé, de boucle
locale ou local (par exemple `192.168.x.x`, `10.x.x.x`, `localhost`). La
politique réseau de `src/main` continue de refuser le clair ailleurs ; un APK
de release destiné aux familles doit donc utiliser HTTPS.

```bash
./gradlew :app:assembleDebug \
  -PgwsSchoolServerUrl=http://192.168.1.50:8080/botiapi/ \
  -PgwsAllowInsecureSchoolServer=true
```

L'adresse peut aussi être changée à l'exécution dans Paramètres → « Serveur de
l'école ». Ce changement valide l'URL, efface la session de l'école, les
caches de données, les médias en cache et l'instantané du registre, puis
renvoie à la connexion ; les réglages de l'application et le compte
communautaire restent conservés. Le détail se trouve dans
[`ARCHITECTURE.md`](ARCHITECTURE.md).

## Commandes

```bash
./gradlew :app:assembleDebug      # APK de debug → app/build/outputs/apk/debug/
./gradlew :app:assembleRelease    # APK minifié (R8) — non signé, à signer à la main
./gradlew :app:testDebugUnitTest  # tests unitaires — zéro échec exigé
```

## Serveur communautaire sur le réseau local

L'application utilise une adresse de serveur communautaire **fixe et
verrouillée** : `http://192.168.1.136:8090` (constante
`URL_COMMUNAUTAIRE_DÉFAUT`). Aucun champ d'URL n'est modifiable dans les
Paramètres ; l'écran affiche l'adresse fixe et propose seulement de tester la
connexion. Une ancienne URL enregistrée par une version précédente est
ignorée. Le serveur fournit la communauté (`/devoirs`, `/evenements`) et la
classification IA côté serveur (`/ia/classer`).

La politique réseau de `src/main` autorise le clair uniquement pour cette
adresse LAN et les hôtes de boucle locale ; tout le reste (API scolaire
configurée, GitHub, serveur MCP) reste en HTTPS par défaut. La variante debug
autorise aussi un serveur HTTP local pour le développement (issue #94).

## Avant toute pull request

1. `assembleDebug` et `testDebugUnitTest` réussissent, sans aucun échec.
2. Le texte français touché a été relu et ses accents vérifiés (règle absolue
   du dépôt — voir `AGENTS.md`).
3. L'arbre ne contient aucun secret ni aucune donnée personnelle ; aucun jeton
   ni paramètre de requête n'est journalisé.
4. Les faits de protocole viennent de `docs/api/BOTI-API.md` et
   `docs/api/ENDPOINT-MAP.md` ; tout ce qui y est marqué UNVERIFIED demande une
   vérification réelle avant d'être branché dans un parcours utilisateur.

Le détail des règles de contribution se trouve dans
[`CONTRIBUTING.md`](../../CONTRIBUTING.md) à la racine.

## Où est quoi

La structure complète du dépôt est tenue à jour dans
[`AGENTS.md`](../../AGENTS.md) (section « Repository structure ») : c'est la
carte la plus à jour par construction.
