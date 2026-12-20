# 毎朝ニュース サイト 更新手順（次回以降の実行用）

- 公開URL: https://nobutakahayashi0911-crypto.github.io/news/
  - トップ `index.html` ／ Apple・修理 `apple.html` ／ 世界トレンドTOP10 `top10.html`
- リポジトリ: https://github.com/nobutakahayashi0911-crypto/news （public, main ブランチのルートを GitHub Pages で公開）
- 作業場所: `/workspace/news-site` （git リポジトリ）
- 毎日更新するのは **data/*.json と img/ だけ**。HTML / CSS / JS は触らない（JS が JSON を読んで描画する）。
- ブラウザ（github.com の画面）は使わない（DataDome でブロックされる）。api.github.com と git (HTTPS) だけ使う。
- トークン `$GITHUB_TOKEN` は Shell の環境変数。**echo / cat / ログ出力は絶対にしない**。.git/config にも書かない。

## 1. 毎朝（apple ルーチン）: data/apple.json を丸ごと書き換える

```
{
  "schemaVersion": 1,
  "edition": {
    "date": "2026-12-15",            // 版の日付 YYYY-MM-DD（JST）
    "time": "08:00",                 // 版の時刻 HH:MM（JST）
    "label": "2026年12月15日（火）8時台（日本時間）の版。",  // ページ上部に出る文（必須）
    "updatedAt": "2026-12-15T08:02:00+09:00"                  // ISO8601（+09:00 付き）
  },
  "point": [ { "heading": "新製品", "text": "…" } ],   // 今日のポイント。heading は新製品の日だけ（省略可）。text 必須
  "repair":   [NewsItem],   // 修理・サポート
  "issues":   [NewsItem],   // 窓口に来そうな不具合
  "status":   [NewsItem],   // サービスの状況
  "official": [NewsItem],   // 公式アップデート
  "buzz":     [NewsItem],   // ネットで話題（噂は tag に "【噂】"）
  "world":    [NewsItem],   // 世界のニュース（情報収集担当のファイルから。空配列 [] なら「まだ準備できていません」と1行出る）
  "topPicks": [ { "target": "official-1", "label": "iOS 27.3は…" } ]   // いちばん大事な3本
}
```

NewsItem（repair / issues / status / official / buzz / world 共通）:

| フィールド | 型 | 必須 | 意味 |
|---|---|---|---|
| tag | string | 任意 | "🆕" "🆕 新着" "更新" "【噂】" など。🆕を含むと赤、噂を含むと紫のバッジ |
| headline | string | 必須 | 見出し。links があれば見出しが links[0] への記事リンクになる |
| detail | string | 任意 | 見出し下の説明（1〜数文） |
| note | string | 任意 | 窓口メモ（表示は「窓口メモ：」が自動で付く。重複して書かない） |
| links | {label:string, href:string}[] | 任意 | 出典。必ず個別記事のURL（トップページ不可）。http(s) のみ有効 |

topPicks[].target は "配列名-番号（0始まり）"（例 "issues-0", "buzz-0", "official-1"）。apple.html 内のその項目へジャンプし、index.html のリストにも出る。
配列名は repair / issues / status / official / buzz / world のどれか。

## 2. 朝7時・夜21時（top10 ルーチン）: data/top10.json を丸ごと書き換える

```
{
  "schemaVersion": 1,
  "edition": {
    "date": "2026-12-14", "time": "21:00",
    "slot": "morning" | "night",
    "label": "2026年12月14日（月）夜21時の版（日本時間）",   // ページ上部に出る文（必須）
    "summary": "きょう朝7時ごろから夜までの大きな動き。",      // label の後ろに続く説明（任意）
    "updatedAt": "2026-12-14T21:00:00+09:00"
  },
  "headline": "一行見出し",                       // チャット用。サイトでは未使用でも入れておく
  "legend": ["🟢 高い＝…", "🟡 中くらい＝…", "🔴 低い＝…"],   // 1行ずつ縦に表示
  "conclusions": [ { "label": "太字の見出し", "text": "本文 🟢" } ],   // 結論3点
  "topics": [ Topic × 10 ],                       // 順位順。順位は rank
  "sectors":  { "items": [Bullet], "links": [Link] },   // 注目セクター
  "disaster": { "items": [Bullet], "links": [Link] },   // 災害・気象（なければ items を [] にすると「目立った異常なし」）
  "market": {
    "caption": "換算レートなどの注記",
    "columns": ["指標","値","前日比","円換算","時点（日本時間）"],
    "rows": [ ["日経平均","58,683.56円","+1,118.95（+1.94%）","—","14日 15:30 終値"] ],
    "items": [Bullet], "links": [Link]
  },
  "future": { "items": [Bullet], "links": [Link] },       // 5〜10年後の技術
  "fun": {
    "image": { "file": "kanji.jpg", "alt": "…", "caption": "写真：…（媒体名）" } | null,
    "items": [Bullet],
    "summaryLabel": "きょうのまとめ", "summary": "まとめ3点を1つの文章で",
    "links": [Link]
  },
  "trends": {
    "caption": "取得時刻などの注記",
    "columns": ["場所","ワード","件数・検索数","なぜ話題？"],
    "rows": [ ["X（日本）","消費税減税","178,890件","理由。分からなければ「理由は未確認」"] ],
    "links": [Link]
  }
}
```

Bullet = `{ "label": "太字の頭の言葉", "text": "1点だけ書く。確度は 🟢🟡🔴 を末尾に" }`
Link   = `{ "title": "記事タイトル", "site": "媒体名", "href": "https://…個別記事" }` （表示時に 🔗 が自動で付く）

Topic:

| フィールド | 型 | 意味 |
|---|---|---|
| id | string | "t1"〜"t10"。ページ内リンク（top10.html#t1）に使う |
| rank | number | 1〜10 |
| flag | string | 国旗の絵文字（🇯🇵 🇺🇸 🇮🇷 …） |
| title | string | 見出し（番号と国旗は含めない） |
| investStars / importanceStars | number 0〜5 | ★の数（投資／重要度） |
| confidence | string | "🟢高い" / "🟡中くらい" / "🔴低い" |
| image | {file, alt, caption, ratio} または null | file は img/ 内のファイル名。写真がないトピックは null（ロゴや文字だけの画像は使わない）。caption にクレジット必須 |
| what | Bullet[] | 何が起きたか（前回の続報は先頭に「前回の続報」） |
| table | {columns: string[], rows: string[][]} | 数字の表 |
| why | Bullet[] | なぜ重要？（2〜3点） |
| invest | Bullet[] | 投資の視点（2〜3点、予想には確度マーク） |
| links | Link[] | 🔗 出典1〜2件 |

写真の置き場所: `img/` に `.jpg` を置き、JSON の image.file にファイル名だけ書く（例 "g20.jpg"）。ファイル名は半角英数字。
画像が存在しない、または読み込めなくても、その枠は自動で非表示になる（ページは壊れない）。古い版で使い終わった画像は `git rm img/xxx.jpg` で消してよい。

## 3. コミットして公開（毎回この通り）

トークンはコマンドの中で環境変数としてだけ使い、画面には出さない。ワンショットの credential helper を使うので .git/config には残らない。

```bash
cd /workspace/news-site
# JSON の文法チェック（失敗したら push しない）
for f in data/*.json; do node -e 'JSON.parse(require("fs").readFileSync(process.argv[1],"utf8"))' "$f" || exit 1; done

# 過去アーカイブと不具合検索インデックスを更新（7章。push 前に必ず1行実行）
python3 scripts/sync_archive.py all

git add -A data img
git -c user.name="grokbot" -c user.email="nobutakahayashi0911-crypto@users.noreply.github.com" \
    commit -m "update $(date +%Y-%m-%d_%H%M) JST" || echo "変更なし"

git -c credential.helper='!f() { echo "username=x-access-token"; echo "password=$GITHUB_TOKEN"; }; f' \
    push https://github.com/nobutakahayashi0911-crypto/news.git main
```

- remote の URL にトークンは入れない（push 先のURLを毎回直接指定している）。
- push が拒否されたとき（non-fast-forward）: `git -c credential.helper='!f() { echo "username=x-access-token"; echo "password=$GITHUB_TOKEN"; }; f' pull --rebase https://github.com/nobutakahayashi0911-crypto/news.git main` のあと再 push。
- 反映まで通常 1〜2分。確認:
  `curl -s -o /dev/null -w '%{http_code}\n' https://nobutakahayashi0911-crypto.github.io/news/data/apple.json`
  ブラウザ側のキャッシュは JS が `?t=時刻` を付けて取得するので気にしなくてよい。
- 片方だけ更新してよい（朝の apple は data/apple.json だけ、7時/21時の top10 は data/top10.json と img/ だけ）。index.html は両方のJSONから自動で作られる。

## 4. 注意

- 出典リンクは個別記事のURLだけ。ホームページ不可。確認できていない内容は載せない。
- 世界のニュースは自分で集めない。`/workspace/shared/morning-digest/world-news-YYYY-MM-DD.md` が無いときは world を [] にする。
- トークンが失効・権限不足のとき（push が 401/403）は、ユーザーに GitHub の新しいトークン（repo, workflow）を依頼する。
- data/*.json は UTF-8 / 末尾カンマなし / コメントなし（上の // は説明用で、実ファイルには書かない）。
- src/ には最初の取り込みに使った変換スクリプトと元データがある（通常は触らない）。

## 5. 見た目の更新（v2）と、あとから足せる任意フィールド

2026-12-15 に iPhone で読みやすい作りに変更した。**JSON の必須項目は今まで通り（変更なし）**。下の任意フィールドは書かなくてもページは正しく表示される。

- 表示の仕組み: 見出しだけ先に並び、タップすると詳しく開く（折りたたみ）。上にスクロールチップ（ページ内ジャンプ）、右上に「文字 小/中/大」ボタン、iPhone がダークモードなら暗い配色、読んだ見出しはうすい色になる（端末内の記録。版が変わると自動でリセット）。
- 日付表示は edition.date / edition.time から「12/14（月）8:00 更新」を作る。**date は YYYY-MM-DD、time は H:MM か HH:MM で必ず入れる**（label は `title` ツールチップ用に残る）。
- 任意フィールド（apple.json の NewsItem）:
  - `short` (string): 一覧に出る短い見出し（目安13〜25文字）。開くと元の headline が出る。無ければ headline をそのまま使う。
  - `important` (boolean): true で赤い「重要」バッジ。topPicks に入れた項目には自動で橙の「注目」バッジが付く。
  - tag に 🆕 を含む項目は最初から開いた状態で表示される。tag に「更新」を含むと橙、「噂」を含むと紫のバッジ。
- 任意フィールド（top10.json の Topic）:
  - `short` (string): 一覧用の短い見出し。無ければ title。
  - `lead` (string): 見出しの下に出る1〜2行の要点。無ければ what の先頭（「前回の続報」以外）を自動で使う。
- 「窓口メモ」は黄色の枠に「窓口メモ」ラベル付きで出る。note には本文だけ書く（ラベルは重複して書かない）。
- TOP10 はトピック一覧そのものがランキング（順位・見出し・重要度・投資・確度つきのカード）。写真が無いトピックは文字だけのカードになる。
- マーケットは1行ずつの縦リスト（上昇は赤、下落は青）。前日比の文字が「+」で始まれば赤、「−」「-」で始まれば青になるので、符号を必ず付ける。
- 写真のサムネイルは img/ の同じファイルを使う（別ファイルは不要）。


## 6. 見た目の更新（v3・紙面デザイン）

2026-12-16 に HTML / CSS / JS だけを作り直した。**JSON の項目・必須/任意は v2 のまま（変更なし）**。毎日の更新手順（上の 1〜4）も変わらない。

- フォント: Google Fonts の Noto Serif JP（見出し）と Noto Sans JP（本文）。読み込めない端末では Hiragino 明朝 / ゴシックに自動で切り替わる。
- 色: 紙のような生成り色の地＋黒に近い文字色＋朱色のアクセント1色（ダークモードは暗い地＋明るい朱）。罫線で区切り、箱（カード）は使わない。
- 絵文字の扱い: 🟢🟡🔴 は小さな色の点に、tag / topPicks.label の先頭の 🆕 は「新着」バッジに自動で置き換わる（JSON には今まで通り絵文字を書いてよい）。🔗 は矢印アイコンに変わった。国旗（flag）は TOP10 の小さな情報行に出る。
- トップページ: TOP10 の1位は大きな写真つきの特集枠、2〜5位は小さな写真つきの行で出る。写真は image が無ければ自動で省かれる。
- 動き: 押したとき・開くときの動きは 0.2 秒前後だけ（端末の「視差効果を減らす」設定がオンなら無効）。
- ファイル: css/style.css の先頭の :root に色・フォント・余白の変数がまとまっている。


## 7. 過去アーカイブと Apple 不具合検索（2026-12-21 追加）

過去の版を日付で遡って読める機能と、Apple の「窓口に来そうな不具合」を過去分まとめてキーワード検索できる機能を追加した。**data/*.json のスキーマは今まで通り（変更なし・100%後方互換）**。

### 毎回やること（push 前に1行）

- Apple を更新したとき（data/apple.json を書き換えたあと）: `python3 scripts/sync_archive.py apple`
- TOP10 を更新したとき（data/top10.json を書き換えたあと）: `python3 scripts/sync_archive.py top10`
- 両方更新したとき: `python3 scripts/sync_archive.py all`

そのあと 3章のとおり `git add -A data img` してコミット・push する（アーカイブは data/ の中なので一緒に追加される）。
実行し忘れても、ページは最新の data/apple.json / data/top10.json を「最新」として表示する。ただしその版はアーカイブ一覧に残らないので、次の更新時に `python3 scripts/sync_archive.py --backfill-git` を実行すれば git 履歴から取り戻せる。

### スクリプトの動き（scripts/sync_archive.py・Python 3 標準ライブラリのみ）

- `apple`: 現在の data/apple.json を `data/archive/apple/{edition.date}.json` に保存（同じ日の再更新は上書き）。
- `top10`: 現在の data/top10.json を `data/archive/top10/{edition.date}-{slot}.json` に保存。slot は edition.slot（morning / night）、無ければ時刻が14時より前なら morning。
- どちらも `data/archive/index.json`（版の一覧・新しい順）と `data/apple-issues-index.json`（不具合検索インデックス）を作り直す。
- `--backfill-git`: git 履歴にある data/apple.json / data/top10.json の全版を復元する（同じ日・同じ slot は新しいコミットを優先）。
- 不具合検索インデックスは、連日「→ 変わりなし」などで載る同じ不具合を1件にまとめる（見出しの「→ …」以降や記号を除いた正規化キー、見出しの似ぐあい、short の一致、継続記事の特徴語で判定）。各不具合に最新の状態（headline / detail / note / tag / links）と、初出日・最終掲載日・掲載日一覧を持たせる。

### ページ側の動き

- apple.html / top10.html の上部に「◀ 前の版 ／ 日付・版の選択 ／ 次の版 ▶」。過去の版を表示中は「過去アーカイブ表示中」と「最新に戻る」が出る。
- URL で直接開ける: `apple.html?date=2026-12-18`、`top10.html?edition=2026-12-19-night`（top10 は `?date=2026-12-19` ならその日の新しいほうの版）。
- apple.html の検索欄: スペース区切りの AND 検索、全角半角・大文字小文字は区別しない。「バッテリー」と「電池」は同じものとして探す。`apple.html?q=電池` でも開ける。
- 過去の TOP10 が参照する画像が img/ から消えていても、画像の読み込みに失敗した枠は自動で非表示になる（壊れた画像アイコンは出ない）。
- ファイル: js/archive.js（アーカイブ切り替えと検索）、css/style.css 末尾の「v3d」以降。CSS / JS の読み込みは `?v=v3d`。フォントは今まで通りシステムフォント（Hiragino Sans など）。
