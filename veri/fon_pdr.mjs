// KAP "Portföy Dağılım Raporu" metnini (pdftotext -layout) satır satır okur: fon hangi kıymeti yüzde kaç tutuyor. Ağa çıkmaz.
// Farklı şirketlerin tablo biçimleri değişik olduğundan sütun yerine hesap kullanılır: satırın toplam değeri / fon portföy değeri, satırdaki yüzde sütunlarından
// birini tutuyorsa satır doğrudur. Dönüş: {d:YYYY-MM-DD, fpd, top, k:[[kod,sınıf,%]], v:[[vadeli kod, yön×büyüklük %]], n}
const SINIF = [
  [/TEM[İI]NAT/, "nakit"], [/OPS[İI]YON|OPTION|CALL|PUT|V[İI]OP|T[ÜU]REV|FUTURES|FORWARD|SWAP|VARANT/, "turev"], [/REPO/, "repo"], [/MEVDUAT|KATILMA HESA/, "mevduat"],
  [/PARA P[İI]YASASI|^TPP|^BPP/, "para"], [/K[İI]RA SERT/, "kira"], [/GAYR[İI]MENKUL SERT|^(AF\) ?)?SERT[İI]F[İI]KA/, "diger"], [/MADEN|ALTIN|G[ÜU]M[ÜU]Ş/, "maden"],
  [/Y\.? ?FONU YABANCI|YABANCI (BORSA )?Y(ATIRIM)?\.? ?FON/, "yfon"], [/FON|KATILMA (PAY|BELGE)/, "fon"], [/EUROBOND|DIŞ BORÇ|D[ÖO]V[İI]ZE|YABANCI TAHV/, "eurobond"],
  [/YABANCI.*H[İI]SSE|H[İI]SSE.*YABANCI|YP H[İI]SSE|YABANCI SERMAYE|YABANCI PAY/, "yhisse"], [/H[İI]SSE|^A[.)] ?PAY|^PAY$|PAY SENET|ÖDÜNÇ/, "hisse"],
  [/DEVLET|KAMU|HAZ[İI]NE/, "kamu"], [/ÖZEL SEKT|F[İI]NANSMAN BONO|BANKA BONO|^BONO|TAHV[İI]L|VARLIĞA DAY|VDMK|BORÇLANMA/, "ozel"], [/^(Z\) ?|G\. ?)?D[İI]ĞER|D[ÖO]V[İI]Z$|NAK[İI]T/, "diger"]];
