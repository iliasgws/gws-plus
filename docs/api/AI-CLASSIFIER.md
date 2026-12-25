# Classification IA de l'espace élève (Jev + replis)

> Ce que l'app envoie et reçoit pour classer devoirs/examens et événements.
> La clé OpenCode Go (Jev) ne quitte jamais le serveur communautaire.

## Pourquoi Jev

[Jev](https://docs.typesafe.ai) est un modèle de décision **System One**, pas un LLM :
on lui donne un état et des questions typées ; il renvoie les réponses et
probabilités en quelques centaines de millisecondes. OpenCode Go l'expose sur
`https://opencode.ai/inference/go/systemone/v1/systemone` (modèle `jev-1.14`).

## Architecture

```
Écran élève (VM) ──> StudentRepository ──> AiClassifier (ClassifieurIA)
                                              ├─ 1. Jev  (via proxy serveur communautaire)
                                              ├─ 2. LLM  (OpenAI-compatible, réglages IA de l'app)
                                              └─ 3. Heuristique locale (aucune clé, aucun réseau)
```

- **Jev** est le classifieur primaire pour : `devoirs` → Devoir vs Examen, et
  `événements` → catégorie (8 libellés : Réunion, Sortie, Vacances, Examens,
  Sport, Culture, Administration, Autre).
- **LLM de repli** (BYOK, réglages « Assistant IA » existants) : utilisé
  uniquement quand la confiance Jev est **< 0,75**, ou pour extraire une date
  que l'extraction locale n'a pas su lire. Jamais appelé si Jev est simplement
  indisponible (pas de clé / hors ligne) : on passe directement à l'heuristique.
- **Heuristique locale** : mots-clés (examen/contrôle/DS/interro… → Examen ;
  réunion/sortie/vacances/examen/sport/culture/administration → catégorie) et
  dates ISO, `jj/mm/aaaa`, « 15 janvier 2027 ». C'est aussi le mode par défaut
  tant qu'aucune clé Jev n'est configurée.
- **Dates** : jamais envoyées à Jev. Extraction locale d'abord, LLM si
  configuré et date illisible.

## Cache, parallélisme et annulation (issue #232)

- **Cache de décisions** : `CacheDécisionsIA` mémorise chaque décision
  (`DécisionDevoir` / `DécisionÉvénement`) sous une clé de type + empreinte
  SHA-256 du contenu (titre, description, matière ou date). Deux éléments de
  contenu identique ne sont classés qu'une fois, et un rafraîchissement
  inchangé ne rappelle pas le classifieur.
- **Isolation de session** : les entrées sont estampillées par la session
  école (`userId/eleveId/index d'enfant`), vidées à la connexion et à la
  déconnexion (`CachesSession.vider()`), et une bascule de compte ou d'enfant
  rend l'ancienne session introuvable. L'export disque utilise le cache
  chiffré existant (`classements-ia`, `noBackupFilesDir`, jamais écrit quand
  « Rester connecté » est décoché) et ne contient aucun texte scolaire brut.
- **Parallélisme borné** : les classifications d'un rafraîchissement tournent
  en parallèle avec au plus 4 appels simultanés (`Semaphore`), au lieu d'une
  boucle séquentielle ; les sources de l'espace élève sont aussi chargées en
  parallèle. Les appels HTTP OkHttp sont annulables et une annulation traverse
  le classifieur sans être convertie en heuristique ni mise en cache.
- **Disjoncteur Jev** : après deux échecs consécutifs du proxy, Jev est mis en
  pause 60 secondes et l'heuristique locale prend le relais ; un proxy
  injoignable ne provoque donc pas un timeout par élément. Un succès remet le
  compteur à zéro.

## Proxy Jev (clé côté serveur)

L'app n'embarque **aucune** clé OpenCode. Elle appelle le proxy du serveur
communautaire :

```
POST {serveur_communautaire}/ia/decisions
Content-Type: application/json

{"state":"Titre : …\nMatière : …","question":"…","choices":["Devoir","Examen"]}
```

Le serveur traduit cette demande en question System One de type `choice`,
ajoute `Authorization: Bearer $OPENCODE_API_KEY` et appelle
`https://opencode.ai/inference/go/systemone/v1/systemone` (modèle `jev-1.14`,
surchargeable par `OPENCODE_JEV_MODEL`). Il renvoie à l'app le format simplifié
`{"label":…,"confidence":…,"probabilities":{…}}`. Sans `OPENCODE_API_KEY` dans
`/etc/gws/gws.env`, le proxy répond `503` et l'app retombe sur l'heuristique
locale. L'ancien relais `iajev.com` avec `JEV_API_KEY` reste accepté en repli.

Réponse attendue (transmise telle quelle) :

```json
{
  "label": "Examen",
  "confidence": 0.93,
  "probabilities": {"Devoir": 0.07, "Examen": 0.93}
}
```

Le parseur de l'app accepte aussi `choice`, `chosen`, `decision`, `selected`
pour le libellé, et un tableau `probabilities`/`probabilités`
(`[{"label":"…","probability":0.93}]`). Sans `confidence`, la probabilité du
libellé choisi sert de confiance.

## Ce qu'il faut configurer pour activer Jev

1. Utiliser la clé OpenCode Go du workspace (`OPENCODE_API_KEY`) ou une clé
   API Jev historique (`JEV_API_KEY`).
2. Sur le serveur communautaire (CT 195, `192.168.1.136:8090`) :
   ajouter `OPENCODE_API_KEY=…` dans `/etc/gws/gws.env`, puis
   `systemctl restart gws-community-server`.
3. Vérifier : `curl -X POST http://192.168.1.136:8090/ia/decisions -H 'Content-Type: application/json' -d '{"state":"DS de maths","question":"Devoir ou examen ?","choices":["Devoir","Examen"]}'`
   doit renvoyer `{"label":…,"confidence":…,"probabilities":{…}}`.

Tant que la clé manque, tout fonctionne : la classification passe par
l'heuristique locale (origine `Heuristique` visible sur les cartes).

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
