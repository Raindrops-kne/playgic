"""fetch-analytics.py のホスト解決と Markdown 組み立てを、API を呼ばずに確認する。"""

import importlib.util
import os
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("fetch_analytics", ROOT / "scripts" / "fetch-analytics.py")
analytics = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(analytics)
PROJECTS = Path(analytics.projects_root())
KIT = Path(analytics.kit_home())
REPORTS = Path(analytics.reports_root())


def normalized(path):
    return str(path).replace("\\", "/")


def sample_account():
    day = {
        "day_totals": [{"count": 28, "sum": {"visits": 20}}],
        "day_countries": [
            {"count": 26, "sum": {"visits": 18}, "dimensions": {"countryName": "JP"}},
            {"count": 2, "sum": {"visits": 2}, "dimensions": {"countryName": "US"}},
        ],
        "day_paths": [{"count": 11, "sum": {"visits": 8}, "dimensions": {"requestPath": "/"}}],
        "day_referers": [{"count": 20, "sum": {"visits": 20}, "dimensions": {"refererHost": ""}}],
        "day_devices": [
            {"count": 24, "sum": {"visits": 19}, "dimensions": {"deviceType": "desktop"}},
            {"count": 4, "sum": {"visits": 1}, "dimensions": {"deviceType": "mobile"}},
        ],
    }
    week = {key.replace("day_", "week_"): value for key, value in day.items()}
    return {**day, **week}


