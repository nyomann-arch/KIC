import importlib.util
import unittest
from pathlib import Path


SCRIPT_PATH = Path(__file__).resolve().parents[1] / "scripts" / "seed_from_excel.py"
SPEC = importlib.util.spec_from_file_location("seed_from_excel", SCRIPT_PATH)
assert SPEC is not None and SPEC.loader is not None
seed_from_excel = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(seed_from_excel)


class SeedGeneratorTests(unittest.TestCase):
    def test_source_workbook_generates_expected_branch_master_seed(self) -> None:
        workbook = Path.home() / "Downloads" / "Kertas Kerja Pemeriksaan_v04 Agt 2026_contoh.xlsx"
        if not workbook.is_file():
            self.skipTest("Source workbook is not available in the user's Downloads directory")

        sql, stats = seed_from_excel.create_seed(
            workbook,
            "123e4567-e89b-42d3-a456-426614174000",
        )

        self.assertEqual(
            stats,
            {
                "controls": 125,
                "risk_names": 371,
                "risk_names_with_newlines": 72,
                "employees": 13,
                "lookups": 85,
                "unit_mismatches_overridden": 15,
            },
        )
        self.assertIn("E'SPV1019', E'Aktivitas Kas Teller & Kas Besar'", sql)
        self.assertIn(
            "E'Aktivitas Kas Teller & Kas Besar', E'Risk Name Lainnya'",
            sql,
        )
        self.assertIn(r"E'Kesalahan transaksi\nTransaksi", sql)
        self.assertIn("E'JIHAD'", sql)
        self.assertNotIn("JIHAD ", sql)
        self.assertNotIn("INSERT INTO kkp_entries", sql)

    def test_seed_refuses_placeholder_auditor_uuid(self) -> None:
        with self.assertRaises(seed_from_excel.SeedError):
            seed_from_excel.create_seed(
                Path("missing.xlsx"),
                seed_from_excel.AUDITOR_UUID_SENTINEL,
            )

    def test_sql_literals_escape_quotes_and_preserve_newlines(self) -> None:
        literal = seed_from_excel.sql_literal("Auditor's line 1\nline 2")
        self.assertEqual(literal, r"E'Auditor''s line 1\nline 2'")


if __name__ == "__main__":
    unittest.main()
