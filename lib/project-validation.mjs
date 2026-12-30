export const PROJECT_CATEGORIES = [
  "SaaS",
  "AI Tools",
  "Developer Tools",
  "Marketing",
  "Productivity",
  "Design",
  "Other",
];

const validCategories = new Set(PROJECT_CATEGORIES);
const validLogoTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

export function validateProjectInput(input, logo = null) {
  const errors = {};
  const name = input.name.trim();
  const websiteUrl = input.website_url.trim();
  const description = input.description.trim();
  const category = input.category.trim();

  if (!name) errors.name = "Enter a project name.";
  else if (name.length > 100) errors.name = "Use 100 characters or fewer.";

  if (!websiteUrl) {
    errors.website_url = "Enter your product website.";
  } else {
    try {
      const parsed = new URL(websiteUrl);
      if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname.includes(".")) {
        errors.website_url = "Enter a valid website URL, including https://.";
      }
    } catch {
      errors.website_url = "Enter a valid website URL, including https://.";
    }
  }

  if (!description) errors.description = "Add a short description.";
  else if (description.length > 500) errors.description = "Use 500 characters or fewer.";
  if (!validCategories.has(category)) errors.category = "Choose a category.";
  if (input.additional_info.trim().length > 2000) errors.additional_info = "Use 2,000 characters or fewer.";

  if (logo && !validLogoTypes.has(logo.type)) errors.logo = "Use a PNG, JPG, or WebP image.";
  else if (logo && logo.size > 2 * 1024 * 1024) errors.logo = "Choose an image smaller than 2 MB.";

  return errors;
}
