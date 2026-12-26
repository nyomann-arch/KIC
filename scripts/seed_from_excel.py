#!/usr/bin/env python3
"""Generate local-only SQL seed data from the KIC source workbook."""

from __future__ import annotations

import argparse
import re
import sys
import uuid
import warnings
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any, Iterable

from openpyxl import load_workbook

EXPECTED_CONTROLS = 125
EXPECTED_SOURCE_RISK_NAMES = 370
EXPECTED_RISK_NAMES_WITH_NEWLINES = 72
EXPECTED_EMPLOYEES = 13
EXPECTED_LOOKUPS = 85
EXPECTED_UNIT_MISMATCHES = 15

SHEETS = {
    "controls": "Control Description",
    "lookups": "Kamus2",
    "kkp": "KKP DETAIL",
}

AUDITOR_UUID_SENTINEL = "00000000-0000-0000-0000-000000000000"

CRITERIA_OPTIONS = {"Signifikan", "Critical", "Administratif"}
RISK_OPTIONS = {
    "Risiko",
    "Risiko Operasional",
    "Risiko Pembiayaan",
    "Risiko Legal",
    "Risiko Kepatuhan",
    "Risiko Strategik",
    "Risiko Imbal Hasil",
    "Risiko Liquiditas",
    "Risiko Reputasi",
    "Risiko Pasar",
    "Risiko Investasi",
}


class SeedError(ValueError):
    """Raised when the source workbook does not match the expected KIC master data."""


def normalize_text(value: Any) -> str | None:
    """Trim a cell's edges while preserving meaningful internal whitespace/newlines."""
    if value is None:
        return None
    if isinstance(value, bool):
        text = str(value)
    elif isinstance(value, int):
        text = str(value)
    elif isinstance(value, float) and value.is_integer():
        text = str(int(value))
    else:
        text = str(value)
    text = text.strip()
    return text or None


def normalize_header(value: Any) -> str:
    text = normalize_text(value) or ""
    return re.sub(r"\s+", " ", text).casefold()


def sql_literal(value: Any) -> str:
    """Serialize a value as a safe PostgreSQL literal, preserving text newlines."""
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, int):
        return str(value)

    text = str(value)
    escaped = (
        text.replace("\\", "\\\\")
        .replace("'", "''")
        .replace("\r", "\\r")
        .replace("\n", "\\n")
        .replace("\t", "\\t")
    )
    return f"E'{escaped}'"


def require_sheet(workbook: Any, name: str) -> Any:
    if name not in workbook.sheetnames:
        raise SeedError(f"Sheet wajib tidak ditemukan: {name}")
    return workbook[name]


def header_indexes(
    sheet: Any,
    required: dict[str, tuple[str, ...]],
    max_columns: int | None = None,
) -> dict[str, int]:
    header_row = next(sheet.iter_rows(min_row=1, max_row=1, values_only=True))
    if max_columns is not None:
        header_row = header_row[:max_columns]
    headers = [normalize_header(value) for value in header_row]
    indexes: dict[str, int] = {}
    for field, aliases in required.items():
        matches = [
            index
            for index, header in enumerate(headers)
            if any(header == normalize_header(alias) for alias in aliases)
        ]
        if len(matches) != 1:
            raise SeedError(f"Header untuk field {field!r} tidak ditemukan secara unik.")
        indexes[field] = matches[0]
    return indexes


def require_value(value: Any, field: str, row_number: int) -> str:
    normalized = normalize_text(value)
    if normalized is None:
        raise SeedError(f"Nilai wajib {field!r} kosong pada baris {row_number}.")
    return normalized


def build_unit_map(sheet: Any) -> dict[str, str]:
    """Read Kamus2 columns O:P, with rows 1-2 reserved for headers."""
    candidates: dict[str, set[str]] = defaultdict(set)
    for row in sheet.iter_rows(min_row=3, min_col=15, max_col=16, values_only=True):
        code, unit = (normalize_text(value) for value in row)
        if code and unit:
            candidates[code].add(unit)

    conflicts = [code for code, units in candidates.items() if len(units) != 1]
    if conflicts:
        raise SeedError(f"Kamus2 kolom O:P memiliki UNIT yang konflik untuk {len(conflicts)} kode.")
    return {code: next(iter(units)) for code, units in candidates.items()}


