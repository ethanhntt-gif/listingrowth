export interface ListingUpdateInput {
  status: string;
  published_url: string;
  submitted_at: string;
  published_at: string;
  notes: string;
}

export type ListingUpdateErrors = Partial<Record<keyof ListingUpdateInput, string>>;

export function validateListingUpdate(input: ListingUpdateInput): ListingUpdateErrors;
export function dateInputToIso(value: string): string | null;
export function isoToDateInput(value: string | null): string;
