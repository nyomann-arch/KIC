export type ParsedErSampleItem = {
  raw_kode_er: string;
  kode_kontrol: string;
  jenis_er_sumber: string | null;
  kode_kantor: string;
  temuan_er: number;
  transaksi_er: number;
};

export type ParsedErSampleFile = {
  totalRowsRaw: number;
  branchRows: number;
  items: ParsedErSampleItem[];
};

type HeaderIndexes = {
  code: number;
  branch: number;
  type: number;
  findings: number;
  transactions: number;
};

const headerAliases = {
  code: [
    "kode er",
    "kode er nasional",
    "kode kontrol",
    "kode",
    "er code",
    "code er",
  ],
  branch: [
    "kode kantor",
    "kode kantor cabang",
    "kode cabang",
    "kode cabang auditor",
    "branch code",
    "kode kc",
  ],
  type: ["jenis er", "jenis", "tipe er", "nama er", "uraian er"],
  findings: [
    "temuan er",
    "jumlah temuan er",
    "jumlah temuan",
    "total temuan",
    "temuan",
  ],
  transactions: [
    "transaksi er",
    "jumlah transaksi er",
    "jumlah transaksi",
    "total transaksi",
    "transaksi",
  ],
} as const;

function normalizeHeader(value: unknown) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("id")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function normalizeCellText(value: unknown) {
  if (value === null || value === undefined) return "";
  if (typeof value === "object" && "text" in value) {
    return normalizeCellText(value.text);
  }
  if (typeof value === "object" && "result" in value) {
    return normalizeCellText(value.result);
  }
  if (value instanceof Date) return "";
  if (typeof value === "number" && Number.isInteger(value)) {
    return String(value);
  }
  return String(value).trim();
}

function detectHeaderIndexes(rows: unknown[][]) {
  const aliasSets = Object.fromEntries(
    Object.entries(headerAliases).map(([key, aliases]) => [
      key,
      new Set(aliases.map(normalizeHeader)),
    ]),
  ) as Record<keyof typeof headerAliases, Set<string>>;

  for (let rowIndex = 0; rowIndex < Math.min(rows.length, 30); rowIndex += 1) {
    const cells = rows[rowIndex].map(normalizeHeader);
    const find = (field: keyof typeof headerAliases) =>
      cells.findIndex((cell) => aliasSets[field].has(cell));
    const code = find("code");
    const branch = find("branch");
    if (code >= 0 && branch >= 0) {
      return {
        rowIndex,
        indexes: {
          code,
          branch,
          type: find("type"),
          findings: find("findings"),
          transactions: find("transactions"),
        } satisfies HeaderIndexes,
      };
    }
  }

  return null;
}

function findHeaderIndexes(rows: unknown[][]) {
  const detected = detectHeaderIndexes(rows);
  if (detected) return detected;
  throw new Error(
    "Header Sampel ER tidak ditemukan. Pastikan terdapat kolom KODE ER dan KODE KANTOR/CABANG.",
  );
}

export function normalizeErCode(value: unknown) {
  const raw = normalizeCellText(value).toLocaleUpperCase("id").replace(/\s+/g, "");
  const match = /^ER(\d+)$/.exec(raw);
  if (!match) return null;
  return `ER${match[1].padStart(5, "0")}`;
}

function normalizeBranchCode(value: unknown) {
  return normalizeCellText(value).replace(/\.0$/, "").trim();
}

function parseCount(value: unknown, rowNumber: number, label: string) {
  const raw = normalizeCellText(value);
  if (!raw) return 0;
  const normalized = raw.replace(/[.,\s]/g, "");
  if (!/^\d+$/.test(normalized)) {
    throw new Error(`Nilai ${label} pada baris ${rowNumber} bukan angka bulat.`);
  }
  const number = Number(normalized);
  if (!Number.isSafeInteger(number)) {
    throw new Error(`Nilai ${label} pada baris ${rowNumber} terlalu besar.`);
  }
  return number;
}

function isBlankRow(row: unknown[]) {
  return row.every((cell) => normalizeCellText(cell) === "");
}

