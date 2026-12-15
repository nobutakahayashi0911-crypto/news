(function(){
var el = C.el, root = document.getElementById("root");
function confCls(c){ return /🟢/.test(c) ? "c-g" : /🟡/.test(c) ? "c-y" : /🔴/.test(c) ? "c-r" : ""; }
Promise.all([C.getJSON("data/apple.json"), C.getJSON("data/top10.json")]).then(function(res){
  var a = res[0], t = res[1];
  root.innerHTML = "";
  C.add(root, [el("h1", {text: "きょうのニュース"}), C.editionShort(a.edition, "Apple・修理"), C.editionShort(t.edition, "TOP10")]);
  // 1 key point
  C.add(root, C.sec("point", "今日のポイント"));
  (a.point || []).forEach(function(p){ root.appendChild(C.lead(p.heading || "Apple・修理", p.text)); });
  root.appendChild(C.lead("世界・マーケット", t.headline || t.conclusions.map(function(x){ return x.label; }).join("／")));
  // 2 three picks
  C.add(root, C.sec("picks", "いちばん大事な3本"));
  var ol = el("ol", {class: "picks card"});
  (a.topPicks || []).forEach(function(p){ ol.appendChild(el("li", null, [el("a", {href: "apple.html#" + p.target, text: p.label})])); });
  root.appendChild(ol);
  // 3 top10
  C.add(root, C.sec("top10", "世界トレンドTOP10"));
  var wrap = el("div"); root.appendChild(wrap);
  t.topics.slice(0, 5).forEach(function(x){
    var lede = x.lead; if (!lede) { var w = (x.what || []).filter(function(y){ return y.label !== "前回の続報"; })[0] || (x.what || [])[0]; lede = w ? w.text : ""; }
    var thumb = x.image && x.image.file ? el("img", {class: "th", src: "img/" + x.image.file, alt: "", loading: "lazy"}) : null;
    if (thumb) thumb.onerror = function(){ thumb.style.display = "none"; };
    var chips = el("div", {class: "chips"}, [
      el("span", {class: "chip" + (x.importanceStars >= 5 ? " hot" : ""), text: (x.importanceStars >= 5 ? "重要 " : "重要度 ") + "★" + x.importanceStars}),
      el("span", {class: "chip " + confCls(x.confidence), text: "確度 " + x.confidence})]);
    var sm = el("a", {class: "topic", href: "top10.html#" + x.id, style: "display:block;color:inherit"}, [
      el("div", {style: "display:flex;gap:12px;align-items:flex-start;padding:12px"}, [el("div", {class: "rank", text: String(x.rank)}), el("div", {class: "tm"}, [el("div", {class: "tt", text: x.flag + " " + (x.short || x.title)}), el("div", {class: "lede", text: lede}), chips]), thumb])]);
    wrap.appendChild(sm);
  });
  root.appendChild(el("a", {class: "more", href: "top10.html", text: "TOP10 10件すべて ›"}));
  // 4 apple
  C.add(root, C.sec("apple", "Apple・修理"));
  var picked = (a.topPicks || []).map(function(p){ return p.target; });
  var card = el("div", {class: "card"});
  [["repair","修理・サポート"],["issues","窓口に来そうな不具合"],["status","サービスの状況"],["official","公式アップデート"],["buzz","ネットで話題"]].forEach(function(g){
    if ((a[g[0]] || []).length) card.appendChild(el("div", {class: "grp", text: g[1]}));
    (a[g[0]] || []).forEach(function(it, i){
      var id = g[0] + "-" + i;
      card.appendChild(el("a", {class: "item", href: "apple.html#" + id, style: "display:block;color:inherit"}, [el("div", {class: "row"}, [
        el("div", {class: "hd"}, [C.tag(it.tag), picked.indexOf(id) >= 0 ? el("span", {class: "bd pick", text: "注目"}) : null, it.short || it.headline]),
        ])]));
    });
  });
  root.appendChild(card);
  root.appendChild(el("a", {class: "more", href: "apple.html", text: "毎朝のまとめをすべて読む ›"}));
  if (a.world && a.world.length) { C.add(root, C.sec("world", "世界のニュース")); root.appendChild(C.itemList(a.world, "world")); }
  C.chipnav([["point","ポイント"],["picks","大事な3本"],["top10","TOP10"],["apple","Apple・修理"]]);
  C.layout();
}).catch(function(e){ C.fail(root, e); });
})();
