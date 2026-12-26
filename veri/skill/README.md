# Trading skill'leri (ABD Fırsatlar ekranı)

`trading/` altındaki beş skill [tradermonty/claude-trading-skills](https://github.com/tradermonty/claude-trading-skills) deposundan alındı (MIT, commit b84f5e4) ve **değiştirilmedi**; testleri ve belgeleri alınmadı. Tam halleri ve kullanım kılavuzları bist-tarama deposunda `.claude/skills/` altındadır.

- `fmp_yerel.py`: betiklerin istediği ücretli FMP verisi yerine bu deponun `data/` klasörünü verir. Ağa çıkmaz.
- `firsat.py`: beş skill'i çalıştırır, `data/firsat.json` yazar (her gece, ~5 sn).
- `gecmis_test.py`: sinyallerin 2018'den beri sınaması, `data/firsat_test.json` (elle, ~1,5 dk).

| Alan | Skill |
|---|---|
| `guc` | relative-strength-ranker: son 1 yılda en güçlü 20 hisse |
| `kirilim` | vcp-screener: kırılıma yakın taban kurulumları |
| `bilanco` | pead-screener: bilanço sonrası boşlukla yükselenler |
| `dagitim` | ibd-distribution-day-monitor: SPY ve QQQ'da kurumsal satış günleri |
| `dip` | ftd-detector: düşüş sonrası dip onayı |

Bilinen sınırlar: FTD'de Nasdaq Bileşik yerine QQQ kullanılır. Bilanço saati SEC kabul anından gelir; şirket haberi sabah verip formu akşam yolladıysa boşluk yanlış güne bakabilir.

Güncelleme: skill klasörünü yeni commit'ten kopyala, `firsat.py`'yi çalıştır, sonra `gecmis_test.py` ile sınamayı yenile.
