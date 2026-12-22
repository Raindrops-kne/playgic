"""Cloudflare Web Analytics の直近24時間と7日間を集計し、Markdownで書き出す。

認証の正はキット本体の `.env`。キットに無いときは隣の bodic / knowgic / playgic を探す。
レポートの既定出力先はキット本体の `gic-kit/reports`。作業ディレクトリ、vendor、各サイトの ROOT には依存しない。
個別は --site bodic|knowgic|playgic（または --host）。一括比較は --all。
個別は reports/sites/<名前>/、一括は reports/all/ に書き、混ぜない。
Bodic / Knowgic / Playgic の scripts/fetch-analytics.py は、このファイルを呼ぶ薄い入口。
"""

import argparse
import json
import os
import re
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

DEFAULT_HOST = ""
DEFAULT_SITE = ""
API_URL = "https://api.cloudflare.com/client/v4/graphql"
FALLBACK_PROJECTS = r"c:\Users\ryota\projects"
FALLBACK_KIT = r"c:\Users\ryota\projects\gic-kit"
ROOT = ""
ENV_PATH = ""
JST = timezone(timedelta(hours=9))
HOST_RE = re.compile(r"^[A-Za-z0-9.-]+$")
SITES = (
    {"id": "bodic", "host": "diet-tools.pages.dev", "title": "Bodic アクセスレポート", "label": "Bodic"},
    {"id": "knowgic", "host": "knowgic.pages.dev", "title": "Knowgic アクセスレポート", "label": "Knowgic"},
    {"id": "playgic", "host": "playgic.pages.dev", "title": "Playgic アクセスレポート", "label": "Playgic"},
)
SISTER_HOSTS = tuple(site["host"] for site in SITES)
KNOWN_TITLES = {site["host"]: site["title"] for site in SITES}
DEVICE_LABELS = {
    "desktop": "デスクトップ",
    "mobile": "モバイル",
    "tablet": "タブレット",
}


def load_env(path):
    if not os.path.isfile(path):
        raise SystemExit(f".env が見つかりません: {path}")
    values = {}
    with open(path, encoding="utf-8") as handle:
        for raw in handle:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            values[key.strip()] = value.strip().strip('"').strip("'")
    return values


def require_credentials(values):
    token = values.get("CLOUDFLARE_API_TOKEN", "")
    account_id = values.get("CLOUDFLARE_ACCOUNT_ID", "")
    if not token or not account_id:
        raise SystemExit(".env に CLOUDFLARE_API_TOKEN と CLOUDFLARE_ACCOUNT_ID が必要です。")
    return token, account_id


def normalize_site_id(value):
    if value is None:
        return ""
    return str(value).strip().lower()


def site_by_id(site_id):
    key = normalize_site_id(site_id)
    for site in SITES:
        if site["id"] == key:
            return site
    names = " / ".join(site["id"] for site in SITES)
    raise SystemExit(f"未知のサイトです: {site_id}。使える名前は {names} です。")


def site_by_host(host):
    for site in SITES:
        if site["host"] == host:
            return site
    return None


def resolve_host(cli_host, env_host):
    host = (cli_host or env_host or DEFAULT_HOST).strip()
    if not host:
        raise SystemExit(
            "集計対象が未指定です。--site bodic（knowgic / playgic）、--host、または --all を指定してください。"
        )
    if not HOST_RE.fullmatch(host) or ".." in host or host.startswith((".", "-")) or host.endswith((".", "-")):
        raise SystemExit("ホスト名は英数字、ドット、ハイフンだけにしてください。スキームは付けません。")
    return host


def reject_conflicting_mode(all_sites, site, host):
    if all_sites and (site or host):
        raise SystemExit("--all と --site / --host は同時に指定できません。")
    if site and host:
        raise SystemExit("--site と --host は同時に指定できません。")


def resolve_target(cli_site, cli_host, env_site, env_host):
    cli_site = normalize_site_id(cli_site)
    env_site = normalize_site_id(env_site)
    cli_host = (cli_host or "").strip()
    env_host = (env_host or "").strip()
    reject_conflicting_mode(False, cli_site, cli_host)
    if cli_site:
        return site_by_id(cli_site)["host"]
    if cli_host:
        return resolve_host(cli_host, "")
    if env_site:
        return site_by_id(env_site)["host"]
    if env_host:
        return resolve_host(None, env_host)
    if normalize_site_id(DEFAULT_SITE):
        return site_by_id(DEFAULT_SITE)["host"]
    return resolve_host(None, "")


