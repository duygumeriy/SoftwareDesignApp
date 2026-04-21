# Kayseri Raylı Sistem — Yolcu Tahmin ML Pipeline

Bu klasör, saatlik yolcu sayısı için makine öğrenmesi tabanlı tahmin pipeline'ını içerir. Tahminler React uygulamasında "Tahmini Yoğunluk" ve "Gelecek Saat Tahmini" olarak gösterilir.

## Gereksinimler

```bash
pip install -r ml/requirements-ml.txt
```

Veya:

```bash
pip install pandas scikit-learn joblib
```

## Veri

Pipeline, projedeki normalize yolcu verisini kullanır:

- **Kaynak:** `src/data/passenger-data.csv` veya `src/data/passenger-data.json`
- Excel’den üretmek için: `npm run convert-excel` (ardından gerekirse `npm run prepare-data`)

Kayıt formatı: `date`, `stationId`, `stationName`, `hour`, `passengerCount`.

## Model Eğitimi

Proje kökünden:

```bash
python -m ml.train_model
```

İsteğe bağlı argümanlar:

- `--data path` — Veri dosyası yolu (varsayılan: `src/data/passenger-data.csv` veya `.json`)
- `--val-ratio 0.15` — Doğrulama için son tarihlerin oranı (zaman sıralı bölme, sızıntı yok)

**Çıktılar:**

- `ml/models/passenger_forecast_model.joblib` — Eğitilmiş RandomForestRegressor
- `ml/models/station_encoder.joblib` — Durak etiket kodu
- `ml/outputs/evaluation.json` — Genel metrikler (MAE, RMSE, MAPE, R², train/validation boyutları, peak saat tanımı, notlar)
- `ml/outputs/station-metrics.json` — Durak bazlı MAE, RMSE, MAPE, ortalama gerçek/tahmin, sapma (bias), güven etiketi
- `ml/outputs/hour-metrics.json` — Saat (0–23) bazlı metrikler ve güven etiketi
- `ml/outputs/peak-hour-metrics.json` — Yoğun / sakin saat karşılaştırması (peak tanımı: 07–09 ve 17–19)
- `ml/outputs/comparison-series.json` — Grafik için gerçek–tahmin satırları (date, stationId, stationName, hour, actualPassengerCount, predictedPassengerCount, absoluteError)
- `ml/outputs/top-errors.json` — En büyük mutlak hatalar (durak, tarih, saat, gerçek, tahmin, hata, yüzde hata)
- `public/data/model-evaluation.json` — Frontend’in tek dosyadan okuduğu birleşik değerlendirme (summary, stationMetrics, hourMetrics, peakHourMetrics, comparisonSeries, topErrors, bestStations, worstStations, bestHours, worstHours)

## Tahmin Üretme

Eğitim tamamlandıktan sonra:

```bash
python -m ml.predict_future --days 7
```

İsteğe bağlı:

- `--days 7` — Kaç gün ileri tahmin (varsayılan: 7)
- `--data path` — Geçmiş veri yolu (model ile aynı yapıda olmalı)

**Çıktı:**

- `public/data/passenger-predictions.json` — Frontend’in okuduğu tahmin dosyası

Format: `metadata` (modelType, generatedAt, forecastStartDate, forecastEndDate) ve `predictions` dizisi (date, stationId, stationName, hour, predictedPassengerCount).

## Uçtan Uca

```bash
python -m ml.train_model
python -m ml.predict_future --days 7
```

Değerlendirme özetini terminalde görmek için:

```bash
python -m ml.evaluate
```

Uygulama içinde “Tahmin Değerlendirme” sayfası (`/forecast-evaluation`) bu çıktıları kullanır.

## Değerlendirme Metrikleri ve Güven Etiketleri

