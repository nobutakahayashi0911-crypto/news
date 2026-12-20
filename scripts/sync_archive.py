#!/usr/bin/env python3
"""毎朝ニュース: 過去アーカイブと Apple 不具合検索インデックスの自動更新（Python 3 標準ライブラリのみ）

使い方:
  python3 scripts/sync_archive.py apple          # data/apple.json を data/archive/apple/{date}.json に保存し、索引を再生成
  python3 scripts/sync_archive.py top10          # data/top10.json を data/archive/top10/{date}-{slot}.json に保存し、索引を再生成
  python3 scripts/sync_archive.py all            # 両方
  python3 scripts/sync_archive.py --backfill-git # git 履歴から過去の全版を復元し、索引を再生成（同日・同slot は新しいコミット優先）

出力:
  data/archive/apple/{YYYY-MM-DD}.json
  data/archive/top10/{YYYY-MM-DD}-{morning|night}.json
  data/archive/index.json          # 版の一覧（新しい順）
  data/apple-issues-index.json     # 「窓口に来そうな不具合」の横断検索インデックス（同じ不具合は1件にまとめる）
"""
import datetime
import difflib
import json
import os
import re
import subprocess
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")
ARCH = os.path.join(DATA, "archive")
JST = datetime.timezone(datetime.timedelta(hours=9))
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def log(*a):
    print(*a)


def read_json_bytes(b):
    return json.loads(b.decode("utf-8"))


def load(path):
    with open(path, "rb") as f:
        return read_json_bytes(f.read())


def dump(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)
        f.write("\n")
    os.replace(tmp, path)


def write_raw(path, b):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if os.path.exists(path):
        with open(path, "rb") as f:
            if f.read() == b:
                return False
    with open(path, "wb") as f:
        f.write(b)
    return True


def apple_key(d):
    date = str((d.get("edition") or {}).get("date") or "")
    if not DATE_RE.match(date):
        raise ValueError("apple.json edition.date is not YYYY-MM-DD: %r" % date)
    return date


def top10_slot(d):
    e = d.get("edition") or {}
    slot = str(e.get("slot") or "").strip().lower()
    if slot in ("morning", "night"):
        return slot
    m = re.match(r"^\s*(\d{1,2})", str(e.get("time") or ""))
    hour = int(m.group(1)) if m else 7
    return "morning" if hour < 14 else "night"


def top10_key(d):
    date = str((d.get("edition") or {}).get("date") or "")
    if not DATE_RE.match(date):
        raise ValueError("top10.json edition.date is not YYYY-MM-DD: %r" % date)
    return date + "-" + top10_slot(d)


def save_current(kind):
    src = os.path.join(DATA, kind + ".json")
    with open(src, "rb") as f:
        raw = f.read()
    d = read_json_bytes(raw)
    key = apple_key(d) if kind == "apple" else top10_key(d)
    dst = os.path.join(ARCH, kind, key + ".json")
    changed = write_raw(dst, raw)
    log("%s: %s -> %s%s" % (kind, os.path.relpath(src, ROOT), os.path.relpath(dst, ROOT), "" if changed else " (unchanged)"))


def git(*args):
    return subprocess.check_output(["git", "-C", ROOT] + list(args))


def backfill_git():
    commits = git("log", "--reverse", "--format=%H").decode().split()
    for c in commits:  # oldest first, so newer commits overwrite the same key
        for kind in ("apple", "top10"):
            try:
                raw = git("show", "%s:data/%s.json" % (c, kind))
            except subprocess.CalledProcessError:
                continue
            try:
                d = read_json_bytes(raw)
                key = apple_key(d) if kind == "apple" else top10_key(d)
            except Exception as ex:
                log("skip %s %s: %s" % (c[:7], kind, ex))
                continue
            write_raw(os.path.join(ARCH, kind, key + ".json"), raw)
    for kind in ("apple", "top10"):
        if os.path.exists(os.path.join(DATA, kind + ".json")):
            save_current(kind)
    counts = {}
    for kind in ("apple", "top10"):
        p = os.path.join(ARCH, kind)
        counts[kind] = len([f for f in os.listdir(p) if f.endswith(".json")]) if os.path.isdir(p) else 0
    log("backfill: apple %d editions, top10 %d editions" % (counts["apple"], counts["top10"]))


def list_archive(kind):
    p = os.path.join(ARCH, kind)
    if not os.path.isdir(p):
        return []
    return [(f[:-5], os.path.join(p, f)) for f in sorted(os.listdir(p)) if f.endswith(".json")]


