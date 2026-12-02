"""一次ソースの収集、スキーマ整形、検証、本番JSONへの追記を行う。

カテゴリ、検索語、本文の型は scripts/collect.config.json と scripts/content.schema.json に置く。
このファイルはサイト名や題材の文言を持たない。

例:
  python scripts/auto_collect.py --mode fetch --count 3
  python scripts/auto_collect.py --mode format
  python scripts/auto_collect.py --mode merge
  python scripts/auto_collect.py --mode all --category reference --count 3
"""

import argparse
import copy
import json
import os
import re
import sys
import time
import urllib.parse
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CONFIG_PATH = os.path.join(ROOT, "scripts", "collect.config.json")
ENV_PATH = os.path.join(ROOT, ".env")
PLACEHOLDERS = {"", "your_api_key_here", "changeme", "placeholder", "xxx", "todo"}
PROMPT_TOKENS = (
    "titleMax",
    "summaryMax",
    "bodyMin",
    "bodyMax",
    "category",
    "summary",
    "extract",
    "title",
    "tags",
    "retry",
)

LAST_REQUEST_AT = 0.0


def root_join(relative):
    if os.path.isabs(relative):
        raise SystemExit(f"設定のパスはリポジトリ内の相対パスにしてください: {relative}")
    path = os.path.abspath(os.path.join(ROOT, relative))
    if os.path.commonpath([os.path.abspath(ROOT), path]) != os.path.abspath(ROOT):
        raise SystemExit(f"設定のパスがリポジトリの外を指しています: {relative}")
    return path


def read_json(path, default):
    if not os.path.isfile(path):
        return default
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def write_json(path, payload):
    target = os.path.abspath(path)
    if os.path.commonpath([os.path.abspath(ROOT), target]) != os.path.abspath(ROOT):
        raise SystemExit(f"書き込み先がリポジトリの外です: {path}")
    os.makedirs(os.path.dirname(target), exist_ok=True)
    with open(target, "w", encoding="utf-8") as handle:
        json.dump(payload, handle, ensure_ascii=False, indent=2)
        handle.write("\n")


def expect_dict(value, label):
    if not isinstance(value, dict):
        raise SystemExit(f"{label} はオブジェクトである必要があります")
    return value