const B = t => t.toLocaleUpperCase("tr-TR").replace(/\s+/g, " ").trim();
const sinifBul = t => { const u = B(t); for (const [r, s] of SINIF) if (r.test(u)) return s; return null; };
export function pdrAyir(metin) {
  const S = metin.replace(/\f/g, "\n").split("\n"), bas = S.findIndex(l => /^\s*(III|3)\s*[-–.)].*PORTF.{1,2}Y\s*DE.{1,2}ER/i.test(l) || /FON PORTFÖY DEĞERİ TABLOSU/.test(l)); if (bas < 0) return { hata: "tablo yok" };
  let son = S.findIndex((l, i) => i > bas && /^\s*(IV|4)\s*[-–.)]/.test(l)); if (son < 0) son = S.length;
  const govde = S.slice(bas, son + 12).join("\n"), tr = (govde.match(/\d\.\d{3},\d/g) || []).length >= (govde.match(/\d,\d{3}\.\d/g) || []).length, ayr = tr ? /^[-−(]?\d{1,3}(?:\.\d{3})*(?:,\d+)?\)?$|^[-−]?\d+(?:,\d+)?$/ : /^[-−(]?\d{1,3}(?:,\d{3})*(?:\.\d+)?\)?$|^[-−]?\d+(?:\.\d+)?$/;
  const sayi = t => { t = t.replace(/%/g, ""); if (!ayr.test(t)) return null; const e = /^[-−(]/.test(t) ? -1 : 1; t = t.replace(/[-−()]/g, ""); return e * +(tr ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "")); };
  const kuyruk = l => { const t = (/\d\s*%\s*$/.test(l) ? l.replace(/(\d)\s+%/g, "$1% ") : l.replace(/%\s*(?=\d)/g, " %")).trim().split(/\s+/), o = []; for (let i = t.length - 1; i >= 0; i--) { const v = sayi(t[i]); if (v == null) break; o.unshift(v); } return o; };
  // Rapor tarihi
  const bm = S.slice(0, bas).join("\n"), AY = ["OCAK", "ŞUBAT", "MART", "NİSAN", "MAYIS", "HAZİRAN", "TEMMUZ", "AĞUSTOS", "EYLÜL", "EKİM", "KASIM", "ARALIK"]; let d = null, m;
  const gunler = [...metin.slice(0, 1500).matchAll(/(\d{2})[./](\d{2})[./](20\d{2})/g)].map(x => x[3] + "-" + x[2] + "-" + x[1]); if (/Rapor Dönemi/i.test(bm) && gunler.length > 1) d = gunler[1];
  if (!d && (m = B(metin.slice(0, 3000)).match(new RegExp("(" + AY.join("|") + ")[ -]*(20\\d{2})")))) { const y = +m[2], a = AY.indexOf(m[1]); d = new Date(Date.UTC(y, a + 1, 0)).toISOString().slice(0, 10); }
  // Fon portföy değeri
  let fpd = null; const ADAY = []; for (const l of S.slice(bas + 1)) if (/FON\s+PORTF.{1,2}Y\s+DE.{1,2}ER/i.test(l)) { const k = kuyruk(l).filter(v => Math.abs(v) > 1000); if (k.length) { fpd = k[0]; ADAY.push(...k.slice(0, 1), ...k.slice(-1)); break; } }
  const dene = F => { let sn = null, oncekiDolu = 0, yon = 1, tutan = 0; const K = new Map(), V = new Map(); let n = 0;
    for (let i = bas + 1; i < son; i++) { const l = S[i], t = l.trim(); if (!t) continue; const N = kuyruk(l), u = B(t); const adsiz = /^\d{2}\.\d{2}\.20\d{2} /.test(t) && N.length > 1 && sn; if (!/[A-ZÇĞİÖŞÜ]{2}/.test(u) && !adsiz) continue;
      if (/TOPLAM/.test(u) && !/^TR/.test(u)) continue; if (/FON\s+PORTFÖY\s+DEĞER/.test(u)) continue;
      const girinti = l.search(/\S/);
      if (N.length < 2) { // başlık ya da sarılmış ad satırı
        const tek = !/ {3,}/.test(t) || /:$/.test(t) || /Isin Kodu/i.test(t); if (girinti < 8 && tek) { const ilkP = t.split(/ {3,}/)[0]; if (/^(UZUN|KISA)$/.test(u)) yon = u == "KISA" ? -1 : 1; else if (!/^(FON|FONU|PAYI|TABLOSU|SERBEST|KATILIM|DEĞİŞKEN)\b/.test(u) && (oncekiDolu < 1 || /^[A-ZÇĞ]{1,2}\)|^[A-ZÇ]\.|^(H[İI]SSE|BORÇLANMA|DEVLET|EUROBOND|T\.REPO|D[İI]ĞER|Y\.FONU|BORSA Y|MEVDUAT|TPP|FUTURES|OPTION|CALL|PUT|D\.MADEN|ÖZEL SEKT|V[İI]OP|D[ÖO]V[İI]Z$|ÖDÜNÇ|K[İI]RA|TERS REPO|REPO|YATIRIM FONU|YP |TAHVIL|BONO|FINANSMAN|KIYMETL)/.test(u))) { const s = sinifBul(ilkP); if (s) { sn = s; yon = 1; } } }
        oncekiDolu = Math.max(0, oncekiDolu - 0.34); continue; }
      oncekiDolu = 1;
      // değer / FPD yüzdelerden birini tutuyor mu
      let w = null, kesin = 0; for (let j = N.length - 2; j >= 0 && w == null; j--) { if (Math.abs(N[j]) < 1 && N[j] != 0) continue; const o = N[j] / F * 100; for (let q = N.length - 1; q > j; q--) if (Math.abs(N[q]) <= 320 && Math.abs(N[q] - o) <= 0.0101 + Math.abs(o) * 0.0004 && (Math.abs(o) > 0.02 || j >= N.length - 4)) { w = o; kesin = Math.abs(o) > 0.02; break; } }
      const ilkler = t.split(/ {2,}/), isin = (l.match(/\b([A-Z]{2}[A-Z0-9]{9}\d)\b/) || [])[1]; let kod = girinti < 9 ? ilkler[0].trim() : "";
      if (!kod || sayi(kod.split(" ")[0]) != null && !isin || /^(TL|TRY|USD|EUR)$/.test(kod)) { kod = isin || ""; if (!kod) { const a = ilkler.find(x => /[A-ZÇĞİÖŞÜ]{3}/i.test(x) && !/^(TL|TRY|USD|EUR)$/.test(x)); kod = a || ""; } }
      if (adsiz) kod = "";
      const k1 = kod.split(/\s+/)[0], vadeli = /^F_|^O_/.test(k1);
      if (vadeli || sn == "turev" && w == null) { const no = new Set(t.split(/\s+/).filter(x => /^\d{7,}$/.test(x)).map(Number)), b = Math.max(0, ...N.filter(x => !no.has(x)).map(Math.abs)); // 80105125 gibi düz rakam dizisi sözleşme numarasıdır, tutar değil
        if (vadeli && b / F < 20) { const e = N.some(v => v < 0 && Math.abs(v) >= 1) ? -1 : yon; V.set(k1, (V.get(k1) || 0) + e * b / F * 100); } if (w == null || Math.abs(w) > 20) { continue; } }
      if (w == null) { // hesap tutmadı: son yüzde sütunu (şablona göre)
        if (!/[.,]\d{2,}\s*%?$/.test(t) || /^(ARA )?GRUP/.test(u) || t.split(/\s+/).filter(x => sayi(x) != null).length < 3) continue;
        const P = N.slice(-3).filter(v => Math.abs(v) <= 105); if (!P.length) continue; w = P.length > 2 ? P[1] : P.at(-1); if (Math.abs(w) < 0.005) continue; }
      n++; if (kesin) tutan++;
      let c = sn; const hs = /^(TR[AE]|BIST)/.test(isin || "");
      if (sn != "repo" && sn != "mevduat" && sn != "para" && sn != "nakit") { if (/^TRT|^TRB/.test(isin || k1)) c = "kamu"; else if (/^TRD/.test(isin || k1)) c = "kira"; else if (/^TR[SFP]/.test(isin || k1) && sn != "fon" && sn != "hisse") c = "ozel"; else if (hs && (sn == "hisse" || sn == null)) c = "hisse"; else if (/^XS/.test(isin || k1) && sn != "kira") c = "eurobond"; else if (sn == "hisse" && (isin && !/^TR/.test(isin) || / (US|GY|GR|LN|NA|FP|HK|JP|SW|IM|SM|KS|CN|AU)\b/.test(kod))) c = "yhisse"; }
      if (/\.E$/.test(k1)) c = "hisse"; if (!c) c = sinifBul(t) || "diger"; if (c == "hisse" && vadeli) c = "turev";
      let ad = kod.replace(/\.E$/, "").replace(/ ?EQUITY$/i, "").trim(); if (c == "hisse") ad = k1.replace(/\.E$/, "").replace(/\..*$/, ""); else if (c == "repo" || c == "para" || c == "mevduat" || c == "nakit") ad = ""; else if (c == "fon") ad = k1; ad = ad.slice(0, 24);
      const a = c + "|" + ad; K.set(a, (K.get(a) || 0) + w); }
    return { K, V, n, tutan }; };
  for (const l of S) if (/(FON TOPLAM|TOPLAM) DE.{1,2}ER/i.test(l)) { const k = kuyruk(l.replace(/%?\s*[\d.,]+\s*%/g, "")).filter(v => v > 1000); if (k.length) ADAY.push(k.at(-1)); }
  let R = { K: new Map(), V: new Map(), n: 0, tutan: 0 }, uz = 1e9; for (const f of new Set(ADAY)) { const r = dene(f), t = Math.abs([...r.K].reduce((a, x) => a + x[1], 0) - 100); if (t < uz - 0.5 || !R.n) { R = r; uz = t; fpd = f; } if (uz < 1) break; }
  // Vadeli ve swap büyüklükleri toplamı bozuyorsa içerikten çıkarılıp vadeli listesine yazılır
  { const t = [...R.K].reduce((a, x) => a + x[1], 0), D = [...R.K].filter(x => x[0].startsWith("turev|")), q = D.reduce((a, x) => a + x[1], 0); if (Math.abs(t - 100) > 3 && Math.abs(t - q - 100) < 3) for (const [a, w] of D) { R.K.delete(a); const ad = a.slice(6).split(" (")[0].replace(/^(Uzun|Kısa)$/, "Forward ve swap"); if (/^F_|^O_/.test(ad) ? !R.V.has(ad) : ad) R.V.set(ad, w); } }
  const k = [...R.K].map(([a, w]) => { const i = a.indexOf("|"); return [a.slice(i + 1), a.slice(0, i), Math.round(w * 100) / 100]; }).filter(x => Math.abs(x[2]) >= 0.01).sort((a, b) => b[2] - a[2]), top = Math.round(k.reduce((a, x) => a + x[2], 0) * 100) / 100;
  return { d, fpd, top, k, v: [...R.V].map(([a, w]) => [a, Math.round(w * 100) / 100]).filter(x => Math.abs(x[1]) >= 0.05).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), n: R.n, tutan: R.tutan };
}