def extract_controls(sheet: Any, unit_map: dict[str, str]) -> tuple[list[dict[str, Any]], int]:
    indexes = header_indexes(
        sheet,
        {
            "kode": ("KODE",),
            "sub_proses": ("SUB-PROSES (Kontrol Standar)",),
            "proses": ("PROSES",),
            "control_desc": ("Control Descreption", "Control Description"),
            "min_sampel": ("MINIMUM SAMPEL",),
            "statis_dinamis": ("STATIS/DINAMIS",),
            "onsite_offsite": ("ONSITE/OFFSITE",),
            "cakupan": ("CAKUPAN",),
            "unit": ("UNIT",),
        },
        max_columns=9,
    )
    controls: list[dict[str, Any]] = []
    seen_codes: set[str] = set()
    unit_mismatches = 0

    for row_number, row in enumerate(sheet.iter_rows(min_row=3, values_only=True), start=3):
        code = normalize_text(row[indexes["kode"]])
        if not code:
            continue
        if code in seen_codes:
            raise SeedError("Kode kontrol duplikat ditemukan pada sheet Control Description.")
        seen_codes.add(code)
        unit = unit_map.get(code)
        if unit is None:
            raise SeedError(f"UNIT untuk kode kontrol {code!r} tidak ditemukan di Kamus2!O:P.")
        original_unit = normalize_text(row[indexes["unit"]])
        if original_unit != unit:
            unit_mismatches += 1

        controls.append(
            {
                "kode": code,
                "sub_proses": require_value(row[indexes["sub_proses"]], "sub_proses", row_number),
                "proses": require_value(row[indexes["proses"]], "proses", row_number),
                "control_desc": normalize_text(row[indexes["control_desc"]]),
                "min_sampel": normalize_text(row[indexes["min_sampel"]]),
                "statis_dinamis": normalize_text(row[indexes["statis_dinamis"]]),
                "onsite_offsite": normalize_text(row[indexes["onsite_offsite"]]),
                "cakupan": require_value(row[indexes["cakupan"]], "cakupan", row_number),
                "unit": unit,
            }
        )

    if len(controls) != EXPECTED_CONTROLS:
        raise SeedError(f"Jumlah kontrol harus {EXPECTED_CONTROLS}; ditemukan {len(controls)}.")
    if unit_mismatches != EXPECTED_UNIT_MISMATCHES:
        raise SeedError(
            f"Jumlah perbedaan UNIT terhadap Control Description harus "
            f"{EXPECTED_UNIT_MISMATCHES}; ditemukan {unit_mismatches}."
        )
    if next((item["unit"] for item in controls if item["kode"] == "SPV1019"), None) != "SPV":
        raise SeedError("Kamus2!O:P harus memetakan SPV1019 ke UNIT SPV.")
    return controls, unit_mismatches