def build_archive_index():
    idx = {"schemaVersion": 1, "apple": [], "top10": []}
    latest = {}
    for kind in ("apple", "top10"):
        cur = os.path.join(DATA, kind + ".json")
        if os.path.exists(cur):
            d = load(cur)
            latest[kind] = apple_key(d) if kind == "apple" else top10_key(d)
    for key, path in list_archive("apple"):
        d = load(path)
        e = d.get("edition") or {}
        idx["apple"].append({
            "id": key, "date": e.get("date"), "time": e.get("time", ""), "label": e.get("label", ""),
            "file": "data/archive/apple/%s.json" % key, "latest": key == latest.get("apple"),
            "counts": {k: len(d.get(k) or []) for k in ("repair", "issues", "status", "official", "buzz", "world")},
        })
    for key, path in list_archive("top10"):
        d = load(path)
        e = d.get("edition") or {}
        idx["top10"].append({
            "id": key, "date": e.get("date"), "slot": top10_slot(d), "time": e.get("time", ""), "label": e.get("label", ""),
            "file": "data/archive/top10/%s.json" % key, "latest": key == latest.get("top10"),
            "topics": len(d.get("topics") or []),
        })
    idx["apple"].sort(key=lambda x: x["id"], reverse=True)
    idx["top10"].sort(key=lambda x: (x["date"], 1 if x["slot"] == "night" else 0), reverse=True)
    dump(os.path.join(ARCH, "index.json"), idx)
    log("index: apple %d editions, top10 %d editions" % (len(idx["apple"]), len(idx["top10"])))
    return idx


# ---------- Apple issues search index ----------

def nfkc(s):
    return unicodedata.normalize("NFKC", str(s or ""))


def norm_headline(s):
    s = nfkc(s)
    s = re.split(r"→|->|=>", s)[0]
    s = re.sub(r"[\W_]+", "", s)
    return s.lower()


def ratio(a, b):
    if not a or not b:
        return 0.0
    return difflib.SequenceMatcher(None, a, b, autojunk=False).ratio()


GENERIC = {"iphone", "ipad", "ios", "ipados", "macos", "watchos", "apple", "ユーザー", "報告", "不具合", "更新", "配信", "声"}


def keywords(it):
    """特徴的な語。漢字は2文字ずつに分けて「電池消費」「電池減」などの表記ゆれを吸収する"""
    s = nfkc(it.get("headline", "")) + " " + nfkc(it.get("short", ""))
    s = re.split(r"→|->", s)[0]
    out = set()
    for w in re.findall(r"[ァ-ヴー]{2,}|[A-Za-z][A-Za-z0-9]*|[一-龥]{2,}", s):
        w = w.lower()
        if re.match(r"^[一-龥]+$", w) and len(w) > 2:
            out.update(w[k:k + 2] for k in range(len(w) - 1))
        else:
            out.add(w)
    return out - GENERIC


TOPIC_WORDS = ["電池", "発熱", "再変換", "圏外", "esim", "ドコモメール"]


def is_continuation(it):
    h = nfkc(it.get("headline", ""))
    return "→" in h or "継続" in h or "🆕" not in str(it.get("tag", ""))


def same_issue(a, b):
    ha, hb = norm_headline(a.get("headline")), norm_headline(b.get("headline"))
    hr = ratio(ha, hb)
    if ha and ha == hb:
        return True
    if hr >= 0.72:
        return True
    sa, sb = norm_headline(a.get("short", "")), norm_headline(b.get("short", ""))
    if sa and sb and sa == sb:
        return True
    if hr >= 0.45 and (is_continuation(a) or is_continuation(b)):
        ka, kb = keywords(a), keywords(b)
        if ka and kb:
            inter = ka & kb
            if len(inter) >= 2 and len(inter) / min(len(ka), len(kb)) >= 0.66:
                return True
            # まとめ記事（「その他の続いている不具合」など）は、個別の不具合とはまとめない
            def bundle(x):
                return "その他" in nfkc(x.get("short", ""))
            if not bundle(a) and not bundle(b):
                ta = norm_headline(a.get("headline", "")) + norm_headline(a.get("short", ""))
                tb = norm_headline(b.get("headline", "")) + norm_headline(b.get("short", ""))
                for topic in TOPIC_WORDS:
                    if topic in ta and topic in tb:
                        return True
    return False


