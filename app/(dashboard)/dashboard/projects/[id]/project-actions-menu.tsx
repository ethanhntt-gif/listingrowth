"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { deleteProjectAction } from "./actions";

export function ProjectActionsMenu({ projectId }: { projectId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function removeProject() {
    setError("");
    startTransition(async () => {
      const result = await deleteProjectAction(projectId);
      if (result.error) setError(result.error);
    });
  }

  return <>
    <details className="project-more-menu">
      <summary aria-label="More project actions"><MoreHorizontal size={18} /></summary>
      <div className="project-more-popover">
        <Link href={`/dashboard/projects/${projectId}/edit`}>Edit project</Link>
        <button type="button" className="project-delete-trigger" onClick={() => setConfirming(true)}><Trash2 size={14} /> Delete project</button>
      </div>
    </details>
    {confirming && <div className="project-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !pending) setConfirming(false); }}>
      <section className="project-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-project-title" aria-describedby="delete-project-description">
        <span className="project-dialog-icon"><Trash2 size={18} /></span>
        <h2 id="delete-project-title">Delete this project?</h2>
        <p id="delete-project-description">This hides the project and its directory listings from client and admin workspaces. Its data remains stored.</p>
        {error && <p className="project-dialog-error" role="alert">{error}</p>}
        <div className="project-dialog-actions"><button type="button" className="button button-light" onClick={() => setConfirming(false)} disabled={pending}>Cancel</button><button type="button" className="button button-danger" onClick={removeProject} disabled={pending}>{pending ? "Deleting…" : "Delete project"}</button></div>
      </section>
    </div>}
  </>;
}