class ResolveTests(unittest.TestCase):
    def test_host_is_required(self):
        with self.assertRaises(SystemExit):
            analytics.resolve_host(None, "")
        self.assertEqual(analytics.resolve_host("example.pages.dev", ""), "example.pages.dev")
        self.assertEqual(analytics.resolve_title("diet-tools.pages.dev", None, ""), "Bodic アクセスレポート")
        output = normalized(analytics.default_output(str(ROOT), "example.pages.dev"))
        self.assertTrue(output.endswith("gic-kit/reports/sites/example-pages-dev/analytics-report.md"))
        self.assertTrue(output.startswith(normalized(REPORTS) + "/"))
        self.assertNotIn("/projects/reports/", output)
        self.assertNotIn("/vendor/gic-kit/reports/", output)

    def test_cli_host_overrides_env(self):
        self.assertEqual(analytics.resolve_host("playgic.pages.dev", "knowgic.pages.dev"), "playgic.pages.dev")
        self.assertEqual(analytics.resolve_title("playgic.pages.dev", None, ""), "Playgic アクセスレポート")
        self.assertEqual(analytics.resolve_title("knowgic.pages.dev", None, ""), "Knowgic アクセスレポート")

    def test_env_host_and_custom_title(self):
        self.assertEqual(analytics.resolve_host(None, "example.pages.dev"), "example.pages.dev")
        self.assertEqual(analytics.resolve_title("example.pages.dev", None, "Example アクセスレポート"), "Example アクセスレポート")
        output = normalized(analytics.default_output(str(ROOT), "playgic.pages.dev"))
        self.assertTrue(output.endswith("gic-kit/reports/sites/playgic/analytics-report.md"))
        self.assertTrue(output.startswith(normalized(REPORTS) + "/"))
        self.assertNotIn("/projects/reports/", output)

    def test_rejects_unsafe_host(self):
        for host in ("https://playgic.pages.dev", 'playgic.pages.dev" }', "play gic", "..pages.dev"):
            with self.assertRaises(SystemExit):
                analytics.resolve_host(host, "")

    def test_sister_hosts_and_comparison_output(self):
        self.assertEqual(
            analytics.SISTER_HOSTS,
            ("diet-tools.pages.dev", "knowgic.pages.dev", "playgic.pages.dev"),
        )
        comparison = normalized(analytics.comparison_output(str(ROOT)))
        self.assertTrue(comparison.endswith("gic-kit/reports/all/analytics-report-3hosts.md"))
        self.assertTrue(comparison.startswith(normalized(REPORTS) + "/"))
        self.assertNotIn("/projects/reports/", comparison)
        self.assertEqual(analytics.short_host_label("diet-tools.pages.dev"), "Bodic")

    def test_site_flag_and_separate_outputs(self):
        self.assertEqual(analytics.site_by_id("Bodic")["host"], "diet-tools.pages.dev")
        self.assertEqual(analytics.resolve_target("knowgic", None, "", ""), "knowgic.pages.dev")
        self.assertEqual(analytics.resolve_target("playgic", None, "", ""), "playgic.pages.dev")
        self.assertEqual(analytics.resolve_target(None, "playgic.pages.dev", "bodic", ""), "playgic.pages.dev")
        self.assertEqual(analytics.resolve_target(None, None, "bodic", "knowgic.pages.dev"), "diet-tools.pages.dev")
        with self.assertRaises(SystemExit):
            analytics.resolve_target("bodic", "playgic.pages.dev", "", "")
        with self.assertRaises(SystemExit):
            analytics.resolve_target("nope", None, "", "")
        with self.assertRaises(SystemExit):
            analytics.reject_conflicting_mode(True, "bodic", None)
        root = str(ROOT)
        site_root = str(PROJECTS / "bodic")
        single = normalized(analytics.default_output(root, "diet-tools.pages.dev"))
        batch = normalized(analytics.batch_site_output(root, "knowgic.pages.dev"))
        site_single = normalized(analytics.default_output(site_root, "diet-tools.pages.dev"))
        self.assertTrue(single.endswith("gic-kit/reports/sites/bodic/analytics-report.md"))
        self.assertTrue(batch.endswith("gic-kit/reports/all/knowgic/analytics-report.md"))
        self.assertEqual(single, site_single)
        self.assertTrue(single.startswith(normalized(REPORTS) + "/"))
        self.assertTrue(batch.startswith(normalized(REPORTS) + "/"))
        self.assertNotIn("/projects/reports/", single)
        self.assertNotIn("/bodic/reports/", site_single)
        self.assertNotIn("/vendor/gic-kit/reports/", single)
        self.assertNotIn("/sites/", batch)
        self.assertNotIn("/all/", single)

    def test_default_reports_follow_script_location(self):
        kit_script = str(PROJECTS / "gic-kit" / "scripts" / "fetch-analytics.py")
        vendor_script = str(PROJECTS / "bodic" / "vendor" / "gic-kit" / "scripts" / "fetch-analytics.py")
        self.assertEqual(normalized(analytics.projects_root(kit_script)), normalized(PROJECTS))
        self.assertEqual(normalized(analytics.projects_root(vendor_script)), normalized(PROJECTS))
        self.assertEqual(normalized(analytics.kit_home(kit_script)), normalized(KIT))
        self.assertEqual(normalized(analytics.kit_home(vendor_script)), normalized(KIT))
        self.assertEqual(normalized(analytics.reports_root(kit_script)), normalized(REPORTS))
        self.assertEqual(normalized(analytics.reports_root(vendor_script)), normalized(REPORTS))
        self.assertTrue(normalized(REPORTS).endswith("gic-kit/reports"))
        self.assertFalse(normalized(REPORTS).endswith("projects/reports"))

    def test_env_search_reaches_projects_from_worktree(self):
        root = os.path.join("C:\\", "Users", "ryota", "projects", "_analytics-cleanup", "bodic")
        script = os.path.join(root, "vendor", "gic-kit", "scripts", "fetch-analytics.py")
        bases = [path.replace("\\", "/") for path in analytics.env_search_bases(root, script)]
        self.assertIn("C:/Users/ryota/projects", bases)

    def test_report_sections(self):
        windows = {
            "day": ("2026-11-30T05:44:33Z", "2026-12-01T05:44:33Z"),
            "week": ("2026-11-24T05:44:33Z", "2026-12-01T05:44:33Z"),
        }
        report, summary = analytics.build_report(
            "Bodic アクセスレポート",
            "diet-tools.pages.dev",
            "2026-12-01 14:44 JST",
            windows,
            sample_account(),
        )
        self.assertTrue(report.startswith("# Bodic アクセスレポート\n"))
        self.assertIn("- 対象ホスト: `diet-tools.pages.dev`", report)
        self.assertEqual(report.count("## 直近24時間"), 1)
        self.assertEqual(report.count("## 直近7日間"), 1)
        for heading in ("### 国別（日本と海外）", "### 人気ページ（上位15件）", "### 参照元（上位10件）", "### デバイス別"):
            self.assertEqual(report.count(heading), 2)
        self.assertIn("- 訪問数（visits）: 20", report)
        self.assertIn("- ページビュー（count）: 28", report)
        self.assertIn("| 日本 | 18 | 26 | 92.9% |", report)
        self.assertIn("| 1 | `/` | 8 | 11 |", report)
        self.assertIn("| 1 | （参照元なし） | 20 | 20 |", report)
        self.assertIn("| デスクトップ | 19 | 24 | 85.7% |", report)
        self.assertEqual(summary[0], "直近24時間: 訪問 20 / ページビュー 28")
        query = analytics.period_query("playgic.pages.dev", "day", windows["day"][0], windows["day"][1])
        self.assertIn('requestHost: "playgic.pages.dev"', query)
        self.assertIn("sum { visits }", query)
        self.assertIn("limit: 15", query)
        self.assertIn("limit: 10", query)

    def test_comparison_report(self):
        windows = {
            "day": ("2026-11-30T05:44:33Z", "2026-12-01T05:44:33Z"),
            "week": ("2026-11-24T05:44:33Z", "2026-12-01T05:44:33Z"),
        }
        account = sample_account()
        results = [
            {"host": "diet-tools.pages.dev", "title": "Bodic", "account": account},
            {"host": "knowgic.pages.dev", "title": "Knowgic", "account": account},
            {"host": "playgic.pages.dev", "title": "Playgic", "account": account},
        ]
        report, summary = analytics.build_comparison_report("2026-12-01 14:44 JST", windows, results)
        self.assertTrue(report.startswith("# 3ホスト アクセス比較レポート\n"))
        self.assertIn("| サイト | ホスト | 訪問数 | ページビュー |", report)
        self.assertIn("| Bodic | `diet-tools.pages.dev` | 20 | 28 |", report)
        self.assertIn("| Knowgic | `knowgic.pages.dev` | 20 | 28 |", report)
        self.assertIn("| Playgic | `playgic.pages.dev` | 20 | 28 |", report)
        self.assertIn("### 人気ページ（上位5件・サイト別）", report)
        self.assertIn("### 参照元（上位5件・サイト別）", report)
        self.assertIn("### デバイス別（上位・サイト別）", report)
        self.assertEqual(len(summary), 3)
        self.assertEqual(summary[0], "Bodic: 訪問 20 / ページビュー 28")


if __name__ == "__main__":
    unittest.main()
