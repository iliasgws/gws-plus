import { describe, expect, it } from 'vitest';
import { ApiError } from './client';
import { CLE_STOCKAGE_DEMO, COMPTES_DEMO, DemoApi } from './demo';
import type { Classe, Devoir } from './types';

describe('DemoApi — comptes et session fictifs', () => {
  it('propose les comptes enseignant et administration avec des adresses .example', () => {
    expect(COMPTES_DEMO.map((compte) => compte.utilisateur.role)).toEqual([
      'enseignant',
      'administration',
    ]);
    for (const compte of COMPTES_DEMO) {
      expect(compte.utilisateur.email).toMatch(/@demo\.example$/);
    }
  });

  it('connecte un compte de démonstration et refuse un mauvais mot de passe en français', async () => {
    const api = new DemoApi();
    await expect(api.connexion('enseignant@demo.example', 'incorrect')).rejects.toMatchObject({
      name: 'ApiError',
      statut: 401,
      message: expect.stringContaining('Identifiants incorrects'),
    });
    const resultat = await api.connexion('enseignant@demo.example', 'demo');
    expect(resultat.utilisateur.role).toBe('enseignant');
    expect(resultat.jeton).toBeTruthy();
    await expect(api.moi()).resolves.toMatchObject({ prenom: 'Camille' });
    await api.deconnexion();
    await expect(api.moi()).rejects.toMatchObject({ statut: 401 });
  });
});

describe('DemoApi — CRUD local sans réseau', () => {
  it('crée, modifie et supprime une classe sans fuite entre instances', async () => {
    const api = new DemoApi();
    const cree = await api.creer<Classe>('classes', {
      nom: '3e D',
      niveau: '3e',
      anneeScolaire: '2026-2027',
    });
    expect(cree.id).toBeTruthy();
    const apresCreation = await api.lister<Classe>('classes');
    expect(apresCreation.some((classe) => classe.nom === '3e D')).toBe(true);

    const modifiee = await api.modifier<Classe>('classes', cree.id, { salle: 'Salle 21' });
    expect(modifiee.salle).toBe('Salle 21');

    await api.supprimer('classes', cree.id);
    expect((await api.lister<Classe>('classes')).some((classe) => classe.id === cree.id)).toBe(false);
    await expect(api.supprimer('classes', 'inconnue')).rejects.toBeInstanceOf(ApiError);

    const autre = new DemoApi();
    expect((await autre.lister<Classe>('classes')).some((classe) => classe.id === cree.id)).toBe(false);
  });

  it('gère les remises d’un devoir et les statuts de commande', async () => {
    const api = new DemoApi();
    const devoir = await api.obtenir<Devoir>('devoirs', 'dev-1');
    const remises = devoir.remises.map((remise) =>
      remise.eleveId === 'el-3' ? { ...remise, statut: 'remis' as const } : remise,
    );
    const modifie = await api.modifier<Devoir>('devoirs', 'dev-1', { remises });
    expect(modifie.remises.find((remise) => remise.eleveId === 'el-3')?.statut).toBe('remis');

    const boutique = await api.chargerBoutique();
    expect(boutique.produits.length).toBeGreaterThan(0);
    expect(boutique.commandes.length).toBeGreaterThan(0);
    const commande = await api.modifierCommande('cmd-1', { statut: 'validee' });
    expect(commande.statut).toBe('validee');
    const rechargee = await api.chargerBoutique();
    expect(rechargee.commandes.find((element) => element.id === 'cmd-1')?.statut).toBe('validee');
  });

  it('répond à un message, modère un commentaire et traite une demande', async () => {
    const api = new DemoApi();
    const fil = await api.repondreMessage('fil-1', 'Réponse locale', [], {
      nom: 'Camille Moreau',
      role: 'enseignant',
    });
    expect(fil.messages[fil.messages.length - 1]).toMatchObject({
      auteur: 'Camille Moreau',
      contenu: 'Réponse locale',
    });

    const actualite = await api.modererCommentaire('act-1', 'com-2', true);
    expect(actualite.commentaires.find((commentaire) => commentaire.id === 'com-2')?.statut).toBe(
      'approuve',
    );
    const apresSuppression = await api.supprimerCommentaire('act-1', 'com-2');
    expect(apresSuppression.commentaires.some((commentaire) => commentaire.id === 'com-2')).toBe(
      false,
    );

    const demande = await api.repondreDemande('dem-1', 'Certificat prêt', 'traitee');
    expect(demande).toMatchObject({ reponse: 'Certificat prêt', statut: 'traitee' });
    expect(demande.dateReponse).toBeTruthy();
  });

  it('ne conserve jamais le mot de passe d’un compte enseignant en démonstration', async () => {
    const api = new DemoApi();
    const cree = await api.creer<{ id: string; email: string }>('enseignants', {
      prenom: 'Test',
      nom: 'Admin',
      email: 'test@ecole.example',
      matiereIds: [],
      motDePasse: 'secret-temporaire',
    });
    const instantane = api.instantane();
    expect(JSON.stringify(instantane)).not.toContain('secret-temporaire');
    expect(instantane.enseignants.some((enseignant) => enseignant.id === cree.id)).toBe(true);
  });

  it('persiste dans le stockage local et se réinitialise', async () => {
    const api = new DemoApi({ persister: true });
    await api.creer('matieres', { nom: 'Informatique', code: 'INFO' });
    expect(window.localStorage.getItem(CLE_STOCKAGE_DEMO)).toContain('Informatique');

    const rechargee = new DemoApi({ persister: true });
    expect((await rechargee.lister<{ nom: string }>('matieres')).some((matiere) => matiere.nom === 'Informatique')).toBe(
      true,
    );

    rechargee.reinitialiser();
    expect(
      (await rechargee.lister<{ nom: string }>('matieres')).some((matiere) => matiere.nom === 'Informatique'),
    ).toBe(false);
  });
});
