// Fonun türü (kategori): fon_olcu.mjs ve fon_akis.mjs ortak kullanır.
export const KAT = ["Hisse senedi", "Endeks (hisse)", "Yabancı hisse", "Değişken", "Serbest", "Serbest döviz", "Para piyasası", "Borçlanma araçları", "Eurobond ve dış borçlanma", "Altın ve kıymetli maden", "Katılım", "Fon sepeti", "Karma ve çoklu varlık", "Diğer"];
const U = s => String(s || "").toLocaleUpperCase("tr-TR");
// Kategori: önce fonun resmî unvanı ve şemsiye türü, sonra TEFAS kategorisi
export function katNo(ad, b = {}, dg = {}, tip = "YAT") { const a = U(ad), s = U(b.sem), k = U(b.kat), h = (dg.hs || 0), yh = (dg.yhs || 0) + (dg.ybyf || 0) + (dg.ymk || 0), v = a + " " + s + " " + k, yab = /YABANCI|AMERİKA|ABD |NASDAQ|S&P|AVRUPA|KÜRESEL|GLOBAL|DÜNYA/.test(a);
  if ((/PARA PİYASASI|LİKİT/.test(a + " " + s) || tip == "BYF" && /TLREF/.test(a)) && !/SERBEST/.test(a + " " + s)) return 6;
  if (/ALTIN(?!CI)|GÜMÜŞ|KIYMETLİ MADEN|EMTİA/.test(a) || /KIYMETLİ MADEN|ALTIN(?!CI)/.test(s + k) && !/SERBEST/.test(s)) return 9;
  if (/SERBEST/.test(s) || /SERBEST/.test(a)) return /DÖVİZ|\(USD\)|\(EURO?\)|DOLAR|AVRO/.test(a) ? 5 : 4;
  if (/FON SEPET/.test(a + " " + s)) return 11;
  if (/EUROBOND|DIŞ BORÇLANMA|DÖVİZ CİNSİNDEN BORÇ/.test(v)) return 8;
  if (/HİSSE/.test(a + " " + s) || tip == "BYF" && h + yh > 60) return yab || yh > h && yh > 40 ? 2 : /ENDEKS|BİST ?\d|BIST ?\d/.test(a) ? 1 : 0;
  if (/KATILIM|KİRA SERTİFİKA|FAİZSİZ/.test(a + " " + s)) return 10;
  if (/BORÇLANMA|TAHVİL|BONO|KAMU|KATKI|STANDART/.test(a + " " + s)) return 7;
  if (/DEĞİŞKEN|DENGELİ|ATAK|AGRESİF|DİNAMİK|BÜYÜME/.test(a + " " + s)) return 3;
  if (/KARMA|ÇOKLU VARLIK/.test(v)) return 12; if (yab && yh > 30) return 2; if (h > 50) return 0; return 13; }
