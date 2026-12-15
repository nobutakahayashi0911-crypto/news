
import fs from "node:fs";
const t = fs.readFileSync("/workspace/news-site/src/apple.canvas.txt","utf8");
const a = t.indexOf("// 版の日付"); const b = t.indexOf("// ====", t.indexOf("const topPicks"));
let code = t.slice(a,b).replace(/^type .*$/gm,"").replace(/^(const \w+)\s*:\s*[A-Za-z\[\]]+\s*=/gm,"$1 =");
code += "\nreturn {edition, point, repair, issues, status, official, buzz, world, topPicks};";
const d = new Function(code)();
const out = { schemaVersion:1,
  edition: { date:"2026-12-14", time:"08:00", label:d.edition, updatedAt:"2026-12-14T08:00:00+09:00" },
  point:d.point, repair:d.repair, issues:d.issues, status:d.status, official:d.official, buzz:d.buzz, world:d.world, topPicks:d.topPicks };
fs.writeFileSync("/workspace/news-site/data/apple.json", JSON.stringify(out,null,1));
console.log(Object.entries(out).map(([k,v])=>k+":"+(Array.isArray(v)?v.length:typeof v)).join(" "));
// images
const tp = JSON.parse(fs.readFileSync("/workspace/news-site/data/top10.json","utf8"));
const missing=[];
function fix(im, label){ if(!im) return null; const p="/workspace/world-trends/img/"+im.file; if(fs.existsSync(p)){ fs.copyFileSync(p,"/workspace/news-site/img/"+im.file); return im;} missing.push(label+":"+im.file); return null; }
tp.topics.forEach(x=>{ x.image = fix(x.image, x.rank+" "+x.title); });
tp.fun.image = fix(tp.fun.image, "fun");
fs.writeFileSync("/workspace/news-site/data/top10.json", JSON.stringify(tp,null,1));
console.log("missing", missing);
