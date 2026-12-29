# Documentation — gws-plus

Toute la documentation du projet, organisée par thème. Le
[README.md](../README.md) à la racine reste la porte d'entrée ; tout le reste
vit ici.

## Produit — le produit et son design

| Document | Contenu |
| --- | --- |
| [`product/OVERVIEW.md`](product/OVERVIEW.md) | Ce que fait l'application, pour qui, et ce qui est vérifié ou non |
| [`product/FONCTIONNALITES.md`](product/FONCTIONNALITES.md) | Inventaire complet des fonctionnalités livrées, avec renvois aux pull requests |
| [`product/DESIGN.md`](product/DESIGN.md) | Direction visuelle « Le registre », contrat de navigation et périmètre |
| [`product/ROADMAP.md`](product/ROADMAP.md) | Liste vivante des travaux : jalon en cours et feuille de route |

## Développement — comment le projet est construit

| Document | Contenu |
| --- | --- |
| [`../web/README.md`](../web/README.md) | Prototype Compose/Wasm, composants Liquid Glass et compétence d’agent réutilisable |
| [`development/SETUP.md`](development/SETUP.md) | Outils requis, construction, tests et structure du dépôt |
| [`development/ARCHITECTURE.md`](development/ARCHITECTURE.md) | Couches (interface → ViewModel → dépôt → BotiClient), session et médias signés |
| [`development/NAVIGATION.md`](development/NAVIGATION.md) | Contrat de navigation : onglets, piles et retour prédictif |
| [`development/REGISTRE-BANNER.md`](development/REGISTRE-BANNER.md) | Fonctionnement de la bannière : défilement, seuil d'épinglage, fondu et barre d'état |
| [`development/LIQUID-GLASS.md`](development/LIQUID-GLASS.md) | Liquid Glass : couches de rendu, contrôles partagés, compatibilité et vérification |
| [`development/WORDCRAFT.md`](development/WORDCRAFT.md) | Lecteur WordCraft en bêta : formats, confidentialité, limites et vérification |
| [`development/PERFORMANCE.md`](development/PERFORMANCE.md) | Démarrage et actualisation : orchestration, mesure sur JVM et procédure sur appareil (issue #232) |
| [`development/SCHOOL-SERVER.md`](development/SCHOOL-SERVER.md) | Serveur scolaire auto-hébergé : installation, façade Boti, sécurité, sauvegardes et limites (issue #259) |
| [`../web-ecole/README.md`](../web-ecole/README.md) | Espace web enseignant et administration : écrans, rôles, API et mode de démonstration (issue #259) |

## Recherche sur l'API Boti — le protocole reconstitué

| Document | Contenu |
| --- | --- |
| [`api/BOTI-API.md`](api/BOTI-API.md) | Le protocole : enveloppe, session et pièges connus |
| [`api/ENDPOINT-MAP.md`](api/ENDPOINT-MAP.md) | Formes observées, endpoint par endpoint |
| [`api/ENDPOINTS.md`](api/ENDPOINTS.md) | Inventaire complet des 100 endpoints de l'APK |
| [`api/SELF-HOSTED-API.md`](api/SELF-HOSTED-API.md) | Contrat de l'API REST `/api/` pour l'espace web enseignant (issue #259) |

## Sécurité

| Document | Contenu |
| --- | --- |
| [`security/SECURITY-NOTES.md`](security/SECURITY-NOTES.md) | Observations de sécurité et règles (aucun secret, aucune donnée personnelle) |

---

Pour les agents et les contributeurs : [`../AGENTS.md`](../AGENTS.md) — les
règles de travail dans ce dépôt.
