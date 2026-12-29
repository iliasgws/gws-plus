# Greenwood School + — vue d'ensemble

Application Android native et non officielle pour les parents des élèves de
l'école Greenwood : suivre en temps réel l'activité scolaire de leurs enfants
et écrire à l'administration depuis une interface attentive au lecteur.

Le produit s'organise autour d'un écran central (le registre) et de six
onglets. Le design complet est décrit dans [`DESIGN.md`](DESIGN.md) et l'état
de la construction dans [`ROADMAP.md`](ROADMAP.md).

## Les six fonctions

| Fonction | Ce qu'elle fait | État |
| --- | --- | --- |
| 📔 **Registre** | Fil chronologique du jour : actualités, devoirs donnés, absences et messages, avec la carte focale « Ce soir » | ✔︎ Disponible |
| 📚 **Devoirs** | Liste classée par échéance (`date_remise`), avec pièces jointes téléchargées puis ouvertes dans le lecteur du système | ✔︎ Disponible |
| 📰 **Actualités** | Corps complets diffusés depuis `admin_nouveautes` (~19 Mo, lecture bornée en mémoire), images et PDF | ✔︎ Disponible |
| 📁 **Documents** | Ressources pédagogiques classées par matière et recherche | ✔︎ Disponible (le compte de référence ne voit que les quiz ; à confirmer avec un compte plus complet) |
| ✉️ **Messagerie** | Fils de conversation, réponse et nouveau message (sujet et catégorie du serveur), pièces jointes (1 Mo maximum sur la voie « nouveau message »), messages vocaux et envoi optimiste avec nouvelle tentative | ✔︎ Disponible — envoi réel validé le 19/09/2026 |
| 📝 **Demandes** | Lecture seule (statut et réponses) ; la création reste désactivée, car les champs d'écriture ne sont pas vérifiés | ⚠︎ Lecture seule |

## Ce qui distingue le projet

- **Aucune donnée personnelle dans le dépôt.** Le protocole a été reconstitué
  par observation (compte de référence), et les réponses brutes restent hors
  du dépôt (voir [`../security/SECURITY-NOTES.md`](../security/SECURITY-NOTES.md)).
- **Vérifier avant d'écrire.** Chaque chemin réseau est marqué comme vérifié ou
  non dans [`ROADMAP.md`](ROADMAP.md). Un champ non vérifié n'est jamais
  branché dans un parcours utilisateur : un envoi manqué ne doit jamais rester
  silencieux.
- **« Le registre » comme direction visuelle** : encre, papier, annotations
  sauge et rouge stylo réservé à l'action requise. Voir [`DESIGN.md`](DESIGN.md).

## Où commencer

- Côté produit : [`DESIGN.md`](DESIGN.md)
- Côté code : [`../development/ARCHITECTURE.md`](../development/ARCHITECTURE.md)
- Côté protocole : [`../api/BOTI-API.md`](../api/BOTI-API.md)