def extract_risk_names(sheet: Any) -> list[dict[str, str | None]]:
    # Kamus2!CU:CW: Kode, Key Process, Risk Name. Row 2 is the header.
    rows: list[dict[str, str | None]] = []
    seen: set[tuple[str, str]] = set()
    for row_number, row in enumerate(
        sheet.iter_rows(min_row=3, min_col=99, max_col=101, values_only=True),
        start=3,
    ):
        code = normalize_text(row[0])
        key_process = normalize_text(row[1])
        risk_name = None if row[2] in (None, "") else str(row[2])
        if not code and not risk_name:
            continue
        if not code or not risk_name:
            raise SeedError(f"Kode/risk name tidak lengkap pada Kamus2 baris {row_number}.")
        pair = (code, risk_name)
        if pair in seen:
            raise SeedError("Pasangan kode dan risk name duplikat ditemukan.")
        seen.add(pair)
        rows.append({"kode": code, "key_process": key_process, "risk_name": risk_name})

    if len(rows) != EXPECTED_SOURCE_RISK_NAMES:
        raise SeedError(
            f"Jumlah risk name sumber harus {EXPECTED_SOURCE_RISK_NAMES}; ditemukan {len(rows)}."
        )
    newline_count = sum("\n" in str(row["risk_name"]) for row in rows)
    if newline_count != EXPECTED_RISK_NAMES_WITH_NEWLINES:
        raise SeedError(
            f"Jumlah risk name dengan newline harus {EXPECTED_RISK_NAMES_WITH_NEWLINES}; "
            f"ditemukan {newline_count}."
        )

    if not any(row["kode"] == "SPV1019" for row in rows):
        rows.append(
            {
                "kode": "SPV1019",
                "key_process": "Aktivitas Kas Teller & Kas Besar",
                "risk_name": "Risk Name Lainnya",
            }
        )
    if len(rows) != EXPECTED_SOURCE_RISK_NAMES + 1:
        raise SeedError("Hasil risk name harus berjumlah 370 data sumber ditambah fallback.")
    return rows


def extract_employees_and_profile(sheet: Any) -> tuple[dict[str, Any], list[dict[str, str]]]:
    indexes = header_indexes(
        sheet,
        {
            "kode": ("KODE",),
            "nik_bic": ("NIK BIC (ANGKA)",),
            "nama_bic": ("NAMA BIC",),
            "kode_cabang": ("KODE CABANG (ANGKA)",),
            "nama_cabang": ("NAMA CABANG",),
            "area": ("AREA",),
            "nik_maker": ("NIK MAKER (ANGKA)",),
            "nama_maker": ("NAMA MAKER",),
            "bosm_os_oo": ("BOSM/OS/OO",),
            "bm": ("BM",),
        },
        max_columns=35,
    )
    profile_rows: Counter[tuple[str, ...]] = Counter()
    employees: dict[str, str] = {}

    for row_number, row in enumerate(sheet.iter_rows(min_row=2, values_only=True), start=2):
        if not normalize_text(row[indexes["kode"]]):
            continue
        branch_code = normalize_text(row[indexes["kode_cabang"]])
        if not branch_code or not branch_code.isdigit():
            continue

        profile = tuple(
            require_value(row[indexes[field]], field, row_number)
            for field in ("nik_bic", "nama_bic", "kode_cabang", "nama_cabang", "area")
        ) + tuple(normalize_text(row[indexes[field]]) or "" for field in ("bosm_os_oo", "bm"))
        profile_rows[profile] += 1

        nik = normalize_text(row[indexes["nik_maker"]])
        if not nik:
            continue
        if not nik.isdigit():
            raise SeedError("NIK Maker harus berupa angka; data master pegawai tidak dibuat.")
        name = require_value(row[indexes["nama_maker"]], "nama_maker", row_number)
        existing_name = employees.get(nik)
        if existing_name is not None and existing_name != name:
            raise SeedError("Satu NIK Maker memiliki nama yang tidak konsisten.")
        employees[nik] = name

    if len(profile_rows) != 1:
        raise SeedError(
            "Workbook harus berisi tepat satu profil auditor/cabang yang konsisten."
        )
    if len(employees) != EXPECTED_EMPLOYEES:
        raise SeedError(
            f"Jumlah pegawai cabang lokal harus {EXPECTED_EMPLOYEES}; ditemukan {len(employees)}."
        )

    profile_values = next(iter(profile_rows))
    profile = {
        "nik_bic": profile_values[0],
        "nama_bic": profile_values[1],
        "kode_cabang": profile_values[2],
        "nama_cabang": profile_values[3],
        "area": profile_values[4],
        "default_bosm": profile_values[5] or None,
        "default_bm": profile_values[6] or None,
        "default_ricm": None,
    }
    return profile, [
        {"nik": nik, "nama": name}
        for nik, name in sorted(employees.items())
    ]


def unique_options(values: Iterable[Any]) -> list[str]:
    options: list[str] = []
    seen: set[str] = set()
    for value in values:
        normalized = normalize_text(value)
        if normalized and normalized not in seen:
            seen.add(normalized)
            options.append(normalized)
    return options


