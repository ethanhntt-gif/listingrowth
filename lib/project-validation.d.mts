export declare const PROJECT_CATEGORIES: readonly [
  "SaaS",
  "AI Tools",
  "Developer Tools",
  "Marketing",
  "Productivity",
  "Design",
  "Other",
];

export type ProjectFieldErrors = Partial<Record<
  "name" | "website_url" | "description" | "category" | "additional_info" | "logo",
  string
>>;

export declare function validateProjectInput(
  input: {
    name: string;
    website_url: string;
    description: string;
    category: string;
    additional_info: string;
  },
  logo?: { type: string; size: number } | null,
): ProjectFieldErrors;
