import {
  kinds,
  monthNames,
  type FinancialReport,
  type Limits,
} from "./finance";
// Only fixed labels and aggregate numbers are included. No free-form record fields.
export function reportHtml(
  r: FinancialReport,
  en: boolean,
  demo: boolean,
  limits: Limits,
) {
  const { sum, month, year, buckets } = r;
  const months = monthNames(en);
  const title = month === null ? String(year) : months[month] + " " + year;
  const amount = (n: number) =>
    "₺" +
    (n / 100).toLocaleString(en ? "en-US" : "tr-TR", {
      maximumFractionDigits: 2,
    });
  const saved = en ? "Potential savings" : "Potansiyel tasarruf",
    spent = en ? "Spending" : "Harcama";
  const max = Math.max(1, ...buckets.map((b) => Math.max(b.saved, b.spent)));
  const names = en
    ? ["Headphones", "Shoes", "Bags", "Other"]
    : ["Kulaklık", "Ayakkabı", "Çanta", "Diğer"];
  return `<!doctype html><html lang="${en ? "en" : "tr"}"><head><meta charset="utf-8"><title>THAW · ${title}</title>
 <style>@page{size:A4;margin:0}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}body{font:10pt Arial,sans-serif;color:#224768;margin:0;padding:5.8%;background:#fff}
 header,footer,.flex{display:flex;align-items:center;justify-content:space-between;gap:8px}
 header{padding-bottom:13pt;border-bottom:1pt solid #c6dbe7}header strong{letter-spacing:5pt;font-size:15pt} small,footer{font-size:9pt;color:#526f88}
 h1{font-size:23pt;margin:22pt 0 15pt;letter-spacing:-.7pt}h2{font-size:13pt;margin:18pt 0 10pt}
 section{background:#ecf0f3;color:#345273;border:1px solid #c5d9ed;padding:16pt;border-radius:13pt}section b{display:block;font-size:18pt;margin:7pt 0}section span{color:#506d8b;font-size:9pt}
 .chart{display:flex;height:88pt;align-items:end;gap:3px;margin:10pt 0 16pt}.bar{flex:1;text-align:center;font-size:8pt}.pair{display:flex;justify-content:center;align-items:end;gap:1px;height:73pt;border-bottom:1px solid #aec8db;margin-bottom:4pt}i{display:block;width:38%;max-width:13pt;border-radius:3px 3px 0 0;background:#a4cffb}i+i{background:#789ac0}
 table{border-collapse:collapse;width:100%;font-size:9pt}td,th{text-align:right;padding:9pt 4pt;border-bottom:1px solid #dce8f2}th{background:#eaf4fc}td:first-child,th:first-child{text-align:left}
 aside{margin:16pt 0;background:#eaf5fb;padding:12pt;border-radius:10pt;line-height:1.5}footer{border-top:1px solid #c7dbe5;padding-top:11pt}</style></head><body>
 <header><strong>THAW</strong><small>${demo ? (en ? "SAMPLE DATA" : "ÖRNEK VERİLER") : en ? "PERSONAL REPORT" : "KİŞİSEL RAPOR"}</small></header>
 <h1>${title} · ${en ? "Decision report" : "Karar raporu"}</h1>
 <section class="flex"><div>${saved}<b>${amount(sum.saved)}</b><span>${sum.skips} ${en ? "skipped" : "vazgeçilen ürün"}</span></div><div>${spent}<b>${amount(sum.spent)}</b><span>${sum.purchases} ${en ? "purchases" : "satın alma"}</span></div></section>
 <h2>${en ? "Decisions over time" : "Dönem içindeki kararlar"}</h2>
 <small><b style="color:#5585ba">● ${saved}</b>　 <b style="color:#45668a">● ${spent}</b> · ${month === null ? (en ? "Monthly" : "Aylık") : en ? "Daily" : "Günlük"}</small>
 <div class="chart">${buckets.map((b, i) => `<div class="bar"><div class="pair">${[b.saved, b.spent].map((n) => `<i style="height:${n ? Math.max(3, (n / max) * 100) : 0}%"></i>`).join("")}</div>${month === null ? months[i] : i + 1}</div>`).join("")}</div>
 <h2>${en ? "Breakdown by category" : "Kategori dağılımı"}</h2>
 <table><tr><th>${en ? "Category" : "Kategori"}</th><th>${saved}</th><th>${spent}</th>${month === null ? "" : "<th>" + (en ? "Monthly limit" : "Aylık limit") + "</th>"}</tr>
 ${kinds.map((k, i) => `<tr><td>${names[i]}</td><td>${amount(r.categories[k].saved)}</td><td>${amount(r.categories[k].spent)}</td>${month === null ? "" : "<td>" + (limits[k] ? amount(limits[k]!) : "—") + "</td>"}</tr>`).join("")}</table>
 <aside><b>${en ? "Time protected" : "Korunan çalışma süresi"} · ${Math.floor(sum.minutes / 60)} ${en ? "hr" : "sa"} ${sum.minutes % 60} ${en ? "min" : "dk"}</b><br>${en ? "Based on recorded prices and hourly rates. Skipped purchases indicate potential savings. No bank transfers are assumed." : "Kaydedilen fiyat ve saatlik ücretlere göre hesaplandı. Vazgeçilen alışverişler potansiyel tasarruftur. Gerçekte ayrılan birikim ayrıca takip edilir."}</aside>
 <footer><span>THAW　/　${title}</span><span>1　/　1</span></footer></body></html>`;
}
