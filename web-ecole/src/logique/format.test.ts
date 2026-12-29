import { describe, expect, it } from 'vitest';
import {
  ajouterJoursIso,
  correspondRecherche,
  formatDateCourte,
  formatDateFr,
  formatMoyenne,
  formatNombre,
  initiales,
  normaliserTexte,
} from './format';
import { roleAutorise, sectionsPourRole, SECTIONS, trouverSection } from './navigation';

describe('Formatage français', () => {
  it('formate les dates et les nombres avec les conventions françaises', () => {
    expect(formatDateFr('2026-12-29')).toBe('29 décembre 2026');
    expect(formatDateCourte('2026-12-29')).toBe('29/12/2026');
    expect(formatMoyenne(15.3333)).toBe('15,33 / 20');
    expect(formatMoyenne(null)).toBe('—');
    expect(formatNombre(12.5, 1)).toBe('12,5');
    expect(ajouterJoursIso('2026-12-29', 3)).toBe('2027-01-01');
    expect(initiales('Lina', 'Berrada')).toBe('LB');
    expect(initiales('', '')).toBe('?');
  });

  it('recherche sans tenir compte des accents ni de la casse', () => {
    expect(normaliserTexte('École Élève')).toBe('ecole eleve');
    expect(correspondRecherche('lina berrada', 'Lina', 'Berrada', '6e A')).toBe(true);
    expect(correspondRecherche('ecole', 'École')).toBe(true);
    expect(correspondRecherche('maths', 'Lina', 'Berrada')).toBe(false);
  });
});

describe('Navigation et rôles', () => {
  it('réserve les sections d’administration au rôle administration', () => {
    const sectionsEnseignant = sectionsPourRole('enseignant').map((section) => section.chemin);
    expect(sectionsEnseignant).toContain('/devoirs');
    expect(sectionsEnseignant).toContain('/notes-examens');
    expect(sectionsEnseignant).not.toContain('/demandes');
    expect(sectionsEnseignant).not.toContain('/boutique');
    expect(sectionsEnseignant).not.toContain('/equipe');

    const sectionsAdmin = sectionsPourRole('administration').map((section) => section.chemin);
    expect(sectionsAdmin).toEqual(expect.arrayContaining(['/demandes', '/boutique', '/equipe']));
    expect(sectionsAdmin).toHaveLength(SECTIONS.length);
  });

  it('retrouve la section d’une sous-route et vérifie les droits', () => {
    const section = trouverSection('/devoirs/dev-1');
    expect(section?.chemin).toBe('/devoirs');
    expect(section && roleAutorise(section, 'enseignant')).toBe(true);
    const demandes = trouverSection('/demandes');
    expect(demandes && roleAutorise(demandes, 'enseignant')).toBe(false);
    expect(trouverSection('/inconnue')).toBeUndefined();
  });
});
