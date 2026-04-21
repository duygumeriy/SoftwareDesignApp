/**
 * Excel → normalized JSON/CSV conversion for hourly passenger data.
 * Run with --inspect to print sheet names and first rows before mapping.
 *
 * Usage:
 *   npx ts-node --esm scripts/convert-excel.ts [--inspect]
 *   npm run convert-excel          # uses tsx
 *   npm run convert-excel:inspect  # inspect sheet structure
 *   npm run convert-excel:ts-node  # same via ts-node
 */

import * as XLSX from "xlsx";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const EXCEL_FILE = path.resolve(
  __dirname,
  "..",
  "Raylı Sistem 2025 Saat Bazlı Yolcu Sayısı.xlsx"
);
const OUT_JSON = path.resolve(__dirname, "..", "src", "data", "passenger-data.json");
const OUT_CSV = path.resolve(__dirname, "..", "src", "data", "passenger-data.csv");

// ---------------------------------------------------------------------------
// Domain type (matches HourlyPassengerRecord in src/types/index.ts)
// ---------------------------------------------------------------------------

export interface NormalizedRow {
  date: string;
  stationId: string;
  stationName: string;
  hour: number;
  passengerCount: number;
}

// Column mapping: key = our field name, value = Excel header (exact) or 0-based index.
// Filled after inspection. Use header names for robustness.
export type ColumnMap = {
  date: string | number;
  stationName: string | number;
  stationId?: string | number;
  hour: string | number;
  passengerCount: string | number;
};

// Actual columns in "Raylı Sistem 2025 Saat Bazlı Yolcu Sayısı.xlsx" (from inspection)
const COLUMN_MAP: ColumnMap = {
  date: "TARIH",
  stationId: "DURAK_ID",
  stationName: "DURAK_AD",
  hour: "SAAT",
  passengerCount: "YOLCU_SAYISI",
};

// ---------------------------------------------------------------------------
// 1. Parse Excel
// ---------------------------------------------------------------------------

