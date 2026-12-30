"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  confirmDirectoriesCsvAction,
  previewDirectoriesCsvAction,
  type CsvImportState,
} from "@/app/(admin)/admin/directories/import/actions";

const initialState: CsvImportState = { error: "" };

export function DirectoryCsvImportForm() {
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<CsvImportState>(initialState);
  const [pending, setPending] = useState(false);

  async function handlePreview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || pending) return;
    setPending(true);
    const formData = new FormData();
    formData.set("csv", file);
    setState(await previewDirectoriesCsvAction(formData));
    setPending(false);
  }

  async function handleConfirm() {
    if (!file || pending) return;
    setPending(true);
    const formData = new FormData();
    formData.set("csv", file);
    formData.set("expectedNewCount", String(state.newCount ?? 0));
    formData.set("expectedDuplicateCount", String(state.duplicateCount ?? 0));
    setState(await confirmDirectoriesCsvAction(formData));
    setPending(false);
  }

  return <form onSubmit={handlePreview} className="admin-directory-import-form">
    <label className="admin-csv-dropzone" htmlFor="directory-csv"><span className="admin-csv-icon">CSV</span><strong>Choose a CSV file</strong><span>UTF-8 CSV, up to 2 MB and 500 directory rows.</span><input id="directory-csv" name="csv" type="file" accept=".csv,text/csv" required onChange={(event) => { setFile(event.currentTarget.files?.[0] ?? null); setState(initialState); }} /></label>
    <p className="admin-csv-hint">Required columns: <code>name</code> and <code>website_url</code>. Optional: <code>submission_url</code>, <code>domain_rating</code>, <code>category</code>, <code>pricing_type</code>, <code>price</code>, <code>notes</code>.</p>
    <p className="admin-csv-hint">First check the number of duplicate and new directories. Only new directories will be added after confirmation.</p>
    {state.error && <div className="admin-inline-error" role="alert">{state.error}</div>}
    {state.rowErrors?.length ? <div className="admin-csv-errors"><strong>Fix these rows and upload again:</strong><ul>{state.rowErrors.map((item) => <li key={item.line}>Row {item.line}: {item.errors.join(" ")}</li>)}</ul></div> : null}
    {state.previewReady && <div className="admin-csv-errors" role="status"><strong>Import preview</strong><p>Duplicates: {state.duplicateCount ?? 0}</p><p>New directories: {state.newCount ?? 0}</p></div>}
    <div className="project-form-actions"><Link className="button button-light" href="/admin/directories">Cancel</Link>{state.previewReady && (state.newCount ?? 0) > 0 ? <button className="button button-dark" type="button" onClick={handleConfirm} disabled={pending}>{pending ? <><span className="button-spinner" /> Adding…</> : `Add ${state.newCount} new ${state.newCount === 1 ? "directory" : "directories"}`}</button> : <button className="button button-dark" type="submit" disabled={pending || !file}>{pending ? <><span className="button-spinner" /> Checking…</> : "Check CSV"}</button>}</div>
  </form>;
}
