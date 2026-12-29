# Contribuer à Greenwood School +

Merci de votre intérêt. Le projet est jeune et les règles sont simples.

## Avant de proposer

1. **Ouvrez d'abord une issue** pour toute nouvelle fonctionnalité. Le
   protocole réseau impose de vérifier avant d'écrire : un envoi manqué ne doit
   jamais rester silencieux pour un parent.
2. Les faits de protocole proviennent de
   [`docs/api/BOTI-API.md`](docs/api/BOTI-API.md) et
   [`docs/api/ENDPOINT-MAP.md`](docs/api/ENDPOINT-MAP.md). Tout ce qui y est
   marqué UNVERIFIED doit être vérifié sur le serveur réel avant d'être
   branché dans un parcours utilisateur.

## Règles essentielles

- **Le français conserve ses accents** — é, è, ê, à, ç, œ… partout : chaînes
  de l'interface, documentation, messages de commit. « École », jamais
  « Ecole ».
- **Aucun secret ni donnée personnelle** dans le dépôt : pas de jetons, pas
  de captures contenant votre nom ou celui de votre enfant, pas de journaux
  de paramètres de requête (voir
  [`docs/security/SECURITY-NOTES.md`](docs/security/SECURITY-NOTES.md)).
- **Des commits courts et à l'impératif**, avec une seule langue par commit.
- **Une branche par changement, une pull request par branche** — ne validez
  jamais directement sur `main`.

## Vérifier votre travail

```bash
./gradlew :app:assembleDebug       # doit réussir
./gradlew :app:testDebugUnitTest   # doit passer, sans aucun échec
```

Ajoutez des tests unitaires pour toute logique testable sans Android
(normalisateurs, analyse de données, fenêtres de dates). Des exemples
existent dans `app/src/test/`.

## En résumé

- `README.md` — la porte d'entrée ; n'en faites pas un dépôt de documentation.
- `docs/` — tout le reste, indexé dans [`docs/README.md`](docs/README.md).
- [`docs/product/ROADMAP.md`](docs/product/ROADMAP.md) — les travaux en
  cours ; mettez-la à jour dans la même pull request que votre changement.