export function parseExcel(filePath: string): XLSX.WorkBook {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Excel file not found: ${filePath}`);
  }
  const buf = fs.readFileSync(filePath);
  return XLSX.read(buf, { type: "buffer", cellDates: true });
}

// ---------------------------------------------------------------------------
// 2. Inspect: sheet names and first N rows of a sheet
// ---------------------------------------------------------------------------

function getSheetAsMatrix(
  wb: XLSX.WorkBook,
  sheetName: string
): unknown[][] {
  const sheet = wb.Sheets[sheetName];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: false,
    defval: "",
  }) as unknown[][];
}

export function inspectWorkbook(filePath: string, firstRows = 10): void {
  const wb = parseExcel(filePath);
  const names = wb.SheetNames;
  console.log("Sheet names:", names);

  if (names.length === 0) {
    console.log("No sheets found.");
    return;
  }

  // Use first sheet as candidate; could later add heuristic (e.g. sheet with "saat" in name)
  const candidate = names[0];
  const matrix = getSheetAsMatrix(wb, candidate);
  const headers = (matrix[0] ?? []) as string[];
  console.log("\nCandidate sheet:", candidate);
  console.log("Headers (first row):", headers);
  console.log("\nFirst", firstRows, "rows (raw):");
  for (let i = 0; i < Math.min(firstRows + 1, matrix.length); i++) {
    console.log("  Row", i, ":", JSON.stringify(matrix[i]));
  }
}

// ---------------------------------------------------------------------------
// 3. Data sheets: all monthly sheets (OCAK, ŞUBAT, ... ARALIK) have same structure
// ---------------------------------------------------------------------------

function getDataSheetNames(wb: XLSX.WorkBook): string[] {
  const names = wb.SheetNames;
  if (names.length === 0) return [];
  return names;
}

function inferColumnMap(headers: string[]): ColumnMap {
  const lower = (s: string) => String(s ?? "").trim().toLowerCase();
  const find = (candidates: string[]): number => {
    for (const c of candidates) {
      const i = headers.findIndex((h) => lower(h) === lower(c) || lower(h).includes(lower(c)));
      if (i >= 0) return i;
    }
    return -1;
  };
  const dateIdx = find(["tarih", "date", "gün"]);
  const stationIdIdx = find(["durak_id", "durağıd", "station_id", "istasyon id"]);
  const stationNameIdx = find(["durak_ad", "durak ad", "istasyon", "station", "durağı"]);
  const hourIdx = find(["saat", "hour", "zaman"]);
  const passengerIdx = find(["yolcu_sayisi", "yolcu sayısı", "yolcu sayisi", "passenger", "count"]);

  return {
    date: dateIdx >= 0 ? dateIdx : "TARIH",
    stationId: stationIdIdx >= 0 ? stationIdIdx : stationNameIdx >= 0 ? stationNameIdx : "DURAK_ID",
    stationName: stationNameIdx >= 0 ? stationNameIdx : "DURAK_AD",
    hour: hourIdx >= 0 ? hourIdx : "SAAT",
    passengerCount: passengerIdx >= 0 ? passengerIdx : "YOLCU_SAYISI",
  };
}

// ---------------------------------------------------------------------------
// 4. Normalize one row (raw object from sheet_to_json)
// ---------------------------------------------------------------------------

function getCell(row: Record<string, unknown>, key: string | number): unknown {
  if (typeof key === "number") {
    const k = Object.keys(row)[key];
    return k !== undefined ? row[k] : undefined;
  }
  const v = row[key];
  if (v !== undefined) return v;
  // Try trimmed / case-insensitive match
  const keyLower = key.toLowerCase();
  for (const k of Object.keys(row)) {
    if (k.trim().toLowerCase() === keyLower) return row[k];
  }
  return undefined;
}

function excelDateToISO(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === "string") {
    const s = value.trim();
    // "1/1/25" or "01/01/2025" style
    const parts = s.split(/[/.-]/).map((p) => parseInt(p.trim(), 10));
    if (parts.length >= 3 && parts.every((n) => !Number.isNaN(n))) {
      let [a, b, c] = parts;
      let day: number, month: number, year: number;
      if (c <= 99) {
        year = 2000 + c;
        month = a;
        day = b;
      } else {
        year = c;
        month = a;
        day = b;
      }
      if (month > 12) {
        [month, day] = [day, month];
      }
      return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    return null;
  }
  if (typeof value === "number") {
    const d = XLSX.SSF.parse_date_code(value);
    if (d) {
      const y = d.y;
      const m = String(d.m).padStart(2, "0");
      const day = String(d.d).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }
    const epoch = (value - 25569) * 86400;
    const date = new Date(epoch * 1000);
    return date.toISOString().slice(0, 10);
  }
  return null;
}

function parseHour(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "number") {
    const h = Math.floor(value);
    if (h >= 0 && h <= 23) return h;
    return null;
  }
  const s = String(value).trim();
  const num = parseInt(s, 10);
  if (!Number.isNaN(num) && num >= 0 && num <= 23) return num;
  // "6:00:00", "08:00", "8:00"
  const timeMatch = s.match(/^(\d{1,2})\s*:\s*\d{1,2}/);
  if (timeMatch) {
    const h = parseInt(timeMatch[1], 10);
    if (h >= 0 && h <= 23) return h;
  }
  const match = s.match(/^(\d{1,2})/);
  if (match) {
    const h = parseInt(match[1], 10);
    if (h >= 0 && h <= 23) return h;
  }
  return null;
}

function toNumber(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "number") {
    return Number.isNaN(value) ? null : value;
  }
  const n = Number(String(value).replace(/\s/g, ""));
  return Number.isNaN(n) ? null : n;
}

export function normalizeRow(
  rawRow: Record<string, unknown>,
  columnMap: ColumnMap
): NormalizedRow | null {
  const dateVal = getCell(rawRow, columnMap.date);
  const date = excelDateToISO(dateVal);
  if (!date) return null;

  const stationNameRaw = getCell(rawRow, columnMap.stationName);
  const stationName = typeof stationNameRaw === "string"
    ? stationNameRaw.trim()
    : String(stationNameRaw ?? "").trim();
  if (!stationName) return null;

  const stationIdRaw = columnMap.stationId != null
    ? getCell(rawRow, columnMap.stationId)
    : undefined;
  const stationId =
    typeof stationIdRaw === "string" || typeof stationIdRaw === "number"
      ? String(stationIdRaw).trim()
      : stationName;

  const hourVal = getCell(rawRow, columnMap.hour);
  const hour = parseHour(hourVal);
  if (hour === null) return null;

  const passengerVal = getCell(rawRow, columnMap.passengerCount);
  const passengerCount = toNumber(passengerVal);
  if (passengerCount === null || Number.isNaN(passengerCount)) return null;

  return {
    date,
    stationId,
    stationName,
    hour,
    passengerCount: Math.round(passengerCount),
  };
}

// ---------------------------------------------------------------------------
// 5. Load all rows from all data sheets and normalize
// ---------------------------------------------------------------------------

function loadAndNormalize(
  filePath: string,
  columnMap: ColumnMap
): NormalizedRow[] {
  const wb = parseExcel(filePath);
  const sheetNames = getDataSheetNames(wb);
  const out: NormalizedRow[] = [];
  const map = columnMap;

  for (const sheetName of sheetNames) {
    const sheet = wb.Sheets[sheetName];
    if (!sheet) continue;

    const rows = XLSX.utils.sheet_to_json(sheet, {
      raw: false,
      defval: "",
    }) as Record<string, unknown>[];

    if (rows.length === 0) continue;
    const headers = Object.keys(rows[0]);
    const sheetMap =
      headers.length > 0 && (headers[0] === "TARIH" || headers[0] === "Tarih")
        ? map
        : inferColumnMap(headers);

    for (const row of rows) {
      const norm = normalizeRow(row, sheetMap);
      if (norm) out.push(norm);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// 6. Export JSON
// ---------------------------------------------------------------------------

export function exportJSON(records: NormalizedRow[], outPath: string): void {
  const dir = path.dirname(outPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(outPath, JSON.stringify(records, null, 2), "utf-8");
}

// ---------------------------------------------------------------------------
// 7. Export CSV
// ---------------------------------------------------------------------------

function escapeCsv(s: string): string {
  if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function exportCSV(records: NormalizedRow[], outPath: string): void {
  const dir = path.dirname(outPath);
  if (!dir || !fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const header = "date,stationId,stationName,hour,passengerCount";
  const lines = [
    header,
    ...records.map(
      (r) =>
        [
          r.date,
          escapeCsv(r.stationId),
          escapeCsv(r.stationName),
          r.hour,
          r.passengerCount,
        ].join(",")
    ),
  ];
  fs.writeFileSync(outPath, lines.join("\n"), "utf-8");
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  const inspect = process.argv.includes("--inspect");

  if (inspect) {
    console.log("Inspection mode. File:", EXCEL_FILE);
    inspectWorkbook(EXCEL_FILE, 10);
    return;
  }

  const wb = parseExcel(EXCEL_FILE);
  const sheetNames = getDataSheetNames(wb);
  const firstSheet = sheetNames[0];
  const matrix = firstSheet ? getSheetAsMatrix(wb, firstSheet) : [];
  const headers = (matrix[0] ?? []) as string[];
  const columnMap = headers.length ? inferColumnMap(headers) : COLUMN_MAP;
  console.log("Using column map:", columnMap);

  const records = loadAndNormalize(EXCEL_FILE, columnMap);

  const stations = new Set(records.map((r) => r.stationId));
  const dates = records.map((r) => r.date);
  const minDate = dates.length ? dates.reduce((a, b) => (a < b ? a : b)) : "";
  const maxDate = dates.length ? dates.reduce((a, b) => (a > b ? a : b)) : "";

  console.log("\n--- Summary ---");
  console.log("Total rows parsed:", records.length);
  console.log("Unique station count:", stations.size);
  console.log("Date range:", minDate, "to", maxDate);

  exportJSON(records, OUT_JSON);
  exportCSV(records, OUT_CSV);
  console.log("\nExported:");
  console.log("  ", OUT_JSON);
  console.log("  ", OUT_CSV);
}

main();
