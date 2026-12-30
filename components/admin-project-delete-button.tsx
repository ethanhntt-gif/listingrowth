"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteProjectAction } from "@/app/(admin)/admin/projects/[id]/actions";

export function AdminProjectDeleteButton({ projectId }: { projectId: string }) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function removeProject() {
    if (!window.confirm("Delete this project? It will be hidden from both admin and client workspaces; its data will remain stored.")) return;
    setError("");
    startTransition(async () => {
      const result = await deleteProjectAction(projectId);
      if (result.error) setError(result.error);
    });
  }

  return <div className="admin-project-delete-control"><button className="button button-light button-small" type="button" onClick={removeProject} disabled={pending}><Trash2 size={14} />{pending ? "Deleting…" : "Delete project"}</button>{error && <p className="admin-inline-error" role="alert">{error}</p>}</div>;
}