export function parseSampelErRows(
  rows: unknown[][],
  branchCode: string,
  validControlCodes: ReadonlySet<string>,
): ParsedErSampleFile {
  const { rowIndex: headerRow, indexes } = findHeaderIndexes(rows);
  const expectedBranch = normalizeBranchCode(branchCode);
  if (!expectedBranch) {
    throw new Error("Kode cabang auditor belum tersedia.");
  }

  let totalRowsRaw = 0;
  let branchRows = 0;
  const grouped = new Map<string, ParsedErSampleItem>();
  const unknownCodes = new Set<string>();

  for (let index = headerRow + 1; index < rows.length; index += 1) {
    const row = rows[index];
    if (isBlankRow(row)) continue;
    totalRowsRaw += 1;
    if (normalizeBranchCode(row[indexes.branch]) !== expectedBranch) continue;
    branchRows += 1;

    const rawCode = normalizeCellText(row[indexes.code]);
    const normalizedCode = normalizeErCode(rawCode);
    if (!normalizedCode) {
      throw new Error(`Kode ER pada baris ${index + 1} tidak valid.`);
    }
    if (!validControlCodes.has(normalizedCode)) {
      unknownCodes.add(normalizedCode);
      continue;
    }

    const code = normalizedCode;
    const existing = grouped.get(code);
    const typeValue =
      indexes.type >= 0 ? normalizeCellText(row[indexes.type]) : "";
    const findings = parseCount(
      indexes.findings >= 0 ? row[indexes.findings] : null,
      index + 1,
      "temuan ER",
    );
    const transactions = parseCount(
      indexes.transactions >= 0 ? row[indexes.transactions] : null,
      index + 1,
      "transaksi ER",
    );

    if (existing) {
      existing.temuan_er += findings;
      existing.transaksi_er += transactions;
      if (
        typeValue &&
        existing.jenis_er_sumber &&
        !existing.jenis_er_sumber.split("; ").includes(typeValue)
      ) {
        existing.jenis_er_sumber += `; ${typeValue}`;
      } else if (typeValue && !existing.jenis_er_sumber) {
        existing.jenis_er_sumber = typeValue;
      }
      continue;
    }

    grouped.set(code, {
      raw_kode_er: rawCode,
      kode_kontrol: code,
      jenis_er_sumber: typeValue || null,
      kode_kantor: expectedBranch,
      temuan_er: findings,
      transaksi_er: transactions,
    });
  }

  if (unknownCodes.size) {
    throw new Error(
      `Kode ER cabang ini tidak ada di master kontrol: ${Array.from(unknownCodes).join(", ")}.`,
    );
  }

  return {
    totalRowsRaw,
    branchRows,
    items: Array.from(grouped.values()),
  };
}

function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, "");
  const firstLine = clean.split(/\r?\n/, 1)[0] ?? "";
  const delimiters = [",", ";", "\t"];
  const delimiter = delimiters
    .map((candidate) => {
      let quoted = false;
      let count = 0;
      for (let index = 0; index < firstLine.length; index += 1) {
        if (firstLine[index] === '"') {
          if (quoted && firstLine[index + 1] === '"') index += 1;
          else quoted = !quoted;
        } else if (!quoted && firstLine[index] === candidate) {
          count += 1;
        }
      }
      return { candidate, count };
    })
    .sort((left, right) => right.count - left.count)[0];

  if (!delimiter || delimiter.count === 0) {
    throw new Error("File CSV tidak memiliki pemisah kolom yang dikenali.");
  }

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < clean.length; index += 1) {
    const character = clean[index];
    if (character === '"') {
      if (quoted && clean[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (!quoted && character === delimiter.candidate) {
      row.push(cell);
      cell = "";
    } else if (!quoted && (character === "\n" || character === "\r")) {
      if (character === "\r" && clean[index + 1] === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }
  if (quoted) throw new Error("File CSV memiliki tanda kutip yang tidak berpasangan.");
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export async function parseSampelErFile(
  file: File,
  branchCode: string,
  validControlCodes: ReadonlySet<string>,
): Promise<ParsedErSampleFile> {
  const extension = file.name.split(".").pop()?.toLocaleLowerCase("id");
  let rows: unknown[][];

  if (extension === "csv") {
    rows = parseCsv(await file.text());
  } else if (extension === "xlsx") {
    const ExcelJS = (await import("exceljs/dist/exceljs.min.js")).default;
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(await file.arrayBuffer());
    const matchingSheet = workbook.worksheets.find((sheet) => {
      const candidateRows: unknown[][] = [];
      sheet.eachRow({ includeEmpty: false }, (row) => {
        const values = row.values;
        candidateRows.push(Array.isArray(values) ? values.slice(1) : []);
      });
      return detectHeaderIndexes(candidateRows) !== null;
    });

    if (!matchingSheet) {
      throw new Error(
        "Header Sampel ER tidak ditemukan pada sheet mana pun di file XLSX.",
      );
    }

    rows = [];
    matchingSheet.eachRow({ includeEmpty: false }, (row) => {
      const values = row.values;
      rows.push(Array.isArray(values) ? values.slice(1) : []);
    });
  } else {
    throw new Error("Format file tidak didukung. Gunakan file .xlsx atau .csv.");
  }

  return parseSampelErRows(rows, branchCode, validControlCodes);
}
