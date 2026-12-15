(function(){
var el = C.el, root = document.getElementById("root");
Promise.all([C.getJSON("data/apple.json"), C.getJSON("data/top10.json")]).then(function(res){
  var a = res[0], t = res[1];
  root.innerHTML = "";
  root.appendChild(el("h1", {text: "きょうのニュース"}));
  root.appendChild(C.edition("Apple・修理：" + a.edition.label));
  root.appendChild(C.edition("世界トレンドTOP10：" + t.edition.label));
  // picks
  root.appendChild(C.sec("picks", "いちばん大事な3本"));
  var ol = el("ol", {class: "picks card pad"});
  (a.topPicks || []).forEach(function(p){ ol.appendChild(el("li", null, [el("a", {href: "apple.html#" + p.target, text: p.label})])); });
  root.appendChild(ol);
  // point
  root.appendChild(C.sec("point", "今日のポイント（Apple・修理）"));
  (a.point || []).forEach(function(p){ root.appendChild(el("div", {class: "callout"}, [p.heading ? el("b", {class: "lead", text: p.heading}) : null, p.text])); });
  // apple headlines
  root.appendChild(C.sec("apple", "Apple・修理"));
  var card = el("div", {class: "card"});
  [["official","公式アップデート"],["repair","修理・サポート"],["issues","窓口に来そうな不具合"],["status","サービスの状況"],["buzz","ネットで話題"]].forEach(function(g){
    (a[g[0]] || []).forEach(function(it, i){
      card.appendChild(el("div", {class: "news"}, [el("div", {class: "hd"}, [C.tag(it.tag), el("a", {href: "apple.html#" + g[0] + "-" + i, text: it.headline})]), el("div", {class: "src", text: g[1]})]));
    });
  });
  root.appendChild(card);
  root.appendChild(el("a", {class: "more", href: "apple.html", text: "毎朝のまとめをすべて読む ›"}));
  // world news from apple digest
  if (a.world && a.world.length) { root.appendChild(C.sec("world", "世界のニュース")); root.appendChild(C.newsList(a.world, "world")); }
  // top10
  root.appendChild(C.sec("top10", "世界トレンドTOP10"));
  root.appendChild(el("div", {class: "card pad"}, [C.bullets(t.conclusions)]));
  var rows = t.topics.map(function(x){ return [String(x.rank), x.flag + " " + x.title, x.id]; });
  root.appendChild(C.table(["順位","見出し"], rows.map(function(r){ return r.slice(0,2); }), {nowrap: [0], cell: function(v, ci, ri){ return ci === 1 ? el("a", {href: "top10.html#" + rows[ri][2], text: v}) : null; }}));
  root.appendChild(el("a", {class: "more", href: "top10.html", text: "世界トレンドTOP10をすべて読む ›"}));
}).catch(function(e){ C.fail(root, e); });
})();
