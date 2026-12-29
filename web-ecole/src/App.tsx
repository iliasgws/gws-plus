import { HashRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { GardeRole } from './composants/GardeRole';
import { MiseEnPage } from './composants/MiseEnPage';
import { PageEntete, EtatVide } from './composants/Composants';
import { EcoleProvider } from './contexte/EcoleContexte';
import { useSession } from './contexte/SessionContexte';
import { AbsencesDiscipline } from './ecrans/AbsencesDiscipline';
import { Actualites } from './ecrans/Actualites';
import { Boutique } from './ecrans/Boutique';
import { ClasseDetail } from './ecrans/ClasseDetail';
import { Classes } from './ecrans/Classes';
import { Connexion } from './ecrans/Connexion';
import { Demandes } from './ecrans/Demandes';
import { DevoirDetail } from './ecrans/DevoirDetail';
import { Devoirs } from './ecrans/Devoirs';
import { DocumentsQuiz } from './ecrans/DocumentsQuiz';
import { EleveDetail } from './ecrans/EleveDetail';
import { Eleves } from './ecrans/Eleves';
import { EmploiDuTemps } from './ecrans/EmploiDuTemps';
import { EquipeEtMatieres } from './ecrans/EquipeEtMatieres';
import { Messagerie } from './ecrans/Messagerie';
import { NotesExamens } from './ecrans/NotesExamens';
import { TableauDeBord } from './ecrans/TableauDeBord';

function PageIntrouvable() {
  return (
    <section className="pile" aria-label="Page introuvable">
      <PageEntete surtitre="Espace école" titre="Page introuvable" />
      <EtatVide
        titre="Cette page n’existe pas"
        description="Le lien est peut-être incorrect ou la page a été déplacée."
        action={
          <Link to="/tableau-de-bord" className="bouton">
            Retour au tableau de bord
          </Link>
        }
      />
    </section>
  );
}

function VerificationSession() {
  const logo = `${import.meta.env.BASE_URL}favicon.svg`;
  return (
    <main className="page-connexion" data-accent="vert">
      <div
        className="zone-formulaire-connexion"
        style={{ gridColumn: '1 / -1', minHeight: '100vh' }}
        role="status"
        aria-live="polite"
      >
        <div className="carte-connexion" style={{ alignItems: 'center', textAlign: 'center' }}>
          <img src={logo} alt="" width={42} height={42} />
          <h1 style={{ fontSize: 24 }}>Vérification de la session…</h1>
          <p className="texte-secondaire">Connexion à l’espace école de Greenwood School.</p>
        </div>
      </div>
    </main>
  );
}

function RoutesApplication() {
  const { session, initialisation, versionDemo } = useSession();

  if (initialisation) return <VerificationSession />;

  if (!session) {
    return (
      <Routes>
        <Route path="/connexion" element={<Connexion />} />
        <Route path="*" element={<Navigate to="/connexion" replace />} />
      </Routes>
    );
  }

  return (
    <EcoleProvider
      key={`${session.utilisateur.id}-${session.modeDemo ? 'demo' : 'serveur'}-${session.jeton ?? ''}-${versionDemo}`}
    >
      <Routes>
        <Route element={<MiseEnPage />}>
          <Route index element={<Navigate to="/tableau-de-bord" replace />} />
          <Route path="tableau-de-bord" element={<TableauDeBord />} />
          <Route path="classes" element={<Classes />} />
          <Route path="classes/:id" element={<ClasseDetail />} />
          <Route path="eleves" element={<Eleves />} />
          <Route path="eleves/:id" element={<EleveDetail />} />
          <Route path="emploi-du-temps" element={<EmploiDuTemps />} />
          <Route path="absences" element={<AbsencesDiscipline />} />
          <Route path="devoirs" element={<Devoirs />} />
          <Route path="devoirs/:id" element={<DevoirDetail />} />
          <Route path="notes-examens" element={<NotesExamens />} />
          <Route path="documents" element={<DocumentsQuiz />} />
          <Route path="actualites" element={<Actualites />} />
          <Route path="messagerie" element={<Messagerie />} />
          <Route path="messagerie/:id" element={<Messagerie />} />
          <Route
            path="demandes"
            element={
              <GardeRole role="administration">
                <Demandes />
              </GardeRole>
            }
          />
          <Route
            path="equipe"
            element={
              <GardeRole role="administration">
                <EquipeEtMatieres />
              </GardeRole>
            }
          />
          <Route
            path="boutique"
            element={
              <GardeRole role="administration">
                <Boutique />
              </GardeRole>
            }
          />
          <Route path="connexion" element={<Navigate to="/tableau-de-bord" replace />} />
          <Route path="*" element={<PageIntrouvable />} />
        </Route>
      </Routes>
    </EcoleProvider>
  );
}

export default function App() {
  return (
    <HashRouter>
      <RoutesApplication />
    </HashRouter>
  );
}
