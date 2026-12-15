(function(){
var el = C.el, root = document.getElementById("root");
function sectionBlock(id, title, d, extra){
  root.appendChild(C.sec(id, title));
  var card = el("div", {class: "card pad"});
  if (d.items && d.items.length) card.appendChild(C.bullets(d.items)); else card.appendChild(el("div", {text: "目立った異常なし"}));
  root.appendChild(card);
  if (d.links && d.links.length) root.appendChild(C.links(d.links));
}
C.getJSON("data/top10.json").then(function(d){
  root.innerHTML = "";
  root.appendChild(el("h1", {text: "世界トレンドTOP10"}));
  root.appendChild(C.edition(d.edition.label + "。" + (d.edition.summary || "")));
  // 1 conclusions
  root.appendChild(C.sec("top", "結論3点"));
  var c = el("div", {class: "card pad"}, [C.bullets(d.conclusions)]);
  root.appendChild(c);
  var lg = el("div", {class: "card pad legend"}, [el("b", {text: "確度の見かた"})]);
  (d.legend || []).forEach(function(x){ lg.appendChild(el("div", {text: x})); });
  root.appendChild(lg);
  var rows = d.topics.map(function(t){ return [String(t.rank), t.flag + " " + t.title, C.stars(t.investStars), C.stars(t.importanceStars), t.confidence, t.id]; });
  root.appendChild(C.table(["順位","見出し","投資","重要度","確度"], rows.map(function(r){ return r.slice(0,5); }), {
    nowrap: [0,2,3,4],
    cell: function(v, ci, ri){ if (ci === 1) return el("a", {href: "#" + rows[ri][5], text: v}); return null; }
  }));
  // 2 topics
  root.appendChild(C.sec("top10", "世界トレンドTOP10"));
  d.topics.forEach(function(t){
    var kids = [el("h3", {text: t.rank + ". " + t.flag + " " + t.title}),
      el("div", {class: "meta", text: "投資 " + C.stars(t.investStars) + "｜重要度 " + C.stars(t.importanceStars) + "｜確度 " + t.confidence})];
    if (t.image && t.image.file) {
      var img = el("img", {src: "img/" + t.image.file, alt: t.image.alt || "", loading: "lazy"});
      img.onerror = function(){ img.parentNode.style.display = "none"; };
      kids.push(el("figure", null, [img, el("figcaption", {text: t.image.caption || ""})]));
    }
    var body = el("div", {class: "body"});
    body.appendChild(el("h4", {text: "何が起きたか"})); body.appendChild(C.bullets(t.what));
    if (t.table && t.table.rows && t.table.rows.length) body.appendChild(C.table(t.table.columns, t.table.rows));
    body.appendChild(el("h4", {text: "なぜ重要？"})); body.appendChild(C.bullets(t.why));
    body.appendChild(el("h4", {text: "投資の視点"})); body.appendChild(C.bullets(t.invest));
    body.appendChild(C.links(t.links));
    kids.push(body);
    root.appendChild(el("article", {class: "topic", id: t.id}, kids));
  });
  sectionBlock("sectors", "注目セクター", d.sectors);
  sectionBlock("disaster", "災害・気象", d.disaster);
  // market
  root.appendChild(C.sec("market", "マーケット", d.market.caption));
  root.appendChild(C.table(d.market.columns, d.market.rows, {nowrap: [1,2]}));
  if (d.market.items && d.market.items.length) root.appendChild(el("div", {class: "card pad"}, [C.bullets(d.market.items)]));
  root.appendChild(C.links(d.market.links));
  sectionBlock("future", "5〜10年後に効く技術", d.future);
  // fun
  root.appendChild(C.sec("fun", "一番おもろいニュース＋まとめ"));
  if (d.fun.image && d.fun.image.file) {
    var fi = el("img", {src: "img/" + d.fun.image.file, alt: d.fun.image.alt || "", loading: "lazy"});
    fi.onerror = function(){ fi.parentNode.style.display = "none"; };
    root.appendChild(el("figure", {class: "topic", style: "padding:0"}, [fi, el("figcaption", {text: d.fun.image.caption || "", style: "padding:4px 14px 8px"})]));
  }
  root.appendChild(el("div", {class: "card pad"}, [C.bullets(d.fun.items)]));
  root.appendChild(el("div", {class: "callout"}, [el("b", {class: "lead", text: d.fun.summaryLabel || "まとめ"}), d.fun.summary]));
  root.appendChild(C.links(d.fun.links));
  // trends
  root.appendChild(C.sec("trends", "話題・急上昇", d.trends.caption));
  root.appendChild(C.table(d.trends.columns, d.trends.rows, {nowrap: [0,2]}));
  root.appendChild(C.links(d.trends.links));
  if (location.hash) { var tg = document.getElementById(location.hash.slice(1)); if (tg) tg.scrollIntoView(); }
}).catch(function(e){ C.fail(root, e); });
})();
