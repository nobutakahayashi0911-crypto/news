(function(){
var el = C.el, root = document.getElementById("root");
function listSection(id, title, d, open){
  var body = [];
  if (d.items && d.items.length) body.push(C.bullets(d.items)); else body.push(el("div", {class: "pad", text: "目立った異常なし"}));
  if (d.links && d.links.length) body.push(C.links(d.links));
  return C.fold(id, title, d.items && d.items.length ? d.items.length + "件" : "", body, open);
}
C.getJSON("data/top10.json").then(function(d){
  root.innerHTML = "";
  C.readInit("top10|" + d.edition.date + "|" + d.edition.time);
  C.add(root, [el("h1", {text: "世界トレンドTOP10"}), C.editionShort(d.edition), d.edition.summary ? C.edition(d.edition.summary) : null]);
  // 結論3点 first
  C.add(root, C.sec("top", "結論3点"));
  var ol = el("ol", {class: "picks long"});
  d.conclusions.forEach(function(x){ ol.appendChild(el("li", null, [el("a", {href: "#top10"}, [el("span", {class: "pt"}, [el("b", {text: x.label + "　"})].concat(C.rich(x.text)))])])); });
  root.appendChild(ol);
  var lg = el("div", {class: "legend card"}, [el("b", {text: "確度の見かた"})]);
  (d.legend || []).forEach(function(x){ lg.appendChild(el("div", null, C.rich(x))); });
  root.appendChild(lg);
  // ranking
  C.add(root, C.sec("top10", "TOP10", "タップで詳しく開きます（順位・重要度・投資・確度つき）"));
  root.appendChild(C.toolbar(function(){ return [].slice.call(root.querySelectorAll("details.topic")); }));
  var wrap = el("div", {class: "card"}); root.appendChild(wrap);
  d.topics.forEach(function(t){
    var hasImg = t.image && t.image.file;
    var rank = el("div", {class: "rank" + (t.rank <= 3 ? " top" : ""), text: String(t.rank)});
    var sum = el("summary", {class: "trow"}, [rank, el("div", {class: "tm"}, [el("div", {class: "tt", text: t.short || t.title}), el("div", {class: "lede", text: C.topicLede(t)}), C.topicMeta(t, true)]), C.thumb(t)]);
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
    var fi = el("img", {src: "img/" + d.fun.image.file, alt: d.fun.image.alt || "", loading: "lazy", style: "display:block;width:100%;height:auto;border-radius:10px"});
    var ff = el("figure", {class: "topic", style: "margin:0 0 12px;border:0"}, [fi, el("figcaption", {text: d.fun.image.caption || ""})]);
    fi.onerror = function(){ ff.style.display = "none"; };
    root.appendChild(ff);
  }
  root.appendChild(el("div", {class: "card pad"}, [C.bullets(d.fun.items)]));
  root.appendChild(C.lead(d.fun.summaryLabel || "まとめ", d.fun.summary));
  root.appendChild(C.links(d.fun.links));
  C.add(root, C.sec("trends", "話題・急上昇", d.trends.caption));
  var tc = el("div", {class: "card"});
  d.trends.rows.forEach(function(r){ tc.appendChild(el("div", {class: "tr"}, [el("div", null, [el("span", {class: "s", text: r[0]}), el("span", {class: "w", text: r[1]}), el("span", {class: "n", text: r[2]})]), el("div", {class: "r", text: r[3]})])); });
  root.appendChild(tc);
  root.appendChild(C.links(d.trends.links));
  C.chipnav([["top","結論"],["top10","TOP10"],["sectors","セクター"],["disaster","災害・気象"],["market","マーケット"],["future","未来技術"],["fun","おもろい"],["trends","急上昇"]]);
  C.layout(); C.openHash();
}).catch(function(e){ C.fail(root, e); });
})();
