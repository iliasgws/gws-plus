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
  it('envoie POST /api/auth/login avec { login, password } et lit la réponse { data }', async () => {
    let jeton: string | null = null;
    const fetchMock = vi.fn(async () =>
      reponseJson({
        data: {
          token: 'jeton-123',
          expires_at: '2026-12-30T00:00:00.000Z',
          user: {
            id: 'staff-1',
            prenom: 'Camille',
            nom: 'Moreau',
            email: 'camille@ecole.example',
            role: 'enseignant',
          },
          permissions: { devoirs: ['read', 'write'] },
        },
      }),
    );
    const api = new ClientApi({ fetchImpl: fetchMock, obtenirJeton: () => jeton });
    const resultat = await api.connexion(' camille@ecole.example ', 'secret');
    jeton = resultat.jeton ?? null;

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/auth/login');
    expect(init.method).toBe('POST');
    expect(JSON.parse(String(init.body))).toEqual({
      login: 'camille@ecole.example',
      password: 'secret',
    });
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json');
    expect(init.credentials).toBe('include');
    expect(resultat).toEqual({
      utilisateur: {
        id: 'staff-1',
        prenom: 'Camille',
        nom: 'Moreau',
        email: 'camille@ecole.example',
        role: 'enseignant',
      },
      jeton: 'jeton-123',
    });
  });

  it('accepte le rôle vie_scolaire comme accès administration et lit /auth/me', async () => {
    const fetchMock = vi.fn(async () =>
      reponseJson({
        data: {
          user: {
            id: 'u1',
            prenom: 'Nadia',
            nom: 'Benali',
            email: 'n@ecole.example',
            role: 'vie_scolaire',
          },
          role: 'vie_scolaire',
          permissions: {},
        },
      }),
    );
    const api = new ClientApi({ fetchImpl: fetchMock, obtenirJeton: () => 'jeton-abc' });
    const utilisateur = await api.moi();
    expect(utilisateur.role).toBe('administration');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/auth/me');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer jeton-abc');
  });

  it('préfère le message français au code d’erreur et ne déclenche pas l’expiration en connexion', async () => {
    const onSessionExpiree = vi.fn();
    const fetchMock = vi.fn(async () =>
      reponseJson({ error: 'invalid_credentials', message: 'Identifiants incorrects' }, 401),
    );
    const api = new ClientApi({ fetchImpl: fetchMock, onSessionExpiree });
    await expect(api.connexion('a@b.example', 'mauvais')).rejects.toMatchObject({
      name: 'ApiError',
      message: 'Identifiants incorrects',
      statut: 401,
    });
    expect(onSessionExpiree).not.toHaveBeenCalled();
  });

  it('déclenche onSessionExpiree sur un 401 hors connexion', async () => {
    const onSessionExpiree = vi.fn();
    const fetchMock = vi.fn(async () =>
      reponseJson({ error: 'unauthorized', message: 'Session expirée ou invalide' }, 401),
    );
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
  it('normalise les listes enveloppées { data, total } et les champs du contrat', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        reponseJson({
          data: [{ id: 'c1', nom: '6e A', niveau: '6e', annee_scolaire: '2026-2027', effectif: 12 }],
          total: 1,
        }),
      )
      .mockResolvedValueOnce(
        reponseJson({
          data: [
            {
              id: 'el1',
              prenom: 'Lina',
              nom: 'Berrada',
              classe_id: 'c1',
              login: 'lina@ecole.example',
              parents: [{ id: 'p1', nom: 'Berrada', prenom: 'Sofia', email: 'parent@ecole.example', telephone: '0600' }],
            },
          ],
          total: 1,
        }),
      )
      .mockResolvedValueOnce(
        reponseJson({
          data: [
            {
              id: 'cr1',
              jour: 2,
              heure_debut: '08:00',
              heure_fin: '09:00',
              classe_id: 'c1',
              matiere_id: 'm1',
              enseignant_id: 'e1',
              salle: 'S1',
            },
          ],
          total: 1,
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
      parentIds: ['p1'],
      eleveEmail: 'lina@ecole.example',
    });
    const creneaux = await api.lister('emploi-du-temps');
    expect(creneaux[0]).toMatchObject({ jour: 2, debut: '08:00', fin: '09:00', salle: 'S1' });
  });

  it('utilise POST, GET, PATCH et DELETE avec les noms de champs du contrat', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        reponseJson(
          {
            data: {
              id: 'dev-9',
              titre: 'Nouveau devoir',
              classe_id: 'c1',
              matiere_id: 'm1',
              date_remise: '2026-12-31',
              publie: true,
            },
          },
          201,
        ),
      )
      .mockResolvedValueOnce(
        reponseJson({ data: { id: 'dev-9', titre: 'Nouveau devoir', publie: true } }),
      )
      .mockResolvedValueOnce(
        reponseJson({ data: { id: 'dev-9', titre: 'Devoir modifié', publie: true } }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const api = new ClientApi({ fetchImpl: fetchMock });

    const cree = await api.creer('devoirs', {
      titre: 'Nouveau devoir',
      classeId: 'c1',
      matiereId: 'm1',
      dateRemise: '2026-12-31',
      statut: 'publie',
    });
    expect(cree).toMatchObject({ id: 'dev-9', titre: 'Nouveau devoir', statut: 'publie' });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/devoirs');
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('POST');
    expect(JSON.parse(String((fetchMock.mock.calls[0][1] as RequestInit).body))).toMatchObject({
      titre: 'Nouveau devoir',
      classe_id: 'c1',
      matiere_id: 'm1',
      date_remise: '2026-12-31',
      publie: true,
    });

    await api.obtenir('devoirs', 'dev-9');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/devoirs/dev-9');

    const modifie = await api.modifier('devoirs', 'dev-9', { titre: 'Devoir modifié' });
    expect(modifie).toMatchObject({ titre: 'Devoir modifié' });
    expect((fetchMock.mock.calls[2][1] as RequestInit).method).toBe('PATCH');
    expect(JSON.parse(String((fetchMock.mock.calls[2][1] as RequestInit).body))).toEqual({
      titre: 'Devoir modifié',
    });

    await api.supprimer('devoirs', 'dev-9');
    expect(fetchMock.mock.calls[3][0]).toBe('/api/devoirs/dev-9');
    expect((fetchMock.mock.calls[3][1] as RequestInit).method).toBe('DELETE');
  });

  it('téléverse d’abord chaque fichier sur /api/medias puis transmet media_ids', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        reponseJson(
          {
            data: {
              id: 'media-1',
              original_name: 'consigne.pdf',
              mime_type: 'application/pdf',
              size_bytes: 11,
              url: 'http://localhost/view/signee',
            },
          },
          201,
        ),
      )
      .mockResolvedValueOnce(
        reponseJson(
          {
            data: {
              id: 'dev-1',
              titre: 'Avec pièce',
              classe_id: 'c1',
              matiere_id: 'm1',
              date_remise: '2026-12-31',
              medias: [
                { media_id: 'media-1', filename: 'consigne.pdf', url: 'http://localhost/view/signee' },
              ],
            },
          },
          201,
        ),
      );
    const api = new ClientApi({ fetchImpl: fetchMock });
    const fichier = new File(['contenu pdf'], 'consigne.pdf', { type: 'application/pdf' });
    const cree = await api.creer('devoirs', {
      titre: 'Avec pièce',
      classeId: 'c1',
      matiereId: 'm1',
      dateRemise: '2026-12-31',
      piecesJointes: [{ nom: 'consigne.pdf', taille: 11, type: 'application/pdf', fichier }],
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [urlMedia, initMedia] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(urlMedia).toBe('/api/medias');
    expect(initMedia.method).toBe('POST');
    expect(initMedia.body).toBeInstanceOf(FormData);
    expect(new Headers(initMedia.headers).get('Content-Type')).toBeNull();
    const formulaire = initMedia.body as FormData;
    expect((formulaire.get('file') as File).name).toBe('consigne.pdf');

    const [urlDevoir, initDevoir] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(urlDevoir).toBe('/api/devoirs');
    expect(JSON.parse(String(initDevoir.body))).toMatchObject({
      titre: 'Avec pièce',
      media_ids: ['media-1'],
    });
    expect(cree.piecesJointes[0]).toMatchObject({
      id: 'media-1',
      nom: 'consigne.pdf',
      url: 'http://localhost/view/signee',
    });
  });

  it('charge la boutique { data } et met à jour une commande via /boutique/commandes/:id', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        reponseJson({
          data: {
            produits: [
              { id: 'p1', label: 'Blouse', rubrique_label: 'Tenue', price: 120, active: true },
            ],
            rubriques: [],
            cantines: [],
            commandes: [
              {
                id: 'cmd-1',
                parent_nom: 'Sofia Berrada',
                eleve_nom: 'Lina Berrada',
                created_at: '2026-12-28T10:00:00.000Z',
                articles: [
                  { label: 'Blouse', quantity: 1, price: 120 },
                  { label: 'Carnet', quantity: 1, price: 25 },
                ],
                total: 145,
                statut: 'en-cours',
              },
            ],
          },
        }),
      )
      .mockResolvedValueOnce(
        reponseJson({
          data: {
            id: 'cmd-1',
            parent_nom: 'Sofia Berrada',
            statut: 'validee',
            articles: [],
            total: 145,
          },
        }),
      );
    const api = new ClientApi({ fetchImpl: fetchMock });
    const boutique = await api.chargerBoutique();
    expect(boutique.produits[0]).toMatchObject({ nom: 'Blouse', rubrique: 'Tenue', prix: 120 });
    expect(boutique.commandes[0]).toMatchObject({
      demandeurNom: 'Sofia Berrada',
      statut: 'en_cours',
      total: 145,
    });
    expect(boutique.commandes[0].articles.map((article) => article.nom)).toEqual(['Blouse', 'Carnet']);

    const modifiee = await api.modifierCommande('cmd-1', { statut: 'validee' });
    expect(modifiee.statut).toBe('validee');
    expect(fetchMock.mock.calls[1][0]).toBe('/api/boutique/commandes/cmd-1');
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe('PATCH');
    expect(JSON.parse(String((fetchMock.mock.calls[1][1] as RequestInit).body))).toEqual({
      statut: 'validee',
    });
  });

  it('répond à une conversation, modère un commentaire et répond à une demande via les sous-routes', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        reponseJson({ data: { id: 'msg-1', texte: 'Réponse', auteur_nom: 'Camille Moreau' } }, 201),
      )
      .mockResolvedValueOnce(
        reponseJson({
          data: {
            id: 'conv-1',
            sujet: 'Suivi',
            theme_label: 'Scolarité',
            parent_nom: 'Sofia Berrada',
            messages: [
              { id: 'msg-1', auteur_nom: 'Camille Moreau', texte: 'Réponse', datetime: '2026-12-29T10:00:00Z' },
            ],
          },
        }),
      )
      .mockResolvedValueOnce(reponseJson({ data: { id: 'com-1', visible: true } }))
      .mockResolvedValueOnce(
        reponseJson({
          data: {
            id: 'act-1',
            titre: 'Info',
            visible: true,
            commentaires: [{ id: 'com-1', auteur: 'Parent', texte: 'Merci', visible: true }],
          },
        }),
      )
      .mockResolvedValueOnce(
        reponseJson({ data: { id: 'reponse-1', label: 'Réponse' } }, 201),
      )
      .mockResolvedValueOnce(
        reponseJson({
          data: {
            id: 'dem-1',
            type_label: 'Attestation',
            parent_nom: 'Sofia Berrada',
            statut: 'Traitée',
            reponses: [{ label: 'Réponse', reponse: 'C’est prêt', created_at: '2026-12-29T11:00:00Z' }],
          },
        }),
      );
    const api = new ClientApi({ fetchImpl: fetchMock });

    const fil = await api.repondreMessage('conv-1', 'Réponse', []);
    expect(fil.messages[0]).toMatchObject({ auteur: 'Camille Moreau', contenu: 'Réponse' });
    expect(fil.categorie).toBe('Scolarité');
    expect(fetchMock.mock.calls[0][0]).toBe('/api/messages/conv-1/reponses');

    const actualite = await api.modererCommentaire('act-1', 'com-1', true);
    expect(actualite.commentaires[0].statut).toBe('approuve');
    expect(fetchMock.mock.calls[2][0]).toBe('/api/actualites/act-1/commentaires/com-1');
    expect((fetchMock.mock.calls[2][1] as RequestInit).method).toBe('PATCH');
    expect(JSON.parse(String((fetchMock.mock.calls[2][1] as RequestInit).body))).toEqual({
      visible: true,
    });

    const demande = await api.repondreDemande('dem-1', 'C’est prêt', 'traitee');
    expect(demande).toMatchObject({ reponse: 'C’est prêt', statut: 'traitee' });
    expect(fetchMock.mock.calls[4][0]).toBe('/api/demandes/dem-1/reponses');
    expect(JSON.parse(String((fetchMock.mock.calls[4][1] as RequestInit).body))).toEqual({
      label: 'Réponse',
      reponse: 'C’est prêt',
      statut: 'Traitée',
    });
  });
});

