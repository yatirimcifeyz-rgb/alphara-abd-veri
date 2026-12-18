# Alphara ABD verisi

Alphara uygulamasının ABD borsası bölümü için herkese açık veri deposu. GitHub Actions her iş günü New York kapanışından sonra çalışır.

- `data/meta.json`: S&P 500 listesi (sektör, CIK, eklenme tarihi), son 10 yılın endeks değişiklikleri, hata raporu
- `data/ozet.json`: hisse başına son fiyat ve getiriler
- `data/son.json`: bu ayın günlük fiyatları
- `data/f/SEMBOL.json`: 10 yıllık günlük fiyat (bu aydan önceki kısım), temettü ve bölünmeler

Fiyatlar dolar cinsinden, bölünmeye göre düzeltilmiş, temettü düzeltmesi yok. Kaynaklar: Yahoo Finance (fiyat), Wikipedia (S&P 500 listesi). Kişisel kullanım içindir; yatırım tavsiyesi değildir.
