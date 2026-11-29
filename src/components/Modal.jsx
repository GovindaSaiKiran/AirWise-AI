import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusableElements(card) {
  if (!card) return [];
  return Array.from(card.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
    const style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  });
}

function focusModalEntry(card) {
  if (!card) return;
  const autoFocusTarget = card.querySelector('[data-autofocus]');
  if (autoFocusTarget && typeof autoFocusTarget.focus === 'function') {
    autoFocusTarget.focus();
    return;
  }
  const focusables = getFocusableElements(card);
  if (focusables.length > 0) {
    focusables[0].focus();
  } else {
    card.focus();
  }
}

function handleModalTabTrap(e, card) {
  if (!card) return;
  const focusables = getFocusableElements(card);
  if (focusables.length === 0) {
    e.preventDefault();
    card.focus();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;
  if (!card.contains(active) || active === card) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
    return;
  }
  if (e.shiftKey && active === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}

/**
 * Accessible dialog modal with focus trapping, Escape key handling, and focus restoration.
 * @param {{ isOpen: boolean, onClose: () => void, title: string, subtitle?: string, children: import('react').ReactNode }} props - Modal props.
 * @returns {import('react').ReactElement | null} Dialog modal portal content.
 */
export function Modal({ isOpen, onClose, title, subtitle, children }) {
  const titleId = useId();
  const subtitleId = useId();
  const backdropRef = useRef(null);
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

    const handleWindowKey = (e) => {
      if (e.target instanceof Node && backdropRef.current?.contains(e.target)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current?.();
      } else if (e.key === 'Tab') {
        handleModalTabTrap(e, cardRef.current);
      }
    };

    window.addEventListener('keydown', handleWindowKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleWindowKey);
      if (
        previousFocusRef.current?.isConnected !== false &&
        typeof previousFocusRef.current?.focus === 'function'
      ) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleBackdropKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onCloseRef.current?.();
    } else if (e.key === 'Tab') {
      handleModalTabTrap(e, cardRef.current);
    }
  };

  return (
    <div
      ref={backdropRef}
      className="modal-backdrop"
      onClick={onClose}
      onKeyDown={handleBackdropKeyDown}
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
            <h2 id={titleId} className="card-title-xl">
              {title}
            </h2>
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
