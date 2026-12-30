"use client";

export default function ProjectsError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <div className="dashboard-content"><section className="project-load-error" role="alert"><strong>Something went wrong while loading projects.</strong><p>Try again. If this keeps happening, check that the latest Supabase migration has been applied.</p><button className="button button-light button-small" onClick={reset}>Try again</button></section></div>;
}
