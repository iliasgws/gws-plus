import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  ClientApi,
  normaliserAbsence,
  normaliserActualite,
  normaliserBoutique,
  normaliserDemande,
  normaliserQuiz,
} from './client';

function reponseJson(corps: unknown, statut = 200): Response {
  return new Response(JSON.stringify(corps), {
    status: statut,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('ClientApi — authentification et session', () => {
  it('envoie POST /api/auth/login avec le corps JSON attendu et normalise la réponse', async () => {
    let jeton: string | null = null;
    const fetchMock = vi.fn(async () =>
      reponseJson({
        token: 'jeton-123',
        user: { id: 7, prenom: 'Camille', nom: 'Moreau', email: 'camille@ecole.example', role: 'enseignant' },
      }),
    );
    const api = new ClientApi({ fetchImpl: fetchMock, obtenirJeton: () => jeton });
    const resultat = await api.connexion(' camille@ecole.example ', 'secret');
    jeton = resultat.jeton ?? null;

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/auth/login');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({ email: 'camille@ecole.example', password: 'secret' });
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
    expect(init.credentials).toBe('include');
    expect(resultat).toEqual({
      utilisateur: {
        id: '7',
        prenom: 'Camille',
        nom: 'Moreau',
        email: 'camille@ecole.example',
        role: 'enseignant',
      },
      jeton: 'jeton-123',
    });
  });

  it('ajoute le jeton Bearer aux requêtes suivantes et lit /auth/me', async () => {
    const fetchMock = vi.fn(async () =>
      reponseJson({ utilisateur: { id: 'u1', prenom: 'Nadia', nom: 'Benali', email: 'n@ecole.example', role: 'admin' } }),
    );
    const api = new ClientApi({ fetchImpl: fetchMock, obtenirJeton: () => 'jeton-abc' });
    const utilisateur = await api.moi();
    expect(utilisateur.role).toBe('administration');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/auth/me');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer jeton-abc');
  });

  it('remonte le message serveur en erreur de connexion sans déclencher l’expiration de session', async () => {
    const onSessionExpiree = vi.fn();
    const fetchMock = vi.fn(async () => reponseJson({ erreur: 'Mot de passe incorrect.' }, 401));
    const api = new ClientApi({ fetchImpl: fetchMock, onSessionExpiree });
    await expect(api.connexion('a@b.example', 'mauvais')).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Mot de passe incorrect.',
      statut: 401,
    });
    expect(onSessionExpiree).not.toHaveBeenCalled();
  });

  it('déclenche onSessionExpiree sur un 401 hors connexion', async () => {
    const onSessionExpiree = vi.fn();
    const fetchMock = vi.fn(async () => reponseJson({ message: 'Session expirée.' }, 401));
    const api = new ClientApi({ fetchImpl: fetchMock, onSessionExpiree });
    await expect(api.lister('classes')).rejects.toBeInstanceOf(ApiError);
    expect(onSessionExpiree).toHaveBeenCalledTimes(1);
  });

  it('traduit une erreur réseau et une erreur serveur sans corps en français', async () => {
    const apiReseau = new ClientApi({
      fetchImpl: vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      }),
    });
    await expect(apiReseau.lister('classes')).rejects.toThrow(
      'Connexion impossible. Vérifiez votre réseau ou l’adresse du serveur.',
    );

    const apiServeur = new ClientApi({
      fetchImpl: vi.fn(async () => new Response('<html>Erreur</html>', { status: 500 })),
    });
    await expect(apiServeur.lister('classes')).rejects.toThrow(
      'Le serveur a rencontré une erreur. Réessayez plus tard.',
    );
  });
});

