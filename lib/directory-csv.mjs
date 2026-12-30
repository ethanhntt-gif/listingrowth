const HEADER_ALIASES = new Map([
  ["directory_name", "name"],
  ["website", "website_url"],
  ["submission", "submission_url"],
  ["submit_url", "submission_url"],
  ["dr", "domain_rating"],
  ["pricing", "pricing_type"],
]);
const ALLOWED_HEADERS = new Set(["name", "website_url", "submission_url", "domain_rating", "category", "pricing_type", "price", "notes"]);

export function parseDirectoryCsv(source) {
  const text = source.replace(/^\uFEFF/, "");
  const records = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  let afterQuote = false;
  let line = 1;
  let recordLine = 1;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (char === '"') { inQuotes = false; afterQuote = true; }
      else { cell += char; if (char === "\n") line += 1; }
      continue;
    }
    if (afterQuote && char !== "," && char !== "\r" && char !== "\n" && char !== " " && char !== "\t") {
      return { error: `Unexpected character after a quoted value near line ${line}.`, headers: [], rows: [] };
    }
    if (char === '"' && cell.trim() === "" && !afterQuote) { cell = ""; inQuotes = true; continue; }
    if (char === ",") { row.push(cell.trim()); cell = ""; afterQuote = false; continue; }
    if (char === "\r" || char === "\n") {
      if (char === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell.trim());
      if (row.some((value) => value !== "")) records.push({ line: recordLine, values: row });
      row = []; cell = ""; afterQuote = false; line += 1; recordLine = line; continue;
    }
    cell += char;
  }
  if (inQuotes) return { error: `Unclosed quoted value starting before line ${line}.`, headers: [], rows: [] };
  if (cell !== "" || row.length > 0) {
    row.push(cell.trim());
    if (row.some((value) => value !== "")) records.push({ line: recordLine, values: row });
  }
  if (records.length < 2) return { error: "CSV needs a header row and at least one directory row.", headers: [], rows: [] };

  const headers = records[0].values.map((header) => {
    const key = header.toLowerCase().trim().replace(/[\s-]+/g, "_");
    const canonical = HEADER_ALIASES.get(key) ?? key;
    return ALLOWED_HEADERS.has(canonical) ? canonical : "";
  });
  if (!headers.includes("name") || !headers.includes("website_url")) {
    return { error: "CSV must include name and website_url columns (or Directory Name and Website).", headers, rows: [] };
  }
  const seen = new Set();
  for (const header of headers) {
    if (!header) continue;
    if (seen.has(header)) return { error: `CSV contains duplicate “${header}” columns.`, headers, rows: [] };
    seen.add(header);
  }

  const rows = records.slice(1).map((record) => {
    const values = {};
    headers.forEach((header, index) => { if (header) values[header] = record.values[index] ?? ""; });
    return { line: record.line, values };
  });
  return { error: "", headers, rows };
}
