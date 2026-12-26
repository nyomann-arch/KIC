-- KIC single-auditor schema.
-- Before running, replace EVERY occurrence of the all-zero UUID with the
-- manually-created auditor UUID.
-- Run once in the Supabase SQL Editor as the project owner.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE auditor_profile (
  user_id       UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nik_bic       TEXT NOT NULL,
  nama_bic      TEXT NOT NULL,
  kode_cabang   TEXT NOT NULL,
  nama_cabang   TEXT NOT NULL,
  area          TEXT NOT NULL,
  default_bosm  TEXT,
  default_bm    TEXT,
  default_ricm  TEXT,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE master_controls (
  kode            TEXT PRIMARY KEY,
  sub_proses      TEXT NOT NULL,
  proses          TEXT NOT NULL,
  control_desc    TEXT,
  min_sampel      TEXT,
  statis_dinamis  TEXT,
  onsite_offsite  TEXT,
  cakupan         TEXT NOT NULL,
  unit            TEXT NOT NULL,
  kategori        TEXT GENERATED ALWAYS AS (
                    CASE WHEN upper(left(kode, 2)) = 'ER' THEN 'ER' ELSE 'Non ER' END
                  ) STORED,
  is_active       BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE master_control_risk_names (
  id          BIGSERIAL PRIMARY KEY,
  kode        TEXT NOT NULL,
  key_process TEXT,
  risk_name   TEXT NOT NULL,
  gab_key     TEXT GENERATED ALWAYS AS (kode || risk_name) STORED,
  UNIQUE (kode, risk_name)
);
CREATE INDEX idx_mcrn_kode ON master_control_risk_names (kode);

CREATE TABLE master_employees (
  nik              TEXT PRIMARY KEY,
  nama             TEXT NOT NULL,
  is_branch_local  BOOLEAN NOT NULL DEFAULT true,
  is_active        BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE master_lookup_options (
  id        BIGSERIAL PRIMARY KEY,
  kategori  TEXT NOT NULL,
  nilai     TEXT NOT NULL,
  parent    TEXT,
  urutan    INT NOT NULL DEFAULT 0,
  UNIQUE (kategori, nilai)
);

CREATE TABLE er_sample_imports (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  periode_bulan  DATE NOT NULL CHECK (EXTRACT(DAY FROM periode_bulan) = 1),
  file_name      TEXT NOT NULL,
  total_rows_raw INT NOT NULL,
  branch_rows    INT NOT NULL,
  uploaded_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE er_sample_items (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  import_id        UUID NOT NULL REFERENCES er_sample_imports(id) ON DELETE CASCADE,
  periode_bulan    DATE NOT NULL CHECK (EXTRACT(DAY FROM periode_bulan) = 1),
  raw_kode_er      TEXT NOT NULL,
  kode_kontrol     TEXT NOT NULL REFERENCES master_controls(kode),
  jenis_er_sumber  TEXT,
  kode_kantor      TEXT NOT NULL,
  temuan_er        INT NOT NULL DEFAULT 0,
  transaksi_er     INT NOT NULL DEFAULT 0,
  UNIQUE (user_id, periode_bulan, kode_kontrol)
);

CREATE TABLE kkp_entries (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  periode_bulan            DATE NOT NULL CHECK (EXTRACT(DAY FROM periode_bulan) = 1),
  kode_kontrol             TEXT NOT NULL REFERENCES master_controls(kode),
  er_sample_item_id        UUID REFERENCES er_sample_items(id) ON DELETE SET NULL,
  tanggal_periksa          DATE NOT NULL,
  nik_bic                  TEXT NOT NULL,
  nama_bic                 TEXT NOT NULL,
  kode_cabang              TEXT NOT NULL,
  nama_cabang              TEXT NOT NULL,
  area                     TEXT NOT NULL,
  nik_maker                TEXT,
  nama_maker               TEXT,
  bosm_os_oo               TEXT,
  bm                       TEXT,
  realisasi_sample         INT NOT NULL DEFAULT 0 CHECK (realisasi_sample >= 0),
  jumlah_temuan            INT NOT NULL DEFAULT 0 CHECK (jumlah_temuan >= 0),
  status                   TEXT NOT NULL CHECK (status IN ('Nihil', 'N/A', 'Open', 'Closed')),
  pokok_temuan             TEXT NOT NULL DEFAULT 'NIHIL',
  nomor_kartu              TEXT,
  criteria                 TEXT,
  analisa_penyebab_kat     TEXT,
  analisa_penyebab         TEXT,
  usulan_perbaikan         TEXT,
  tanggapan_agreed_action  TEXT,
  target_date              DATE,
  tanggal_closed           DATE,
  kriteria_temuan          TEXT CHECK (kriteria_temuan IN ('Signifikan', 'Critical', 'Administratif')),
  risiko                   TEXT,
  risk_name                TEXT,
  remarks                  TEXT,
  link_bukti               TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at               TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_closed_date_valid CHECK (tanggal_closed IS NULL OR tanggal_closed >= tanggal_periksa),
  CONSTRAINT chk_closed_requires_date CHECK (status <> 'Closed' OR tanggal_closed IS NOT NULL),
  CONSTRAINT chk_na_zero CHECK (status <> 'N/A' OR (realisasi_sample = 0 AND jumlah_temuan = 0))
);

CREATE INDEX idx_kkp_periode ON kkp_entries (user_id, periode_bulan);
CREATE INDEX idx_kkp_open_aging ON kkp_entries (user_id, status, target_date) WHERE status = 'Open';
CREATE INDEX idx_kkp_lookup_pair ON kkp_entries (user_id, periode_bulan, kode_kontrol, nik_maker);

CREATE OR REPLACE VIEW v_kkp_export
WITH (security_invoker = true) AS
SELECT
  k.*,
  c.cakupan,
  c.proses,
  c.sub_proses,
  c.unit,
  c.kategori,
  c.statis_dinamis,
  CASE
    WHEN k.status = 'Closed' AND k.tanggal_closed IS NOT NULL THEN (k.tanggal_closed - k.tanggal_periksa)
    WHEN k.status = 'Open' THEN (CURRENT_DATE - k.tanggal_periksa)
    ELSE 0
  END AS durasi_hari,
  CASE WHEN k.status IN ('Open', 'Closed') THEN 'Ada' ELSE '' END AS bantu_flag,
  COALESCE(rn.gab_key, '') AS chek_risk_name
FROM kkp_entries k
JOIN master_controls c ON c.kode = k.kode_kontrol
LEFT JOIN master_control_risk_names rn
  ON rn.kode = k.kode_kontrol AND rn.risk_name = k.risk_name;

ALTER TABLE auditor_profile           ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_controls           ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_control_risk_names ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_employees          ENABLE ROW LEVEL SECURITY;
ALTER TABLE master_lookup_options     ENABLE ROW LEVEL SECURITY;
ALTER TABLE er_sample_imports         ENABLE ROW LEVEL SECURITY;
ALTER TABLE er_sample_items           ENABLE ROW LEVEL SECURITY;
ALTER TABLE kkp_entries               ENABLE ROW LEVEL SECURITY;

CREATE POLICY "kic_auditor_profile" ON auditor_profile
  FOR ALL USING (
    auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid
    AND auth.uid() = user_id
  )
  WITH CHECK (
    auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid
    AND auth.uid() = user_id
  );

CREATE POLICY "kic_auditor_kkp" ON kkp_entries
  FOR ALL USING (
    auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid
    AND auth.uid() = user_id
  )
  WITH CHECK (
    auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid
    AND auth.uid() = user_id
  );

CREATE POLICY "kic_auditor_er_imports" ON er_sample_imports
  FOR ALL USING (
    auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid
    AND auth.uid() = user_id
  )
  WITH CHECK (
    auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid
    AND auth.uid() = user_id
  );

CREATE POLICY "kic_auditor_er_items" ON er_sample_items
  FOR ALL USING (
    auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid
    AND auth.uid() = user_id
  )
  WITH CHECK (
    auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid
    AND auth.uid() = user_id
  );

CREATE POLICY "kic_auditor_controls" ON master_controls
  FOR ALL USING (auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid)
  WITH CHECK (auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid);

CREATE POLICY "kic_auditor_risk_names" ON master_control_risk_names
  FOR ALL USING (auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid)
  WITH CHECK (auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid);

CREATE POLICY "kic_auditor_employees" ON master_employees
  FOR ALL USING (auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid)
  WITH CHECK (auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid);

CREATE POLICY "kic_auditor_lookups" ON master_lookup_options
  FOR ALL USING (auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid)
  WITH CHECK (auth.uid() = '5008effb-a5f8-4856-916e-0e9deca96d5c'::uuid);

COMMIT;
