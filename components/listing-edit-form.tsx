"use client";

import Link from "next/link";
import { useActionState } from "react";
import { updateListingAction, type ListingFormState } from "@/app/(admin)/admin/projects/[id]/listing-actions";
import { isoToDateInput } from "@/lib/listing-validation.mjs";

type EditableListing = { id: string; status: string; published_url: string | null; submitted_at: string | null; published_at: string | null; notes: string };
const initialState: ListingFormState = { fieldErrors: {}, formError: "" };

function FieldError({ children }: { children?: string }) { return children ? <small className="admin-form-field-error" role="alert">{children}</small> : null; }

export function ListingEditForm({ projectId, listing }: { projectId: string; listing: EditableListing }) {
  const action = updateListingAction.bind(null, projectId, listing.id);
  const [state, formAction, pending] = useActionState(action, initialState);
  const errors = state.fieldErrors ?? {};
  return <form className="admin-listing-edit-form" action={formAction} noValidate>
    <div className="admin-listing-edit-grid">
      <label className="project-field" htmlFor="listing-status"><span>Status <b>*</b></span><select id="listing-status" name="status" defaultValue={listing.status} aria-invalid={Boolean(errors.status)}>{listing.status === "in_progress" && <option value="in_progress">In progress (default)</option>}<option value="pending">Pending</option><option value="published">Published</option><option value="rejected">Rejected</option></select><FieldError>{errors.status}</FieldError></label>
      <label className="project-field" htmlFor="listing-published-url"><span>Published URL</span><input id="listing-published-url" name="published_url" type="url" placeholder="https://directory.com/product" defaultValue={listing.published_url ?? ""} aria-invalid={Boolean(errors.published_url)} /><small>Required when status is Published.</small><FieldError>{errors.published_url}</FieldError></label>
      <label className="project-field" htmlFor="listing-submitted-at"><span>Submitted date</span><input id="listing-submitted-at" name="submitted_at" type="date" defaultValue={isoToDateInput(listing.submitted_at)} aria-invalid={Boolean(errors.submitted_at)} /><FieldError>{errors.submitted_at}</FieldError></label>
      <label className="project-field" htmlFor="listing-published-at"><span>Published date</span><input id="listing-published-at" name="published_at" type="date" defaultValue={isoToDateInput(listing.published_at)} aria-invalid={Boolean(errors.published_at)} /><FieldError>{errors.published_at}</FieldError></label>
      <label className="project-field project-field-full" htmlFor="listing-notes"><span>Internal notes</span><textarea id="listing-notes" name="notes" rows={5} maxLength={5000} defaultValue={listing.notes} aria-invalid={Boolean(errors.notes)} /><small>Only Listingrowth admins can view these notes.</small><FieldError>{errors.notes}</FieldError></label>
    </div>
    {state.formError && <p className="project-form-error" role="alert">{state.formError}</p>}
    <div className="project-form-actions"><Link className="button button-light" href={`/admin/projects/${projectId}`}>Cancel</Link><button className="button button-dark" type="submit" disabled={pending}>{pending ? <><span className="button-spinner" /> Saving…</> : "Save listing"}</button></div>
  </form>;
}
