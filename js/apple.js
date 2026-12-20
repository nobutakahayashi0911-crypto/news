(function(){
var el = C.el, root = document.getElementById("root");
C.archivePage({kind: "apple", param: "date", tools: function(tools, state){ C.issueSearch(tools, state); }, render: function(d, ctx){
  C.readInit("apple|" + d.edition.date + "|" + d.edition.time);
  C.add(root, [el("h1", {text: "毎朝のまとめ（Apple・修理）"}), C.editionShort(d.edition, ctx.isArchive ? "過去の版" : "")]);
  var picked = (d.topPicks || []).map(function(p){ return p.target; });
  // key point first
  (d.point || []).forEach(function(p){ root.appendChild(C.lead(p.heading || "今日のポイント", p.text)); });
  if (d.topPicks && d.topPicks.length) {
    C.add(root, C.sec("picks", "いちばん大事な3本"));
    var ol = el("ol", {class: "picks"});
    d.topPicks.forEach(function(p){ ol.appendChild(el("li", null, [el("a", {href: "#" + p.target}, [el("span", {class: "pt"}, C.pickLabel(p.label))])])); });
    root.appendChild(ol);
    [].forEach.call(ol.querySelectorAll("a"), function(a){ a.addEventListener("click", function(e){ var t = document.getElementById(a.getAttribute("href").slice(1)); if (!t) return; e.preventDefault(); if (t.tagName === "DETAILS") t.setAttribute("open", ""); t.scrollIntoView({block: "start"}); }); });
  }
  root.appendChild(C.toolbar(function(){ return [].slice.call(root.querySelectorAll("details.item")); }));
  function section(id, title, items, cap){
    C.add(root, C.sec(id, title, cap));
    if (items && items.length) root.appendChild(C.itemList(items, id, picked));
    else root.appendChild(el("div", {class: "card pad", text: id === "world" ? "世界のニュースは、まだ準備できていません。" : "今日はありません。"}));
  }
  section("repair", "修理・サポート", d.repair);
  section("issues", "窓口に来そうな不具合", d.issues, "人数は海外の不具合まとめサイトへの報告数です");
  section("status", "サービスの状況", d.status);
  section("official", "公式アップデート", d.official);
  section("buzz", "ネットで話題", d.buzz);
  section("world", "世界のニュース", d.world);
  C.chipnav([["repair","修理"],["issues","窓口の不具合"],["status","サービス"],["official","公式"],["buzz","話題"],["world","世界"]]);
  C.layout(); C.openHash();
}
});
})();