describe('Normalisateurs métier', () => {
  it('normalise les actualités, demandes, absences et quiz du contrat serveur', () => {
    const actualite = normaliserActualite({
      id: 3,
      titre: 'Info',
      description: 'Texte',
      pinned: true,
      visible: true,
      commentaires: [
        { id: 1, auteur: 'Parent', texte: 'Merci', visible: true, date: '2026-12-28' },
        { id: 2, auteur: 'Autre', texte: 'Spam', visible: false, date: '2026-12-28' },
      ],
    });
    expect(actualite.epingle).toBe(true);
    expect(actualite.contenu).toBe('Texte');
    expect(actualite.statut).toBe('publie');
    expect(actualite.commentaires.map((commentaire) => commentaire.statut)).toEqual([
      'approuve',
      'rejete',
    ]);

    const demande = normaliserDemande({
      id: 'd1',
      type_label: 'Attestation',
      parent_nom: 'Sofia Berrada',
      statut: 'En Cours',
      created_at: '2026-12-28T08:00:00Z',
      reponses: [{ label: 'Réponse', reponse: 'En traitement', created_at: '2026-12-29T08:00:00Z' }],
    });
    expect(demande.sujet).toBe('Attestation');
    expect(demande.demandeurNom).toBe('Sofia Berrada');
    expect(demande.statut).toBe('en_cours');
    expect(demande.reponse).toBe('En traitement');
    expect(demande.date).toBe('2026-12-28');

    const absence = normaliserAbsence({
      id: 'a1',
      eleve_id: 'e1',
      type: 'retard',
      justifie: true,
      justification_motif: 'Rendez-vous médical',
      date: '2026-12-28',
    });
    expect(absence.type).toBe('retard');
    expect(absence.motif).toBe('Rendez-vous médical');
    expect(absence.justifie).toBe(true);

    const quiz = normaliserQuiz({
      id: 'q1',
      label: 'Culture',
      presentation: 'Révision',
      matiere_id: 'm1',
      visible: true,
      questions: [
        {
          question: 'Capitale ?',
          bonne_reponse: 'Rabat',
          reponses: [
            { reponse: 'Rabat', correct: true },
            { reponse: 'Paris', correct: false },
          ],
        },
        { question: '2+2 ?', choix: ['3', '4', '5'], correct: 1 },
      ],
    });
    expect(quiz.titre).toBe('Culture');
    expect(quiz.description).toBe('Révision');
    expect(quiz.statut).toBe('publie');
    expect(quiz.questions[0].choix).toEqual(['Rabat', 'Paris']);
    expect(quiz.questions[0].bonneReponse).toBe(0);
    expect(quiz.questions[1].bonneReponse).toBe(1);
  });

  it('normalise une boutique sous forme de tableau mixte', () => {
    const boutique = normaliserBoutique([
      { id: 'p1', nom: 'Carnet', prix: '25' },
      {
        id: 'c1',
        demandeurNom: 'Famille',
        articles: [{ nom: 'Carnet', qte: 2, prix: 25 }],
        statut: 'validée',
      },
    ]);
    expect(boutique.produits[0]).toMatchObject({ nom: 'Carnet', prix: 25 });
    expect(boutique.commandes[0]).toMatchObject({ statut: 'validee', total: 50 });
  });
});
