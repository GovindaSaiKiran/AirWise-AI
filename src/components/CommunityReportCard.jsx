import { MapPin, ThumbsUp } from 'lucide-react';
import { reportTypes } from '../data/community';
import { ReportTypeIcon } from './IconResolver';

/**
 * Community field note card showing report metadata and local confirmation toggle.
 * @param {{ report: object, onConfirm: (id: string) => void }} props - Report card props.
 * @returns {import('react').ReactElement} Community report card.
 */
export function CommunityReportCard({ report, onConfirm }) {
  const typeMeta = reportTypes.find((t) => t.id === report.typeId) || reportTypes[0];

  return (
    <article className="card hack-card">
      <div>
        <div className="flex-row-between gap-10 mb-8">
          <span
            className="badge badge-report-type"
            style={{ color: typeMeta.badgeColor || typeMeta.color }}
          >
            <ReportTypeIcon typeId={report.typeId} size={14} />
            <span>{report.typeLabel}</span>
          </span>
          <span className="text-muted-sm">{report.timeAgo}</span>
        </div>

        <div className="report-card-location">
          <MapPin size={14} color="var(--brand-primary)" aria-hidden="true" />
          <span>{report.zoneName}</span>
          <span className="text-muted-md">· {report.locationDetail}</span>
        </div>

        <p className="text-secondary-md mt-6">{report.note}</p>
      </div>

      <div className="family-card-actions">
        <span className="text-muted-sm">Saved locally on this device</span>
        <button
          type="button"
          aria-pressed={Boolean(report.confirmedByMe)}
          onClick={() => onConfirm(report.id)}
          className={`status-pill-btn ${report.confirmedByMe ? 'active-brand' : ''}`}
        >
          <ThumbsUp size={13} aria-hidden="true" />
          <span>Confirm active ({report.confirmations})</span>
        </button>
      </div>
    </article>
  );
}
