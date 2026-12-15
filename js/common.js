(function(){
var C = window.C = {};
C.el = function(tag, attrs, kids){
  var e = document.createElement(tag);
  if (attrs) for (var k in attrs) { var v = attrs[k]; if (v == null || v === false) continue;
    if (k === "class") e.className = v; else if (k === "text") e.textContent = v; else e.setAttribute(k, v); }
  (kids || []).forEach(function(c){ if (c == null) return; e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
  return e;
};
var el = C.el;
C.safeHref = function(u){ return /^https?:\/\//i.test(u || "") || /^[a-z0-9_\-\.\/#]+$/i.test(u || "") ? u : "#"; };
C.getJSON = function(path){
  return fetch(path + "?t=" + Date.now(), {cache: "no-store"}).then(function(r){ if (!r.ok) throw new Error(path + " " + r.status); return r.json(); });
};
C.fail = function(root, e){ root.innerHTML = ""; root.appendChild(el("div", {class: "err", text: "データを読み込めませんでした。時間をおいて再読み込みしてください。（" + e.message + "）"})); };
C.sec = function(id, title, cap){ var h = [el("h2", {class: "sec", id: id, text: title})]; if (cap) h.push(el("div", {class: "cap", text: cap})); return h; };
C.add = function(root, list){ [].concat(list).forEach(function(x){ if (x) root.appendChild(x); }); };
// 🟢🟡🔴 は絵文字のまま出さず、小さな色の点にする（意味は同じ）
var DOTS = {"🟢": ["g", "確度 高い"], "🟡": ["y", "確度 中くらい"], "🔴": ["r", "確度 低い"]};
C.rich = function(s){
  var out = [];
  String(s == null ? "" : s).split(/(🟢|🟡|🔴)/u).forEach(function(p){
    if (DOTS[p]) out.push(el("i", {class: "dot " + DOTS[p][0], role: "img", "aria-label": DOTS[p][1]})); else if (p) out.push(p);
  });
  return out;
};
C.conf = function(c){
  var m = String(c || ""), k = /🟢/.test(m) ? "g" : /🟡/.test(m) ? "y" : /🔴/.test(m) ? "r" : "";
  return el("span", {class: "cf"}, [k ? el("i", {class: "dot " + k}) : null, "確度 " + m.replace(/[🟢🟡🔴]/gu, "").trim()]);
};
C.tagText = function(t){ var s = String(t).replace(/🆕\s*/g, "").trim(); return s || (/🆕/.test(t) ? "新着" : ""); };
C.tag = function(t){
  if (!t) return null;
  var cls = "tag" + (t.indexOf("🆕") >= 0 ? " new" : "");
  return el("span", {class: cls, text: C.tagText(t)});
};
// 「🆕 新着　…」で始まる見出しは、先頭を「新着」バッジに置き換える
C.pickLabel = function(label){
  var s = String(label || ""), m = s.match(/^🆕\s*(新着)?[\s　]*/);
  if (m) return [el("span", {class: "tag new", text: "新着"}), s.slice(m[0].length)];
  return [s];
};
C.firstSentence = function(s){ if (!s) return ""; var m = s.match(/^[^。]*。/); return m ? m[0] : s; };
C.links = function(links){
  var w = el("div", {class: "links"});
  (links || []).forEach(function(l){
    w.appendChild(el("a", {href: C.safeHref(l.href), target: "_blank", rel: "noopener"}, [el("span", null, [l.title, el("small", {text: l.site || ""})])]));
  });
  return w;
};
C.bullets = function(items){
  var ul = el("ul", {class: "b"});
  (items || []).forEach(function(it){ ul.appendChild(el("li", null, [el("b", {text: it.label})].concat(C.rich(it.text)))); });
  return ul;
};
C.edition = function(text){ return el("div", {class: "edition", text: text}); };
// short "12/14（月）8:00 更新" built from edition.date / edition.time (falls back to label)
C.editionShort = function(e, prefix){
  var s = "";
  try { var m = String(e.date).match(/^(\d{4})-(\d{2})-(\d{2})$/); if (m) { var wd = "日月火水木金土"[new Date(Date.UTC(+m[1], +m[2]-1, +m[3])).getUTCDay()]; var tm = String(e.time || "").match(/^(\d{1,2}):(\d{2})$/); s = (+m[2]) + "/" + (+m[3]) + "（" + wd + "）" + (tm ? (+tm[1]) + ":" + tm[2] : "") + " 更新"; } } catch (x) {}
  return el("div", {class: "edition", title: e.label || ""}, [prefix ? el("span", {text: prefix + "　"}) : null, el("b", {text: s || e.label || ""})]);
};
// 既読（読んだ見出しをうすく）。版ごとに記録し、版が変わると自動で消える
C.read = {key: "read:", set: {}};
C.readInit = function(key){ C.read.key = "read:" + key; try { C.read.set = JSON.parse(localStorage.getItem(C.read.key) || "{}"); } catch (e) { C.read.set = {}; } };
C.readMark = function(id, node){ C.read.set[id] = 1; try { localStorage.setItem(C.read.key, JSON.stringify(C.read.set)); } catch (e) {} if (node) node.classList.add("read"); };
C.readWire = function(node, id){
  if (C.read.set[id]) node.classList.add("read");
  if (node.tagName === "DETAILS") node.addEventListener("toggle", function(){ if (node.open) C.readMark(id, node); });
  node.addEventListener("click", function(e){ if (e.target.closest && e.target.closest("a")) C.readMark(id, node); });
};
C.lead = function(label, text){ return el("div", {class: "lead"}, [el("span", {class: "lb", text: label}), el("div", {text: text})]); };
// news item: opens to show detail / 窓口メモ / sources. Items with nothing to expand are a plain row linking out.
C.item = function(it, id, opts){
  opts = opts || {};
  var badges = [C.tag(it.tag)];
  if (opts.picked) badges.push(el("span", {class: "bd pick", text: "注目"}));
  if (it.important) badges.push(el("span", {class: "bd hot", text: "重要"}));
  var first = it.links && it.links[0];
  var expandable = !!(it.detail || it.note || (it.links && it.links.length > 1));
  if (!expandable) {
    var h = el("div", {class: "hd"}, badges.concat([first ? el("a", {href: C.safeHref(first.href), target: "_blank", rel: "noopener", text: it.headline}) : it.headline]));
    var kids = [h];
    if (first) kids.push(el("div", {class: "src"}, [el("a", {href: C.safeHref(first.href), target: "_blank", rel: "noopener", text: "記事を読む：" + first.label})]));
    var plain = el("div", {class: "item", id: id}, [el("div", {class: "row"}, kids)]); C.readWire(plain, id); return plain;
  }
  var sum = el("summary", null, [el("div", {class: "hd"}, badges.concat([it.short || it.headline])), it.detail ? el("div", {class: "pv", text: C.firstSentence(it.detail)}) : null]);
  var body = el("div", {class: "bd2"});
  if (it.short && it.short !== it.headline) body.appendChild(el("div", {class: "hd", text: it.headline, style: "margin-bottom:6px"}));
  if (it.detail) body.appendChild(el("div", {class: "dt", text: it.detail}));
  if (it.note) body.appendChild(el("div", {class: "note"}, [el("b", {text: "窓口メモ"}), it.note]));
  if (first) {
    var src = el("div", {class: "src"});
    it.links.forEach(function(l, i){ src.appendChild(el("a", {class: i === 0 ? "main" : "", href: C.safeHref(l.href), target: "_blank", rel: "noopener", text: (i === 0 ? "記事を読む：" : "") + l.label})); });
    body.appendChild(src);
  }
  var d = el("details", {class: "item", id: id}, [sum, body]);
  if (opts.open || (it.tag && it.tag.indexOf("🆕") >= 0)) d.setAttribute("open", "");
  C.readWire(d, id);
  return d;
};
C.itemList = function(items, prefix, picked){
  var card = el("div", {class: "card"});
  items.forEach(function(it, i){ card.appendChild(C.item(it, prefix + "-" + i, {picked: picked && picked.indexOf(prefix + "-" + i) >= 0})); });
  return card;
};
C.toolbar = function(scope){
  var b = el("button", {class: "tbtn", type: "button", text: "すべて開く"});
  var open = false;
  b.onclick = function(){ open = !open; scope().forEach(function(d){ if (open) d.setAttribute("open", ""); else d.removeAttribute("open"); }); b.textContent = open ? "すべて閉じる" : "すべて開く"; };
  return el("div", {class: "toolbar"}, [b]);
};
C.deltaClass = function(s){ s = String(s || "").trim(); if (/^[+＋]/.test(s)) return "up"; if (/^[−\-－ー]/.test(s)) return "dn"; return ""; };
C.marketRows = function(columns, rows){
  var card = el("div", {class: "card"});
  rows.forEach(function(r){
    var dcls = C.deltaClass(r[2]);
    var yen = r[3] && r[3] !== "—" ? "　円換算 " + r[3] : "";
    card.appendChild(el("div", {class: "mk"}, [
      el("div", {class: "n", text: r[0]}), el("div", {class: "v", text: r[1]}),
      el("div", {class: "c", text: (r[4] || "") + yen}), el("div", {class: "d " + dcls, text: r[2] && r[2] !== "—" ? r[2] : ""})
    ]));
  });
  return card;
};
C.kv = function(columns, rows){
  var w = el("div", {class: "kv"});
  rows.forEach(function(r){ w.appendChild(el("div", null, [el("span", {text: r[0]}), el("span", {text: r.slice(1).join("　")})])); });
  return w;
};
C.table = function(columns, rows){
  if (columns.length === 2) return C.kv(columns, rows);
  var thead = el("thead", null, [el("tr", null, columns.map(function(c){ return el("th", {text: c}); }))]);
  var tbody = el("tbody", null, rows.map(function(r){ return el("tr", null, r.map(function(c){ return el("td", {text: c}); })); }));
  return el("div", {class: "tbl"}, [el("table", null, [thead, tbody])]);
};
// collapsible section
C.fold = function(id, title, count, bodyKids, open){
  var d = el("details", {class: "sec-d", id: id}, [el("summary", null, [title, count ? el("small", {text: count}) : null]), el("div", {class: "bd3"}, bodyKids)]);
  if (open) d.setAttribute("open", "");
  return d;
};
// sticky chip nav with section jump + active highlight
C.chipnav = function(items){
  var nav = el("nav", {class: "chipnav", "aria-label": "ページ内の移動"}); var inn = el("div", {class: "in"}); nav.appendChild(inn);
  var map = {};
  items.forEach(function(x){
    var a = el("a", {href: "#" + x[0], text: x[1]});
    a.onclick = function(e){ var t = document.getElementById(x[0]); if (!t) return; e.preventDefault(); if (t.tagName === "DETAILS") t.setAttribute("open", ""); t.scrollIntoView({block: "start"}); history.replaceState(null, "", "#" + x[0]); };
    inn.appendChild(a); map[x[0]] = a;
  });
  var header = document.querySelector(".site-header");
  header.parentNode.insertBefore(nav, header.nextSibling);
  C.layout();
  function update(){
    var best = null, y = nav.offsetHeight + 40;
    items.forEach(function(x){ var t = document.getElementById(x[0]); if (t && t.getBoundingClientRect().top <= y) best = x[0]; });
    Object.keys(map).forEach(function(k){ map[k].classList.toggle("on", k === best); });
    if (best && map[best]) { var p = map[best].parentNode; var l = map[best].offsetLeft - 12; if (Math.abs(p.scrollLeft - l) > 80) p.scrollTo({left: l, behavior: "smooth"}); }
  }
  window.addEventListener("scroll", update, {passive: true}); update();
};
C.layout = function(){
  var h = document.querySelector(".site-header"); var n = document.querySelector(".chipnav");
  document.documentElement.style.setProperty("--hh", (h ? h.offsetHeight : 90) + "px");
  document.documentElement.style.setProperty("--chip", (n ? n.offsetHeight : 0) + "px");
};
C.openHash = function(){
  if (!location.hash) return;
  var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (!t) return;
  var p = t; while (p) { if (p.tagName === "DETAILS") p.setAttribute("open", ""); p = p.parentElement; }
  setTimeout(function(){ t.scrollIntoView({block: "start"}); }, 50);
};
// TOP10 の1行（順位・見出し・要約・メタ・写真）。一覧とトップページで共通
C.topicMeta = function(t, full){
  var hot = t.importanceStars >= 5;
  var kids = [el("span", {text: t.flag || ""}), el("span", {class: hot ? "hot" : "", text: "重要度 ★" + t.importanceStars})];
  if (full) kids.push(el("span", {text: "投資 ★" + t.investStars}));
  kids.push(C.conf(t.confidence));
  return el("div", {class: "meta"}, kids);
};
C.topicLede = function(t){
  var l = t.lead; if (!l) { var w = (t.what || []).filter(function(y){ return y.label !== "前回の続報"; })[0] || (t.what || [])[0]; l = w ? w.text : ""; }
  return String(l).replace(/[🟢🟡🔴]/gu, "").trim();
};
C.thumb = function(t){
  if (!(t.image && t.image.file)) return null;
  var im = el("img", {class: "th", src: "img/" + t.image.file, alt: "", loading: "lazy"}); im.onerror = function(){ im.style.display = "none"; }; return im;
};
C.chrome = function(){
  var btn = document.getElementById("fsbtn");
  var order = ["m", "l", "s"], names = {s: "文字 小", m: "文字 中", l: "文字 大"};
  var cur = "m"; try { cur = localStorage.getItem("fs") || "m"; } catch (e) {}
  function apply(){ document.documentElement.setAttribute("data-fs", cur); if (btn) btn.textContent = names[cur]; C.layout(); }
  if (btn) btn.onclick = function(){ cur = order[(order.indexOf(cur) + 1) % 3]; try { localStorage.setItem("fs", cur); } catch (e) {} apply(); };
  apply();
  var td = document.getElementById("today");
  if (td) { try { var o = {}; new Intl.DateTimeFormat("ja-JP", {timeZone: "Asia/Tokyo", month: "numeric", day: "numeric", weekday: "short"}).formatToParts(new Date()).forEach(function(p){ o[p.type] = p.value; }); td.textContent = o.month + "/" + o.day + "（" + o.weekday + "）"; } catch (e) {} }
  var top = el("button", {class: "totop", type: "button", "aria-label": "ページの先頭へ"});
  top.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3M4 7l4-4 4 4"/></svg>';
  top.onclick = function(){ window.scrollTo({top: 0, behavior: "smooth"}); };
  document.body.appendChild(top);
  window.addEventListener("scroll", function(){ top.classList.toggle("show", window.scrollY > 900); }, {passive: true});
  window.addEventListener("resize", C.layout);
};
document.addEventListener("DOMContentLoaded", C.chrome);
})();
