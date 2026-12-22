r"""Playgic の入口。集計本体は gic-kit の fetch-analytics.py。

引数なしは playgic（playgic.pages.dev）を c:\Users\ryota\projects\gic-kit\reports\sites\playgic\ に書く。
他サイトは --site bodic / --site knowgic。3サイト比較は --all（c:\Users\ryota\projects\gic-kit\reports\all\）。
普段の実行は gic-kit のバッチ、またはキットでの --site / --all。入口を残しても、レポートはサイトリポジトリの reports/ に書かない。
"""

import importlib.util
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CANDIDATES = (
    os.path.join(ROOT, "vendor", "gic-kit", "scripts", "fetch-analytics.py"),
    os.path.normpath(os.path.join(ROOT, "..", "gic-kit", "scripts", "fetch-analytics.py")),
)
DEFAULT_SITE = "playgic"
DEFAULT_HOST = "playgic.pages.dev"


def resolve_kit_path():
    for path in CANDIDATES:
        if os.path.isfile(path):
            return path
    raise SystemExit(
        "gic-kit の解析スクリプトが見つかりません。vendor/gic-kit/scripts か隣の ../gic-kit/scripts を確認してください。"
    )


def load_kit():
    kit_path = resolve_kit_path()
    spec = importlib.util.spec_from_file_location("gic_kit_fetch_analytics", kit_path)
    if spec is None or spec.loader is None:
        raise SystemExit(f"gic-kit の解析スクリプトを読めません: {kit_path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.DEFAULT_SITE = DEFAULT_SITE
    module.DEFAULT_HOST = DEFAULT_HOST
    module.ROOT = ROOT
    module.ENV_PATH = os.path.join(ROOT, ".env")
    return module


kit = load_kit()


def main(argv=None):
    kit.DEFAULT_SITE = DEFAULT_SITE
    kit.DEFAULT_HOST = DEFAULT_HOST
    kit.ROOT = ROOT
    kit.ENV_PATH = os.path.join(ROOT, ".env")
    return kit.main(argv)


if __name__ == "__main__":
    main()
