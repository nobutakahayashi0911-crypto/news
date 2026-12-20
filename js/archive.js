/* 過去アーカイブ切り替え（apple.html / top10.html 共通）＋ Apple 不具合キーワード検索（apple.html） */
(function(){
var el = C.el;
var WD = "日月火水木金土";
function md(date){
  var m = String(date || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return String(date || "");
  return (+m[2]) + "/" + (+m[3]) + "（" + WD[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()] + "）";
}
function slotName(s){ return s === "night" ? "夜" : s === "morning" ? "朝" : ""; }
function qs(){ return new URLSearchParams(location.search); }
C.mdShort = md;

// ---------- アーカイブ ----------
// opts: {kind:"apple"|"top10", param:"date"|"edition", render:function(data, ctx)}
C.archivePage = function(opts){
  var root = document.getElementById("root");
  var kind = opts.kind;
  var tools = el("div", {class: "tools", id: "tools"});
  root.parentNode.insertBefore(tools, root);
  var state = {list: [], latestId: null, curId: null, token: 0};

  function currentFile(){ return "data/" + kind + ".json"; }
  function requested(){
    var p = qs();
    var v = p.get(opts.param) || p.get(opts.param === "edition" ? "date" : "edition") || "";
    return v.trim();
  }
  function findReq(v){
    if (!v) return null;
    for (var i = 0; i < state.list.length; i++) if (state.list[i].id === v) return state.list[i];
    // top10: 日付だけ指定されたら、その日の新しいほうの版
    if (kind === "top10" && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
      for (var j = 0; j < state.list.length; j++) if (state.list[j].date === v) return state.list[j];
    }
    return null;
  }
  function labelOf(x){
    var s = md(x.date);
    if (kind === "top10") s += " " + slotName(x.slot);
    if (x.id === state.latestId) s += "（最新）";
    return s;
  }
  function urlFor(id){
    var base = location.pathname;
    if (!id || id === state.latestId) return base;
    return base + "?" + opts.param + "=" + encodeURIComponent(id);
  }
  function go(id, push){
    if (push !== false) history.pushState({ed: id}, "", urlFor(id));
    load(id);
  }

  function buildBar(missing){
    tools.innerHTML = "";
    if (state.list.length > 1) {
      var idx = -1;
      state.list.forEach(function(x, i){ if (x.id === state.curId) idx = i; });
      var older = idx >= 0 && idx < state.list.length - 1 ? state.list[idx + 1] : null;
      var newer = idx > 0 ? state.list[idx - 1] : null;
      var prev = el("button", {class: "abtn", type: "button", "aria-label": "前の版（古い版）へ"}, ["◀ 前の版"]);
      var next = el("button", {class: "abtn", type: "button", "aria-label": "次の版（新しい版）へ"}, ["次の版 ▶"]);
      if (!older) prev.disabled = true; else prev.onclick = function(){ go(older.id); };
      if (!newer) next.disabled = true; else next.onclick = function(){ go(newer.id); };
      var sel = el("select", {class: "asel", "aria-label": "日付・版を選ぶ"});
      state.list.forEach(function(x){
        var o = el("option", {value: x.id, text: labelOf(x)});
        if (x.id === state.curId) o.selected = true;
        sel.appendChild(o);
      });
      sel.onchange = function(){ go(sel.value); };
      tools.appendChild(el("div", {class: "abar", role: "group", "aria-label": "過去の版"}, [
        el("span", {class: "albl", text: "過去の版"}), prev, sel, next
      ]));
    }
    if (missing) tools.appendChild(el("div", {class: "amiss", text: "指定された版（" + missing + "）は見つからなかったので、最新の版を表示しています。"}));
    if (state.curId && state.latestId && state.curId !== state.latestId) {
      var cur = null; state.list.forEach(function(x){ if (x.id === state.curId) cur = x; });
      var back = el("button", {class: "abtn back", type: "button", text: "最新に戻る"});
      back.onclick = function(){ go(state.latestId); };
      tools.appendChild(el("div", {class: "apast", role: "status"}, [
        el("span", null, [el("b", {text: "過去アーカイブ表示中"}), cur ? "：" + md(cur.date) + (kind === "top10" ? " " + slotName(cur.slot) : "") + "の版" : ""]),
        back
      ]));
    }
    runTools();
  }

  function load(id){
    var my = ++state.token;
    var isLatest = !id || id === state.latestId;
    var entry = null;
    state.list.forEach(function(x){ if (x.id === id) entry = x; });
    var file = isLatest || !entry ? currentFile() : entry.file;
    root.innerHTML = '<div class="loading">読み込み中…</div>';
    C.getJSON(file).then(function(d){
      if (my !== state.token) return;
      state.curId = isLatest || !entry ? state.latestId : id;
      buildBar(state.missing);
      state.missing = null;
      [].forEach.call(document.querySelectorAll(".chipnav"), function(n){ n.remove(); });
      root.innerHTML = "";
      opts.render(d, {isArchive: state.curId !== state.latestId, id: state.curId, go: go, latestId: state.latestId});
      C.layout();
    }).catch(function(e){
      if (my !== state.token) return;
      if (!isLatest) { // アーカイブが読めなければ最新を表示
        state.missing = id; load(state.latestId); return;
      }
      C.fail(root, e);
    });
  }

  var toolsDone = false;
  function runTools(){
    if (!opts.tools) return;
    if (!toolsDone) { toolsDone = true; opts.tools(tools, state); return; }
    // 版を切り替えたら、検索欄などは作り直さずにバーの後ろへ付け直す
    (state.keepTools || []).forEach(function(n){ tools.appendChild(n); });
  }

  function start(){
    var v = requested();
    var entry = findReq(v);
    if (v && !entry) state.missing = v;
    var id = entry ? entry.id : state.latestId;
    if (entry && entry.id === state.latestId) id = state.latestId;
    load(id);
  }

  C.getJSON("data/archive/index.json").then(function(ix){
    var list = (ix && ix[kind]) || [];
    state.list = list.slice();
    var latest = null;
    list.forEach(function(x){ if (x.latest) latest = x.id; });
    state.latestId = latest || (list[0] && list[0].id) || null;
    // 最新ファイルの版が一覧に無い場合（アーカイブ未更新）でも最新は表示できる
    return C.getJSON(currentFile()).then(function(d){
      var e = d.edition || {};
      var cid = kind === "apple" ? e.date : e.date + "-" + (e.slot === "night" || e.slot === "morning" ? e.slot : ((parseInt(e.time, 10) || 7) < 14 ? "morning" : "night"));
      if (cid && cid !== state.latestId) {
        state.list = state.list.filter(function(x){ return x.id !== cid; });
        state.list.push({id: cid, date: e.date, slot: e.slot, time: e.time, file: currentFile()});
        if (kind === "apple") state.list.sort(function(a, b){ return a.id < b.id ? 1 : a.id > b.id ? -1 : 0; });
        else state.list.sort(function(a, b){ var ka = a.date + (/-night$/.test(a.id) ? "1" : "0"), kb = b.date + (/-night$/.test(b.id) ? "1" : "0"); return ka < kb ? 1 : ka > kb ? -1 : 0; });
      }
      state.latestId = cid || state.latestId;
      start();
    });
  }).catch(function(){
    // アーカイブ索引が無いときは今まで通り最新だけ表示
    state.list = []; state.latestId = null;
    load(null);
  });

  window.addEventListener("popstate", function(){
    var entry = findReq(requested());
    load(entry ? entry.id : state.latestId);
  });
  return state;
};

// ---------- Apple 不具合キーワード検索 ----------
var SYN = {"バッテリー": ["電池"], "電池": ["バッテリー"], "ワイファイ": ["wi-fi", "wifi"], "wifi": ["wi-fi"], "圏外": [], "ｅｓｉｍ": ["esim"]};
function norm(s){ return String(s == null ? "" : s).normalize("NFKC").toLowerCase(); }
function terms(q){
  return norm(q).split(/[\s\u3000]+/).filter(function(t){ return t; });
}
function matches(issue, ts){
  var hay = issue._hay;
  return ts.every(function(t){
    if (hay.indexOf(t) >= 0) return true;
    var syn = SYN[t] || [];
    return syn.some(function(s){ return hay.indexOf(s) >= 0; });
  });
}
function snippet(text, ts, max){
  text = String(text || "");
  if (!text) return "";
  var n = norm(text), pos = -1;
  ts.forEach(function(t){ var p = n.indexOf(t); if (p >= 0 && (pos < 0 || p < pos)) pos = p; });
  if (text.length <= max) return text;
  var start = pos > 40 ? pos - 30 : 0;
  return (start > 0 ? "…" : "") + text.slice(start, start + max) + (start + max < text.length ? "…" : "");
}

C.issueSearch = function(tools, state){
  var root = document.getElementById("root");
  var box = el("div", {class: "isearch"});
  var input = el("input", {type: "search", id: "iq", placeholder: "不具合を検索（例：電池、27.3）", autocomplete: "off", enterkeyhint: "search", "aria-label": "Appleの不具合をキーワードで検索"});
  var clear = el("button", {class: "iclear", type: "button", "aria-label": "検索をクリア", text: "×"});
  clear.hidden = true;
  var field = el("div", {class: "ifield"}, [el("span", {class: "iico", "aria-hidden": "true"}), input, clear]);
  var chips = el("div", {class: "ichips", "aria-label": "よく使うキーワード"});
  box.appendChild(field); box.appendChild(chips);
  tools.appendChild(box);
  state.keepTools = [box];
  var panel = el("section", {class: "iresults", id: "iresults", "aria-live": "polite"});
  panel.hidden = true;
  root.parentNode.insertBefore(panel, root);
  state.keepTools.push(panel);
  var index = null, loading = null;

  function getIndex(){
    if (index) return Promise.resolve(index);
    if (!loading) loading = C.getJSON("data/apple-issues-index.json").then(function(d){
      (d.issues || []).forEach(function(it){
        it._hay = norm([it.search || "", it.title || "", (it.aliases || []).join(" ")].join(" "));
      });
      index = d; return d;
    });
    return loading;
  }
  function setUrl(q){
    var p = qs();
    if (q) p.set("q", q); else p.delete("q");
    var s = p.toString();
    history.replaceState(history.state, "", location.pathname + (s ? "?" + s : "") + (q ? "" : location.hash));
  }
  function showDigest(show){
    root.hidden = !show;
    [].forEach.call(document.querySelectorAll(".chipnav"), function(n){ n.hidden = !show; });
  }
  function dateLink(dd){
    var a = el("a", {class: "idate", href: "apple.html?date=" + dd.date + "#issues-" + dd.index, text: md(dd.date)});
    return a;
  }
  function renderResults(q){
    var ts = terms(q);
    panel.innerHTML = "";
    if (!ts.length) { panel.hidden = true; showDigest(true); clear.hidden = true; C.layout(); return; }
    clear.hidden = false;
    panel.hidden = false; showDigest(false);
    getIndex().then(function(d){
      if (input.value !== q) return;
      var hits = (d.issues || []).filter(function(it){ return matches(it, ts); });
      var head = el("div", {class: "ihead"}, [
        el("h2", {class: "sec", text: "不具合の検索結果"}),
        el("div", {class: "cap", text: "「" + q.trim() + "」に " + hits.length + "件（同じ不具合は1件にまとめて、最新の状態を表示。対象：" + md((d.editions || [])[0]) + "〜" + md((d.editions || []).slice(-1)[0]) + "の窓口に来そうな不具合）"})
      ]);
      var close = el("button", {class: "abtn", type: "button", text: "まとめに戻る"});
      close.onclick = function(){ input.value = ""; setUrl(""); renderResults(""); };
      head.appendChild(close);
      panel.appendChild(head);
      if (!hits.length) { panel.appendChild(el("div", {class: "card pad iempty", text: "見つかりませんでした。言葉を短くするか、別の言い方（例：バッテリー→電池）で試してください。"})); return; }
      var card = el("div", {class: "card"});
      hits.forEach(function(it){
        var badges = [C.tag(it.tag)];
        var sum = el("summary", null, [
          el("div", {class: "hd"}, badges.concat([it.title || it.headline])),
          el("div", {class: "imeta", text: "初出 " + md(it.firstDate) + " ・ 最終掲載 " + md(it.lastDate) + " ・ " + it.count + "回掲載"}),
          it.detail ? el("div", {class: "pv", text: snippet(it.detail, ts, 90)}) : null
        ]);
        var body = el("div", {class: "bd2"});
        if (it.title && it.headline && it.title !== it.headline) body.appendChild(el("div", {class: "hd", text: it.headline, style: "margin-bottom:6px"}));
        if (it.detail) body.appendChild(el("div", {class: "dt", text: it.detail}));
        if (it.note) body.appendChild(el("div", {class: "note"}, [el("b", {text: "窓口メモ"}), it.note]));
        if (it.links && it.links.length) {
          var src = el("div", {class: "src"});
          it.links.forEach(function(l, i){ src.appendChild(el("a", {class: i === 0 ? "main" : "", href: C.safeHref(l.href), target: "_blank", rel: "noopener", text: (i === 0 ? "記事を読む：" : "") + l.label})); });
          body.appendChild(src);
        }
        var dl = el("div", {class: "idates"}, [el("span", {class: "idl", text: "掲載日"})]);
        (it.dates || []).forEach(function(dd){ dl.appendChild(dateLink(dd)); });
        body.appendChild(dl);
        card.appendChild(el("details", {class: "item iitem"}, [sum, body]));
      });
      panel.appendChild(card);
    }).catch(function(e){
      panel.appendChild(el("div", {class: "err", text: "検索データを読み込めませんでした。（" + e.message + "）"}));
    });
  }
  function buildChips(){
    getIndex().then(function(d){
      chips.innerHTML = "";
      var seen = {};
      (d.chips || []).forEach(function(c){
        var k = norm(c.q); if (seen[k]) return;
        if (k === "duo" && seen["iphone duo"]) return;
        seen[k] = 1;
        var b = el("button", {class: "ichip", type: "button"}, [c.q, el("small", {text: String(c.hits)})]);
        b.onclick = function(){ input.value = c.q; setUrl(c.q); renderResults(c.q); };
        chips.appendChild(b);
      });
    }).catch(function(){});
  }
  var timer = null;
  input.addEventListener("input", function(){
    clearTimeout(timer);
    timer = setTimeout(function(){ var q = input.value; setUrl(q.trim() ? q : ""); renderResults(q); }, 80);
  });
  input.addEventListener("keydown", function(e){ if (e.key === "Enter") { e.preventDefault(); input.blur(); } });
  clear.onclick = function(){ input.value = ""; setUrl(""); renderResults(""); input.focus(); };

  buildChips();
  var q0 = qs().get("q");
  if (q0) { input.value = q0; renderResults(q0); }
  window.addEventListener("popstate", function(){ var q = qs().get("q") || ""; input.value = q; renderResults(q); });
};
})();