def load_bundle():
    config = expect_dict(read_json(CONFIG_PATH, None), "collect.config.json")
    for key in ("userAgent", "model", "promptFile", "schemaFile", "sourceTitleTemplate"):
        if not isinstance(config.get(key), str) or not config[key].strip():
            raise SystemExit(f"collect.config.json の {key} が空です")
    if not isinstance(config.get("minIntervalSeconds"), (int, float)) or config["minIntervalSeconds"] < 1:
        raise SystemExit("minIntervalSeconds は 1 以上の数値にしてください")
    paths = expect_dict(config.get("paths"), "paths")
    for key in ("rawSources", "candidates", "dataDir"):
        if not isinstance(paths.get(key), str) or not paths[key].strip():
            raise SystemExit(f"paths.{key} が空です")
    identity = expect_dict(config.get("identity"), "identity")
    if identity.get("field") != "slug":
        raise SystemExit("identity.field は slug にしてください")
    try:
        re.compile(identity["pattern"])
    except (KeyError, re.error) as error:
        raise SystemExit(f"identity.pattern が不正です: {error}") from error
    similarity = expect_dict(config.get("similarity"), "similarity")
    if similarity.get("field") != "title":
        raise SystemExit("similarity.field は title にしてください")
    limit = similarity.get("limit")
    if isinstance(limit, bool) or not isinstance(limit, (int, float)) or not 0 < float(limit) <= 1:
        raise SystemExit("similarity.limit は 0 より大きく 1 以下にしてください")
    containment = similarity.get("containmentMinLength")
    if isinstance(containment, bool) or not isinstance(containment, int) or containment < 1:
        raise SystemExit("similarity.containmentMinLength は 1 以上の整数にしてください")
    wiki = expect_dict(config.get("wikipedia"), "wikipedia")
    for key in ("apiUrl", "summaryUrl"):
        if not isinstance(wiki.get(key), str) or not wiki[key].startswith("https://"):
            raise SystemExit(f"wikipedia.{key} は https:// で始めてください")
    fetch = expect_dict(config.get("fetch"), "fetch")
    for key in ("searchLimit", "perQuery", "extractChars", "minExtractChars", "timeoutSeconds"):
        value = fetch.get(key)
        if isinstance(value, bool) or not isinstance(value, int) or value < 1:
            raise SystemExit(f"fetch.{key} は 1 以上の整数にしてください")
    phrases = fetch.get("rejectExtractPhrases")
    if not isinstance(phrases, list) or any(not isinstance(phrase, str) for phrase in phrases):
        raise SystemExit("fetch.rejectExtractPhrases は文字列の配列にしてください")
    categories = config.get("categories")
    if not isinstance(categories, list) or not categories:
        raise SystemExit("categories を1件以上定義してください")
    seen_ids = set()
    seen_files = set()
    seen_prefixes = set()
    for category in categories:
        expect_dict(category, "categories の要素")
        category_id = category.get("id")
        filename = category.get("file")
        prefix = category.get("idPrefix")
        queries = category.get("queries")
        if not isinstance(category_id, str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", category_id):
            raise SystemExit(f"カテゴリ id が不正です: {category_id}")
        if not isinstance(filename, str) or os.path.basename(filename) != filename or not filename.endswith(".json"):
            raise SystemExit(f"{category_id} の file は .json のファイル名だけにしてください")
        if not isinstance(prefix, str) or not re.fullmatch(r"[a-z][a-z0-9]*", prefix):
            raise SystemExit(f"{category_id} の idPrefix が不正です")
        if not isinstance(queries, list) or not queries or any(not isinstance(query, str) or not query.strip() for query in queries):
            raise SystemExit(f"{category_id} の queries が空です")
        if category_id in seen_ids or filename in seen_files or prefix in seen_prefixes:
            raise SystemExit(f"カテゴリの id、file、idPrefix が重複しています: {category_id}")
        seen_ids.add(category_id)
        seen_files.add(filename)
        seen_prefixes.add(prefix)
    schema_path = root_join(config["schemaFile"])
    schema = expect_dict(read_json(schema_path, None), "content.schema.json")
    response = expect_dict(schema.get("responseSchema"), "responseSchema")
    if not isinstance(schema.get("fieldOrder"), list) or "slug" not in schema["fieldOrder"]:
        raise SystemExit("fieldOrder に slug を含めてください")
    if not isinstance(schema.get("recordRequired"), list) or "slug" not in schema["recordRequired"]:
        raise SystemExit("recordRequired に slug を含めてください")
    text_limits = expect_dict(schema.get("textLimits"), "textLimits")
    for key in ("title", "summary", "body"):
        rule = expect_dict(text_limits.get(key), f"textLimits.{key}")
        for bound in ("min", "max"):
            if bound not in rule:
                continue
            if isinstance(rule[bound], bool) or not isinstance(rule[bound], int) or rule[bound] < 1:
                raise SystemExit(f"textLimits.{key}.{bound} は 1 以上の整数にしてください")
    list_fields = expect_dict(schema.get("listFields"), "listFields")
    tags_rule = expect_dict(list_fields.get("tags"), "listFields.tags")
    if isinstance(tags_rule.get("min"), bool) or not isinstance(tags_rule.get("min"), int) or tags_rule["min"] < 1:
        raise SystemExit("listFields.tags.min は 1 以上の整数にしてください")
    https_fields = schema.get("httpsFields")
    if not isinstance(https_fields, list) or "sourceUrl" not in https_fields:
        raise SystemExit("httpsFields に sourceUrl を含めてください")
    prompt_path = root_join(config["promptFile"])
    if not os.path.isfile(prompt_path):
        raise SystemExit(f"プロンプトがありません: {prompt_path}")
    with open(prompt_path, encoding="utf-8") as handle:
        prompt = handle.read()
    properties = response.get("properties")
    if isinstance(properties, dict) and isinstance(properties.get("category"), dict):
        response = copy.deepcopy(response)
        response["properties"]["category"]["enum"] = [category["id"] for category in categories]
        schema = dict(schema)
        schema["responseSchema"] = response
    return {
        "config": config,
        "schema": schema,
        "prompt": prompt,
        "raw_path": root_join(paths["rawSources"]),
        "candidates_path": root_join(paths["candidates"]),
        "data_dir": root_join(paths["dataDir"]),
    }


def parse_args(bundle):
    category_ids = [category["id"] for category in bundle["config"]["categories"]]
    parser = argparse.ArgumentParser(description="一次ソースの収集、整形、検証、マージ")
    parser.add_argument("--mode", required=True, choices=["fetch", "format", "merge", "all"])
    parser.add_argument("--count", type=int, default=3, help="fetch で集める件数。既定は 3")
    parser.add_argument("--category", choices=category_ids, help="対象カテゴリ。省略時は定義順に使う")
    args = parser.parse_args()
    if args.count < 1:
        parser.error("--count は 1 以上にしてください")
    return args


def categories_of(bundle, category_id):
    categories = bundle["config"]["categories"]
    if category_id:
        return [category for category in categories if category["id"] == category_id]
    return list(categories)


def category_map(bundle):
    return {category["id"]: category for category in bundle["config"]["categories"]}


def data_path(bundle, category):
    return os.path.join(bundle["data_dir"], category["file"])


def load_production(bundle):
    items = []
    for category in bundle["config"]["categories"]:
        path = data_path(bundle, category)
        payload = read_json(path, [])
        if not isinstance(payload, list):
            raise SystemExit(f"{category['file']} は配列である必要があります")
        for item in payload:
            if isinstance(item, dict):
                items.append(item)
    return items


def normalize(value):
    return re.sub(r"\s+", "", str(value)).casefold()


def character_bigrams(value):
    compact = normalize(value)
    if len(compact) < 2:
        return [compact] if compact else []
    return [compact[index : index + 2] for index in range(len(compact) - 1)]


def bigram_dice(left_text, right_text):
    left = character_bigrams(left_text)
    right = character_bigrams(right_text)
    if not left and not right:
        return 1.0
    if not left or not right:
        return 0.0
    counts = {}
    for gram in left:
        counts[gram] = counts.get(gram, 0) + 1
    overlap = 0
    for gram in right:
        available = counts.get(gram, 0)
        if available:
            overlap += 1
            counts[gram] = available - 1
    return (2 * overlap) / (len(left) + len(right))


def cited_titles(items):
    found = set()
    for item in items:
        for name in re.findall(r"「([^」]+)」", item.get("sourceTitle") or ""):
            found.add(normalize(name))
        url = item.get("sourceUrl") or ""
        if "/wiki/" in url:
            slug = urllib.parse.unquote(url.split("/wiki/", 1)[1]).replace("_", " ")
            found.add(normalize(slug))
        title = item.get("title")
        if isinstance(title, str):
            found.add(normalize(title))
    return found


def titles_conflict(title, items, bundle, cited):
    similarity = bundle["config"]["similarity"]
    compact = normalize(title)
    if not compact or compact in cited:
        return True
    minimum = similarity["containmentMinLength"]
    if len(compact) >= minimum:
        for item in items:
            existing = item.get("title")
            if isinstance(existing, str) and compact in normalize(existing):
                return True
    for item in items:
        existing = item.get("title")
        if isinstance(existing, str) and bigram_dice(title, existing) >= float(similarity["limit"]):
            return True
    return False


def throttle(interval):
    global LAST_REQUEST_AT
    elapsed = time.monotonic() - LAST_REQUEST_AT
    if LAST_REQUEST_AT and elapsed < interval:
        time.sleep(interval - elapsed)


def request_json(session, url, interval, timeout, params=None):
    global LAST_REQUEST_AT
    throttle(interval)
    try:
        response = session.get(url, params=params, timeout=timeout)
        response.raise_for_status()
        payload = response.json()
    except Exception as error:
        print(f"取得に失敗しました: {error}")
        payload = None
    LAST_REQUEST_AT = time.monotonic()
    return payload


def search_titles(session, bundle, query, limit):
    wiki = bundle["config"]["wikipedia"]
    fetch = bundle["config"]["fetch"]
    payload = request_json(
        session,
        wiki["apiUrl"],
        bundle["config"]["minIntervalSeconds"],
        fetch["timeoutSeconds"],
        {
            "action": "query",
            "format": "json",
            "utf8": "1",
            "list": "search",
            "srsearch": query,
            "srlimit": str(limit),
            "srnamespace": "0",
        },
    )
    if not payload:
        return []
    return [row["title"] for row in payload.get("query", {}).get("search", []) if row.get("title")]


def fetch_summary(session, bundle, title):
    wiki = bundle["config"]["wikipedia"]
    fetch = bundle["config"]["fetch"]
    encoded = urllib.parse.quote(title.replace(" ", "_"), safe="()_")
    payload = request_json(
        session,
        wiki["summaryUrl"] + encoded,
        bundle["config"]["minIntervalSeconds"],
        fetch["timeoutSeconds"],
    )
    if not isinstance(payload, dict):
        return None
    if payload.get("type") not in (None, "standard"):
        return None
    return payload


def fetch_extract(session, bundle, title):
    wiki = bundle["config"]["wikipedia"]
    fetch = bundle["config"]["fetch"]
    payload = request_json(
        session,
        wiki["apiUrl"],
        bundle["config"]["minIntervalSeconds"],
        fetch["timeoutSeconds"],
        {
            "action": "query",
            "format": "json",
            "utf8": "1",
            "redirects": "1",
            "prop": "extracts|info|pageprops",
            "explaintext": "1",
            "exchars": str(fetch["extractChars"]),
            "inprop": "url",
            "titles": title,
        },
    )
    if not payload:
        return None
    pages = payload.get("query", {}).get("pages", {})
    if not pages:
        return None
    page = next(iter(pages.values()))
    if "missing" in page or page.get("pageprops", {}).get("disambiguation") is not None:
        return None
    return page


def usable_text(value, bundle):
    fetch = bundle["config"]["fetch"]
    text = (value or "").strip()
    if len(text) < fetch["minExtractChars"]:
        return ""
    if any(phrase and phrase in text for phrase in fetch["rejectExtractPhrases"]):
        return ""
    return text


def fetch_sources(count, category_id, bundle):
    import requests

    config = bundle["config"]
    fetch = config["fetch"]
    existing = load_production(bundle)
    cited = cited_titles(existing)
    existing_urls = {item.get("sourceUrl") for item in existing if isinstance(item.get("sourceUrl"), str)}
    categories = categories_of(bundle, category_id)
    session = requests.Session()
    session.headers.update({"User-Agent": config["userAgent"], "Accept": "application/json"})
    collected = []
    seen = set()
    cursors = {category["id"]: 0 for category in categories}
    stalled = 0
    while len(collected) < count and stalled < len(categories):
        stalled = 0
        for category in categories:
            if len(collected) >= count:
                break
            index = cursors[category["id"]]
            if index >= len(category["queries"]):
                stalled += 1
                continue
            cursors[category["id"]] = index + 1
            query = category["queries"][index]
            print(f"検索: {category['id']} / {query}")
            added_this_query = 0
            for title in search_titles(session, bundle, query, fetch["searchLimit"]):
                if len(collected) >= count or added_this_query >= fetch["perQuery"]:
                    break
                if normalize(title) in seen or titles_conflict(title, existing, bundle, cited):
                    continue
                seen.add(normalize(title))
                summary = fetch_summary(session, bundle, title)
                page = fetch_extract(session, bundle, title)
                if not summary or not page:
                    continue
                resolved = page.get("title") or summary.get("title") or title
                if normalize(resolved) != normalize(title) and normalize(resolved) in seen:
                    continue
                if titles_conflict(resolved, existing, bundle, cited):
                    continue
                seen.add(normalize(resolved))
                extract = usable_text(page.get("extract"), bundle)
                lead = usable_text(summary.get("extract"), bundle) or extract[:400]
                if not extract:
                    continue
                url = page.get("fullurl") or summary.get("content_urls", {}).get("desktop", {}).get("page")
                if not isinstance(url, str) or not url.startswith("https://") or url in existing_urls:
                    continue
                if any(row["url"] == url for row in collected):
                    continue
                collected.append(
                    {
                        "category": category["id"],
                        "query": query,
                        "title": resolved,
                        "summary": lead,
                        "extract": extract,
                        "url": url,
                        "pageId": page.get("pageid"),
                        "fetchedAt": datetime.now(timezone.utc).isoformat(),
                    }
                )
                print(f"  取得: {resolved}")
                added_this_query += 1
    write_json(bundle["raw_path"], collected)
    print(f"保存: {bundle['raw_path']} ({len(collected)} 件)")
    if len(collected) < count:
        print(f"目標 {count} 件に対して {len(collected)} 件でした。検索語を変えて再実行できます。")
        return 1
    return 0


def load_env_key():
    try:
        from dotenv import load_dotenv
    except ImportError:
        print("python-dotenv がありません。 .venv で pip install -r scripts/requirements.txt を実行してください。")
        return None
    load_dotenv(ENV_PATH)
    return os.environ.get("GEMINI_API_KEY", "")


def key_is_missing(value):
    if value is None:
        return True
    token = value.strip()
    return token.casefold() in PLACEHOLDERS or token.casefold().startswith("your_")


def print_key_help():
    print("GEMINI_API_KEY が未設定、またはプレースホルダーのままです。format は実行しません。")
    print("1. python -m venv .venv")
    print("2. .venv で python -m pip install -r scripts/requirements.txt")
    print("3. .env.example を .env にコピーし、GEMINI_API_KEY を書く")
    print("4. npm run collect:format")
    print("キーを使わない場合は、data-staging/raw_sources.json を見ながら")
    print("content.schema.json の形に sourceTitle、sourceUrl、slug を足した配列を")
    print("data-staging/candidates.json に保存し、npm run collect:merge を実行できます。")


def existing_tags(items):
    tags = []
    for item in items:
        for tag in item.get("tags") or []:
            if isinstance(tag, str) and tag.strip() and tag.strip() not in tags:
                tags.append(tag.strip())
    return tags


def text_bounds(schema, key):
    rule = schema["textLimits"].get(key) or {}
    return rule.get("min"), rule.get("max")


def fill_prompt(template, values):
    rendered = template
    for token in PROMPT_TOKENS:
        rendered = rendered.replace("{" + token + "}", str(values.get(token, "")))
    return rendered


def build_prompt(bundle, source, tags, errors=None, previous=None):
    schema = bundle["schema"]
    title_min, title_max = text_bounds(schema, "title")
    summary_min, summary_max = text_bounds(schema, "summary")
    body_min, body_max = text_bounds(schema, "body")
    retry = ""
    if errors:
        retry = "前回の出力は次の理由で不合格です。同じ一次ソースだけで作り直してください。\n" + "\n".join(
            f"- {error}" for error in errors
        )
    if isinstance(previous, dict) and isinstance(previous.get("body"), str):
        retry += (
            f"\n前回の body は{len(previous['body'])}文字です。"
            f"{body_min}文字以上{body_max}文字以下にしてください。\n"
        )
    tag_text = "、".join(tags) if tags else "（まだありません）"
    return fill_prompt(
        bundle["prompt"],
        {
            "titleMax": title_max or "",
            "summaryMax": summary_max or "",
            "bodyMin": body_min or "",
            "bodyMax": body_max or "",
            "titleMin": title_min or "",
            "summaryMin": summary_min or "",
            "category": source.get("category", ""),
            "title": source.get("title", ""),
            "summary": source.get("summary", ""),
            "extract": source.get("extract", ""),
            "tags": tag_text,
            "retry": retry,
        },
    )


def clean_item(item, schema):
    cleaned = {}
    for key in schema["fieldOrder"]:
        if key in item and item[key] is not None:
            cleaned[key] = item[key]
    for key in schema["textLimits"]:
        if isinstance(cleaned.get(key), str):
            cleaned[key] = cleaned[key].strip()
    for key in ("sourceTitle", "sourceUrl", "slug", "category"):
        if isinstance(cleaned.get(key), str):
            cleaned[key] = cleaned[key].strip()
    if "tags" in schema["fieldOrder"]:
        tags = []
        for tag in cleaned.get("tags") or []:
            if isinstance(tag, str) and tag.strip() and tag.strip() not in tags:
                tags.append(tag.strip())
        cleaned["tags"] = tags
    return cleaned


def used_slugs(items):
    return {item["slug"] for item in items if isinstance(item.get("slug"), str)}


def next_slug(category_id, used, bundle):
    prefix = category_map(bundle)[category_id]["idPrefix"]
    pattern = re.compile(rf"^{re.escape(prefix)}-(\d+)$")
    highest = 0
    for value in used:
        matched = pattern.match(value)
        if matched:
            highest = max(highest, int(matched.group(1)))
    return f"{prefix}-{highest + 1:03d}"


def record_errors(item, others, bundle):
    schema = bundle["schema"]
    config = bundle["config"]
    errors = []
    slug = item.get("slug")
    label = slug if isinstance(slug, str) and slug else "?"
    pattern = re.compile(config["identity"]["pattern"])
    if not isinstance(slug, str) or not pattern.fullmatch(slug):
        errors.append(f"{label}: slug が {config['identity']['pattern']} に一致しません")
    elif any(other.get("slug") == slug for other in others):
        errors.append(f"{label}: slug が重複しています")
    category_ids = set(category_map(bundle))
    if item.get("category") not in category_ids:
        errors.append(f"{label}: category が不正です")
    for key in schema["recordRequired"]:
        if key == "tags":
            continue
        value = item.get(key)
        if not isinstance(value, str) or not value.strip():
            errors.append(f"{label}: {key} が空です")
    for key, rule in schema["textLimits"].items():
        value = item.get(key)
        if not isinstance(value, str):
            continue
        minimum = rule.get("min")
        maximum = rule.get("max")
        if minimum is not None and len(value) < minimum:
            errors.append(f"{label}: {key} が短すぎます（{len(value)}文字）")
        if maximum is not None and len(value) > maximum:
            errors.append(f"{label}: {key} が長すぎます（{len(value)}文字）")
    tags_rule = schema["listFields"]["tags"]
    tags = item.get("tags")
    if not isinstance(tags, list) or any(not isinstance(tag, str) or not tag.strip() for tag in tags):
        errors.append(f"{label}: tags は空でない文字列の配列にしてください")
    elif len(tags) < tags_rule["min"] or len(tags) != len(set(tags)):
        errors.append(f"{label}: tags は{tags_rule['min']}件以上で、重複なく並べてください")
    for key in schema["httpsFields"]:
        value = item.get(key)
        if isinstance(value, str) and not re.fullmatch(r"https://\S+", value):
            errors.append(f"{label}: {key} は https:// で始めてください")
    title = item.get("title")
    if isinstance(title, str) and title.strip():
        cited = cited_titles(others)
        if titles_conflict(title, others, bundle, cited):
            errors.append(f"{label}: title が既存の項目と重複または類似しています")
    return errors


def catalog_errors(items, bundle):
    errors = []
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            errors.append("配列の要素がオブジェクトではありません")
            continue
        errors.extend(record_errors(item, items[:index] + items[index + 1 :], bundle))
    return errors


def generate_content_retry(client, model_name, prompt, schema):
    from google.genai import errors, types

    config = types.GenerateContentConfig(
        temperature=0.2,
        response_mime_type="application/json",
        response_schema=schema,
    )
    delays = (8, 16, 32, 48)
    for attempt, delay in enumerate((0, *delays)):
        if delay:
            time.sleep(delay)
        try:
            return client.models.generate_content(
                model=model_name,
                contents=prompt,
                config=config,
            )
        except errors.APIError as error:
            code = getattr(error, "status_code", None)
            if code not in (429, 500, 503) or attempt == len(delays):
                raise
            print(f"  API {code}。{delays[attempt]}秒後に再試行します。")
    return None


def generate_candidate(client, bundle, source, tags, existing, used):
    errors = None
    drafted = None
    known = set(category_map(bundle))
    for _attempt in range(3):
        response = generate_content_retry(
            client,
            bundle["config"]["model"],
            build_prompt(bundle, source, tags, errors, drafted),
            bundle["schema"]["responseSchema"],
        )
        text = getattr(response, "text", None)
        if not text:
            errors = ["モデルの応答が空です"]
            continue
        try:
            drafted = json.loads(text)
        except json.JSONDecodeError as error:
            errors = [f"JSONとして読めません: {error}"]
            continue
        if not isinstance(drafted, dict):
            errors = ["応答がオブジェクトではありません"]
            continue
        drafted = {key: value for key, value in drafted.items() if value is not None}
        if drafted.get("category") not in known:
            drafted["category"] = source.get("category")
        if drafted.get("category") not in known:
            errors = ["category が不正です"]
            continue
        drafted["sourceTitle"] = bundle["config"]["sourceTitleTemplate"].replace("{title}", source["title"])
        drafted["sourceUrl"] = source["url"]
        drafted["slug"] = next_slug(drafted["category"], used, bundle)
        drafted = clean_item(drafted, bundle["schema"])
        errors = record_errors(drafted, existing, bundle)
        if not errors:
            return drafted
    print(f"  スキップ: {source['title']}")
    for error in errors or []:
        print(f"    - {error}")
    return None


def format_sources(bundle):
    key = load_env_key()
    if key_is_missing(key):
        print_key_help()
        return 2
    sources = read_json(bundle["raw_path"], None)
    if not isinstance(sources, list) or not sources:
        print(f"一次ソースがありません: {bundle['raw_path']}")
        print("先に npm run collect:fetch を実行してください。")
        return 1
    try:
        from google import genai
    except ImportError:
        print("google-genai がありません。.venv で pip install -r scripts/requirements.txt を実行してください。")
        return 1
    existing = load_production(bundle)
    tags = existing_tags(existing)
    used = used_slugs(existing)
    client = genai.Client(api_key=key.strip())
    candidates = []
    for source in sources:
        if not isinstance(source, dict) or not source.get("title") or not source.get("url"):
            print("一次ソースの title または url が欠けているためスキップします。")
            continue
        print(f"整形: {source['title']}")
        drafted = generate_candidate(client, bundle, source, tags, existing + candidates, used)
        if drafted:
            candidates.append(drafted)
            used.add(drafted["slug"])
            tags = existing_tags(existing + candidates)
    write_json(bundle["candidates_path"], candidates)
    print(f"保存: {bundle['candidates_path']} ({len(candidates)} 件)")
    if not candidates:
        return 1
    return 0


def merge_candidates(bundle):
    candidates = read_json(bundle["candidates_path"], None)
    if not isinstance(candidates, list):
        print(f"候補がありません: {bundle['candidates_path']}")
        print("先に npm run collect:format を実行するか、同じ形のJSONを手で置いてください。")
        return 1
    existing = load_production(bundle)
    used = used_slugs(existing)
    known = category_map(bundle)
    accepted = []
    skipped = []
    for raw in candidates:
        if not isinstance(raw, dict):
            skipped.append(("?", "オブジェクトではありません"))
            continue
        item = {key: value for key, value in raw.items() if value is not None}
        if item.get("category") not in known:
            skipped.append((item.get("slug", "?"), "category が不正です"))
            continue
        slug = item.get("slug")
        if not isinstance(slug, str) or not slug.strip() or slug in used:
            item["slug"] = next_slug(item["category"], used, bundle)
        item = clean_item(item, bundle["schema"])
        errors = record_errors(item, existing + accepted, bundle)
        if errors:
            skipped.append((item.get("slug", "?"), errors[0]))
            continue
        accepted.append(item)
        used.add(item["slug"])
    grouped = {category["id"]: [] for category in bundle["config"]["categories"]}
    for item in accepted:
        grouped[item["category"]].append(item)
    for category in bundle["config"]["categories"]:
        additions = grouped[category["id"]]
        if not additions:
            continue
        current = read_json(data_path(bundle, category), [])
        if not isinstance(current, list):
            print(f"{category['file']} は配列である必要があります")
            return 1
        current.extend(additions)
        write_json(data_path(bundle, category), current)
    print(f"追加 {len(accepted)} 件 / スキップ {len(skipped)} 件")
    for item_id, reason in skipped:
        print(f"  スキップ {item_id}: {reason}")
    for item in accepted:
        print(f"  追加 {item['slug']}: {item['title']}")
    if accepted:
        print("本番JSONを更新しました。npm test と npm run build を実行してください。")
    return 0


def main():
    bundle = load_bundle()
    args = parse_args(bundle)
    if args.mode == "fetch":
        return fetch_sources(args.count, args.category, bundle)
    if args.mode == "format":
        format_code = format_sources(bundle)
        return 0 if format_code == 2 else format_code
    if args.mode == "merge":
        return merge_candidates(bundle)
    fetch_code = fetch_sources(args.count, args.category, bundle)
    if fetch_code != 0:
        return fetch_code
    format_code = format_sources(bundle)
    if format_code == 2:
        print("整形を止めたため、マージは実行していません。")
        return 0
    if format_code != 0:
        return format_code
    return merge_candidates(bundle)


if __name__ == "__main__":
    sys.exit(main())
