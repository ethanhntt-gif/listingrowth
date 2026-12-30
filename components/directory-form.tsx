"use client";

import Link from "next/link";
import { useActionState } from "react";
import { initialDirectoryFormState, type Directory } from "@/lib/directories";
import { PROJECT_CATEGORIES } from "@/lib/projects";
import { createDirectoryAction, updateDirectoryAction } from "@/app/(admin)/admin/directories/actions";

function FieldError({ id, children }: { id: string; children?: string }) {
  return children ? <p id={id} className="project-field-error" role="alert">{children}</p> : null;
}

export function DirectoryForm({ directory }: { directory?: Directory }) {
  const formActionToUse = directory
    ? updateDirectoryAction.bind(null, directory.id)
    : createDirectoryAction;
  const [state, formAction, pending] = useActionState(formActionToUse, initialDirectoryFormState);
  const errors = state?.fieldErrors ?? {};

  return <form action={formAction} className="admin-directory-form" noValidate>
    <div className="admin-directory-form-grid">
      <label className="project-field" htmlFor="directory-name"><span>Directory name <b>*</b></span><input id="directory-name" name="name" type="text" maxLength={160} defaultValue={directory?.name ?? ""} required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "directory-name-error" : undefined} /><FieldError id="directory-name-error">{errors.name}</FieldError></label>
      <label className="project-field" htmlFor="directory-category"><span>Category <em>Optional</em></span><select id="directory-category" name="category" defaultValue={directory?.category ?? ""} aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? "directory-category-error" : undefined}><option value="">Select a category</option>{PROJECT_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select><FieldError id="directory-category-error">{errors.category}</FieldError></label>
      <label className="project-field project-field-full" htmlFor="directory-website"><span>Website URL <b>*</b></span><input id="directory-website" name="website_url" type="url" inputMode="url" placeholder="https://directory.com" defaultValue={directory?.website_url ?? ""} required aria-invalid={Boolean(errors.website_url)} aria-describedby={errors.website_url ? "directory-website-error" : undefined} /><FieldError id="directory-website-error">{errors.website_url}</FieldError></label>
      <label className="project-field project-field-full" htmlFor="directory-submission"><span>Submission URL <em>Optional</em></span><input id="directory-submission" name="submission_url" type="url" inputMode="url" placeholder="https://directory.com/submit" defaultValue={directory?.submission_url ?? ""} aria-invalid={Boolean(errors.submission_url)} aria-describedby={errors.submission_url ? "directory-submission-error" : undefined} /><FieldError id="directory-submission-error">{errors.submission_url}</FieldError></label>
      <label className="project-field" htmlFor="directory-dr"><span>Domain Rating <em>Optional</em></span><input id="directory-dr" name="domain_rating" type="number" min="0" max="100" step="0.01" placeholder="0–100" defaultValue={directory?.domain_rating ?? ""} aria-invalid={Boolean(errors.domain_rating)} aria-describedby={errors.domain_rating ? "directory-dr-error" : "directory-dr-hint"} /><small id="directory-dr-hint">Enter a value from 0 to 100.</small><FieldError id="directory-dr-error">{errors.domain_rating}</FieldError></label>
      <label className="project-field" htmlFor="directory-pricing-type"><span>Pricing type <b>*</b></span><select id="directory-pricing-type" name="pricing_type" defaultValue={directory?.pricing_type ?? "free"} aria-invalid={Boolean(errors.pricing_type)} aria-describedby={errors.pricing_type ? "directory-pricing-error" : undefined}><option value="free">Free</option><option value="paid">Paid</option></select><FieldError id="directory-pricing-error">{errors.pricing_type}</FieldError></label>
      <label className="project-field" htmlFor="directory-price"><span>Price <em>Optional for free</em></span><input id="directory-price" name="price" type="number" min="0" step="0.01" placeholder="0.00" defaultValue={directory?.price ?? ""} aria-invalid={Boolean(errors.price)} aria-describedby={errors.price ? "directory-price-error" : "directory-price-hint"} /><small id="directory-price-hint">Required when pricing type is paid.</small><FieldError id="directory-price-error">{errors.price}</FieldError></label>
      <label className="project-field project-field-full" htmlFor="directory-notes"><span>Notes <em>Optional</em></span><textarea id="directory-notes" name="notes" rows={5} maxLength={5000} defaultValue={directory?.notes ?? ""} aria-invalid={Boolean(errors.notes)} aria-describedby={errors.notes ? "directory-notes-error" : "directory-notes-hint"} /><small id="directory-notes-hint">Private notes for the Listingrowth admin team.</small><FieldError id="directory-notes-error">{errors.notes}</FieldError></label>
    </div>
    {state?.formError && <p className="project-form-error" role="alert">{state.formError}</p>}
    <div className="project-form-actions"><Link className="button button-light" href="/admin/directories">Cancel</Link><button className="button button-dark" type="submit" disabled={pending}>{pending ? <><span className="button-spinner" /> Saving…</> : directory ? "Save changes" : "Create directory"}</button></div>
  </form>;
}
