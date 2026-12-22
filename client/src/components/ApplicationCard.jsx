import StatusBadge from './StatusBadge.jsx';

function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function ApplicationCard({ application, onEdit, onDelete }) {
  const initial = application.company.trim().charAt(0).toUpperCase() || '?';

  return (
    <article className="application-card">
      <div className="company-avatar" aria-hidden="true">
        {initial}
      </div>

      <div className="application-main">
        <div className="application-title">
          <h3>{application.role}</h3>
          <StatusBadge status={application.status} />
        </div>
        <p className="application-company">
          {application.company}
          {application.location ? ` · ${application.location}` : ''}
        </p>
        <div className="application-meta">
          {application.appliedDate && <span>Applied {formatDate(application.appliedDate)}</span>}
          {application.salary && <span>{application.salary}</span>}
          {application.jobUrl && (
            <a href={application.jobUrl} target="_blank" rel="noreferrer">
              Job posting
            </a>
          )}
        </div>
        {application.notes && <p className="application-notes">{application.notes}</p>}
      </div>

      <div className="application-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onEdit(application)}>
          Edit
        </button>
        <button type="button" className="btn btn-danger-ghost btn-sm" onClick={() => onDelete(application)}>
          Delete
        </button>
      </div>
    </article>
  );
}
