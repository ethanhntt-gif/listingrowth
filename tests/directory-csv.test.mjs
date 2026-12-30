import test from "node:test";
import assert from "node:assert/strict";
import { parseDirectoryCsv } from "../lib/directory-csv.mjs";

test("parses canonical headers, aliases, commas, and escaped quotes", () => {
  const parsed = parseDirectoryCsv('Directory Name,Website,Submission URL,DR,Pricing Type,Price,Notes\r\n"North, Star",https://example.com,https://example.com/submit,72,paid,19.5,"Says ""hello"", then launch"');
  assert.equal(parsed.error, "");
  assert.deepEqual(parsed.rows[0], {
    line: 2,
    values: {
      name: "North, Star",
      website_url: "https://example.com",
      submission_url: "https://example.com/submit",
      domain_rating: "72",
      pricing_type: "paid",
      price: "19.5",
      notes: 'Says "hello", then launch',
    },
  });
});

test("accepts UTF-8 BOM and quoted multiline cells", () => {
  const parsed = parseDirectoryCsv('\uFEFFname,website_url,notes\nExample,https://example.com,"First line\nSecond line"');
  assert.equal(parsed.error, "");
  assert.equal(parsed.rows[0].line, 2);
  assert.equal(parsed.rows[0].values.notes, "First line\nSecond line");
});

test("rejects missing required headers, duplicate headers, and malformed quotes", () => {
  assert.match(parseDirectoryCsv("name,category\nExample,SaaS").error, /name and website_url/);
  assert.match(parseDirectoryCsv("name,website_url,Website URL\nExample,https://example.com,https://example.org").error, /duplicate/);
  assert.match(parseDirectoryCsv('name,website_url\nExample,"https://example.com').error, /Unclosed quoted/);
});
