# Greenwood School +

> Un client Android natif moderne pour Greenwood School.

<!-- TODO: capture d'écran d'accueil ici (docs/images/) — sans données personnelles -->

Greenwood School + reconstruit l'expérience de l'app Greenwood School en
application native **Kotlin + Jetpack Compose** : l'actualité du jour, les
devoirs, les documents, les demandes administratives et la messagerie avec
l'administration — dans une interface « Le registre » rapide et sobre.

## Fonctionnalités

- 📔 **L'actualité du jour** — le fil du jour : dernière actualité, devoirs donnés, absences, messages
- 📰 **Actualités** — onglet dédié, flux complet d'annonces de l'école (pagination 1-based, rafraîchissement, corps riche, galerie d'images, pièces jointes, quiz et commentaires)
- 🗓️ **Emploi du temps** — onglet dédié, vue semaine navigable (←/→), résumé par jour et créneaux du jour choisi (horaire, matière, salle, enseignant)
- 📚 **Devoirs** — par échéance, pièces jointes ouvrables nativement
- 📁 **Documents** — ressources par matière, recherche, filtre par nature ;
  quiz jouables (décompte, bonne réponse affichée, score)
- 📝 **Demandes** — suivi des demandes administratives et de leurs réponses
- ✉️ **Messagerie** — fils de conversation avec l'administration, réponse,
  nouveau message (sujet + catégorie), pièces jointes, messages vocaux

## Captures d'écran

<!-- TODO: ajouter 2–3 captures (docs/images/, sans données personnelles) :
     [ Registre ] [ Devoirs ] [ Messages ] -->

## État

🚧 **Développement actif** — utilisable au quotidien, mais pas encore abouti
pour une diffusion large. Les envois de messages ont été validés en
conditions réelles ; les demandes administratives restent en lecture seule.

Voir la [feuille de route](docs/product/ROADMAP.md).

## Stack technique

Kotlin · Jetpack Compose · Material 3 · Retrofit/OkHttp · DataStore

## Démarrage

```bash
git clone https://github.com/iliasgws/gws-plus.git
cd gws-plus
./gradlew :app:assembleDebug
```

L'APK sort dans `app/build/outputs/apk/debug/`. Guide complet
(JDK, SDK, `local.properties`) → [docs/development/SETUP.md](docs/development/SETUP.md).
Par défaut, l'application utilise l'API Boti Education ; pour un serveur
scolaire auto-hébergé, utilisez la propriété `gwsSchoolServerUrl` ou le
réglage Paramètres → « Serveur de l'école » (voir `SETUP.md`).

### Démonstration « élève » (hors ligne)

Une seconde application, `GWS+ Élève`, sert de démonstration sans serveur :
cinq écrans pour l'élève (Devoirs, Examens, Notes, Calendrier, Cours), des
données fictives et aucune permission réseau.
### Démonstration « élève » (hors ligne, verre liquide)

Une seconde application, `GWS+ Élève`, sert de démonstration sans serveur :
cinq écrans pour l'élève (Devoirs, Examens, Notes, Calendrier, Cours), des
copies corrigées, des pièces jointes fictives, le Liquid Glass et un menu qui
réagit au doigt.

```bash
./gradlew :app:assembleEleve
```

L'APK sort dans `app/build/outputs/apk/eleve/`. Elle s'installe à côté de
l'application réelle, sous le nom « GWS+ Élève », et n'existe qu'en version
de test.

## Documentation

| | |
| --- | --- |
| 🧭 [Index de la documentation](docs/README.md) | point d'entrée de toute la doc |
| 🎨 [Product & design](docs/product/OVERVIEW.md) | ce que l'app fait, direction visuelle, feuille de route |
| 🏗️ [Architecture](docs/development/ARCHITECTURE.md) | couches, session, navigation |
| 🔌 [Recherche API Boti](docs/api/BOTI-API.md) | protocole, carte des endpoints, inventaire |
| 🔐 [Sécurité](docs/security/SECURITY-NOTES.md) | observations de sécurité |

## Historique des versions

Voir [CHANGELOG.md](CHANGELOG.md) — ou les [releases GitHub](https://github.com/iliasgws/gws-plus/releases).

## Avertissement

Client **non officiel**, indépendant. Pas affilié à Greenwood School ni à
Boti Education. Le protocole réseau a été reconstitué par observation ;
aucune donnée personnelle n'est conservée dans ce dépôt.