def extract_lookups(sheet: Any) -> list[dict[str, Any]]:
    # Kamus2 row 2 is the dictionary header; data starts on row 3.
    options: dict[str, list[str]] = {
        "kriteria": [],
        "risiko": [],
        "penyebab": [],
        "sub_penyebab": [],
        "admin_simpel": [],
    }
    subcause_parents: dict[str, set[str]] = defaultdict(set)

    for row in sheet.iter_rows(min_row=3, values_only=True):
        administrative = normalize_text(row[23])  # X
        if administrative:
            options["admin_simpel"].append(administrative)

        impact = normalize_text(row[33])  # AH
        if impact in CRITERIA_OPTIONS:
            options["kriteria"].append(impact)
        if impact in RISK_OPTIONS:
            options["risiko"].append(impact)

        cause = normalize_text(row[35])  # AJ
        subcause = normalize_text(row[36])  # AK
        if cause:
            options["penyebab"].append(cause)
        if cause and subcause:
            options["sub_penyebab"].append(subcause)
            subcause_parents[subcause].add(cause)

    result: list[dict[str, Any]] = []
    for category, values in options.items():
        for order, value in enumerate(unique_options(values), start=1):
            parents = subcause_parents.get(value, set()) if category == "sub_penyebab" else set()
            if len(parents) > 1:
                raise SeedError("Satu sub-penyebab memiliki beberapa kategori induk.")
            result.append(
                {
                    "kategori": category,
                    "nilai": value,
                    "parent": next(iter(parents)) if parents else None,
                    "urutan": order,
                }
            )

    if len(result) != EXPECTED_LOOKUPS:
        counts = Counter(row["kategori"] for row in result)
        raise SeedError(
            f"Lookup harus berjumlah {EXPECTED_LOOKUPS}; ditemukan {len(result)} "
            f"dengan rincian kategori {dict(counts)}."
        )
    return result


def insert_statement(
    table: str,
    columns: list[str],
    records: list[dict[str, Any]],
    conflict: str,
) -> str:
    if not records:
        raise SeedError(f"Tidak ada data untuk tabel {table}.")
    values = []
    for record in records:
        values.append(
            "  (" + ", ".join(sql_literal(record.get(column)) for column in columns) + ")"
        )
    return (
        f"INSERT INTO {table} ({', '.join(columns)}) VALUES\n"
        + ",\n".join(values)
        + f"\nON CONFLICT {conflict};"
    )


def render_seed(
    auditor_uuid: str,
    profile: dict[str, Any],
    controls: list[dict[str, Any]],
    risk_names: list[dict[str, Any]],
    employees: list[dict[str, Any]],
    lookups: list[dict[str, Any]],
) -> str:
    profile_record = {"user_id": auditor_uuid, **profile}
    statements = [
        "-- Generated locally from the KIC source workbook. Do not commit this file.",
        "BEGIN;",
        insert_statement(
            "auditor_profile",
            [
                "user_id",
                "nik_bic",
                "nama_bic",
                "kode_cabang",
                "nama_cabang",
                "area",
                "default_bosm",
                "default_bm",
                "default_ricm",
            ],
            [profile_record],
            "(user_id) DO UPDATE SET "
            "nik_bic = EXCLUDED.nik_bic, nama_bic = EXCLUDED.nama_bic, "
            "kode_cabang = EXCLUDED.kode_cabang, nama_cabang = EXCLUDED.nama_cabang, "
            "area = EXCLUDED.area, default_bosm = EXCLUDED.default_bosm, "
            "default_bm = EXCLUDED.default_bm, default_ricm = EXCLUDED.default_ricm, "
            "updated_at = now()",
        ),
        insert_statement(
            "master_controls",
            [
                "kode",
                "sub_proses",
                "proses",
                "control_desc",
                "min_sampel",
                "statis_dinamis",
                "onsite_offsite",
                "cakupan",
                "unit",
            ],
            controls,
            "(kode) DO UPDATE SET "
            "sub_proses = EXCLUDED.sub_proses, proses = EXCLUDED.proses, "
            "control_desc = EXCLUDED.control_desc, min_sampel = EXCLUDED.min_sampel, "
            "statis_dinamis = EXCLUDED.statis_dinamis, "
            "onsite_offsite = EXCLUDED.onsite_offsite, cakupan = EXCLUDED.cakupan, "
            "unit = EXCLUDED.unit",
        ),
        insert_statement(
            "master_control_risk_names",
            ["kode", "key_process", "risk_name"],
            risk_names,
            "(kode, risk_name) DO UPDATE SET key_process = EXCLUDED.key_process",
        ),
        insert_statement(
            "master_employees",
            ["nik", "nama"],
            employees,
            "(nik) DO UPDATE SET nama = EXCLUDED.nama, is_branch_local = TRUE, is_active = TRUE",
        ),
        insert_statement(
            "master_lookup_options",
            ["kategori", "nilai", "parent", "urutan"],
            lookups,
            "(kategori, nilai) DO UPDATE SET "
            "parent = EXCLUDED.parent, urutan = EXCLUDED.urutan",
        ),
        "COMMIT;",
        "",
    ]
    return "\n\n".join(statements)


