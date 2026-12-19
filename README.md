# Alphara ABD verisi

Alphara uygulamasının ABD borsası bölümü için herkese açık veri deposu. GitHub Actions her iş günü New York kapanışından sonra çalışır.

- `data/meta.json`: S&P 500 listesi (sektör, CIK, eklenme tarihi), son 10 yılın endeks değişiklikleri, hata raporu
- `data/ozet.json`: hisse başına son fiyat ve getiriler
- `data/son.json`: bu ayın günlük fiyatları
- `data/genislik.json`: piyasa genişliği (50/200 günlük ortalamanın üstündeki hisse oranı, 52 haftalık zirve/dip sayısı), son ~3 yıl
- `data/haber.json`: SEC EDGAR'dan son 60 günün 8-K, 10-Q ve 10-K bildirimleri ile kâr açıklaması günleri (takvim tahmini için)
- `data/f/SEMBOL.json`: 10 yıllık günlük fiyat (bu aydan önceki kısım), temettü ve bölünmeler

Fiyatlar dolar cinsinden, bölünmeye göre düzeltilmiş, temettü düzeltmesi yok. Kaynaklar: Yahoo Finance (fiyat), Wikipedia (S&P 500 listesi). Kişisel kullanım içindir; yatırım tavsiyesi değildir.

## Kripto (`data/kripto/`)

Alphara'nın kripto bölümü için. `kripto.yml` günde iki kez (03:20 ve 15:20 TR) çalışır.

- `meta.json`: piyasa değerine göre ilk 100 kripto (sabit coinler, tokenleştirilmiş fonlar ve sarılmış/stake edilmiş türevler hariç), küresel piyasa özeti, hata raporu
- `ozet.json`: coin başına son fiyat, getiriler, piyasa değeri, zirveden uzaklık, oynaklık
- `son.json`: bu ayın günlük kapanışları; `f/SEMBOL.json`: önceki aylar (UTC gün kapanışı, dolar)
- `fng.json`: korku ve açgözlülük endeksi geçmişi

Kaynaklar: CoinGecko (liste, piyasa değeri), Binance genel piyasa verisi (USDT paritesi), Binance'te olmayanlar için Yahoo Finance ya da CoinGecko (son 1 yıl), alternative.me (korku endeksi).