def resolve_title(host, cli_title, env_title):
    title = (cli_title or env_title or "").strip()
    if title:
        return title
    return KNOWN_TITLES.get(host, f"{host} アクセスレポート")


def output_slug(host):
    site = site_by_host(host)
    if site:
        return site["id"]
    return host.replace(".", "-")


def projects_root(script_file=None):
    cursor = os.path.dirname(os.path.abspath(script_file or __file__))
    for _ in range(8):
        try:
            names = set(os.listdir(cursor))
        except OSError:
            names = set()
        if "gic-kit" in names and names.intersection({"bodic", "knowgic", "playgic"}):
            return cursor
        parent = os.path.dirname(cursor)
        if parent == cursor:
            break
        cursor = parent
    return FALLBACK_PROJECTS


def kit_home(script_file=None):
    projects = projects_root(script_file)
    candidate = os.path.join(projects, "gic-kit")
    if os.path.isdir(candidate):
        return candidate
    return FALLBACK_KIT


def reports_root(script_file=None):
    return os.path.join(kit_home(script_file), "reports")


def default_output(root, host):
    return os.path.join(reports_root(), "sites", output_slug(host), "analytics-report.md")


def batch_site_output(root, host):
    return os.path.join(reports_root(), "all", output_slug(host), "analytics-report.md")


def comparison_output(root):
    return os.path.join(reports_root(), "all", "analytics-report-3hosts.md")


def env_search_bases(root, script_file):
    bases = []

    def add(path):
        path = os.path.abspath(path)
        if path not in bases:
            bases.append(path)

    add(os.path.dirname(os.path.abspath(root)))
    kit_root = os.path.dirname(os.path.dirname(os.path.abspath(script_file)))
    add(os.path.dirname(kit_root))
    cursor = os.path.abspath(root)
    for _ in range(4):
        parent = os.path.dirname(cursor)
        if parent == cursor:
            break
        add(parent)
        cursor = parent
    return bases


def credentials_ready(path):
    if not os.path.isfile(path):
        return False
    values = load_env(path)
    return bool(values.get("CLOUDFLARE_API_TOKEN") and values.get("CLOUDFLARE_ACCOUNT_ID"))


def find_env(root):
    kit_env = os.path.join(kit_home(), ".env")
    if credentials_ready(kit_env):
        return kit_env
    local = os.path.join(root, ".env")
    if credentials_ready(local):
        return local
    for base in env_search_bases(root, __file__):
        for name in ("bodic", "knowgic", "playgic"):
            path = os.path.join(base, name, ".env")
            if credentials_ready(path):
                return path
    if os.path.isfile(kit_env):
        return kit_env
    return local


def iso_z(moment):
    return moment.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def period_query(host, prefix, since, until):
    window = f'datetime_geq: "{since}", datetime_leq: "{until}", requestHost: "{host}"'
    return f"""
    query ($accountTag: String!) {{
      viewer {{
        accounts(filter: {{ accountTag: $accountTag }}) {{
          {prefix}_totals: rumPageloadEventsAdaptiveGroups(
            filter: {{ {window} }}
            limit: 1
          ) {{
            count
            sum {{ visits }}
          }}
          {prefix}_countries: rumPageloadEventsAdaptiveGroups(
            filter: {{ {window} }}
            limit: 250
            orderBy: [count_DESC]
          ) {{
            count
            sum {{ visits }}
            dimensions {{ countryName }}
          }}
          {prefix}_paths: rumPageloadEventsAdaptiveGroups(
            filter: {{ {window} }}
            limit: 15
            orderBy: [count_DESC]
          ) {{
            count
            sum {{ visits }}
            dimensions {{ requestPath }}
          }}
          {prefix}_referers: rumPageloadEventsAdaptiveGroups(
            filter: {{ {window} }}
            limit: 10
            orderBy: [count_DESC]
          ) {{
            count
            sum {{ visits }}
            dimensions {{ refererHost }}
          }}
          {prefix}_devices: rumPageloadEventsAdaptiveGroups(
            filter: {{ {window} }}
            limit: 10
            orderBy: [count_DESC]
          ) {{
            count
            sum {{ visits }}
            dimensions {{ deviceType }}
          }}
        }}
      }}
    }}
    """


