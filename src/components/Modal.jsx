import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusModalEntry(card) {
  if (!card) return;
  const autoFocusTarget = card.querySelector('[data-autofocus]');
  if (autoFocusTarget && typeof autoFocusTarget.focus === 'function') {
    autoFocusTarget.focus();
    return;
  }
  const focusables = card.querySelectorAll(FOCUSABLE_SELECTOR);
  if (focusables.length > 0) {
    focusables[0].focus();
  } else {
    card.focus();
  }
}

function handleModalTabTrap(e, card) {
  if (!card) return;
  const focusables = Array.from(card.querySelectorAll(FOCUSABLE_SELECTOR));
  if (focusables.length === 0) {
    e.preventDefault();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (e.shiftKey && document.activeElement === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault();
    first.focus();
  }
}

/**
 * Accessible dialog modal with focus trapping, Escape key handling, and focus restoration.
 * @param {{ isOpen: boolean, onClose: () => void, title: string, subtitle?: string, children: import('react').ReactNode }} props
 */
export function Modal({ isOpen, onClose, title, subtitle, children }) {
  const titleId = useId();
  const subtitleId = useId();
  const cardRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    previousFocusRef.current = document.activeElement;
    const timer = setTimeout(() => focusModalEntry(cardRef.current), 0);

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current?.();
      } else if (e.key === 'Tab') {
        handleModalTabTrap(e, cardRef.current);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
    >
      <div
        ref={cardRef}
        className="modal-card"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h3 id={titleId} className="card-title-xl">
              {title}
            </h3>
            {subtitle && (
              <p id={subtitleId} className="text-secondary-md mt-2">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
