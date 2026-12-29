# Documentation — gws-plus

Tout ce qui fait tourner le projet, rangé par intention. Le `README.md` de
la racine reste la porte d'entrée ; tout le reste vit ici.

## Product — le produit et son design

| Doc | Contenu |
| --- | --- |
| [`product/OVERVIEW.md`](product/OVERVIEW.md) | Ce que l'app fait, pour qui, ce qui est vérifié ou non |
| [`product/FONCTIONNALITES.md`](product/FONCTIONNALITES.md) | Inventaire complet des fonctionnalités livrées, avec renvois aux PR |
| [`product/DESIGN.md`](product/DESIGN.md) | Direction visuelle « Le registre », contrat de navigation, périmètre |
| [`product/ROADMAP.md`](product/ROADMAP.md) | Checklist vivante : milestone en cours + feuille de route |

## Development — comment c'est construit

| Doc | Contenu |
| --- | --- |
| [`../web/README.md`](../web/README.md) | Prototype Compose/Wasm, composants Liquid Glass et compétence d’agent réutilisable |
| [`../web-ecole/README.md`](../web-ecole/README.md) | Espace web enseignant et administration (issue #259) : écrans, mode démonstration, contrat d’API et tests |
| [`development/SETUP.md`](development/SETUP.md) | Toolchain, build, tests, structure du dépôt |
| [`development/ARCHITECTURE.md`](development/ARCHITECTURE.md) | Couches (UI → ViewModel → Repository → BotiClient), session, médias signés |
| [`development/NAVIGATION.md`](development/NAVIGATION.md) | Le contrat de navigation : onglets, piles, retour prédictif |
| [`development/REGISTRE-BANNER.md`](development/REGISTRE-BANNER.md) | Fonctionnement de la bannière : défilement, seuil d'épinglage, fondu et barre d'état |
| [`development/LIQUID-GLASS.md`](development/LIQUID-GLASS.md) | Liquid Glass : couches de rendu, contrôles partagés, compatibilité et vérification |
| [`development/WORDCRAFT.md`](development/WORDCRAFT.md) | Lecteur WordCraft en bêta : formats, confidentialité, limites et vérification |
| [`development/PERFORMANCE.md`](development/PERFORMANCE.md) | Démarrage et rafraîchissement : orchestration, mesure JVM et procédure sur appareil (issue #232) |
| [`development/SCHOOL-SERVER.md`](development/SCHOOL-SERVER.md) | Serveur scolaire auto-hébergé : démarrage Docker Compose, façade Boti, sécurité, médias signés, sauvegardes et limites (issue #259) |

## Boti API research — le protocole reconstitué

| Doc | Contenu |
| --- | --- |
| [`api/BOTI-API.md`](api/BOTI-API.md) | Le protocole : enveloppe, session, pièges connus |
| [`api/ENDPOINT-MAP.md`](api/ENDPOINT-MAP.md) | Formes observées, endpoint par endpoint |
| [`api/ENDPOINTS.md`](api/ENDPOINTS.md) | Inventaire complet des 100 endpoints de l'APK |
| [`api/SELF-HOSTED-API.md`](api/SELF-HOSTED-API.md) | Contrat de l'API REST `/api/` du serveur auto-hébergé pour l'espace web enseignant/administration (issue #259) |

## Security

| Doc | Contenu |
| --- | --- |
| [`security/SECURITY-NOTES.md`](security/SECURITY-NOTES.md) | Observations de sécurité, règles (pas de secrets, pas de données personnelles) |

---

Pour les agents (humains aussi) : [`../AGENTS.md`](../AGENTS.md) — les règles
de travail dans ce dépôt.
