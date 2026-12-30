export interface ParsedDirectoryCsvRow {
  line: number;
  values: Record<string, string>;
}

export function parseDirectoryCsv(source: string): {
  error: string;
  headers: string[];
  rows: ParsedDirectoryCsvRow[];
};
