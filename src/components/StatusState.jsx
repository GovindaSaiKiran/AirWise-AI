import { AlertCircle, RefreshCw } from 'lucide-react';

/**
 * Standardized loading indicator panel used inside cards and empty view containers.
 * @param {{ message: string }} props - Loading state message.
 * @returns {import('react').ReactElement} Accessible status region.
 */
export function LoadingState({ message }) {
  return (
    <div className="status-state-panel" role="status" aria-live="polite">
      <RefreshCw size={22} className="spin-icon status-state-icon" aria-hidden="true" />
      <div>{message}</div>
    </div>
  );
}

/**
 * Standardized error notice panel with optional retry action.
 * @param {{ message: string, onRetry?: () => void }} props - Error message and optional retry callback.
 * @returns {import('react').ReactElement} Accessible alert region.
 */
export function ErrorState({ message, onRetry }) {
  return (
    <div className="status-state-panel error" role="alert">
      <AlertCircle size={26} className="status-state-icon" aria-hidden="true" />
      <div className="card-title-md">{message}</div>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm mt-12" onClick={onRetry}>
          <RefreshCw size={14} aria-hidden="true" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}

/**
 * Reusable empty-state panel with icon, sequential heading level, description, and optional action.
 * @param {{
 *   icon: import('react').ReactNode,
 *   title: string,
 *   description: string,
 *   headingLevel?: 'h2' | 'h3',
 *   titleClassName?: string,
 *   action?: import('react').ReactNode
 * }} props - Empty state card configuration.
 * @returns {import('react').ReactElement} Empty state card.
 */
export function EmptyStateCard({
  icon,
  title,
  description,
  headingLevel = 'h3',
  titleClassName = 'card-title-lg',
  action = null,
}) {
  const HeadingTag = headingLevel === 'h2' ? 'h2' : 'h3';
  return (
    <div className="card empty-state-card">
      <div className="empty-state-icon" aria-hidden="true">
        {icon}
      </div>
      <div>
        <HeadingTag className={titleClassName}>{title}</HeadingTag>
        <p className="text-secondary-lg mt-4 empty-state-desc">{description}</p>
      </div>
      {action}
    </div>
  );
}
