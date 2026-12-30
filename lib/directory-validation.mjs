function validHttpUrl(value) {
  if (!value) return false;
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function validateDirectoryInput(input) {
  const errors = {};
  const name = input.name.trim();
  const websiteUrl = input.website_url.trim();
  const submissionUrl = input.submission_url.trim();
  const ratingText = input.domain_rating.trim();
  const category = input.category.trim();
  const pricingType = input.pricing_type.trim();
  const priceText = input.price.trim();
  const notes = input.notes.trim();

  if (!name) errors.name = "Enter a directory name.";
  else if (name.length > 160) errors.name = "Use 160 characters or fewer.";
  if (!validHttpUrl(websiteUrl)) errors.website_url = "Enter a valid HTTP or HTTPS website URL.";
  if (submissionUrl && !validHttpUrl(submissionUrl)) errors.submission_url = "Enter a valid HTTP or HTTPS submission URL.";
  if (ratingText) {
    const rating = Number(ratingText);
    if (!Number.isFinite(rating) || rating < 0 || rating > 100) errors.domain_rating = "Domain Rating must be between 0 and 100.";
  }
  if (category.length > 80) errors.category = "Use 80 characters or fewer.";
  if (pricingType !== "free" && pricingType !== "paid") errors.pricing_type = "Choose free or paid.";
  if (priceText) {
    const price = Number(priceText);
    if (!Number.isFinite(price) || price < 0) errors.price = "Price must be zero or greater.";
  } else if (pricingType === "paid") {
    errors.price = "Enter the price for a paid directory.";
  }
  if (notes.length > 5000) errors.notes = "Use 5,000 characters or fewer.";

  return errors;
}

export function normalizeDirectoryInput(input) {
  return {
    name: input.name.trim(),
    website_url: input.website_url.trim(),
    submission_url: input.submission_url.trim() || null,
    domain_rating: input.domain_rating.trim() ? Number(input.domain_rating) : null,
    category: input.category.trim() || null,
    pricing_type: input.pricing_type.trim(),
    price: input.pricing_type.trim() === "free" || !input.price.trim() ? null : Number(input.price),
    notes: input.notes.trim() || null,
  };
}
