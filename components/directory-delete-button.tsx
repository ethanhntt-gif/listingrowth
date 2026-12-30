"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteDirectoryAction } from "@/app/(admin)/admin/directories/actions";

export function DirectoryDeleteButton({ id, name }: { id: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function remove() {
    setError("");
    startTransition(async () => {
      const result = await deleteDirectoryAction(id);
      if (result.error) setError(result.error);
    });
  }

  return <>
    <button className="admin-icon-button admin-icon-danger" type="button" aria-label={`Delete ${name}`} onClick={() => setConfirming(true)}><Trash2 size={14} /></button>
    {confirming && <div className="admin-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !pending) setConfirming(false); }}><section className="admin-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby={`delete-directory-${id}`}>
      <span className="admin-delete-icon"><Trash2 size={18} /></span><h2 id={`delete-directory-${id}`}>Delete {name}?</h2><p>Directory records that match this name in existing project listings will block deletion, preserving historical publication records. The current listings table has no directory ID relationship.</p>
      {error && <p className="admin-dialog-error" role="alert">{error}</p>}
      <div className="admin-dialog-actions"><button className="button button-light" type="button" onClick={() => setConfirming(false)} disabled={pending}>Cancel</button><button className="button button-danger" type="button" onClick={remove} disabled={pending}>{pending ? "Checking…" : "Delete directory"}</button></div>
    </section></div>}
  </>;
}
