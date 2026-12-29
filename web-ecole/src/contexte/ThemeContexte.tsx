import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type Theme = 'clair' | 'sombre';

export const CLE_THEME = 'gws-web-ecole-theme-v1';

interface ThemeContexteValeur {
  theme: Theme;
  basculerTheme: () => void;
}

const ContexteTheme = createContext<ThemeContexteValeur | null>(null);

function themeInitial(): Theme {
  if (typeof window === 'undefined') return 'clair';
  try {
    const stocke = window.localStorage.getItem(CLE_THEME);
    if (stocke === 'clair' || stocke === 'sombre') return stocke;
  } catch {
    // Stockage indisponible : on suit la préférence système.
  }
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair';
  }
  return 'clair';
}

function appliquerTheme(theme: Theme): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme === 'sombre' ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(themeInitial);

  useEffect(() => {
    appliquerTheme(theme);
    try {
      window.localStorage.setItem(CLE_THEME, theme);
    } catch {
      // Ignorer un stockage indisponible.
    }
  }, [theme]);

  const basculerTheme = useCallback(() => {
    setTheme((actuel) => (actuel === 'clair' ? 'sombre' : 'clair'));
  }, []);

  const valeur = useMemo(() => ({ theme, basculerTheme }), [theme, basculerTheme]);
  return <ContexteTheme.Provider value={valeur}>{children}</ContexteTheme.Provider>;
}

export function useTheme(): ThemeContexteValeur {
  const valeur = useContext(ContexteTheme);
  if (!valeur) throw new Error('useTheme doit être utilisé dans ThemeProvider.');
  return valeur;
}