def graphql(token, query, variables):
    body = json.dumps({"query": query, "variables": variables}).encode("utf-8")
    request = urllib.request.Request(
        API_URL,
        data=body,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")
        raise SystemExit(f"Cloudflare API が HTTP {error.code} を返しました。\n{detail}") from error
    except urllib.error.URLError as error:
        raise SystemExit(f"Cloudflare API に接続できません: {error.reason}") from error
    if payload.get("errors"):
        messages = "; ".join(item.get("message", "unknown error") for item in payload["errors"])
        raise SystemExit(f"GraphQL エラー: {messages}")
    accounts = payload.get("data", {}).get("viewer", {}).get("accounts") or []
    if not accounts:
        raise SystemExit("アカウントの集計結果が空でした。CLOUDFLARE_ACCOUNT_ID を確認してください。")
    return accounts[0]


def visits_of(row):
    return int((row.get("sum") or {}).get("visits") or 0)


def views_of(row):
    return int(row.get("count") or 0)


def totals_of(rows):
    if not rows:
        return 0, 0
    return visits_of(rows[0]), views_of(rows[0])


def percent(part, whole):
    if not whole:
        return "—"
    return f"{part / whole * 100:.1f}%"


def cell(value):
    return str(value).replace("|", "\\|").replace("\n", " ")


def country_split(rows):
    japan_visits = japan_views = other_visits = other_views = 0
    for row in rows:
        name = ((row.get("dimensions") or {}).get("countryName") or "").strip().upper()
        if name in {"JP", "JAPAN", "日本"}:
            japan_visits += visits_of(row)
            japan_views += views_of(row)
        else:
            other_visits += visits_of(row)
            other_views += views_of(row)
    return japan_visits, japan_views, other_visits, other_views


def ranked_rows(rows, key):
    ranked = []
    for row in rows:
        label = (row.get("dimensions") or {}).get(key) or ""
        ranked.append((label, visits_of(row), views_of(row)))
    ranked.sort(key=lambda item: (-item[2], -item[1], item[0]))
    return ranked


def short_host_label(host):
    site = site_by_host(host)
    if site:
        return site["label"]
    if host.startswith("diet-tools."):
        return "Bodic"
    if host.startswith("knowgic."):
        return "Knowgic"
    if host.startswith("playgic."):
        return "Playgic"
    return host


def section(title, since, until, account):
    prefix = title
    visit_total, view_total = totals_of(account[f"{prefix}_totals"])
    japan_visits, japan_views, other_visits, other_views = country_split(account[f"{prefix}_countries"])
    country_views = japan_views + other_views
    lines = [
        f"## { '直近24時間' if prefix == 'day' else '直近7日間' }",
        "",
        f"- 期間（UTC）: `{since}` から `{until}` まで",
        f"- 訪問数（visits）: {visit_total}",
        f"- ページビュー（count）: {view_total}",
        "",
        "### 国別（日本と海外）",
        "",
        "| 区分 | 訪問数 | ページビュー | ページビュー比率 |",
        "| --- | ---: | ---: | ---: |",
        f"| 日本 | {japan_visits} | {japan_views} | {percent(japan_views, country_views)} |",
        f"| 海外 | {other_visits} | {other_views} | {percent(other_views, country_views)} |",
        "",
        "### 人気ページ（上位15件）",
        "",
        "| 順位 | パス | 訪問数 | ページビュー |",
        "| ---: | --- | ---: | ---: |",
    ]
    paths = ranked_rows(account[f"{prefix}_paths"], "requestPath")
    if paths:
        for index, (path, visits, views) in enumerate(paths, start=1):
            lines.append(f"| {index} | `{cell(path or '/')}` | {visits} | {views} |")
    else:
        lines.append("| — | データなし | 0 | 0 |")
    lines.extend(
        [
            "",
            "### 参照元（上位10件）",
            "",
            "| 順位 | 参照元ホスト | 訪問数 | ページビュー |",
            "| ---: | --- | ---: | ---: |",
        ]
    )
    referers = ranked_rows(account[f"{prefix}_referers"], "refererHost")
    if referers:
        for index, (host, visits, views) in enumerate(referers, start=1):
            label = host or "（参照元なし）"
            lines.append(f"| {index} | {cell(label)} | {visits} | {views} |")
    else:
        lines.append("| — | データなし | 0 | 0 |")
    lines.extend(
        [
            "",
            "### デバイス別",
            "",
            "| デバイス | 訪問数 | ページビュー | ページビュー比率 |",
            "| --- | ---: | ---: | ---: |",
        ]
    )
    devices = ranked_rows(account[f"{prefix}_devices"], "deviceType")
    device_views = sum(views for _, _, views in devices)
    if devices:
        for name, visits, views in devices:
            label = DEVICE_LABELS.get(name, name or "不明")
            lines.append(f"| {cell(label)} | {visits} | {views} | {percent(views, device_views)} |")
    else:
        lines.append("| データなし | 0 | 0 | — |")
    lines.append("")
    return lines, visit_total, view_total


def build_report(title, host, fetched, windows, account):
    lines = [
        f"# {title}",
        "",
        f"- 対象ホスト: `{host}`",
        f"- 取得日時: {fetched}",
        "- 出典: Cloudflare Web Analytics（`rumPageloadEventsAdaptiveGroups`）",
        "- 訪問数は `sum.visits`、ページビューは `count`",
        "",
    ]
    summary = []
    for prefix, heading in (("day", "直近24時間"), ("week", "直近7日間")):
        since, until = windows[prefix]
        block, visits, views = section(prefix, since, until, account)
        lines.extend(block)
        summary.append(f"{heading}: 訪問 {visits} / ページビュー {views}")
    report = "\n".join(lines).rstrip() + "\n"
    return report, summary


def ranked_preview(rows, key, limit=5):
    ranked = ranked_rows(rows, key)[:limit]
    if not ranked:
        return "データなし"
    parts = []
    for label, visits, views in ranked:
        text = label or ("/" if key == "requestPath" else "（参照元なし）")
        if key == "deviceType":
            text = DEVICE_LABELS.get(label, label or "不明")
        if key == "requestPath":
            text = f"`{text}`"
        parts.append(f"{text} ({views} PV)")
    return " / ".join(parts)


def build_comparison_report(fetched, windows, results):
    """results: list of dict(host, title, account)."""
    lines = [
        "# 3ホスト アクセス比較レポート",
        "",
        f"- 取得日時: {fetched}",
        "- 対象: Bodic (`diet-tools.pages.dev`) / Knowgic (`knowgic.pages.dev`) / Playgic (`playgic.pages.dev`)",
        "- 出典: Cloudflare Web Analytics（`rumPageloadEventsAdaptiveGroups`）",
        "- 訪問数は `sum.visits`、ページビューは `count`",
        "",
    ]
    summary = []
    for prefix, heading in (("day", "直近24時間"), ("week", "直近7日間")):
        since, until = windows[prefix]
        lines.extend(
            [
                f"## {heading}",
                "",
                f"- 期間（UTC）: `{since}` から `{until}` まで",
                "",
                "| サイト | ホスト | 訪問数 | ページビュー |",
                "| --- | --- | ---: | ---: |",
            ]
        )
        for item in results:
            visits, views = totals_of(item["account"][f"{prefix}_totals"])
            label = short_host_label(item["host"])
            lines.append(f"| {label} | `{item['host']}` | {visits} | {views} |")
            if prefix == "week":
                summary.append(f"{label}: 訪問 {visits} / ページビュー {views}")
        lines.extend(
            [
                "",
                "### 人気ページ（上位5件・サイト別）",
                "",
                "| サイト | 上位パス（PV） |",
                "| --- | --- |",
            ]
        )
        for item in results:
            preview = ranked_preview(item["account"][f"{prefix}_paths"], "requestPath")
            lines.append(f"| {short_host_label(item['host'])} | {cell(preview)} |")
        lines.extend(
            [
                "",
                "### 参照元（上位5件・サイト別）",
                "",
                "| サイト | 上位参照元（PV） |",
                "| --- | --- |",
            ]
        )
        for item in results:
            preview = ranked_preview(item["account"][f"{prefix}_referers"], "refererHost")
            lines.append(f"| {short_host_label(item['host'])} | {cell(preview)} |")
        lines.extend(
            [
                "",
                "### デバイス別（上位・サイト別）",
                "",
                "| サイト | デバイス（PV） |",
                "| --- | --- |",
            ]
        )
        for item in results:
            preview = ranked_preview(item["account"][f"{prefix}_devices"], "deviceType")
            lines.append(f"| {short_host_label(item['host'])} | {cell(preview)} |")
        lines.append("")
    report = "\n".join(lines).rstrip() + "\n"
    return report, summary


def fetch_account(token, account_id, host, windows):
    account = {}
    for prefix, (since, until) in windows.items():
        payload = graphql(token, period_query(host, prefix, since, until), {"accountTag": account_id})
        account.update(payload)
    return account


def write_text(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as handle:
        handle.write(text)


def parse_args(argv):
    parser = argparse.ArgumentParser(description="Cloudflare Web Analytics の直近24時間と7日間を Markdown で書き出す。")
    parser.add_argument("--site", help="サイト名。bodic / knowgic / playgic。個別レポートを reports/sites/<名前>/ に書く。")
    parser.add_argument("--host", help="集計する requestHost。サイト名が無いホスト向け。--site とは同時に指定しない。")
    parser.add_argument("--all", action="store_true", help="bodic・knowgic・playgic をまとめて取得し、reports/all/ に比較と個別を書く。")
    parser.add_argument("--title", help="レポートの見出し。未指定時はホストに応じた名前。--all では無視する。")
    parser.add_argument("--output", help="単体ではそのレポート、--all では比較レポートのパス。未指定時は reports/sites または reports/all。")
    return parser.parse_args(argv)


def main(argv=None):
    global ROOT, ENV_PATH
    if not ROOT:
        ROOT = os.getcwd()
    args = parse_args(argv)
    reject_conflicting_mode(args.all, args.site, args.host)
    ENV_PATH = find_env(ROOT)
    if os.path.abspath(ENV_PATH) != os.path.abspath(os.path.join(ROOT, ".env")):
        print(f"認証ファイル: {ENV_PATH}")
    values = load_env(ENV_PATH)
    token, account_id = require_credentials(values)
    now = datetime.now(timezone.utc).replace(microsecond=0)
    windows = {
        "day": (iso_z(now - timedelta(hours=24)), iso_z(now)),
        "week": (iso_z(now - timedelta(days=7)), iso_z(now)),
    }
    fetched = datetime.now(JST).strftime("%Y-%m-%d %H:%M JST")

    if args.all:
        results = []
        for host in SISTER_HOSTS:
            account = fetch_account(token, account_id, host, windows)
            title = resolve_title(host, None, "")
            report, host_summary = build_report(title, host, fetched, windows, account)
            individual = batch_site_output(ROOT, host)
            write_text(individual, report)
            print(f"[{short_host_label(host)}] " + " / ".join(host_summary))
            print(f"書き出し: {individual}")
            results.append({"host": host, "title": title, "account": account})
        comparison, summary = build_comparison_report(fetched, windows, results)
        output = args.output or comparison_output(ROOT)
        write_text(output, comparison)
        print("比較: " + " / ".join(summary))
        print(f"書き出し: {output}")
        return

    host = resolve_target(
        args.site,
        args.host,
        values.get("ANALYTICS_SITE", "") or os.environ.get("ANALYTICS_SITE", ""),
        values.get("ANALYTICS_HOST", "") or os.environ.get("ANALYTICS_HOST", ""),
    )
    title = resolve_title(host, args.title, values.get("ANALYTICS_TITLE", ""))
    output = args.output or default_output(ROOT, host)
    account = fetch_account(token, account_id, host, windows)
    report, summary = build_report(title, host, fetched, windows, account)
    write_text(output, report)
    print("\n".join(summary))
    print(f"書き出し: {output}")


if __name__ == "__main__":
    main()
