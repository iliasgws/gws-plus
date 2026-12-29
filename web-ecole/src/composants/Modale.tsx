import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icone } from './Icones';

interface PropsModale {
  titre: string;
  sousTitre?: string;
  onFermer: () => void;
  children: ReactNode;
  large?: boolean;
}

const SELECTEUR_FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modale({ titre, sousTitre, onFermer, children, large }: PropsModale) {
  const titreId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const onFermerRef = useRef(onFermer);
  onFermerRef.current = onFermer;

  useEffect(() => {
    const precedent = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const conteneur = ref.current;
    const focusables = conteneur
      ? Array.from(conteneur.querySelectorAll<HTMLElement>(SELECTEUR_FOCUSABLE))
      : [];
    const premier = focusables.find((element) => !element.hasAttribute('data-fermer')) ?? conteneur;
    premier?.focus();

    const surTouche = (evenement: KeyboardEvent) => {
      if (evenement.key === 'Escape') {
        evenement.preventDefault();
        onFermerRef.current();
        return;
      }
      if (evenement.key === 'Tab' && conteneur) {
        const elements = Array.from(conteneur.querySelectorAll<HTMLElement>(SELECTEUR_FOCUSABLE));
        if (elements.length === 0) {
          evenement.preventDefault();
          conteneur.focus();
          return;
        }
        const premierElement = elements[0];
        const dernierElement = elements[elements.length - 1];
        if (evenement.shiftKey && document.activeElement === premierElement) {
          evenement.preventDefault();
          dernierElement.focus();
        } else if (!evenement.shiftKey && document.activeElement === dernierElement) {
          evenement.preventDefault();
          premierElement.focus();
        }
      }
    };

    document.addEventListener('keydown', surTouche);
    const debordement = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', surTouche);
      document.body.style.overflow = debordement;
      precedent?.focus?.();
    };
  }, []);

  return (
    <div
      className="modale-fond"
      onMouseDown={(evenement) => {
        if (evenement.target === evenement.currentTarget) onFermer();
      }}
    >
      <div
        ref={ref}
        className={`modale${large ? ' modale-large' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titreId}
        tabIndex={-1}
      >
        <div className="modale-entete">
          <div className="pile-serre">
            <h2 id={titreId}>{titre}</h2>
            {sousTitre ? <p className="modale-sous-titre">{sousTitre}</p> : null}
          </div>
          <button
            type="button"
            className="bouton bouton-discret bouton-icone"
            onClick={onFermer}
            aria-label="Fermer la fenêtre"
            data-fermer
          >
            <Icone nom="fermer" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
