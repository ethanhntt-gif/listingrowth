export type DirectoryPricingType = "free" | "paid";

export type Directory = {
  id: string;
  name: string;
  website_url: string;
  submission_url: string | null;
  domain_rating: number | null;
  category: string | null;
  pricing_type: DirectoryPricingType;
  price: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type DirectoryFormState = {
  fieldErrors: Partial<Record<"name" | "website_url" | "submission_url" | "domain_rating" | "category" | "pricing_type" | "price" | "notes", string>>;
  formError: string;
};

export const initialDirectoryFormState: DirectoryFormState = { fieldErrors: {}, formError: "" };