describe('ClientApi — normalisation et CRUD des ressources', () => {
  it('normalise une liste enveloppée et une liste nue', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        reponseJson({
          data: [{ id: 'c1', nom: '6e A', niveau: '6e', annee_scolaire: '2026-2027', salle: 'S12' }],
        }),
      )
      .mockResolvedValueOnce(
        reponseJson([
          {
            id: 'el1',
            prenom: 'Lina',
            nom: 'Berrada',
            classe_id: 'c1',
            comptes: { parent: 'parent@ecole.example', eleve: 'lina@ecole.example' },
          },
        ]),
      )
      .mockResolvedValueOnce(
        reponseJson({
          creneaux: [
            {
              id: 'cr1',
              jour: 'mardi',
              heure_debut: '08:00',
              heure_fin: '09:00',
              classe_id: 'c1',
              matiere_id: 'm1',
              enseignant_id: 'e1',
              salle: 'S1',
            },
          ],
        }),
      );
    const api = new ClientApi({ fetchImpl: fetchMock });
    const classes = await api.lister('classes');
    expect(classes[0]).toMatchObject({
      id: 'c1',
      nom: '6e A',
      anneeScolaire: '2026-2027',
    });
    const eleves = await api.lister('eleves');
    expect(eleves[0]).toMatchObject({
      parentEmail: 'parent@ecole.example',
      eleveEmail: 'lina@ecole.example',
    });
    const creneaux = await api.lister('emploi-du-temps');
    expect(creneaux[0]).toMatchObject({ jour: 2, debut: '08:00', fin: '09:00', salle: 'S1' });
  });

  it('utilise les bons chemins et verbes pour créer, obtenir, modifier et supprimer', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        reponseJson({
          devoir: {
            id: 'dev-9',
            titre: 'Nouveau devoir',
            classe_id: 'c1',
            matiere_id: 'm1',
            date_remise: '2026-12-31',
            publie: true,
          },
        }),
      )
      .mockResolvedValueOnce(reponseJson({ id: 'dev-9', titre: 'Nouveau devoir' }))
      .mockResolvedValueOnce(reponseJson({ id: 'dev-9', titre: 'Devoir modifié', statut: 'publie' }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const api = new ClientApi({ fetchImpl: fetchMock });

    const cree = await api.creer('devoirs', { titre: 'Nouveau devoir', classeId: 'c1' });
    expect(cree).toMatchObject({ id: 'dev-9', titre: 'Nouveau devoir', statut: 'publie' });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/devoirs');
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('POST');

    await api.obtenir('devoirs', 'dev-9');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/devoirs/dev-9');

    const modifie = await api.modifier('devoirs', 'dev-9', { titre: 'Devoir modifié' });
    expect(modifie).toMatchObject({ titre: 'Devoir modifié' });
    expect((fetchMock.mock.calls[2][1] as RequestInit).method).toBe('PUT');
    expect(JSON.parse(String((fetchMock.mock.calls[2][1] as RequestInit).body))).toEqual({
      titre: 'Devoir modifié',
    });

    await api.supprimer('devoirs', 'dev-9');
    expect(fetchMock.mock.calls[3][0]).toBe('/api/devoirs/dev-9');
    expect((fetchMock.mock.calls[3][1] as RequestInit).method).toBe('DELETE');
  });

  it('bascule en multipart dès qu’un fichier est joint', async () => {
    const fetchMock = vi.fn(async () =>
      reponseJson({ id: 'dev-1', titre: 'Avec pièce', classe_id: 'c1', matiere_id: 'm1', date_remise: '2026-12-31' }),
    );
    const api = new ClientApi({ fetchImpl: fetchMock });
    const fichier = new File(['contenu pdf'], 'consigne.pdf', { type: 'application/pdf' });
    await api.creer('devoirs', {
      titre: 'Avec pièce',
      piecesJointes: [{ nom: 'consigne.pdf', taille: 11, type: 'application/pdf', fichier }],
    });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.body).toBeInstanceOf(FormData);
    expect(new Headers(init.headers).get('Content-Type')).toBeNull();
    const formulaire = init.body as FormData;
    const donnees = JSON.parse(String(formulaire.get('donnees'))) as {
      titre: string;
      piecesJointes: Array<Record<string, unknown>>;
    };
    expect(donnees.titre).toBe('Avec pièce');
    expect(donnees.piecesJointes[0].fichier).toBeUndefined();
    expect(donnees.piecesJointes[0].nom).toBe('consigne.pdf');
    const fichiers = formulaire.getAll('fichiers');
    expect(fichiers).toHaveLength(1);
    expect((fichiers[0] as File).name).toBe('consigne.pdf');
  });

  it('charge la boutique et met à jour une commande', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        reponseJson({
          produits: [{ id: 'p1', nom: 'Blouse', rubrique: 'Tenue', prix: 120, stock: 4 }],
          commandes: [
            {
              id: 'cmd-1',
              demandeur_nom: 'Sofia Berrada',
              date: '2026-12-28',
              articles: 'Blouse, Carnet',
              total: 145,
              statut: 'en attente',
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        reponseJson({ id: 'cmd-1', demandeurNom: 'Sofia Berrada', statut: 'prête', articles: [], total: 145 }),
      );
    const api = new ClientApi({ fetchImpl: fetchMock });
    const boutique = await api.chargerBoutique();
    expect(boutique.produits).toHaveLength(1);
    expect(boutique.commandes[0].articles.map((article) => article.nom)).toEqual(['Blouse', 'Carnet']);
    expect(boutique.commandes[0].statut).toBe('en_attente');

    const modifiee = await api.modifierCommande('cmd-1', { statut: 'prete' });
    expect(modifiee.statut).toBe('prete');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/boutique/cmd-1');
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe('PUT');
  });
});

