# Alphara ABD verisi

Alphara uygulamasının ABD borsası bölümü için herkese açık veri deposu. GitHub Actions her iş günü New York kapanışından sonra çalışır.

- `data/meta.json`: S&P 500 listesi (sektör, CIK, eklenme tarihi), son 10 yılın endeks değişiklikleri, `ndx`: Nasdaq 100 üyeleri ve değişiklikleri, hata raporu
- `data/ozet.json`: hisse başına son fiyat ve getiriler
- `data/son.json`: bu ayın günlük fiyatları
- `data/genislik.json`: piyasa genişliği (50/200 günlük ortalamanın üstündeki hisse oranı, 52 haftalık zirve/dip sayısı), son ~3 yıl
- `data/haber.json`: SEC EDGAR'dan son 60 günün 8-K, 10-Q ve 10-K bildirimleri ile kâr açıklaması günleri (takvim tahmini için)
- `data/t/SEMBOL.json`: SEC bilançoları. `onarim.pay` / `onarim.satis`: düzeltilen hisse sayıları ve satış tutarları [dönem, eski, yeni, neden]; `belge`: SEC derlemesinde olmayıp raporun kendi XBRL belgesinden okunan dönemler
- `data/sektor.json`: 11 sektör ve alt sektörlerin analizi (`veri/sektor.mjs`; ortak hesap `veri/sektor_cekirdek.mjs`, aynısı `bist-tarama/veri/` altında da durur). `veri/abd_tufe.json`: enflasyon serisinin yedeği
- `data/firsat.json`: Fırsatlar ekranı (güçlü hisseler, kırılıma yakın kurulumlar, bilanço sonrası, satış baskısı, dip onayı); `veri/skill/` altındaki trading skill'leri üretir. `data/firsat_test.json`: aynı sinyallerin 2018'den beri sınaması
- `data/borsa_pay.json`: Nasdaq'a göre bugünkü hisse sayısı (hisse sayısını doğrulamak için)
- `meta.json` içindeki `denetim`: her gece çalışan `veri/denetim.mjs` sonucu. Onarım haftada birdir (cumartesi): hisse sayısı ve satış hataları, eksik bilançolar raporun belgesinden, eksik günler Nasdaq'tan tamamlanır (`duzeltme`), düzeltilemeyenler `sorun` ve `bilgi` olarak yazılır
- `data/capraz.json`: ikinci kaynakla haftalık karşılaştırma (`veri/capraz.mjs`): fiyat ve bilanço tutarları Nasdaq ile
- `veri/gecmis.mjs`: SEC numarası ya da borsa kodu değişen şirketlerin tabloları (XOM, DIS, BLK…). Yeni bir holding dönüşümünde buraya satır eklenir
- `data/tarama.txt`: hisse taramasının bugünkü ölçüleri (`veri/tarama.mjs`). İlk satır başlık, sonraki her satır `ölçü<TAB>[değerler]`; `ölçü@t` hissenin kendi 5 yıllık ortancasından farkı (%)
- `data/gm/`: geçmişte sınama için aylık teknik ölçüler (`dizin.json` + ölçü başına bir dosya, her satır bir ay). Ay bitince satır eklenir
- `veri/olcu_cekirdek.mjs`: uygulamadaki hesap fonksiyonlarının aynısı; elle değiştirilmez, `bist-tarama` deposunda `node veri/cekirdek.mjs` ile üretilir
- `veri/test.mjs`: hesap testleri (ağa çıkmaz)
- `data/f/SEMBOL.json`: 10 yıllık günlük fiyat (bu aydan önceki kısım), temettü ve bölünmeler
- `data/fon/`: Türkiye yatırım, emeklilik ve borsa yatırım fonları (`veri/fon_*.mjs`, iş akışı `fon.yml`). `gun.json` + `gun/HARF.json` son günlerin fiyat/pay/yatırımcı verisi, `f/KOD.json` uzun geçmiş (TEFAS), `bilgi.json` künye, `icerik/KOD.json` KAP portföy dağılım raporları, `ters.json` hisseyi tutan fonlar; `liste.json`, `gecmis.json`, `piyasa.json`, `filtre.txt` hesaplanan ölçüler; `tasfiye.json` SPK kararıyla tasfiye edilen fonlar (elle)

