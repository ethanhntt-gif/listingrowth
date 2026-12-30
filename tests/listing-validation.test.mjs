import test from "node:test";
import assert from "node:assert/strict";
import { dateInputToIso, isoToDateInput, validateListingUpdate } from "../lib/listing-validation.mjs";

const validListing = {
  status: "in_progress",
  published_url: "",
  submitted_at: "2026-12-29",
  published_at: "",
  notes: "Waiting for review",
};

test("accepts non-published statuses without a published URL", () => {
  assert.deepEqual(validateListingUpdate(validListing), {});
  assert.deepEqual(validateListingUpdate({ ...validListing, status: "pending" }), {});
});

test("requires a safe published URL when status is published", () => {
  assert.ok(validateListingUpdate({ ...validListing, status: "published" }).published_url);
  assert.ok(validateListingUpdate({ ...validListing, status: "published", published_url: "javascript:alert(1)" }).published_url);
  assert.deepEqual(validateListingUpdate({ ...validListing, status: "published", published_url: "https://directory.example/product" }), {});
});

test("validates status, dates, and note length", () => {
  const errors = validateListingUpdate({ ...validListing, status: "unknown", submitted_at: "2026-02-31", notes: "x".repeat(5001) });
  assert.ok(errors.status);
  assert.ok(errors.submitted_at);
  assert.ok(errors.notes);
});

test("converts dates between form and database representations", () => {
  assert.equal(dateInputToIso("2026-12-29"), "2026-12-29T00:00:00.000Z");
  assert.equal(dateInputToIso(""), null);
  assert.equal(isoToDateInput("2026-12-29T00:00:00.000Z"), "2026-12-29");
});
