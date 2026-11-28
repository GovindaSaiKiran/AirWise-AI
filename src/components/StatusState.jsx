import { AlertCircle, RefreshCw } from 'lucide-react';

/**
 * Standardized loading indicator panel used inside cards and empty view containers.
 * @param {{ message: string }} props
 */
export function LoadingState({ message }) {
  return (
    <div className="status-state-panel">
      <RefreshCw size={22} className="spin-icon status-state-icon" aria-hidden="true" />
      <div>{message}</div>
    </div>
  );
}

/**
 * Standardized error notice panel with optional retry action.
 * @param {{ message: string, onRetry?: () => void }} props
 */
export function ErrorState({ message, onRetry }) {
  return (
    <div className="status-state-panel error">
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
