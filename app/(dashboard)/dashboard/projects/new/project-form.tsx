"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { ArrowLeft, ImagePlus, Sparkles } from "lucide-react";
import { analyzeWebsiteAction, createProjectAction } from "../actions";
import { initialProjectFormState, initialWebsiteAnalysisState } from "@/lib/project-form-state";
import { PROJECT_CATEGORIES } from "@/lib/projects";
import type { Directory } from "@/lib/directories";

function FieldError({ id, children }: { id: string; children?: string }) {
  return children ? <p id={id} className="project-field-error" role="alert">{children}</p> : null;
}

type ProjectDetails = {
  name: string;
  description: string;
  category: string;
  additional_info: string;
};

export function ProjectForm({ aiConfigured, directories }: { aiConfigured: boolean; directories: Directory[] }) {
  const [state, action, pending] = useActionState(createProjectAction, initialProjectFormState);
  const [analysis, analyzeAction, analyzing] = useActionState(analyzeWebsiteAction, initialWebsiteAnalysisState);
  const [step, setStep] = useState<"source" | "details" | "directories">("source");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [details, setDetails] = useState<ProjectDetails>({ name: "", description: "", category: "", additional_info: "" });
  const [selectedDirectoryIds, setSelectedDirectoryIds] = useState<string[]>([]);
  const [directorySearch, setDirectorySearch] = useState("");
  const fieldErrors = state?.fieldErrors ?? {};
  const formError = state?.formError ?? "";

  useEffect(() => {
    if (!analysis.data) return;
    setWebsiteUrl(analysis.data.website_url);
    setDetails({
      name: analysis.data.name,
      description: analysis.data.description,
      category: analysis.data.category,
      additional_info: analysis.data.additional_info,
    });
    setStep("details");
  }, [analysis.data]);

  function updateDetail(field: keyof ProjectDetails, value: string) {
    setDetails((current) => ({ ...current, [field]: value }));
  }

  const visibleDirectories = directories.filter((directory) =>
    `${directory.name} ${directory.website_url} ${directory.category ?? ""}`.toLowerCase().includes(directorySearch.trim().toLowerCase()),
  );

  function toggleDirectory(directoryId: string) {
    setSelectedDirectoryIds((current) => current.includes(directoryId)
      ? current.filter((id) => id !== directoryId)
      : [...current, directoryId]);
  }

  let logoPreview = "";
  try {
    const parsed = new URL(websiteUrl);
    if (["http:", "https:"].includes(parsed.protocol) && parsed.hostname.includes(".")) {
      logoPreview = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=128`;
    }
  } catch {
    logoPreview = "";
  }

  return <div className="project-form-page">
    <Link className="project-back-link" href="/dashboard/projects"><ArrowLeft size={15} /> Back to projects</Link>
    <div className="project-form-heading"><span className="section-kicker">YOUR WORKSPACE</span><h1>Add a project</h1><p>Add your product and choose directories for its listing plan.</p></div>
    <ol className="project-wizard-progress" aria-label="Project creation steps">
      <li className={step === "source" ? "is-active" : "is-complete"}><span>01</span><div><strong>Website</strong><small>Analyze or start manually</small></div></li>
      <li className={step === "details" ? "is-active" : step === "directories" ? "is-complete" : ""}><span>02</span><div><strong>Project details</strong><small>Review and edit information</small></div></li>
      <li className={step === "directories" ? "is-active" : ""}><span>03</span><div><strong>Choose listings</strong><small>Select directories for this project</small></div></li>
    </ol>

    <form action={action} className="project-form" noValidate>
      <input type="hidden" name="directory_ids" value={JSON.stringify(selectedDirectoryIds)} />
      <section className="project-form-section" hidden={step !== "source"}>
        <div className="form-section-heading"><span>01</span><div><h2>Start with your website</h2><p>AI can read the public site and suggest project details for you.</p></div></div>
        <div className="project-fields-grid project-source-grid">
          <label className="project-field project-field-full" htmlFor="project-website-source"><span>Website URL <b>*</b></span><input id="project-website-source" name="website_url" type="url" inputMode="url" placeholder="https://yourproduct.com" value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} disabled={step !== "source"} aria-invalid={Boolean(fieldErrors.website_url)} aria-describedby={fieldErrors.website_url ? "website-error-source" : undefined} /><FieldError id="website-error-source">{fieldErrors.website_url}</FieldError></label>
          <div className="project-wizard-options">
            <button className="button button-dark" formAction={analyzeAction} type="submit" disabled={analyzing || !aiConfigured}><Sparkles size={15} />{analyzing ? "Analyzing website…" : "Analyze with AI"}</button>
            <span>or</span>
            <button className="button button-light" type="button" onClick={() => setStep("details")} disabled={analyzing}>Add manually</button>
          </div>
          {!aiConfigured && <p className="ai-config-hint">Add <code>DEEPSEEK_API_KEY</code> to enable AI analysis. You can still add the project manually.</p>}
          {analysis.error && <p className="project-field-error" role="alert">{analysis.error}</p>}
        </div>
      </section>

      <section className="project-form-section" hidden={step !== "details"}>
        <div className="form-section-heading"><span>02</span><div><h2>Review project details</h2><p>{analysis.data ? "AI filled in a first draft. You can edit every field." : "Enter your project information below."}</p></div></div>
        <div className="project-fields-grid">
          <label className="project-field project-field-full" htmlFor="project-website-details"><span>Website URL <b>*</b></span><input id="project-website-details" name="website_url" type="url" inputMode="url" placeholder="https://yourproduct.com" value={websiteUrl} onChange={(event) => setWebsiteUrl(event.target.value)} disabled={step === "source"} required aria-invalid={Boolean(fieldErrors.website_url)} aria-describedby={fieldErrors.website_url ? "website-error-details" : undefined} /><FieldError id="website-error-details">{fieldErrors.website_url}</FieldError></label>
          <label className="project-field project-field-full" htmlFor="project-name"><span>Project name <b>*</b></span><input id="project-name" name="name" type="text" autoComplete="organization" placeholder="e.g. Northstar Analytics" maxLength={100} required value={details.name} onChange={(event) => updateDetail("name", event.target.value)} disabled={step === "source"} aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? "name-error" : undefined} /><FieldError id="name-error">{fieldErrors.name}</FieldError></label>
          <label className="project-field project-field-full" htmlFor="project-description"><span>Short description <b>*</b></span><textarea id="project-description" name="description" rows={4} maxLength={500} placeholder="What does your product help people do?" required value={details.description} onChange={(event) => updateDetail("description", event.target.value)} disabled={step === "source"} aria-invalid={Boolean(fieldErrors.description)} aria-describedby={fieldErrors.description ? "description-error" : "description-hint"} /><small id="description-hint">A clear sentence or two works best. Up to 500 characters.</small><FieldError id="description-error">{fieldErrors.description}</FieldError></label>
          <label className="project-field" htmlFor="project-category"><span>Category <b>*</b></span><select id="project-category" name="category" value={details.category} onChange={(event) => updateDetail("category", event.target.value)} disabled={step === "source"} required aria-invalid={Boolean(fieldErrors.category)} aria-describedby={fieldErrors.category ? "category-error" : undefined}><option value="" disabled>Select a category</option>{PROJECT_CATEGORIES.map((category) => <option key={category} value={category}>{category}</option>)}</select><FieldError id="category-error">{fieldErrors.category}</FieldError></label>
          <label className="project-field" htmlFor="project-logo"><span>Project logo <em>Optional</em></span><span className="project-file-control">{logoPreview ? <img className="project-file-preview" src={logoPreview} alt="Website icon preview" /> : <ImagePlus size={17} />}<span><strong>{logoPreview ? "Website icon detected" : "Choose an image"}</strong><small>{logoPreview ? "Used automatically unless you upload another" : "PNG, JPG or WebP · up to 2 MB"}</small></span><input id="project-logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" disabled={step === "source"} aria-invalid={Boolean(fieldErrors.logo)} aria-describedby={fieldErrors.logo ? "logo-error" : "logo-hint"} /></span><small id="logo-hint">The website icon is used automatically. Upload an image here to replace it.</small><FieldError id="logo-error">{fieldErrors.logo}</FieldError></label>
          <label className="project-field project-field-full" htmlFor="project-additional"><span>Additional information <em>Optional</em></span><textarea id="project-additional" name="additional_info" rows={3} maxLength={2000} placeholder="Anything else we should know about your product?" value={details.additional_info} onChange={(event) => updateDetail("additional_info", event.target.value)} disabled={step === "source"} aria-invalid={Boolean(fieldErrors.additional_info)} aria-describedby={fieldErrors.additional_info ? "additional-error" : "additional-hint"} /><small id="additional-hint">Add context that may help with future directory submissions.</small><FieldError id="additional-error">{fieldErrors.additional_info}</FieldError></label>
        </div>
      </section>

      <section className="project-form-section" hidden={step !== "directories"}>
        <div className="form-section-heading"><span>03</span><div><h2>Choose directories</h2><p>Select the directories you want us to track for this project. You can leave them unselected.</p></div></div>
        {directories.length ? <div className="project-directory-picker">
          <label className="project-field" htmlFor="project-directory-search"><span>Search directories</span><input id="project-directory-search" type="search" placeholder="Search by name, website, or category" value={directorySearch} onChange={(event) => setDirectorySearch(event.target.value)} /></label>
          <p className="project-directory-count">{selectedDirectoryIds.length} selected · showing {visibleDirectories.length} of {directories.length}</p>
          <div className="project-directory-options">{visibleDirectories.map((directory) => <label className="project-directory-option" key={directory.id}><input type="checkbox" checked={selectedDirectoryIds.includes(directory.id)} onChange={() => toggleDirectory(directory.id)} /><span><strong>{directory.name}</strong><small>{directory.website_url}{directory.category ? ` · ${directory.category}` : ""}</small></span><em>{directory.pricing_type === "paid" ? directory.price == null ? "Paid" : `$${directory.price}` : "Free"}</em></label>)}</div>
          {!visibleDirectories.length && <p className="project-directory-empty">No directories match that search.</p>}
        </div> : <p className="project-directory-empty">The directory catalog is empty. You can create the project now and choose listings later.</p>}
      </section>

      {formError && <p className="project-form-error" role="alert">{formError}</p>}
      {step === "details" && <div className="project-form-actions"><button className="button button-light" type="button" onClick={() => setStep("source")} disabled={pending}>Back</button><Link className="button button-light" href="/dashboard/projects">Cancel</Link><button className="button button-dark" type="button" onClick={() => setStep("directories")} disabled={pending}>Choose listings</button></div>}
      {step === "directories" && <div className="project-form-actions"><button className="button button-light" type="button" onClick={() => setStep("details")} disabled={pending}>Back</button><Link className="button button-light" href="/dashboard/projects">Cancel</Link><button className="button button-dark" type="submit" disabled={pending}>{pending ? <><span className="button-spinner" /> Saving project…</> : `Create project${selectedDirectoryIds.length ? ` with ${selectedDirectoryIds.length} listings` : ""}`}</button></div>}
    </form>
  </div>;
}
