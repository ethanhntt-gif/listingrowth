import type { ProjectCategory } from "@/lib/projects";

export type ProjectFormState = {
  fieldErrors: Partial<Record<"name" | "website_url" | "description" | "category" | "additional_info" | "logo", string>>;
  formError: string;
};

export const initialProjectFormState: ProjectFormState = {
  fieldErrors: {},
  formError: "",
};

export type WebsiteAnalysis = {
  website_url: string;
  name: string;
  description: string;
  category: ProjectCategory;
  additional_info: string;
  logo_url: string;
};

export type WebsiteAnalysisState = {
  data: WebsiteAnalysis | null;
  error: string;
};

export const initialWebsiteAnalysisState: WebsiteAnalysisState = {
  data: null,
  error: "",
};