- **MAE (Ortalama Mutlak Hata):** Zorunlu; tahminlerin gerçek değerlerden ortalama sapması.
- **RMSE (Kök Ortalama Kare Hata):** Zorunlu; büyük hataları daha fazla cezalandırır.
- **MAPE:** Sadece payda (gerçek değer) yeterince büyükken (≥ 1) hesaplanır; aksi halde çıktıda `null`. Düşük hacimli saat/duraklarda anlamsız olabilir.
- **R²:** Doğrulama setinde hesaplanır; negatif olabilir (model ortalamadan kötüyse).
- **Sapma (errorBias):** meanPredicted − meanActual; pozitif = ortalama aşırı tahmin, negatif = ortalama düşük tahmin.
- **Güven etiketi (reliabilityLabel):** Kural tabanlı:
  - Ortalama gerçek ≥ 20 iken: relative_mae = MAE / mean_actual. relative_mae ≤ 0,15 → **yüksek güven**; 0,15 < relative_mae ≤ 0,35 → **orta güven**; > 0,35 → **düşük güven**.
  - Ortalama gerçek < 20 iken (düşük hacim): MAE ≤ 15 → yüksek, MAE ≤ 40 → orta, aksi halde düşük güven.
  - Hiç örnek yoksa: **veri yok**.

Bu kurallar `ml/evaluation_metrics.py` içinde sabitlerle tanımlıdır: `MIN_MEAN_FOR_RELATIVE`, `REL_HIGH_TRUST`, `REL_MID_TRUST`.

**Yoğun saat tanımı:** Sabah ve akşam trafik pencereleri — saat 7, 8, 9 ve 17, 18, 19. `peak-hour-metrics.json` ve özet metinlerde “peak” ile “off-peak” bu ayrıma göre hesaplanır; `peakHarderThanOffPeak` alanı yoğun saatlerde MAE’nin daha yüksek olup olmadığını gösterir.

## Değerlendirme Sınırlamaları

- Değerlendirme **sadece doğrulama seti** (zaman sıralı son %15 tarih) üzerindedir; gelecekteki tahminlerin gerçek performansı farklı olabilir.
- MAPE, düşük gerçek değerlerde patlayabileceği için yalnızca anlamlı olduğu yerlerde raporlanır; frontend’de yüksek MAPE değerleri gizlenebilir veya “—” gösterilebilir.
- En iyi/en kötü duraklar ve saatler, sadece yeterli örnek sayısı olan birimler arasından seçilir (durak: en az 10 örnek; saat: en az 50 örnek).

## Özellikler

- **Zaman tabanlı:** hour, day_of_week, month, weekend
- **Durak:** station_encoded (LabelEncoder)
- **Gecikmeler:** lag_1, lag_24, lag_168 (önceki saat, önceki gün aynı saat, bir hafta önce aynı saat)
- **Rolling:** rolling_mean_24, rolling_mean_168
- **Aynı saat trendi:** same_hour_prev_day (lag_24 ile aynı)

Eğitimde zaman sıralı train/validation bölmesi kullanılır; gelecek verisi sızıntısı yoktur. Değerlendirme hesapları `ml/evaluation_metrics.py` içinde yapılır; `train_model.py` eğitim sonrası tüm JSON çıktılarını ve `public/data/model-evaluation.json` dosyasını üretir.

## Mevcut Model Sınırlamaları

- **Tarih aralığı:** Tahminler, geçmiş verideki **son tarihin ertesinden** başlar. Örneğin veri 2025-12-31’de bitiyorsa tahmin 2026-01-01’den başlar.
- **Durak seti:** Sadece eğitim verisinde görülen duraklar tahmin edilir.
- **Metrikler:** Validation MAE/RMSE `ml/outputs/evaluation.json` içindedir; büyük veri setinde MAE ~100–200 civarı olabilir.
- **Güncel veri:** Yeni aylık veri eklendiğinde modeli yeniden eğitip `predict_future` ile tahminleri güncellemek gerekir.

## Önerilen İyileştirmeler

1. **Hiperparametre:** `RandomForestRegressor` için grid/random search veya XGBoost denemesi.
2. **Özellik:** Tatil/özel gün bayrağı, hava durumu (harici veri varsa).
3. **Zaman penceresi:** Son N günü eğitimde kullanma (örn. son 3 ay) ile güncel trende uyum.
4. **API:** Tahminleri backend’den canlı üretip frontend’in JSON yerine API’den çekmesi.
5. **Periyodik yeniden eğitim:** Aylık veri geldikçe otomatik train + predict (cron veya CI).
