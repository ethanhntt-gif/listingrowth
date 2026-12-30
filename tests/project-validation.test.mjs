import test from "node:test";
import assert from "node:assert/strict";
import { PROJECT_CATEGORIES, validateProjectInput } from "../lib/project-validation.mjs";

const validProject = {
  name: "Northstar Analytics",
  website_url: "https://northstar.example.com",
  description: "Make product analytics easier to understand.",
  category: "SaaS",
  additional_info: "",
};

test("accepts a valid project and all supported categories", () => {
  assert.deepEqual(validateProjectInput(validProject), {});
  assert.equal(PROJECT_CATEGORIES.length, 7);
  for (const category of PROJECT_CATEGORIES) {
    assert.deepEqual(validateProjectInput({ ...validProject, category }), {});
  }
});

test("rejects missing and overlong required fields", () => {
  const errors = validateProjectInput({
    ...validProject,
    name: " ",
    website_url: " ",
    description: "x".repeat(501),
    category: "Unknown",
  });
  assert.equal(errors.name, "Enter a project name.");
  assert.equal(errors.website_url, "Enter your product website.");
  assert.equal(errors.description, "Use 500 characters or fewer.");
  assert.equal(errors.category, "Choose a category.");
});

test("rejects invalid and non-web URLs", () => {
  assert.ok(validateProjectInput({ ...validProject, website_url: "not a URL" }).website_url);
  assert.ok(validateProjectInput({ ...validProject, website_url: "javascript:alert(1)" }).website_url);
});

test("validates optional logo type and size", () => {
  assert.deepEqual(validateProjectInput(validProject, null), {});
  assert.ok(validateProjectInput(validProject, { type: "image/svg+xml", size: 100 }).logo);
  assert.ok(validateProjectInput(validProject, { type: "image/png", size: 2 * 1024 * 1024 + 1 }).logo);
  assert.deepEqual(validateProjectInput(validProject, { type: "image/webp", size: 1000 }), {});
});
