export type AuditorProfile = {
  user_id: string;
  nik_bic: string;
  nama_bic: string;
  kode_cabang: string;
  nama_cabang: string;
  area: string;
  default_bosm: string | null;
  default_bm: string | null;
  default_ricm: string | null;
};

export type MasterEmployee = {
  nik: string;
  nama: string;
  is_branch_local: boolean;
  is_active: boolean;
};

export type MasterControl = {
  kode: string;
  sub_proses: string;
  proses: string;
  control_desc: string | null;
  min_sampel: string | null;
  statis_dinamis: string | null;
  onsite_offsite: string | null;
  cakupan: string;
  unit: string;
  kategori: string;
  is_active: boolean;
};

export type MasterRiskName = {
  id: number;
  kode: string;
  key_process: string | null;
  risk_name: string;
  gab_key: string;
};

export type MasterLookupOption = {
  id: number;
  kategori: string;
  nilai: string;
  parent: string | null;
  urutan: number;
};

export type MasterData = {
  profile: AuditorProfile;
  controls: MasterControl[];
  riskNames: MasterRiskName[];
  employees: MasterEmployee[];
  lookups: MasterLookupOption[];
};

export type KkpStatus = "Nihil" | "N/A" | "Open" | "Closed";

export type KkpEntry = {
  id: string;
  user_id: string;
  periode_bulan: string;
  kode_kontrol: string;
  er_sample_item_id: string | null;
  tanggal_periksa: string;
  nik_bic: string;
  nama_bic: string;
  kode_cabang: string;
  nama_cabang: string;
  area: string;
  nik_maker: string | null;
  nama_maker: string | null;
  bosm_os_oo: string | null;
  bm: string | null;
  realisasi_sample: number;
  jumlah_temuan: number;
  status: KkpStatus;
  pokok_temuan: string;
  nomor_kartu: string | null;
  criteria: string | null;
  analisa_penyebab_kat: string | null;
  analisa_penyebab: string | null;
  usulan_perbaikan: string | null;
  tanggapan_agreed_action: string | null;
  target_date: string | null;
  tanggal_closed: string | null;
  kriteria_temuan: "Signifikan" | "Critical" | "Administratif" | null;
  risiko: string | null;
  risk_name: string | null;
  remarks: string | null;
  link_bukti: string | null;
  created_at: string;
  updated_at: string;
};

export type ErSampleItem = {
  id: string;
  user_id: string;
  import_id: string;
  periode_bulan: string;
  raw_kode_er: string;
  kode_kontrol: string;
  jenis_er_sumber: string | null;
  kode_kantor: string;
  temuan_er: number;
  transaksi_er: number;
};

/**
 * Subset minimal kolom untuk metrik dashboard (status counts, finding
 * groups). Tidak menyertakan id/periode karena hanya digunakan untuk
 * agregasi, bukan rendering.
 */
export type KkpEntryMetrics = Pick<
  KkpEntry,
  "kode_kontrol" | "nik_maker" | "nama_maker" | "jumlah_temuan" | "status"
>;

/**
 * Subset kolom kkp_entries yang dibutuhkan list workspace, pratinjau
 * konfirmasi, dan metrik dashboard. Kolom detail (nomor_kartu, remarks,
 * link_bukti, dll.) hanya diambil saat drawer edit dibuka via
 * useKkpEntryDetail.
 */
export type KkpEntryList = Pick<
  KkpEntry,
  | "id"
  | "periode_bulan"
  | "kode_kontrol"
  | "tanggal_periksa"
  | "nik_maker"
  | "nama_maker"
  | "realisasi_sample"
  | "jumlah_temuan"
  | "status"
  | "pokok_temuan"
  | "criteria"
  | "analisa_penyebab"
  | "usulan_perbaikan"
  | "tanggapan_agreed_action"
  | "target_date"
>;