def create_seed(input_path: Path, auditor_uuid: str) -> tuple[str, dict[str, int]]:
    try:
        normalized_uuid = str(uuid.UUID(auditor_uuid))
    except ValueError as error:
        raise SeedError("--auditor-uuid harus berupa UUID valid dari akun auditor.") from error

    if normalized_uuid == AUDITOR_UUID_SENTINEL:
        raise SeedError("UUID auditor tidak boleh berupa UUID sentinel.")
    if not input_path.is_file():
        raise SeedError(f"Workbook tidak ditemukan: {input_path}")

    with warnings.catch_warnings():
        warnings.filterwarnings(
            "ignore",
            message="Data Validation extension is not supported",
            category=UserWarning,
        )
        workbook = load_workbook(input_path, read_only=True, data_only=True)
    try:
        controls_sheet = require_sheet(workbook, SHEETS["controls"])
        dictionary_sheet = require_sheet(workbook, SHEETS["lookups"])
        kkp_sheet = require_sheet(workbook, SHEETS["kkp"])

        unit_map = build_unit_map(dictionary_sheet)
        controls, mismatches = extract_controls(controls_sheet, unit_map)
        risk_names = extract_risk_names(dictionary_sheet)
        profile, employees = extract_employees_and_profile(kkp_sheet)
        lookups = extract_lookups(dictionary_sheet)
        sql = render_seed(normalized_uuid, profile, controls, risk_names, employees, lookups)
        stats = {
            "controls": len(controls),
            "risk_names": len(risk_names),
            "risk_names_with_newlines": sum("\n" in str(row["risk_name"]) for row in risk_names),
            "employees": len(employees),
            "lookups": len(lookups),
            "unit_mismatches_overridden": mismatches,
        }
        return sql, stats
    finally:
        workbook.close()


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", required=True, type=Path, help="Path to the source .xlsx workbook")
    parser.add_argument(
        "--auditor-uuid",
        required=True,
        help="UUID of the manually-created Supabase auditor account",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("supabase/seed.local.sql"),
        help="Local SQL output path (default: supabase/seed.local.sql; gitignored)",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        sql, stats = create_seed(args.input, args.auditor_uuid)
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(sql, encoding="utf-8", newline="\n")
    except (OSError, SeedError) as error:
        print(f"Seed gagal: {error}", file=sys.stderr)
        return 1

    print(f"SQL seed lokal berhasil dibuat: {args.output}")
    print(
        "Validasi: "
        f"{stats['controls']} kontrol, "
        f"{stats['risk_names']} risk name "
        f"({stats['risk_names_with_newlines']} mempertahankan newline), "
        f"{stats['employees']} pegawai, {stats['lookups']} lookup, "
        f"{stats['unit_mismatches_overridden']} UNIT mengikuti Kamus2!O:P."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