describe('Normalisateurs métier', () => {
  it('normalise les commentaires, actualités, demandes, absences et quiz', () => {
    const actualite = normaliserActualite({
      id: 3,
      titre: 'Info',
      contenu: 'Texte',
      pinned: true,
      status: 'published',
      comments: [
        { id: 1, auteur: 'Parent', texte: 'Merci', statut: 'approved', date: '2026-12-28' },
        { id: 2, auteur: 'Autre', texte: 'Spam', status: 'rejected', date: '2026-12-28' },
      ],
    });
    expect(actualite.epingle).toBe(true);
    expect(actualite.statut).toBe('publie');
    expect(actualite.commentaires.map((commentaire) => commentaire.statut)).toEqual([
      'approuve',
      'rejete',
    ]);

    const demande = normaliserDemande({ id: 'd1', objet: 'Certificat', etat: 'en cours', message: 'Bonjour' });
    expect(demande.sujet).toBe('Certificat');
    expect(demande.statut).toBe('en_cours');
    expect(demande.contenu).toBe('Bonjour');

    const absence = normaliserAbsence({ id: 'a1', eleve_id: 'e1', nature: 'late', justified: 'oui', date: '2026-12-28' });
    expect(absence.type).toBe('retard');
    expect(absence.justifie).toBe(true);

    const quiz = normaliserQuiz({
      id: 'q1',
      titre: 'Culture',
      matiere_id: 'm1',
      questions: [
        { enonce: 'Capitale ?', options: ['Rabat', 'Paris'], bonne_reponse: 'Rabat' },
        { enonce: '2+2 ?', choix: ['3', '4', '5'], correct: 1 },
      ],
    });
    expect(quiz.questions[0].bonneReponse).toBe(0);
    expect(quiz.questions[1].bonneReponse).toBe(1);
  });

  it('normalise une boutique sous forme de tableau mixte', () => {
    const boutique = normaliserBoutique([
      { id: 'p1', nom: 'Carnet', prix: '25' },
      { id: 'c1', demandeurNom: 'Famille', articles: [{ nom: 'Carnet', qte: 2, prix: 25 }], statut: 'livrée' },
    ]);
    expect(boutique.produits[0]).toMatchObject({ nom: 'Carnet', prix: 25 });
    expect(boutique.commandes[0]).toMatchObject({ statut: 'livree', total: 50 });
  });
});
