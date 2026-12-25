# Classification IA de l'espace élève (100 % serveur)

> L'app n'embarque ni clé, ni prompt, ni seuil, ni heuristique, ni appel LLM
> pour classer les devoirs et les événements : tout vit sur le serveur
> communautaire, à l'adresse fixe `http://192.168.1.136:8090`.

## Pourquoi Jev

[Jev](https://docs.typesafe.ai) est un modèle de décision **System One**, pas un LLM :
on lui donne un état et des questions typées ; il renvoie les réponses et
probabilités en quelques centaines de millisecondes. OpenCode Go l'expose sur
`https://opencode.ai/inference/go/systemone/v1/systemone` (modèle `jev-1.14`).

## Architecture

```
Écran élève (VM) ──> StudentRepository ──> ClassifieurIA (client mince)
                                                 │ POST {serveur}/ia/classer (lots bornés)
                                                 ▼
                              Serveur communautaire (gws-community-server)
                              ├─ 1. Jev / System One (clé OPENCODE_API_KEY du serveur)
                              ├─ 2. Heuristique serveur si confiance < 0,75 ou Jev absent
                              ├─ 3. Extraction des dates côté serveur
                              └─ 4. Cache mémoire borné des décisions
```

- **Aucune logique de classement dans l'APK** : plus de clé Jev, plus de
  relais `POST /ia/decisions` appelé par l'app, plus de LLM BYOK pour la
  classification, plus d'heuristique locale.
- **Ordre serveur** : Jev/System One d'abord ; si la réponse est valide et sa
  confiance atteint **0,75**, elle est retenue (`origine: "Jev"`). Sinon, ou
  si Jev est indisponible (clé absente, erreur réseau, upstream en panne), le
  serveur applique son heuristique déterministe (`origine: "Heuristique"`).
- **Dates** : extraites côté serveur (ISO, `jj/mm/aaaa`, « 15 janvier 2027 »)
  et renvoyées dans la décision de l'événement ; elles ne partent jamais vers
  Jev.
- **Lots** : l'app regroupe jusqu'à 40 éléments par requête et envoie les lots
  en parallèle ; le serveur parallélise aussi ses appels Jev (six au plus en
  même temps) et met les décisions en cache. Un rafraîchissement ne déclenche
  plus des centaines d'appels séquentiels.
- **Cache local par contenu** : l'app garde aussi les décisions par empreinte
  SHA-256 du contenu (titre, description, matière ou date), estampillées par
  session (`userId/eleveId/index`) et exportées dans le cache disque chiffré
  (`classements-ia`). Seuls les contenus absents partent au serveur ; un
  résultat `Indisponible` n'est pas mémorisé.
- **Serveur indisponible** : l'app ne classe rien localement. Les devoirs
  gardent le type neutre `Devoir` avec l'origine `Indisponible`, les
  actualités non classées ne deviennent ni événement ni annonce d'examen.

## Contrat `POST {serveur}/ia/classer`

Route publique, corps JSON limité à **256 Ko** et **300 éléments** au total.
Les textes sont tronqués côté app et côté serveur.

Requête :

```json
{
  "devoirs": [
    {"id": "o:42", "titre": "DS n°3", "description": "Devoir surveillé", "matiere": "Mathématiques"}
  ],
  "evenements": [
    {"id": "a:17", "titre": "Réunion parents", "description": "Le 15 janvier 2027", "date": null}
  ]
}
```

Réponse :

```json
{
  "devoirs": [
    {"id": "o:42", "type": "Examen", "confiance": 0.91, "origine": "Jev"}
  ],
  "evenements": [
    {"id": "a:17", "categorie": "Réunion", "confiance": 0.9, "date": "2027-01-15", "origine": "Jev"}
  ]
}
```

- `devoirs[].type` : `Devoir` ou `Examen`.
- `evenements[].categorie` : `Réunion`, `Sortie`, `Vacances`, `Examens`,
  `Sport`, `Culture`, `Administration` ou `Autre`.
- `origine` : `Jev`, `Llm` (réservé à une évolution serveur) ou `Heuristique`.
- `evenements[].date` : date ISO `AAAA-MM-JJ` ou `null` si illisible.
- Un corps invalide ou un `id`/`titre` vide répond `400` ; un corps trop lourd
  répond `413`. Le serveur répond `200` même sans clé Jev (heuristique seule).

## Configuration serveur

1. Utiliser la clé OpenCode Go du workspace (`OPENCODE_API_KEY`) ou une clé
   API Jev historique (`JEV_API_KEY`).
2. Sur le serveur communautaire (CT 195, `192.168.1.136:8090`) :
   ajouter `OPENCODE_API_KEY=…` dans `/etc/gws/gws.env`, puis
   `systemctl restart gws-community-server`.
3. Vérifier :

```bash
curl -X POST http://192.168.1.136:8090/ia/classer \
  -H 'Content-Type: application/json' \
  -d '{"devoirs":[{"id":"d1","titre":"DS de maths","description":"","matiere":"Mathématiques"}]}'
```

doit renvoyer la décision avec `origine: "Jev"` quand la clé est configurée,
ou `origine: "Heuristique"` sinon.

## Adresse du serveur verrouillée

L'app utilise toujours `URL_COMMUNAUTAIRE_DÉFAUT`
(`http://192.168.1.136:8090`) pour la communauté et la classification. Aucun
champ d'URL éditable n'existe plus dans Paramètres ; une ancienne valeur
enregistrée dans les préférences est ignorée. Le serveur MCP hébergé reste
configuré séparément par `GWS_MCP_PUBLIC_URL` quand cette option est activée.

## Sources et stockage

- École (Boti) : `devoirs`, `note_matieres`, `examens_v2`, `nouveautes`.
- Communauté : `GET /devoirs`, `GET /evenements`, `POST /evenements`
  (`titre`, `description`?, `categorie`?, `date` — champs réels vérifiés dans
  le README du serveur et par un refus 401 sans jeton).
- Annonces d'examens (issue #181) : un devoir classé `Examen`, une actualité
  classée `CatégorieÉvénement.Examens` ou un événement communautaire de
  catégorie `Examens` alimentent la table `examens`. La publication d'une
  annonce d'examen utilise `POST /evenements` : `titre` = « Examen de … »,
  `description` = « Leçons concernées : … », `categorie` = « Examens »,
  `date` = AAAA-MM-JJ ; aucune clé serveur n'est inventée et les leçons sont
  relues depuis `description`.
- Tout est fusionné puis stocké dans la base SQLite locale de l'élève
  (`etudiant.db` : tables `devoirs`, `examens`, `notes`, `evenements`,
  `actualites`, référentiel `matieres`). Les six onglets élève alimentés par
  la base (Aperçu, Devoirs, Examens, Notes, Actualités, Événements) lisent
  uniquement cette base ; l'onglet Documents reprend la vue parent.
  (`etudiant.db` v2 : tables `devoirs`, `examens`, `notes`, `evenements`,
  `actualites`, référentiel `matieres`, colonne `lecons` sur `devoirs` et
  `examens`). Les six onglets élève lisent uniquement cette base.