Fiyatlar dolar cinsinden, bölünmeye göre düzeltilmiş, temettü düzeltmesi yok. Kaynaklar: Yahoo Finance (fiyat), Wikipedia (S&P 500 ve Nasdaq 100 listeleri). Kişisel kullanım içindir; yatırım tavsiyesi değildir.

## Kripto (`data/kripto/`)

Alphara'nın kripto bölümü için. `kripto.yml` günde iki kez (03:20 ve 15:20 TR) çalışır.

- `meta.json`: piyasa değerine göre ilk 100 kripto (sabit coinler, tokenleştirilmiş fonlar ve sarılmış/stake edilmiş türevler hariç), küresel piyasa özeti, hata raporu
- `ozet.json`: coin başına son fiyat, getiriler, piyasa değeri, zirveden uzaklık, oynaklık
- `son.json`: bu ayın günlük kapanışları; `f/SEMBOL.json`: önceki aylar (UTC gün kapanışı, dolar)
- `fng.json`: korku ve açgözlülük endeksi geçmişi

Kaynaklar: CoinGecko (liste, piyasa değeri), Binance genel piyasa verisi (USDT paritesi), Binance'te olmayanlar için Yahoo Finance ya da CoinGecko (son 1 yıl), alternative.me (korku endeksi).
- `hafta.json`: tüm coinlerin haftalık kapanışı ve haftalık dolar hacmi (model portföy testi için tek dosya; `kripto_hafta.mjs`)
- `gecmis.json`: Binance'te USDT paritesi açılmış coinlerin, sonradan kaldırılanlar dahil, haftalık kapanışı ve dolar hacmi; koşul setlerinin testi bunu kullanır. Sabit coin, sarılmış coin, kaldıraçlı token ve tokenleştirilmiş hisseler hariç; birim değişiklikleri düzeltilir. Bitcoin'in Ağustos 2017 öncesi `veri/btc_eski.json`'dan (`kripto_gecmis.mjs`)
- `tarama.txt`: günlük teknik ölçüler, piyasa değeri, vadeli ve zincir üstü oranlar (`kripto_tarama.mjs`; biçim `data/tarama.txt` ile aynı)
- `filtre.txt`: uygulamadaki kripto taramasının bütün ölçüleri, filtre bildirimleri için (`kripto_filtre.mjs`)
- `bilgi.json`: coin künyesi (whitepaper bağlantısı, site, çıkış tarihi, algoritma, kategoriler, Türkçe tanım, elle yazılmış özet `veri/kripto_ozet.txt`)
- `wp_en/SEMBOL.json`: whitepaper metni (İngilizce, paragraflar); `wp/SEMBOL.json`: Türkçe makine çevirisi (`whitepaper.yml` haftada bir, `veri/whitepaper.mjs`; PDF ilk 40 sayfa). Bağlantılar önce `veri/kripto_wp.txt`, sonra CoinGecko.
- Kripto dosyalarında `gd:1`: CoinGecko günleri düzeltilmiş, `on: [kaynak, gün]`: o günden öncesi başka kaynaktan, `sr`: veri sürümü. `meta.json` → `denetim`: `veri/kripto_denetim.mjs` sonucu; pazar günleri Coinbase ve Kraken ile karşılaştırma (`capraz.json`)

### Borsadan silinen şirketler ve değişen hisse sayısı
- `veri/cikan_sec.mjs` (cumartesi, yalnız eksik varsa): Yahoo'nun sildiği eski S&P 500 ve Nasdaq 100 üyelerinin kapanışları SEC'in teslim edilemeyen pay dosyalarından kurulur (`f/KOD.json`, `kaynak:"sec"`, `n`: gerçek gün sayısı). Aradaki günlerde son bilinen kapanış yazar, hacim yoktur, temettü günü yaklaşıktır. `cikan_cik.json`: bu şirketlerin SEC numaraları.
- `veri/pay_guncel.mjs` (her gece): piyasa değeri Nasdaq'tan %30'dan çok sapan şirkette hisse sayısı, ikinci bir belge doğruluyorsa düzeltilir (`pay_guncel.json`; `t/KOD.json` → `payGuncel`).
