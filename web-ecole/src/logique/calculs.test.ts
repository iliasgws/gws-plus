import { describe, expect, it } from 'vitest';
import type { Absence, Creneau, Devoir, Demande, Eleve, Note, Quiz } from '../api/types';
import {
  creneauValide,
  detecterConflitsCreneaux,
  moyenneClasse,
  moyenneEleve,
  moyenneEleveMatiere,
  moyennePonderee,
  moyennesParEleve,
  remisesParDefaut,
  statistiquesAbsences,
  statistiquesDemandes,
  statistiquesRemises,
  statutRemiseEleve,
  validerNote,
  validerQuiz,
} from './calculs';

const eleves: Eleve[] = [
  { id: 'e1', prenom: 'Lina', nom: 'Berrada', classeId: 'c1' },
  { id: 'e2', prenom: 'Adam', nom: 'Chraibi', classeId: 'c1' },
];

const notes: Note[] = [
  { id: 'n1', eleveId: 'e1', classeId: 'c1', matiereId: 'm1', intitule: 'Contrôle', valeur: 16, coefficient: 3, date: '2026-12-01' },
  { id: 'n2', eleveId: 'e1', classeId: 'c1', matiereId: 'm1', intitule: 'Interro', valeur: 14, coefficient: 1, date: '2026-12-08' },
  { id: 'n3', eleveId: 'e1', classeId: 'c1', matiereId: 'm2', intitule: 'Rédaction', valeur: 12, coefficient: 2, date: '2026-12-05' },
  { id: 'n4', eleveId: 'e2', classeId: 'c1', matiereId: 'm1', intitule: 'Contrôle', valeur: 10, coefficient: 2, date: '2026-12-01' },
];

describe('Moyennes pondérées', () => {
  it('calcule une moyenne pondérée et gère les cas vides ou invalides', () => {
    expect(moyennePonderee([{ valeur: 16, coefficient: 3 }, { valeur: 14, coefficient: 1 }])).toBe(15.5);
    expect(moyennePonderee([])).toBeNull();
    expect(moyennePonderee([{ valeur: 15, coefficient: 0 }])).toBeNull();
    expect(moyennePonderee([{ valeur: Number.NaN, coefficient: 2 }])).toBeNull();
  });

  it('calcule les moyennes par élève, par matière et de la classe', () => {
    expect(moyenneEleve(notes, 'e1')).toBeCloseTo((16 * 3 + 14 * 1 + 12 * 2) / 6, 5);
    expect(moyenneEleveMatiere(notes, 'e1', 'm1')).toBe(15.5);
    expect(moyenneEleve(notes, 'e2')).toBe(10);
    expect(moyenneEleve(notes, 'absent')).toBeNull();

    const parEleve = moyennesParEleve(notes, eleves);
    expect(parEleve.map((element) => element.eleveId)).toEqual(['e1', 'e2']);
    expect(parEleve[0].nombreNotes).toBe(3);
    expect(parEleve[0].totalCoefficients).toBe(6);
    expect(moyenneClasse(notes, eleves)).toBeCloseTo(((16 * 3 + 14 * 1 + 12 * 2) / 6 + 10) / 2, 5);
  });

  it('valide les notes et coefficients', () => {
    expect(validerNote(0, 1).valide).toBe(true);
    expect(validerNote(20, 10).valide).toBe(true);
    expect(validerNote(20.5, 1).valide).toBe(false);
    expect(validerNote(-1, 1).valide).toBe(false);
    expect(validerNote(12, 0).valide).toBe(false);
    expect(validerNote(Number.NaN, 2).valide).toBe(false);
  });
});

