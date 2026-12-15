(function(){
var el = C.el, root = document.getElementById("root");
C.getJSON("data/apple.json").then(function(d){
  root.innerHTML = "";
  root.appendChild(el("h1", {text: "毎朝のまとめ（Apple・修理）"}));
  root.appendChild(C.edition(d.edition.label));
  // jump nav
  var nav = el("div", {class: "tabs", style: "margin:0 0 4px;padding:0"});
  [["point","今日のポイント"],["repair","修理・サポート"],["issues","窓口に来そうな不具合"],["status","サービスの状況"],["official","公式アップデート"],["buzz","ネットで話題"],["world","世界のニュース"]].forEach(function(x){
    nav.appendChild(el("a", {href: "#" + x[0], text: x[1], style: "padding:8px 10px;font-size:14px"}));
  });
  root.appendChild(nav);
  if (d.topPicks && d.topPicks.length) {
    root.appendChild(C.sec("picks", "いちばん大事な3本"));
    var ol = el("ol", {class: "picks card pad"});
    d.topPicks.forEach(function(p){ ol.appendChild(el("li", null, [el("a", {href: "#" + p.target, text: p.label})])); });
    root.appendChild(ol);
  }
  root.appendChild(C.sec("point", "今日のポイント"));
  (d.point || []).forEach(function(p){
    root.appendChild(el("div", {class: "callout"}, [p.heading ? el("b", {class: "lead", text: p.heading}) : null, p.text]));
  });
  function section(id, title, items, cap){
    root.appendChild(C.sec(id, title, cap));
    if (items && items.length) root.appendChild(C.newsList(items, id));
    else root.appendChild(el("div", {class: "card pad", text: id === "world" ? "世界のニュースは、まだ準備できていません。" : "今日はありません。"}));
  }
  section("repair", "修理・サポート", d.repair);
  section("issues", "窓口に来そうな不具合", d.issues, "人数は海外の不具合まとめサイトへの報告数です");
  section("status", "サービスの状況", d.status);
  section("official", "公式アップデート", d.official);
  section("buzz", "ネットで話題", d.buzz);
  section("world", "世界のニュース", d.world);
  if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
}).catch(function(e){ C.fail(root, e); });
})();
