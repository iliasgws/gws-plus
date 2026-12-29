import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { SessionProvider } from './contexte/SessionContexte';
import { ThemeProvider } from './contexte/ThemeContexte';
import './styles/theme.css';
import './styles/app.css';

const conteneur = document.getElementById('root');
if (!conteneur) {
  throw new Error('Élément racine introuvable.');
}

createRoot(conteneur).render(
  <StrictMode>
    <ThemeProvider>
      <SessionProvider>
        <App />
      </SessionProvider>
    </ThemeProvider>
  </StrictMode>,
);
