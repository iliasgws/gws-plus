import { render } from '@testing-library/react';
import { COMPTES_DEMO } from '../api/demo';
import type { Role } from '../api/types';
import App from '../App';
import { CLE_SESSION, SessionProvider } from '../contexte/SessionContexte';
import { ThemeProvider } from '../contexte/ThemeContexte';

export function preparerSessionDemo(role: Role): void {
  const compte = COMPTES_DEMO.find((element) => element.utilisateur.role === role);
  if (!compte) throw new Error(`Compte de démonstration introuvable : ${role}`);
  window.sessionStorage.setItem(
    CLE_SESSION,
    JSON.stringify({
      utilisateur: compte.utilisateur,
      jeton: `demo-${role}-${compte.utilisateur.id}`,
      modeDemo: true,
    }),
  );
}

export function rendre(route: string) {
  window.location.hash = `#${route}`;
  return render(
    <ThemeProvider>
      <SessionProvider>
        <App />
      </SessionProvider>
    </ThemeProvider>,
  );
}
