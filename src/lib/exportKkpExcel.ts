export type KkpExportRow = {
  kode_kontrol: string;
  cakupan: string;
  proses: string;
  sub_proses: string;
  tanggal_periksa: string;
  nik_bic: string;
  nama_bic: string;
  kode_cabang: string;
  nama_cabang: string;
  area: string;
  unit: string;
  nik_maker: string | null;
  nama_maker: string | null;
  bosm_os_oo: string | null;
  bm: string | null;
  realisasi_sample: number;
  jumlah_temuan: number;
  pokok_temuan: string;
  nomor_kartu: string | null;
  criteria: string | null;
  analisa_penyebab: string | null;
  usulan_perbaikan: string | null;
  tanggapan_agreed_action: string | null;
  target_date: string | null;
  status: string;
  tanggal_closed: string | null;
  kriteria_temuan: string | null;
  durasi_hari: number;
  kategori: string;
  risiko: string | null;
  periode_bulan: string;
  bantu_flag: string;
  risk_name: string | null;
  remarks: string | null;
  chek_risk_name: string;
};

export const kkpExportHeaders = [
  "KODE",
  "CAKUPAN",
  "PROSES",
  "SUB-PROSES\n(Kontrol Standar)",
  "TANGGAL PERIKSA (DD/MM/YY)",
  "NIK BIC\n(ANGKA)",
  "NAMA BIC",
  "KODE CABANG\n(ANGKA)",
  "NAMA CABANG",
  "AREA",
  "UNIT",
  "NIK MAKER\n(ANGKA)",
  "NAMA MAKER",
  "BOSM/OS/OO",
  "BM",
  "REALISASI SAMPLE\n(ANGKA)",
  "JUMLAH TEMUAN",
  "POKOK TEMUAN\n(FREE TEXT)",
  "NOMOR KARTU",
  "CRITERIA (UNDERLYING)",
  "ANALISA PENYEBAB",
  "USULAN PERBAIKAN\n(FREE TEXT)",
  "TANGGAPAN\n & AGREED ACTION",
  "TARGET DATE IMPROVEMENT (DD/MM/YY)",
  "STATUS IMPROVEMENT\n(OPEN/CLOSED)",
  "TANGGAL CLOSED (DD/MM/YY)",
  "KRITERIA TEMUAN\n(SIGNIFIKAN / CRITICAL / ADMINISTRATIF)",
  "DURASI / UMUR TEMUAN",
  "KATEGORI",
  "RISIKO",
  "BULAN PERIKSA\n(DD/MM/YY)",
  "BANTU",
  "RISK NAME",
  "Remaks",
  "Chek Risk Name",
] as const;

function numberOrText(value: string | null | undefined) {
  if (!value) return "";
  return /^\d+$/.test(value) ? Number(value) : value;
}

export function excelDateFromIso(value: string | null) {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function mapKkpExportRow(row: KkpExportRow): unknown[] {
  return [
    row.kode_kontrol,
    row.cakupan,
    row.proses,
    row.sub_proses,
    excelDateFromIso(row.tanggal_periksa),
    numberOrText(row.nik_bic),
    row.nama_bic,
    numberOrText(row.kode_cabang),
    row.nama_cabang,
    row.area,
    row.unit,
    numberOrText(row.nik_maker),
    row.nama_maker ?? "Nik Tidak Diisi",
    row.bosm_os_oo ?? "",
    row.bm?.trim() ?? "",
    row.realisasi_sample,
    row.jumlah_temuan,
    row.status === "Nihil" || row.status === "N/A"
      ? "NIHIL"
      : row.pokok_temuan,
    row.nomor_kartu ?? "",
    row.criteria ?? "",
    row.analisa_penyebab ?? "",
    row.usulan_perbaikan ?? "",
    row.tanggapan_agreed_action ?? "",
    excelDateFromIso(row.target_date),
    row.status,
    excelDateFromIso(row.tanggal_closed),
    row.kriteria_temuan ?? "",
    row.durasi_hari,
    row.kategori,
    row.risiko ?? "",
    excelDateFromIso(row.periode_bulan),
    row.bantu_flag,
    row.risk_name ?? "",
    row.remarks ?? "",
    row.chek_risk_name,
  ];
}

export async function createKkpWorkbook(rows: KkpExportRow[]) {
  const ExcelJS = (await import("exceljs/dist/exceljs.min.js")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "KIC";
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet("KKP DETAIL", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  worksheet.addRow([...kkpExportHeaders]);
  worksheet.getRow(1).height = 42;
  worksheet.getRow(1).font = {
    bold: true,
    color: { argb: "FFFFFFFF" },
    size: 10,
  };
  worksheet.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF4E035F" },
  };
  worksheet.getRow(1).alignment = {
    vertical: "middle",
    horizontal: "center",
    wrapText: true,
  };

  for (const row of rows) {
    worksheet.addRow(mapKkpExportRow(row));
  }

  for (const column of [5, 24, 26]) {
    worksheet.getColumn(column).numFmt = "dd mmm yy";
  }
  worksheet.getColumn(31).numFmt = "[$-409]mmm-yy;@";
  worksheet.getColumn(16).numFmt = "#,##0";
  worksheet.getColumn(17).numFmt = "0";
  worksheet.getColumn(28).numFmt = "0";
  worksheet.columns.forEach((column, index) => {
    column.width = [4, 10, 8, 3, 11, 12, 9, 5, 11, 8, 8, 10, 11, 10, 10, 8, 5, 5, 12, 12, 12, 12, 12, 11, 12, 11, 9, 8, 7, 10, 9, 6, 15, 12, 12][index];
    column.alignment = {
      vertical: "top",
      wrapText: index === 3 || index === 17 || index === 21 || index === 22 || index === 32,
    };
  });
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: Math.max(rows.length + 1, 1), column: 35 },
  };

  return workbook.xlsx.writeBuffer();
}