describe('Emploi du temps', () => {
  const creneaux: Creneau[] = [
    { id: 'cr1', jour: 1, debut: '08:00', fin: '09:00', classeId: 'c1', matiereId: 'm1', enseignantId: 'ens1', salle: 'S12' },
    { id: 'cr2', jour: 1, debut: '09:00', fin: '10:00', classeId: 'c2', matiereId: 'm2', enseignantId: 'ens2', salle: 'S8' },
  ];

  it('valide un créneau (horaires, jour, champs obligatoires)', () => {
    expect(creneauValide({ jour: 2, debut: '10:00', fin: '11:00', classeId: 'c1', matiereId: 'm1', enseignantId: 'ens1' }).valide).toBe(true);
    expect(creneauValide({ jour: 2, debut: '11:00', fin: '10:00', classeId: 'c1', matiereId: 'm1', enseignantId: 'ens1' }).message).toContain('après');
    expect(creneauValide({ jour: 2, debut: '10:00', fin: '11:00', classeId: '', matiereId: 'm1', enseignantId: 'ens1' }).valide).toBe(false);
    expect(creneauValide({ jour: 1, debut: '25:00', fin: '26:00', classeId: 'c1', matiereId: 'm1', enseignantId: 'ens1' }).valide).toBe(false);
  });

  it('détecte les conflits de classe, d’enseignant et de salle, et ignore le créneau modifié', () => {
    const classeConflit = detecterConflitsCreneaux(creneaux, {
      id: '',
      jour: 1,
      debut: '08:30',
      fin: '09:30',
      classeId: 'c1',
      matiereId: 'm1',
      enseignantId: 'ens9',
      salle: 'S1',
    });
    expect(classeConflit).toHaveLength(1);
    expect(classeConflit[0].type).toBe('classe');

    const enseignantConflit = detecterConflitsCreneaux(creneaux, {
      id: '',
      jour: 1,
      debut: '08:30',
      fin: '09:30',
      classeId: 'c9',
      matiereId: 'm1',
      enseignantId: 'ens1',
      salle: 'S12',
    });
    expect(enseignantConflit.map((conflit) => conflit.type).sort()).toEqual(['enseignant', 'salle']);

    const sansConflit = detecterConflitsCreneaux(creneaux, {
      id: '',
      jour: 1,
      debut: '09:00',
      fin: '10:00',
      classeId: 'c1',
      matiereId: 'm1',
      enseignantId: 'ens1',
      salle: 'S12',
    });
    expect(sansConflit).toHaveLength(0);

    const modificationMemeCreneau = detecterConflitsCreneaux(
      creneaux,
      { id: 'cr1', jour: 1, debut: '08:00', fin: '09:00', classeId: 'c1', matiereId: 'm1', enseignantId: 'ens1', salle: 'S12' },
      'cr1',
    );
    expect(modificationMemeCreneau).toHaveLength(0);
  });
});

describe('Remises, absences, demandes et quiz', () => {
  it('calcule le suivi des remises en comptant les élèves sans remise comme non remis', () => {
    const devoir: Pick<Devoir, 'remises'> = {
      remises: [
        { eleveId: 'e1', statut: 'remis' },
        { eleveId: 'e2', statut: 'en_retard' },
      ],
    };
    const stats = statistiquesRemises(devoir, eleves);
    expect(stats).toEqual({ total: 2, remis: 1, enRetard: 1, nonRemis: 0, tauxRemise: 100 });
    expect(statutRemiseEleve(devoir, 'e2')).toBe('en_retard');
    expect(statutRemiseEleve(devoir, 'e3')).toBe('non_remis');
    expect(remisesParDefaut(['e1', 'e2'])).toEqual([
      { eleveId: 'e1', statut: 'non_remis' },
      { eleveId: 'e2', statut: 'non_remis' },
    ]);
  });

  it('compte les absences et les demandes par statut', () => {
    const absences: Absence[] = [
      { id: 'a1', eleveId: 'e1', classeId: 'c1', date: '2026-12-28', type: 'absence', justifie: false },
      { id: 'a2', eleveId: 'e2', classeId: 'c1', date: '2026-12-28', type: 'retard', justifie: true },
    ];
    expect(statistiquesAbsences(absences)).toEqual({
      total: 2,
      absences: 1,
      retards: 1,
      nonJustifiees: 1,
      justifiees: 1,
    });

    const demandes: Demande[] = [
      { id: 'd1', sujet: 'A', categorie: 'S', demandeurNom: 'X', date: '2026-12-28', statut: 'nouvelle', contenu: '' },
      { id: 'd2', sujet: 'B', categorie: 'S', demandeurNom: 'Y', date: '2026-12-28', statut: 'traitee', contenu: '' },
    ];
    expect(statistiquesDemandes(demandes)).toMatchObject({ total: 2, nouvelles: 1, traitees: 1 });
  });

  it('valide un quiz complet ou liste les erreurs en français', () => {
    const valide: Pick<Quiz, 'titre' | 'matiereId' | 'questions'> = {
      titre: 'Quiz',
      matiereId: 'm1',
      questions: [{ id: 'q1', enonce: 'Question ?', choix: ['A', 'B'], bonneReponse: 1 }],
    };
    expect(validerQuiz(valide)).toEqual({ valide: true, erreurs: [] });

    const invalide = validerQuiz({
      titre: ' ',
      matiereId: '',
      questions: [{ id: 'q1', enonce: '', choix: ['A', ''], bonneReponse: 1 }],
    });
    expect(invalide.valide).toBe(false);
    expect(invalide.erreurs.join(' ')).toContain('titre');
    expect(invalide.erreurs.join(' ')).toContain('matière');
    expect(invalide.erreurs.join(' ')).toContain('au moins deux réponses');
    expect(invalide.erreurs.join(' ')).toContain('bonne réponse');
  });
});
