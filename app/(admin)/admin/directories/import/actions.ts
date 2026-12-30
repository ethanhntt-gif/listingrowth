"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { normalizeDirectoryInput, validateDirectoryInput, type DirectoryInput } from "@/lib/directory-validation.mjs";
import { parseDirectoryCsv } from "@/lib/directory-csv.mjs";

export type CsvImportState = {
  error: string;
  duplicateCount?: number;
  newCount?: number;
  previewReady?: boolean;
  rowErrors?: Array<{ line: number; errors: string[] }>;
};

function directoryUrlKey(value: string) {
  return value.trim().replace(/\/+$/, "").toLowerCase();
}

async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) redirect("/login");
  const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profileError || profile?.role !== "admin") redirect("/dashboard");
  return supabase;
}

async function inspectCsv(formData: FormData) {
  const supabase = await requireAdmin();
  const upload = formData.get("csv");
  if (!(upload instanceof File) || upload.size === 0) return { error: "Choose a CSV file to import." } as const;
  if (upload.size > 2 * 1024 * 1024) return { error: "CSV file must be 2 MB or smaller." } as const;
  if (!upload.name.toLowerCase().endsWith(".csv") && upload.type !== "text/csv") return { error: "Choose a .csv file." } as const;

  const parsed = parseDirectoryCsv(await upload.text());
  if (parsed.error) return { error: parsed.error } as const;
  if (parsed.rows.length > 500) return { error: "Import is limited to 500 directory rows at a time." } as const;

  const rowErrors: Array<{ line: number; errors: string[] }> = [];
  const values = parsed.rows.map(({ line, values: row }) => {
    const input: DirectoryInput = {
      name: row.name ?? "",
      website_url: row.website_url ?? "",
      submission_url: row.submission_url ?? "",
      domain_rating: row.domain_rating ?? "",
      category: row.category ?? "",
      pricing_type: (row.pricing_type || "free").trim().toLowerCase(),
      price: row.price ?? "",
      notes: row.notes ?? "",
    };
    const errors = Object.values(validateDirectoryInput(input));
    if (errors.length) rowErrors.push({ line, errors });
    return { line, key: directoryUrlKey(input.website_url), value: normalizeDirectoryInput(input) };
  });
  if (rowErrors.length) return { error: `${rowErrors.length} row(s) need attention.`, rowErrors } as const;

  // Read in pages so the duplicate check covers catalogs larger than PostgREST's response limit.
  const existingUrls = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("directories").select("website_url").range(from, from + 999);
    if (error) {
      console.error("[Admin directory CSV import] Duplicate check failed", { code: error.code });
      return { error: `Could not check the catalog for duplicates (code ${error.code}). No directories were imported.` } as const;
    }
    for (const directory of data ?? []) existingUrls.add(directoryUrlKey(directory.website_url));
    if (!data || data.length < 1000) break;
  }

  const seenUrls = new Set(existingUrls);
  const newValues: typeof values[number]["value"][] = [];
  let duplicateCount = 0;
  for (const row of values) {
    if (seenUrls.has(row.key)) duplicateCount += 1;
    else {
      seenUrls.add(row.key);
      newValues.push(row.value);
    }
  }
  return { error: "", duplicateCount, newCount: newValues.length, newValues, previewReady: true } as const;
}

export async function previewDirectoriesCsvAction(formData: FormData): Promise<CsvImportState> {
  const result = await inspectCsv(formData);
  if (result.error) return { error: result.error, ...("rowErrors" in result ? { rowErrors: result.rowErrors } : {}) };
  return { error: "", duplicateCount: result.duplicateCount, newCount: result.newCount, previewReady: true };
}

export async function confirmDirectoriesCsvAction(formData: FormData): Promise<CsvImportState> {
  const supabase = await requireAdmin();
  const result = await inspectCsv(formData);
  if (result.error) return { error: result.error, ...("rowErrors" in result ? { rowErrors: result.rowErrors } : {}) };
  const expectedNewCount = Number(formData.get("expectedNewCount"));
  const expectedDuplicateCount = Number(formData.get("expectedDuplicateCount"));
  if (result.newCount !== expectedNewCount || result.duplicateCount !== expectedDuplicateCount) {
    return { error: "The catalog changed since the preview. Review the updated counts and confirm again.", duplicateCount: result.duplicateCount, newCount: result.newCount, previewReady: true };
  }
  if (result.newValues.length === 0) return { error: "There are no new directories to add.", duplicateCount: result.duplicateCount, newCount: 0, previewReady: true };

  const { error } = await supabase.from("directories").insert(result.newValues);
  if (error) {
    console.error("[Admin directory CSV import] Supabase insert failed", { code: error.code });
    return { error: `Import failed (code ${error.code}). No directories were imported.` };
  }
  revalidatePath("/admin/directories");
  redirect(`/admin/directories?imported=${result.newValues.length}`);
}
