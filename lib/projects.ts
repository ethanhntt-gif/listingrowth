import { PROJECT_CATEGORIES } from "./project-validation.mjs";

export { PROJECT_CATEGORIES };

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export type Project = {
  id: string;
  name: string;
  website_url: string;
  description: string;
  category: string;
  logo_url: string | null;
  additional_info?: string;
  created_at: string;
};
