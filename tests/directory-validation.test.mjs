import test from "node:test";
import assert from "node:assert/strict";
import { normalizeDirectoryInput, validateDirectoryInput } from "../lib/directory-validation.mjs";

const validDirectory = {
  name: "Product Hunt",
  website_url: "https://producthunt.com",
  submission_url: "https://www.producthunt.com/posts/new",
  domain_rating: "91.5",
  category: "SaaS",
  pricing_type: "free",
  price: "",
  notes: "Launch submissions",
};

test("accepts a valid free directory and normalizes optional values", () => {
  assert.deepEqual(validateDirectoryInput(validDirectory), {});
  assert.deepEqual(normalizeDirectoryInput(validDirectory), {
    name: "Product Hunt",
    website_url: "https://producthunt.com",
    submission_url: "https://www.producthunt.com/posts/new",
    domain_rating: 91.5,
    category: "SaaS",
    pricing_type: "free",
    price: null,
    notes: "Launch submissions",
  });
});

test("requires name and a valid HTTP website URL", () => {
  const errors = validateDirectoryInput({ ...validDirectory, name: " ", website_url: "javascript:alert(1)" });
  assert.equal(errors.name, "Enter a directory name.");
  assert.equal(errors.website_url, "Enter a valid HTTP or HTTPS website URL.");
  assert.equal(validateDirectoryInput({ ...validDirectory, website_url: "https://user:pass@example.com" }).website_url,
    "Enter a valid HTTP or HTTPS website URL.");
});

test("validates submission URL, rating, paid price, and nonnegative price", () => {
  const errors = validateDirectoryInput({
    ...validDirectory,
    submission_url: "ftp://example.com/submit",
    domain_rating: "100.1",
    pricing_type: "paid",
    price: "-1",
  });
  assert.ok(errors.submission_url);
  assert.ok(errors.domain_rating);
  assert.equal(errors.price, "Price must be zero or greater.");

  assert.ok(validateDirectoryInput({ ...validDirectory, pricing_type: "paid", price: "" }).price);
});

test("rejects overlong name, category, and notes", () => {
  const errors = validateDirectoryInput({
    ...validDirectory,
    name: "x".repeat(161),
    category: "x".repeat(81),
    notes: "x".repeat(5001),
  });
  assert.ok(errors.name);
  assert.ok(errors.category);
  assert.ok(errors.notes);
});
