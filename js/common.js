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
C.stars = function(n){ n = Math.max(0, Math.min(5, n|0)); return "★".repeat(n) + "☆".repeat(5 - n); };
C.fail = function(root, e){ root.innerHTML = ""; root.appendChild(el("div", {class: "err", text: "データを読み込めませんでした。時間をおいて再読み込みしてください。（" + e.message + "）"})); };
C.sec = function(id, title, cap){
  return el("h2", {class: "sec", id: id}, [title, cap ? el("span", {class: "cap", text: cap}) : null]);
};
C.tag = function(t){
  if (!t) return null;
  var cls = "tag" + (t.indexOf("🆕") >= 0 ? " new" : (t.indexOf("噂") >= 0 ? " rumor" : ""));
  return el("span", {class: cls, text: t});
};
C.news = function(it, id){
  var first = it.links && it.links[0];
  var hd = el("div", {class: "hd"}, [C.tag(it.tag), first ? el("a", {href: C.safeHref(first.href), target: "_blank", rel: "noopener"}, [it.headline]) : it.headline]);
  var kids = [hd];
  if (it.detail) kids.push(el("div", {class: "dt", text: it.detail}));
  if (it.note) kids.push(el("div", {class: "note", text: "窓口メモ：" + it.note}));
  if (first) {
    var src = el("div", {class: "src"}, ["出典： "]);
    it.links.forEach(function(l, i){ src.appendChild(el("a", {href: C.safeHref(l.href), target: "_blank", rel: "noopener", text: (i === 0 ? "" : "・") + l.label})); });
    kids.push(src);
  }
  return el("div", {class: "news", id: id}, kids);
};
C.newsList = function(items, prefix){
  var card = el("div", {class: "card"});
  items.forEach(function(it, i){ card.appendChild(C.news(it, prefix + "-" + i)); });
  return card;
};
C.table = function(columns, rows, opts){
  opts = opts || {};
  var thead = el("thead", null, [el("tr", null, columns.map(function(c){ return el("th", {text: c}); }))]);
  var tbody = el("tbody", null, rows.map(function(r, ri){
    return el("tr", null, r.map(function(c, ci){
      var content = (opts.cell && opts.cell(c, ci, ri, r)) || c;
      return el("td", {class: opts.nowrap && opts.nowrap.indexOf(ci) >= 0 ? "nw" : null}, [content]);
    }));
  }));
  return el("div", {class: "tbl"}, [el("table", null, [thead, tbody])]);
};
C.bullets = function(items){
  var ul = el("ul", {class: "b"});
  items.forEach(function(it){ ul.appendChild(el("li", null, [el("b", {text: it.label}), "　" + it.text])); });
  return ul;
};
C.links = function(links){
  var w = el("div", {class: "links"});
  (links || []).forEach(function(l){
    w.appendChild(el("a", {href: C.safeHref(l.href), target: "_blank", rel: "noopener"}, ["🔗 " + l.title, el("small", {text: l.site || ""})]));
  });
  return w;
};
C.edition = function(text){ return el("div", {class: "edition", text: text}); };
C.pad = function(n){ return String(n).length < 2 ? "0" + n : String(n); };
})();