class UF:
    def __init__(self, n):
        self.p = list(range(n))

    def find(self, x):
        while self.p[x] != x:
            self.p[x] = self.p[self.p[x]]
            x = self.p[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra != rb:
            self.p[rb] = ra


def build_issues_index():
    editions = []
    for key, path in list_archive("apple"):
        d = load(path)
        editions.append((apple_key(d), d))
    cur = os.path.join(DATA, "apple.json")
    if os.path.exists(cur):
        d = load(cur)
        k = apple_key(d)
        editions = [x for x in editions if x[0] != k] + [(k, d)]
    editions.sort(key=lambda x: x[0])

    occ = []
    for date, d in editions:
        for i, it in enumerate(d.get("issues") or []):
            if isinstance(it, dict) and it.get("headline"):
                occ.append({"date": date, "index": i, "item": it})

    uf = UF(len(occ))
    pairs = []
    for i in range(len(occ)):
        for j in range(i + 1, len(occ)):
            if occ[i]["date"] == occ[j]["date"]:
                continue
            if same_issue(occ[i]["item"], occ[j]["item"]):
                hr = ratio(norm_headline(occ[i]["item"].get("headline")), norm_headline(occ[j]["item"].get("headline")))
                pairs.append((hr, i, j))
    pairs.sort(key=lambda x: -x[0])  # stronger matches first
    for hr, i, j in pairs:
        ri, rj = uf.find(i), uf.find(j)
        if ri == rj:
            continue
        di = set(occ[k]["date"] for k in range(len(occ)) if uf.find(k) == ri)
        dj = set(occ[k]["date"] for k in range(len(occ)) if uf.find(k) == rj)
        if di & dj:
            continue  # never put two items of the same day in one group
        uf.union(i, j)

    groups = {}
    for i in range(len(occ)):
        groups.setdefault(uf.find(i), []).append(occ[i])

    issues = []
    for members in groups.values():
        members.sort(key=lambda o: (o["date"], o["index"]))
        last = members[-1]
        it = last["item"]
        dates = [o["date"] for o in members]
        aliases = []
        search_parts = []
        for o in members:
            m = o["item"]
            for s in (m.get("headline"), m.get("short")):
                if s and s not in aliases:
                    aliases.append(s)
            for f in ("headline", "short", "detail", "note", "tag"):
                if m.get(f):
                    search_parts.append(str(m[f]))
            for l in m.get("links") or []:
                if isinstance(l, dict) and l.get("label"):
                    search_parts.append(str(l["label"]))
        title = it.get("short") or re.split(r"\s*→", nfkc(it.get("headline", "")))[0]
        issues.append({
            "title": title,
            "headline": it.get("headline", ""),
            "short": it.get("short", ""),
            "detail": it.get("detail", ""),
            "note": it.get("note", ""),
            "tag": it.get("tag", ""),
            "links": it.get("links") or [],
            "firstDate": dates[0],
            "lastDate": dates[-1],
            "lastIndex": last["index"],
            "dates": [{"date": o["date"], "index": o["index"]} for o in members],
            "count": len(members),
            "aliases": aliases,
            "search": nfkc(" ".join(search_parts)).lower(),
        })
    issues.sort(key=lambda x: (x["lastDate"], x["firstDate"]), reverse=True)
    for n, x in enumerate(issues):
        x["id"] = "iss-%d" % (n + 1)

    candidates = ["iPhone Duo", "Duo", "27.3", "27.2", "バッテリー", "電池", "通信", "Wi-Fi", "画面", "ドコモ",
                  "キーボード", "写真", "発熱", "eSIM", "スクリーンタイム", "ショートカット", "iPad"]
    chips = []
    for c in candidates:
        q = nfkc(c).lower()
        n = sum(1 for x in issues if q in x["search"])
        if n:
            chips.append({"q": c, "hits": n})

    out = {
        "schemaVersion": 1,
        "generatedAt": datetime.datetime.now(JST).isoformat(timespec="seconds"),
        "editions": [e[0] for e in editions],
        "occurrences": len(occ),
        "count": len(issues),
        "chips": chips,
        "issues": issues,
    }
    dump(os.path.join(DATA, "apple-issues-index.json"), out)
    log("issues index: %d occurrences grouped into %d issues" % (len(occ), len(issues)))
    return out


def main(argv):
    args = argv[1:]
    if not args or args[0] in ("-h", "--help"):
        print(__doc__)
        return 0
    if args[0] == "--backfill-git":
        backfill_git()
    elif args[0] in ("apple", "top10"):
        save_current(args[0])
    elif args[0] == "all":
        save_current("apple")
        save_current("top10")
    else:
        print(__doc__)
        return 2
    build_archive_index()
    build_issues_index()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
