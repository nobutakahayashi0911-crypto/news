
import fs from "node:fs";
const t = fs.readFileSync("/workspace/news-site/src/top10.canvas.txt","utf8");
function lit(str, from){ // balanced literal starting at first [ or { at/after from
  let i=from; while(str[i]!=='[' && str[i]!=='{') i++;
  let d=0, q=null, start=i;
  for(;i<str.length;i++){ const c=str[i];
    if(q){ if(c==='\\') i++; else if(c===q) q=null; continue; }
    if(c==='"'||c==="'"||c==='\x60'){ q=c; continue; }
    if(c==='['||c==='{') d++; else if(c===']'||c==='}'){ d--; if(d===0){ return str.slice(start,i+1);} }
  }
}
const ev = s => new Function("return "+s)();
const ti = t.indexOf("const topics: Topic[] = ")+"const topics: Topic[] = ".length;
const topics = ev(lit(t, ti));
const sec = id => { const a=t.indexOf('<Section id="'+id+'"'); const b=t.indexOf('</Section>', a); return t.slice(a,b); };
const items = a => a.map(([label,text])=>({label,text}));
const getLi = s => items(ev(lit(s, s.indexOf("li(")+3)));
const getLinks = s => { const out=[]; let p=0; while((p=s.indexOf("<LinkCards links={",p))>=0){ const l=ev(lit(s,p+18)); out.push(...l.map(x=>({title:x.title.replace(/^🔗 /,""),site:x.site,href:x.href}))); p+=10; } return out; };
const getTable = s => { const p=s.indexOf("<Table"); const c=ev(lit(s, s.indexOf("columns=",p)+9)); const r=ev(lit(s, s.indexOf("rows={",p)+6)); return {columns:c, rows:r}; };
const stars = n=>n;
const flagRe = /^(\S+)\s+(\S+)\s+(.*)$/;
const out = { schemaVersion:1 };
out.edition = { date:"2026-12-14", time:"21:00", slot:"night", label:"2026年12月14日（月）夜21時の版（日本時間）", summary:"きょう朝7時ごろから夜までの大きな動き。", updatedAt:"2026-12-14T21:00:00+09:00" };
out.headline = "食料品の消費税1%法案が成立し、日経平均は大幅高で引けました。";
out.legend = ["🟢 高い＝公式発表や複数の大手報道","🟡 中くらい＝大手1社のみや続報待ち","🔴 低い＝SNSや未確認情報"];
const top = sec("top");
out.conclusions = getLi(top);
out.topics = topics.map((x,i)=>{ const m = x.heading.match(flagRe);
  return { id:x.id, rank:i+1, flag:m[2], title:m[3], investStars:x.inv, importanceStars:x.imp, confidence:x.conf,
    image: x.img ? {file: x.img.src.replace("asset:",""), alt:x.img.alt, caption:x.img.caption, ratio:x.img.ratio} : null,
    what: items(x.what), table:{columns:x.cols, rows:x.rows}, why: items(x.why), invest: items(x.invest), links:x.links }; });
const s1 = sec("sectors"); out.sectors = { items:getLi(s1), links:getLinks(s1) };
const s2 = sec("disaster"); out.disaster = { items:getLi(s2), links:getLinks(s2) };
const s3 = sec("market"); const cap = s3.match(/caption="([^"]+)"/)[1];
out.market = { caption:cap, ...getTable(s3), items:getLi(s3), links:getLinks(s3) };
const s4 = sec("future"); out.future = { items:getLi(s4), links:getLinks(s4) };
const s5 = sec("fun"); const im = s5.match(/<Image src="asset:([^"]+)" alt="([^"]+)" ratio="([^"]+)" caption="([^"]+)"/);
const callout = s5.match(/<Callout lead="([^"]+)">\s*([\s\S]*?)\s*<\/Callout>/);
out.fun = { image: im?{file:im[1],alt:im[2],ratio:im[3],caption:im[4]}:null, items:getLi(s5), summaryLabel:callout[1], summary:callout[2].replace(/\s+/g," "), links:getLinks(s5) };
const s6 = t.slice(t.indexOf('<Section id="trends"')); const cap6 = s6.match(/caption="([^"]+)"/)[1];
out.trends = { caption:cap6, ...getTable(s6), links:getLinks(s6) };
// correction: GPT-6.3 Astra announced 2026-12-11 (US) / 12-12 JST, not 14th
const fix = JSON.stringify(out)
 .replace("OpenAIが新しい主力モデル「GPT-6.3 Astra」を発表（14日）","OpenAIが新しい主力モデル「GPT-6.3 Astra」を発表（12月11日〈米国時間〉、日本時間12日）")
 .replace('"label":"夜のAIニュース","text":"OpenAIが新モデル「GPT-6.3 Astra」を発表。日本時間あす朝はオラクル決算 🟢"','"label":"AIニュース","text":"OpenAIの新モデル「GPT-6.3 Astra」は12月11日（日本時間12日）の発表。日本時間あす朝はオラクル決算 🟢"')
 .replace("OpenAIが「GPT-6.3 Astra」を発表（TOP10③） 🟢","OpenAIが「GPT-6.3 Astra」を発表済み（12月11日〈日本時間12日〉、TOP10③） 🟢")
 .replace("夜はOpenAIの新モデル発表。日本時間あす朝","日本時間あす朝");
fs.writeFileSync("/workspace/news-site/data/top10.json", JSON.stringify(JSON.parse(fix),null,1));
const o = JSON.parse(fix);
console.log(o.topics.length, o.conclusions.length, o.sectors.items.length, o.market.rows.length, o.trends.rows.length, o.fun.items.length);
console.log(fix.includes("（14日）"), fix.includes("Astra"));
console.log(o.conclusions[2], o.fun.summary);
console.log(o.topics.map(x=>x.rank+x.flag+x.title+" "+(x.image?.file||"-")).join("\n"));
