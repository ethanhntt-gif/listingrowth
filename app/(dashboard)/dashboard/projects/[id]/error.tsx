"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ProjectDetailsError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Project details page failed", error);
  }, [error]);

  return <div className="dashboard-content"><section className="project-load-error" role="alert"><strong>We couldn’t load this project.</strong><p>Refresh to try again. Your project data has not been changed.</p><div className="project-error-actions"><button className="button button-dark button-small" onClick={() => reset()}>Try again</button><Link className="button button-light button-small" href="/dashboard/projects">My projects</Link></div></section></div>;
}
