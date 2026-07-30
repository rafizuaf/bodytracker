import {
  METRICS,
  type MetricKey,
  METRIC_KEYS,
} from "@/lib/metrics/registry";

export type ParsedMetrics = Partial<Record<MetricKey, number>>;

export interface ParseResult {
  metrics: ParsedMetrics;
  date?: string;
  unmatched: string[];
}

const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

function normalizeLabel(label: string): string {
  return label
    .toLowerCase()
    .replace(/[%]/g, " percent ")
    .replace(/[^a-z0-9\s/-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const aliasMap = new Map<string, MetricKey>();
for (const key of METRIC_KEYS) {
  const def = METRICS[key];
  for (const alias of def.aliases) {
    aliasMap.set(normalizeLabel(alias), key);
  }
  aliasMap.set(normalizeLabel(def.label), key);
  aliasMap.set(normalizeLabel(def.short), key);
}

function matchKey(label: string): MetricKey | undefined {
  const n = normalizeLabel(label);
  if (aliasMap.has(n)) return aliasMap.get(n);

  // fuzzy: contains alias
  for (const [alias, key] of aliasMap) {
    if (n.includes(alias) || alias.includes(n)) return key;
  }
  return undefined;
}

function parseNumber(raw: string): number | undefined {
  const cleaned = raw
    .replace(/,/g, "")
    // strip units, including common typos like "xm" for "cm"
    .replace(
      /\s*(kg|cm|xm|kcal|kcal\/day|%|percent|kgs?|cms?)\s*$/i,
      "",
    )
    .trim();
  const m = cleaned.match(/-?\d+(\.\d+)?/);
  if (!m) return undefined;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : undefined;
}

function parseDate(text: string): string | undefined {
  // ISO
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  // 29 July 2026 / July 29, 2026 / 29/07/2026
  const named = text.match(
    /\b(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\b|\b([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})\b/,
  );
  if (named) {
    let day: number;
    let monthName: string;
    let year: number;
    if (named[1]) {
      day = Number(named[1]);
      monthName = named[2];
      year = Number(named[3]);
    } else {
      monthName = named[4];
      day = Number(named[5]);
      year = Number(named[6]);
    }
    const month = MONTHS[monthName.toLowerCase()];
    if (month) {
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }

  const slash = text.match(/\b(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})\b/);
  if (slash) {
    const d = Number(slash[1]);
    const m = Number(slash[2]);
    const y = Number(slash[3]);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    }
  }

  return undefined;
}

/**
 * Parse device readout text into metric values.
 * Supports newline "label: value" lines, single-line dumps with many
 * "label: value" pairs, and "label value" lines without a colon.
 */
export function parseDeviceText(text: string): ParseResult {
  const metrics: ParsedMetrics = {};
  const unmatched: string[] = [];
  const date = parseDate(text);

  // Prefer extracting all "label: value[+unit]" pairs (works for one-liners too)
  const pairRe =
    /([A-Za-z][A-Za-z0-9\s/%.-]{0,48}?)\s*:\s*(-?\d+(?:\.\d+)?)\s*(kg|cm|xm|kcal|%|percent)?/gi;
  let match: RegExpExecArray | null;
  let pairCount = 0;
  while ((match = pairRe.exec(text)) !== null) {
    const label = match[1].trim();
    if (/^date$/i.test(label)) continue;
    const valuePart = match[2] + (match[3] ?? "");
    const key = matchKey(label);
    const value = parseNumber(valuePart);
    if (!key || value == null) {
      unmatched.push(`${label}: ${valuePart}`);
      continue;
    }
    metrics[key] = value;
    pairCount += 1;
  }

  // Also handle colon-less lines like "FFMI 18.4" / "weight 57.2kg"
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    if (line.includes(":")) continue; // already covered by pairRe
    if (parseDate(line)) {
      const leftover = line.replace(parseDate(line)!, "");
      if (!/-?\d+(\.\d+)?/.test(leftover)) continue;
    }

    const m = line.match(
      /^(.+?)\s+(-?\d+(?:\.\d+)?)\s*(kg|cm|xm|kcal|%)?\s*$/i,
    );
    if (!m) {
      if (pairCount === 0) unmatched.push(line);
      continue;
    }
    const label = m[1].trim();
    if (/^date$/i.test(label)) continue;
    const valuePart = m[2] + (m[3] ?? "");
    const key = matchKey(label);
    const value = parseNumber(valuePart);
    if (!key || value == null) {
      unmatched.push(line);
      continue;
    }
    if (metrics[key] == null) metrics[key] = value;
  }

  return { metrics, date, unmatched };
}

export function parsedToSections(metrics: ParsedMetrics): {
  composition: Record<string, number>;
  girth: Record<string, number>;
} {
  const composition: Record<string, number> = {};
  const girth: Record<string, number> = {};

  for (const [key, value] of Object.entries(metrics) as [MetricKey, number][]) {
    if (value == null) continue;
    const path = METRICS[key].path;
    const [, field] = path.split(".");
    if (path.startsWith("composition.")) {
      composition[field] = value;
    } else {
      girth[field] = value;
    }
  }

  return { composition, girth };
}
