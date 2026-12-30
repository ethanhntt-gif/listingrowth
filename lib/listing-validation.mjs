const VALID_STATUSES = new Set(["pending", "in_progress", "published", "rejected"]);

export function validateListingUpdate(input) {
  const errors = {};
  if (!VALID_STATUSES.has(input.status)) errors.status = "Choose a valid listing status.";
  const publishedUrl = input.published_url.trim();
  if (publishedUrl) {
    try {
      const url = new URL(publishedUrl);
      if (!["http:", "https:"].includes(url.protocol) || !url.hostname || url.username || url.password) errors.published_url = "Enter a valid HTTP or HTTPS URL.";
    } catch { errors.published_url = "Enter a valid HTTP or HTTPS URL."; }
  } else if (input.status === "published") {
    errors.published_url = "Add the published page URL before marking this listing as published.";
  }
  for (const field of ["submitted_at", "published_at"]) {
    const value = input[field].trim();
    if (value) {
      const parsed = new Date(`${value}T00:00:00.000Z`);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) errors[field] = "Enter a valid date.";
    }
  }
  if (input.notes.trim().length > 5000) errors.notes = "Use 5,000 characters or fewer.";
  return errors;
}

export function dateInputToIso(value) {
  return value.trim() ? `${value.trim()}T00:00:00.000Z` : null;
}

export function isoToDateInput(value) {
  return value ? value.slice(0, 10) : "";
}
