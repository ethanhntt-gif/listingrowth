import type { DirectoryFormState, DirectoryPricingType } from "./directories";

export interface DirectoryInput {
  name: string;
  website_url: string;
  submission_url: string;
  domain_rating: string;
  category: string;
  pricing_type: string;
  price: string;
  notes: string;
}

export type DirectoryInputErrors = NonNullable<DirectoryFormState["fieldErrors"]>;
export type NormalizedDirectoryInput = {
  name: string;
  website_url: string;
  submission_url: string | null;
  domain_rating: number | null;
  category: string | null;
  pricing_type: DirectoryPricingType;
  price: number | null;
  notes: string | null;
};

export function validateDirectoryInput(input: DirectoryInput): DirectoryInputErrors;
export function normalizeDirectoryInput(input: DirectoryInput): NormalizedDirectoryInput;
