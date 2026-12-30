"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ImagePlus } from "lucide-react";
import { initialProjectFormState } from "@/lib/project-form-state";
import { PROJECT_CATEGORIES, type Project } from "@/lib/projects";
import { updateProjectAction } from "./actions";

function FieldError({ id, children }: { id: string; children?: string }) {
  return children ? <p id={id} className="project-field-error" role="alert">{children}</p> : null;
}

export function ProjectEditForm({ project }: { project: Project }) {
  const updateAction = updateProjectAction.bind(null, project.id);
  const [state, formAction, pending] = useActionState(updateAction, initialProjectFormState);
  const errors = state?.fieldErrors ?? {};

  return <form action={formAction} className="project-form project-edit-form" noValidate>
    <div className="project-form-section">
      <div className="form-section-heading"><span>01</span><div><h2>Project details</h2><p>Update the information used for your directory listings.</p></div></div>
      <div className="project-fields-grid">
        <label className="project-field project-field-full" htmlFor="edit-project-name"><span>Project name <b>*</b></span><input id="edit-project-name" name="name" type="text" maxLength={100} defaultValue={project.name} required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "edit-name-error" : undefined} /><FieldError id="edit-name-error">{errors.name}</FieldError></label>
        <label className="project-field project-field-full" htmlFor="edit-project-website"><span>Website URL <b>*</b></span><input id="edit-project-website" name="website_url" type="url" inputMode="url" defaultValue={project.website_url} required aria-invalid={Boolean(errors.website_url)} aria-describedby={errors.website_url ? "edit-website-error" : undefined} /><FieldError id="edit-website-error">{errors.website_url}</FieldError></label>
        <label className="project-field project-field-full" htmlFor="edit-project-description"><span>Short description <b>*</b></span><textarea id="edit-project-description" name="description" rows={4} maxLength={500} defaultValue={project.description} required aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? "edit-description-error" : "edit-description-hint"} /><small id="edit-description-hint">Up to 500 characters.</small><FieldError id="edit-description-error">{errors.description}</FieldError></label>
        <label className="project-field" htmlFor="edit-project-category"><span>Category <b>*</b></span><select id="edit-project-category" name="category" defaultValue={project.category} required aria-invalid={Boolean(errors.category)} aria-describedby={errors.category ? "edit-category-error" : undefined}><option value="" disabled>Select a category</option>{PROJECT_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select><FieldError id="edit-category-error">{errors.category}</FieldError></label>
        <label className="project-field" htmlFor="edit-project-logo"><span>Project logo <em>Optional</em></span><span className="project-file-control">{project.logo_url ? <img className="project-file-preview" src={project.logo_url} alt="Current project logo" /> : <ImagePlus size={17} />}<span><strong>Replace logo</strong><small>PNG, JPG or WebP · up to 2 MB</small></span><input id="edit-project-logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" aria-invalid={Boolean(errors.logo)} aria-describedby={errors.logo ? "edit-logo-error" : "edit-logo-hint"} /></span><small id="edit-logo-hint">Leave empty to keep the current logo.</small><FieldError id="edit-logo-error">{errors.logo}</FieldError></label>
        <label className="project-field project-field-full" htmlFor="edit-project-additional"><span>Additional information <em>Optional</em></span><textarea id="edit-project-additional" name="additional_info" rows={4} maxLength={2000} defaultValue={project.additional_info ?? ""} aria-invalid={Boolean(errors.additional_info)} aria-describedby={errors.additional_info ? "edit-additional-error" : "edit-additional-hint"} /><small id="edit-additional-hint">Up to 2,000 characters.</small><FieldError id="edit-additional-error">{errors.additional_info}</FieldError></label>
      </div>
    </div>
    {state?.formError && <p className="project-form-error" role="alert">{state.formError}</p>}
    <div className="project-form-actions"><Link className="button button-light" href={`/dashboard/projects/${project.id}`}>Cancel</Link><button className="button button-dark" type="submit" disabled={pending}>{pending ? <><span className="button-spinner" /> Saving…</> : "Save changes"}</button></div>
  </form>;
}
