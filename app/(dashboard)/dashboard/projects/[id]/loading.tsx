export default function ProjectDetailsLoading() {
  return <div className="dashboard-content project-details-content" aria-label="Loading project details">
    <div className="skeleton-subtitle" />
    <div className="project-detail-skeleton-hero"><span className="skeleton-logo" /><span className="skeleton-title" /><span className="skeleton-button" /></div>
    <div className="detail-stats-grid">{Array.from({ length: 5 }, (_, index) => <div className="project-detail-skeleton-card" key={index}><span className="skeleton-logo" /><span className="skeleton-card-title" /></div>)}</div>
    <div className="project-detail-skeleton-table"><span className="skeleton-card-title" /><span className="skeleton-card-copy" /></div>
  </div>;
}
