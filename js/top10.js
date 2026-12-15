(function(){
var el = C.el, root = document.getElementById("root");
function listSection(id, title, d, open){
  var body = [];
  if (d.items && d.items.length) body.push(C.bullets(d.items)); else body.push(el("div", {class: "pad", text: "目立った異常なし"}));
  if (d.links && d.links.length) body.push(C.links(d.links));
  return C.fold(id, title, d.items && d.items.length ? d.items.length + "件" : "", body, open);
}
function confCls(c){ return /🟢/.test(c) ? "c-g" : /🟡/.test(c) ? "c-y" : /🔴/.test(c) ? "c-r" : ""; }
C.getJSON("data/top10.json").then(function(d){
  root.innerHTML = "";
  C.readInit("top10|" + d.edition.date + "|" + d.edition.time);
  C.add(root, [el("h1", {text: "世界トレンドTOP10"}), C.editionShort(d.edition), d.edition.summary ? C.edition(d.edition.summary) : null]);
  // 結論3点 first, large
  C.add(root, C.sec("top", "結論3点"));
  var ol = el("ol", {class: "picks card"});
  d.conclusions.forEach(function(x){ ol.appendChild(el("li", null, [el("a", {href: "#top10", onclick: ""}, [el("span", null, [el("b", {text: x.label + "　"}), x.text])])])); });
  root.appendChild(ol);
  var lg = el("div", {class: "card pad legend"}, [el("b", {text: "確度の見かた"})]);
  (d.legend || []).forEach(function(x){ lg.appendChild(el("div", {text: x})); });
  root.appendChild(lg);
  // ranking cards
  C.add(root, C.sec("top10", "TOP10", "タップで詳しく開きます（順位・投資・重要度・確度つき）"));
  root.appendChild(C.toolbar(function(){ return [].slice.call(root.querySelectorAll("details.topic")); }));
  var wrap = el("div"); root.appendChild(wrap);
  d.topics.forEach(function(t){
    var lede = t.lead;
    if (!lede) { var w = (t.what || []).filter(function(x){ return x.label !== "前回の続報"; })[0] || (t.what || [])[0]; lede = w ? w.text : ""; }
    var hasImg = t.image && t.image.file;
    var thumb = hasImg ? el("img", {class: "th", src: "img/" + t.image.file, alt: "", loading: "lazy"}) : null;
    if (thumb) thumb.onerror = function(){ thumb.style.display = "none"; };
    var chips = el("div", {class: "chips"}, [
      el("span", {class: "chip" + (t.importanceStars >= 5 ? " hot" : ""), text: (t.importanceStars >= 5 ? "重要 " : "重要度 ") + "★" + t.importanceStars}),
      el("span", {class: "chip", text: "投資 ★" + t.investStars}),
      el("span", {class: "chip " + confCls(t.confidence), text: "確度 " + t.confidence})
    ]);
    var sum = el("summary", null, [el("div", {class: "rank", text: String(t.rank)}), el("div", {class: "tm"}, [el("div", {class: "tt", text: t.flag + " " + (t.short || t.title)}), el("div", {class: "lede", text: lede}), chips]), thumb]);
    var body = el("div", {class: "tb"});
    if (hasImg) {
      var img = el("img", {src: "img/" + t.image.file, alt: t.image.alt || "", loading: "lazy"});
      img.onerror = function(){ img.parentNode.style.display = "none"; };
      body.appendChild(el("figure", null, [img, el("figcaption", {text: t.image.caption || ""})]));
    }
    if (t.short && t.short !== t.title) body.appendChild(el("h4", {text: t.title}));
    C.add(body, [el("h4", {text: "何が起きたか"}), C.bullets(t.what)]);
    if (t.table && t.table.rows && t.table.rows.length) body.appendChild(C.table(t.table.columns, t.table.rows));
    C.add(body, [el("h4", {text: "なぜ重要？"}), C.bullets(t.why), el("h4", {text: "投資の視点"}), C.bullets(t.invest), C.links(t.links)]);
    var det = el("details", {class: "topic", id: t.id}, [sum, body]); C.readWire(det, t.id); wrap.appendChild(det);
  });
  // later sections (folded to keep the page short)
  root.appendChild(listSection("sectors", "注目セクター", d.sectors, false));
  root.appendChild(listSection("disaster", "災害・気象", d.disaster, true));
  C.add(root, C.sec("market", "マーケット", d.market.caption));
  root.appendChild(C.marketRows(d.market.columns, d.market.rows));
  if (d.market.items && d.market.items.length) root.appendChild(el("div", {class: "card pad"}, [C.bullets(d.market.items)]));
  root.appendChild(C.fold("market-src", "マーケットの出典", d.market.links.length + "件", [C.links(d.market.links)], false));
  root.appendChild(listSection("future", "5〜10年後に効く技術", d.future, true));
  C.add(root, C.sec("fun", "一番おもろいニュース＋まとめ"));
  if (d.fun.image && d.fun.image.file) {
    var fi = el("img", {src: "img/" + d.fun.image.file, alt: d.fun.image.alt || "", loading: "lazy", style: "display:block;width:100%;height:auto"});
    fi.onerror = function(){ fi.parentNode.style.display = "none"; };
    root.appendChild(el("figure", {class: "card", style: "margin:0 0 10px"}, [fi, el("figcaption", {text: d.fun.image.caption || "", style: "font-size:11.5px;color:var(--sub);padding:4px 14px 8px"})]));
  }
  root.appendChild(el("div", {class: "card pad"}, [C.bullets(d.fun.items)]));
  root.appendChild(C.lead(d.fun.summaryLabel || "まとめ", d.fun.summary));
  root.appendChild(C.links(d.fun.links));
  C.add(root, C.sec("trends", "話題・急上昇", d.trends.caption));
  var tc = el("div", {class: "card"});
  d.trends.rows.forEach(function(r){ tc.appendChild(el("div", {class: "tr"}, [el("div", null, [el("span", {class: "s", text: r[0]}), el("span", {class: "w", text: r[1]}), el("span", {class: "chip", text: r[2], style: "margin-left:6px"})]), el("div", {class: "r", text: r[3]})])); });
  root.appendChild(tc);
  root.appendChild(C.links(d.trends.links));
  C.chipnav([["top","結論"],["top10","TOP10"],["sectors","セクター"],["disaster","災害・気象"],["market","マーケット"],["future","未来技術"],["fun","おもろい"],["trends","急上昇"]]);
  C.layout(); C.openHash();
}).catch(function(e){ C.fail(root, e); });
})();
