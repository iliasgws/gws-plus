# Greenwood School +

> Une application Android native et moderne pour Greenwood School.

Greenwood School + reconstruit l'expérience de l'application Greenwood School
sous forme d'application native **Kotlin + Jetpack Compose** : actualité du
jour, devoirs, documents, demandes administratives et messagerie avec
l'administration, dans une interface rapide et sobre inspirée du carnet de
correspondance (« Le registre »).

## Fonctionnalités

- 📔 **L'actualité du jour** — le fil du jour : dernière actualité, devoirs
  donnés, absences et messages.
- 📰 **Actualités** — onglet dédié au flux complet des annonces de l'école :
  pagination, actualisation, contenu enrichi, galerie d'images, pièces
  jointes, quiz et commentaires.
- 🗓️ **Emploi du temps** — vue hebdomadaire navigable (←/→), résumé par
  journée et créneaux du jour sélectionné (horaire, matière, salle,
  enseignant).
- 📚 **Devoirs** — liste classée par échéance, avec pièces jointes
  consultables dans l'application.
- 📁 **Documents** — ressources classées par matière, recherche, filtre par
  nature et quiz jouables (décompte, bonne réponse affichée, score).
- 📝 **Demandes** — suivi des demandes administratives et de leurs réponses.
- ✉️ **Messagerie** — fils de conversation avec l'administration : réponse,
  nouveau message (sujet et catégorie), pièces jointes et messages vocaux.

## État

🚧 **Développement actif** — l'application est utilisable au quotidien, mais
elle n'est pas encore prête pour une diffusion à grande échelle. L'envoi des
messages a été validé en conditions réelles ; les demandes administratives
restent en lecture seule.

Voir la [feuille de route](docs/product/ROADMAP.md).

## Technologies

Kotlin · Jetpack Compose · Material 3 · Retrofit/OkHttp · DataStore

## Démarrage

```bash
git clone https://github.com/iliasgws/gws-plus.git
cd gws-plus
./gradlew :app:assembleDebug
```

L'APK est généré dans `app/build/outputs/apk/debug/`. Le guide complet
(JDK, SDK, `local.properties`) se trouve dans
[docs/development/SETUP.md](docs/development/SETUP.md).

Par défaut, l'application utilise l'API Boti Education. Pour un serveur
scolaire auto-hébergé, utilisez la propriété `gwsSchoolServerUrl` ou le
réglage Paramètres → « Serveur de l'école » (voir `SETUP.md`).

### Démonstration « élève » (hors ligne, verre liquide)

Une seconde application, `GWS+ Élève`, sert de démonstration sans serveur :
cinq écrans pour l'élève (Devoirs, Examens, Notes, Calendrier, Cours), des
copies corrigées, des pièces jointes fictives, le Liquid Glass et un menu qui
réagit au doigt.

```bash
./gradlew :app:assembleEleve
```

L'APK est généré dans `app/build/outputs/apk/eleve/`. L'application
s'installe à côté de l'application réelle sous le nom « GWS+ Élève » et
n'existe qu'en version de test.

## Documentation

| | |
| --- | --- |
| 🧭 [Index de la documentation](docs/README.md) | Point d'entrée de toute la documentation |
| 🎨 [Produit et design](docs/product/OVERVIEW.md) | Fonctionnalités, direction visuelle et feuille de route |
| 🏗️ [Architecture](docs/development/ARCHITECTURE.md) | Couches, session et navigation |
| 🔌 [Recherche sur l'API Boti](docs/api/BOTI-API.md) | Protocole, carte des endpoints et inventaire |
| 🔐 [Sécurité](docs/security/SECURITY-NOTES.md) | Observations de sécurité |

## Historique des versions

Voir [CHANGELOG.md](CHANGELOG.md) ou les
[notes de version GitHub](https://github.com/iliasgws/gws-plus/releases).

## Avertissement

Client **non officiel** et indépendant. Ce projet n'est affilié ni à Greenwood
School ni à Boti Education. Le protocole réseau a été reconstitué par
observation ; aucune donnée personnelle n'est conservée dans ce dépôt.
