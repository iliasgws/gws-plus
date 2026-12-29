import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { preparerSessionDemo, rendre } from '../test/rendre';

describe('Connexion et rôles', () => {
  it('valide le formulaire en français puis ouvre la démonstration enseignant', async () => {
    const user = userEvent.setup();
    rendre('/connexion');

    expect(screen.getByRole('heading', { name: /Connexion à l’espace école/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Saisissez votre adresse e-mail et votre mot de passe.',
    );

    await user.click(screen.getByRole('button', { name: /Entrer en démonstration — Enseignant/ }));
    expect(await screen.findByRole('heading', { name: /Bonjour, Camille Moreau/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Devoirs' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Demandes' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Boutique et commandes' })).not.toBeInTheDocument();
  });

  it('affiche les sections d’administration pour un compte administration', async () => {
    preparerSessionDemo('administration');
    rendre('/tableau-de-bord');

    expect(await screen.findByRole('heading', { name: /Bonjour, Nadia Benali/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Demandes' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Boutique et commandes' })).toBeInTheDocument();
    expect(await screen.findByText('Demandes nouvelles')).toBeInTheDocument();
  });

  it('refuse une section d’administration à un enseignant', async () => {
    preparerSessionDemo('enseignant');
    rendre('/demandes');

    expect(
      await screen.findByRole('heading', { name: /Accès réservé à l’administration/ }),
    ).toBeInTheDocument();
  });
});

describe('Devoirs', () => {
  it('crée un devoir avec pièce jointe, le publie et met à jour une remise', async () => {
    preparerSessionDemo('enseignant');
    const user = userEvent.setup();
    rendre('/devoirs');

    expect(await screen.findByRole('heading', { name: 'Exercices sur les fractions' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Nouveau devoir/ }));
    const modale = await screen.findByRole('dialog');
    await user.type(within(modale).getByLabelText('Titre du devoir'), 'Devoir de test');
    await user.type(within(modale).getByLabelText('Consigne'), 'Faire les exercices.');
    await user.selectOptions(within(modale).getByLabelText('Classe'), 'cl-1');
    await user.selectOptions(within(modale).getByLabelText('Matière'), 'mat-1');
    fireEvent.change(within(modale).getByLabelText('Date de remise'), { target: { value: '2026-12-31' } });

    const fichier = new File(['consigne de test'], 'consigne_test.txt', { type: 'text/plain' });
    await user.upload(within(modale).getByLabelText('Pièces jointes'), fichier);
    expect(await within(modale).findByText('consigne_test.txt')).toBeInTheDocument();
    await waitFor(() =>
      expect(within(modale).getByRole('button', { name: 'Enregistrer le brouillon' })).toBeEnabled(),
    );
    await user.click(within(modale).getByRole('button', { name: 'Enregistrer le brouillon' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    const carte = screen.getByRole('heading', { name: 'Devoir de test' }).closest('article');
    expect(carte).not.toBeNull();
    const article = carte as HTMLElement;
    expect(within(article).getByText(/consigne_test\.txt/)).toBeInTheDocument();
    expect(within(article).getByText('Brouillon')).toBeInTheDocument();

    await user.click(within(article).getByRole('button', { name: 'Publier' }));
    await waitFor(() => expect(within(article).getByText('Publié')).toBeInTheDocument());

    const carteExistante = screen
      .getByRole('heading', { name: 'Exercices sur les fractions' })
      .closest('article') as HTMLElement;
    await user.click(within(carteExistante).getByRole('link', { name: 'Suivi des remises' }));
    expect(await screen.findByRole('heading', { name: 'Suivi des remises' })).toBeInTheDocument();

    const selectSalma = screen.getByLabelText('Statut de remise pour Salma Idrissi');
    expect(selectSalma).toHaveValue('non_remis');
    await user.selectOptions(selectSalma, 'remis');
    expect(await screen.findByText('Le suivi des remises a été mis à jour.')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByLabelText('Statut de remise pour Salma Idrissi')).toHaveValue('remis'),
    );
  });
});

describe('Notes et examens', () => {
  it('affiche l’aperçu de moyenne pondérée et enregistre une note', async () => {
    preparerSessionDemo('enseignant');
    const user = userEvent.setup();
    rendre('/notes-examens');

    const selectEleve = await screen.findByLabelText('Élève');
    await waitFor(() => expect(selectEleve).toHaveValue('el-1'));
    await user.type(screen.getByLabelText('Intitulé de l’évaluation'), 'Contrôle de test');
    await user.type(screen.getByLabelText('Note sur 20'), '15');
    await user.clear(screen.getByLabelText('Coefficient'));
    await user.type(screen.getByLabelText('Coefficient'), '2');

    const apercu = screen.getByText('Aperçu de la moyenne pondérée').closest('.moyenne-carte') as HTMLElement;
    expect(within(apercu).getByText('15,33 / 20')).toBeInTheDocument();
    expect(within(apercu).getByText('15,25 / 20')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ajouter la note' }));
    expect(await screen.findByText('La note a été enregistrée.')).toBeInTheDocument();
    expect(await screen.findByText('Contrôle de test')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Planning des examens/ }));
    expect(await screen.findByRole('heading', { name: 'Examens à venir' })).toBeInTheDocument();
    expect(screen.getByText('Devoir surveillé — Fractions')).toBeInTheDocument();
  });
});

describe('Actualités', () => {
  it('modère les commentaires et épingle une actualité', async () => {
    preparerSessionDemo('enseignant');
    const user = userEvent.setup();
    rendre('/actualites');

    await screen.findByRole('heading', { name: 'Rentrée du deuxième trimestre' });
    const carte = screen
      .getByRole('heading', { name: 'Rentrée du deuxième trimestre' })
      .closest('article') as HTMLElement;
    await user.click(within(carte).getByRole('button', { name: 'Modérer les commentaires' }));

    const modale = await screen.findByRole('dialog');
    expect(within(modale).getByText(/Merci pour les informations/)).toBeInTheDocument();
    const commentaireEnAttente = within(modale).getByText(/Bonne reprise/).closest('article') as HTMLElement;
    await user.click(within(commentaireEnAttente).getByRole('button', { name: 'Approuver' }));
    await waitFor(() =>
      expect(within(modale).getByText(/Bonne reprise/).closest('article')).toHaveTextContent('Approuvé'),
    );
    await user.click(within(modale).getByRole('button', { name: 'Fermer la fenêtre' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    const carteActualisee = screen
      .getByRole('heading', { name: 'Rentrée du deuxième trimestre' })
      .closest('article') as HTMLElement;
    await user.click(within(carteActualisee).getByRole('button', { name: 'Désépingler' }));
    expect(await screen.findByText(/n’est plus épinglée/)).toBeInTheDocument();
  });
});

describe('Absences et discipline', () => {
  it('justifie une absence puis enregistre une nouvelle absence', async () => {
    preparerSessionDemo('enseignant');
    const user = userEvent.setup();
    rendre('/absences');

    const boutonsJustifier = await screen.findAllByRole('button', { name: 'Justifier' });
    await user.click(boutonsJustifier[0]);
    const modale = await screen.findByRole('dialog');
    await user.type(within(modale).getByLabelText('Motif du justificatif'), 'Certificat médical');
    await user.click(within(modale).getByRole('button', { name: 'Valider le justificatif' }));
    expect(await screen.findByText(/est justifiée/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: /Enregistrer une absence/ }));
    const modaleAbsence = await screen.findByRole('dialog');
    await user.selectOptions(within(modaleAbsence).getByLabelText('Élève'), 'el-1');
    await user.click(within(modaleAbsence).getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText(/L’absence de Lina Berrada a été enregistrée/)).toBeInTheDocument();
  });
});

describe('Emploi du temps', () => {
  it('signale un conflit puis ajoute un créneau libre', async () => {
    preparerSessionDemo('enseignant');
    const user = userEvent.setup();
    rendre('/emploi-du-temps');

    await screen.findByRole('heading', { name: 'Emploi du temps' });
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Nouveau créneau/ })).toBeEnabled(),
    );
    await user.click(screen.getByRole('button', { name: /Nouveau créneau/ }));
    const modale = await screen.findByRole('dialog');

    await user.click(within(modale).getByRole('button', { name: 'Ajouter le créneau' }));
    expect(await within(modale).findByText(/6e A a déjà un cours de 08:00 à 09:00/)).toBeInTheDocument();

    await user.selectOptions(within(modale).getByLabelText('Jour'), '2');
    fireEvent.change(within(modale).getByLabelText('Début'), { target: { value: '15:00' } });
    fireEvent.change(within(modale).getByLabelText('Fin'), { target: { value: '16:00' } });
    await user.type(within(modale).getByLabelText('Salle'), 'Salle 21');
    await user.click(within(modale).getByRole('button', { name: 'Ajouter le créneau' }));

    expect(await screen.findByText(/Mardi 15:00–16:00 a été ajouté/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});

describe('Documents et quiz', () => {
  it('crée un quiz avec une question et deux réponses', async () => {
    preparerSessionDemo('enseignant');
    const user = userEvent.setup();
    rendre('/documents');

    expect(await screen.findByRole('heading', { name: 'Fiche de révision — Les fractions' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Quiz/ }));
    await user.click(await screen.findByRole('button', { name: /Nouveau quiz/ }));
    const modale = await screen.findByRole('dialog');

    await user.type(within(modale).getByLabelText('Titre du quiz'), 'Quiz de test');
    await within(modale).findByRole('option', { name: 'Mathématiques' });
    await user.selectOptions(within(modale).getByLabelText('Matière'), 'mat-1');
    await user.type(within(modale).getByLabelText('Énoncé'), 'Combien font 2 et 2 ?');
    await user.type(within(modale).getByPlaceholderText('Réponse 1'), '4');
    await user.type(within(modale).getByPlaceholderText('Réponse 2'), '5');
    await user.click(within(modale).getByRole('button', { name: 'Enregistrer le brouillon' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByRole('heading', { name: 'Quiz de test' })).toBeInTheDocument();
  });
});

describe('Messagerie', () => {
  it('répond dans un fil et change sa catégorie', async () => {
    preparerSessionDemo('enseignant');
    const user = userEvent.setup();
    rendre('/messagerie/fil-1');

    expect(await screen.findByRole('heading', { name: 'Suivi des devoirs de Lina' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Votre message'), 'Réponse de test');
    await user.click(screen.getByRole('button', { name: 'Envoyer la réponse' }));
    expect(await screen.findByText('Réponse de test')).toBeInTheDocument();
    expect(await screen.findByText('Votre réponse a été envoyée.')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Catégorie du fil'), 'Administration');
    expect(await screen.findByText(/catégorie du fil est maintenant « Administration »/)).toBeInTheDocument();
  });
});

describe('Demandes et boutique', () => {
  it('traite et répond à une demande administrative', async () => {
    preparerSessionDemo('administration');
    const user = userEvent.setup();
    rendre('/demandes');

    expect(await screen.findByRole('heading', { name: 'Demandes' })).toBeInTheDocument();
    const reponse = await screen.findByLabelText('Réponse au demandeur');
    await user.type(reponse, 'Le certificat est prêt au secrétariat.');
    await user.selectOptions(screen.getByLabelText('Statut du traitement'), 'traitee');
    await user.click(screen.getByRole('button', { name: 'Enregistrer le traitement' }));
    expect(await screen.findByText(/a été mise à jour \(traitée\)/)).toBeInTheDocument();
  });

  it('met à jour le statut d’une commande de la boutique', async () => {
    preparerSessionDemo('administration');
    const user = userEvent.setup();
    rendre('/boutique');

    expect(await screen.findByRole('heading', { name: 'Boutique et commandes' })).toBeInTheDocument();
    const select = await screen.findByLabelText('Statut de la commande de Sofia Berrada');
    await user.selectOptions(select, 'validee');
    expect(await screen.findByText(/est maintenant « Validée »/)).toBeInTheDocument();
  });
});
