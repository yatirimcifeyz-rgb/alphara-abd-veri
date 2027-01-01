import { bekle } from "../veri/fon_ortak.mjs";
const H = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36", Accept: "application/json, text/plain, */*", "Content-Type": "application/json", Origin: "https://www.tefas.gov.tr", Referer: "https://www.tefas.gov.tr/" };
const K = ["TTE", "AFT", "MAC", "AAL", "NNF", "AVR", "ZPX30", "YAS", "TI2", "IPB", "GMR", "TCD"];
for (const yol of ["fonProfilBilgiGetir", "fonBilgiGetir"]) for (let i = 0; i < 24; i++) { const r = await fetch("https://www.tefas.gov.tr/api/funds/" + yol, { method: "POST", headers: H, body: JSON.stringify({ fonKodu: K[i % 12], dil: "TR" }) }); const t = await r.text(); console.log(yol, i, r.status, r.headers.get("retry-after"), t.length, i == 1 ? t : ""); await bekle(300); }
// kap
// bilgi
