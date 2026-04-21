# Kayseri Raylı Sistem Yoğunluk Analizi — Proje Denetimi ve İyileştirme Planı

## 1. Mevcut Mimari Özeti

### 1.1 Frontend Stack
- **Build:** Vite 5, React 18, TypeScript
- **Routing:** React Router DOM v7 (BrowserRouter)
- **State:** Zustand (persist middleware) — auth, tramway lines, density reports, survey
- **UI:** Radix UI tabanlı bileşenler (shadcn/ui tarzı), Tailwind CSS, Framer Motion, Lucide React
- **Charts:** Recharts (LineChart, BarChart, PieChart)
- **Harita:** `@types/google.maps` mevcut; uygulamada gerçek harita yok, sadece placeholder (gradient + SVG grid)
- **Diğer:** date-fns, axios (kullanılmıyor), sonner (toast), clsx, tailwind-merge

### 1.2 Routing Yapısı
- `/` → Girişe veya dashboard’a yönlendirme
- `/login`, `/register` → Auth sayfaları (Layout dışında)
- Layout + ProtectedRoute altında: `/dashboard`, `/statistics`, `/survey`, `/admin` (admin rolü gerekli)

### 1.3 State Yönetimi (Zustand)
- **Auth:** `user`, `isAuthenticated`, `login`, `register`, `logout`
- **Tramway:** `tramwayLines`, `selectedLineId`, `setSelectedLineId`
- **Kullanıcı içerik:** `densityReports`, `submitDensityReport`; `surveyResponses`, `submitSurvey`
- **İlk yükleme:** `initializeData()` — mock tramway hatları atanıyor

Persist: user, isAuthenticated, densityReports, surveyResponses (tramwayLines persist edilmiyor, her seferinde mock set ediliyor).

### 1.4 API / Veri Katmanı
- **Yok.** Tüm veri store içinde veya sayfa içi mock.
- `initializeData()`: İstanbul metrosu mock verisi (M1/M2/M3, Yenikapı, Aksaray, Şişhane, Taksim vb.) — **Kayseri değil.**
- İstatistik sayfası: `useMemo` ile **rastgele** saatlik ve haftalık veri üretiyor; store ile bağlantı yok.
- Excel dosyası (Raylı Sistem 2025 Saat Bazlı Yolcu Sayısı) projede kullanılmıyor; saat bazlı yolcu sayısı için veri katmanı yok.

### 1.5 Bileşen Yapısı
- **layout:** `Layout`, `Navbar`
- **dashboard:** `DashboardPage`, `MapComponent`, `DensityReportModal`
- **statistics:** `StatisticsPage`
- **survey:** `SurveyPage`
- **admin:** `AdminPage`
- **auth:** `LoginPage`, `RegisterPage`, `ProtectedRoute`
- **ui:** Card, Button, Select, Dialog, Table, Badge, Input, Label, Tabs, vb. (Radix tabanlı, tekrar kullanılabilir)

Özel olarak **ortak dashboard/analytics bileşenleri** yok: Stat kartı, section header, chart wrapper her sayfada tekrarlanıyor.

### 1.6 Stil Sistemi
- **Tailwind** + `index.css` içinde CSS değişkenleri (shadcn tarzı: `--background`, `--foreground`, `--primary`, `--card`, `--radius`, chart-1..5).
- **index.css:** Vite varsayılan base stilleri de var: `:root` dark theme, `color: rgba(255,255,255,0.87)`, `a { color: #646cff }`, `button` stilleri — Tailwind/Radix ile çakışıyor.
- **App.css:** `#root { max-width: 1280px; margin: 0 auto; padding: 2rem; text-align: center; }` — layout’u daraltıp ortalayıp metni ortaya alıyor; dashboard/table için uygun değil.
- **tailwind.config.js:** `theme.extend` ile border-radius, colors (CSS var), chart, accordion keyframes. **Spacing scale** veya **typography scale** genişletmesi yok.
- Renk kullanımı: Sayfalarda doğrudan `text-blue-600`, `bg-blue-50` vb. kullanılıyor; token’laşmış değil.

### 1.7 Grafik / Harita
- **Recharts:** Sadece Statistics sayfasında; LineChart, BarChart, PieChart. Ortak chart container, loading/empty state yok.
- **Harita:** `MapComponent` gerçek harita değil; gradient arka plan + yatay bir çizgi üzerinde istasyon kartları. Koordinatlar İstanbul için; tıklanabilir istasyon detayı yok.

### 1.8 Zayıf Noktalar (Kod Kalitesi ve UI/UX)
1. **Veri:** İstanbul mock verisi; Kayseri odaklı değil. Saat bazlı yolcu sayısı (date, station, hour, passengerCount) için tip ve veri katmanı yok.
2. **index.css:** Eski Vite base stilleri (dark theme, link rengi, button) Tailwind/Radix ile çakışıyor.
3. **App.css:** `#root` kısıtları layout’u bozuyor.
4. **Tekrarlayan UI:** Stat kartları Dashboard, Statistics ve Admin’de neredeyse aynı; renk/ikon inline, ortak StatCard yok.
5. **Harita:** Placeholder; gerçek harita veya Kayseri koordinatları yok.
6. **İstatistik verisi:** Tamamen rastgele; store veya gerçek veriyle bağlı değil.
7. **Tip yapısı:** `DensityData` var ama saat/istasyon bazlı ham kayıt (Excel uyumlu) tanımlı değil; istasyon listesi ve saatlik agregasyon için net modeller yok.
8. **Loading / empty / error:** Veri beklerken veya veri yokken gösterilecek ortak bileşenler yok.
9. **Türkçe metinler:** Genel olarak tutarlı (Dashboard, İstatistikler, Yoğunluk Bildir); bazı yerlerde “N/A” gibi İngilizce kalabiliyor.
10. **Navbar:** Başlık “Tramvay Yoğunluk Analizi” — Kayseri vurgusu yok; ürün adı netleştirilebilir.

---

## 2. Öncelikli İyileştirme Planı

### PHASE 1: Mimari Temizlik + Ortak UI + Layout / Tipografi
- **Hedef:** Çakışan stilleri kaldır, ortak bileşenler ve tutarlı sayfa düzeni oluştur.
- **Yapılacaklar:**
  1. **index.css:** Vite varsayılan :root/body/a/button stillerini kaldır; sadece CSS değişkenleri ve Tailwind base kalsın; light theme varsayılan.
  2. **App.css:** #root max-width / text-align kaldır veya sadece login/register için sınırla; ana layout’u bozmasın.
  3. **Ortak bileşenler:** `StatCard`, `SectionHeader` (sayfa başlığı + açıklama), isteğe bağlı `ChartContainer` (başlık + loading/empty).
  4. **Layout:** `Layout` içinde `main` için tutarlı max-width ve padding (container).
  5. **Tailwind:** Gerekirse spacing/typography için kısa bir genişletme; sayfa başlıkları için ortak sınıf.
  6. **Kayseri veri tipleri:** `HourlyPassengerRecord`, `StationSummary` vb. için `types/` güncellemesi (Phase 2’de kullanılacak).

### PHASE 2: Veri Katmanı + Dashboard + İstasyon Analizi
- Veri katmanı: Ham kayıt tipleri, parsing/aggregation helpers, chart’a hazır veri üreten fonksiyonlar.
- Store’u Kayseri odaklı mock veya JSON ile besleme; Excel’den türetilmiş JSON/CSV yükleme yolu açma.
- Dashboard: Toplam yolcu, en yoğun durak, en yoğun saat, trend özeti; StatCard ve SectionHeader kullanımı.
- İstasyon analizi: Durak listesi (arama/filtre), seçili durak için saatlik yolcu grafiği, tarih/ay filtreleri.
- Zaman analizi: Saatlik dağılım, sabah/öğle/akşam karşılaştırması, yoğun saatler.

### PHASE 3: Harita + İçgörüler
- Harita: Mevcut placeholder’ı koruyup istasyon tıklanabilirliği ve detay paneli; ileride gerçek harita (Google Maps vb.) için altyapı.
- İçgörü kartları: En yoğun saatler, en yoğun 5 durak, nispi sakin saatler, veriye dayalı kısa metinler.

### PHASE 4: İnce Ayarlar
- Boş/loading/error durumları tüm listeler ve grafiklerde.
- Responsive davranış, erişilebilirlik, Türkçe dil tutarlılığı.
- Gereksiz kod ve kullanılmayan bağımlılıkların temizlenmesi.

---

## 3. Dosya Değişiklik Stratejisi

| Alan | Koru | Refactor | Değiştir / Ekle |
|------|-----|----------|------------------|
| Auth (login, register, ProtectedRoute) | ✓ | Küçük stil uyumu | — |
| Layout, Navbar | ✓ | Navbar metin/branding | — |
| DashboardPage | ✓ | StatCard, SectionHeader, filtre | — |
| MapComponent | ✓ | İstasyon tıklanabilir, renk mantığı | İleride harita API |
| DensityReportModal | ✓ | — | — |
| StatisticsPage | ✓ | Veri katmanına bağla, StatCard, chart wrapper | — |
| AdminPage | ✓ | StatCard, SectionHeader | — |
| SurveyPage | ✓ | — | — |
| Store | ✓ | initializeData’yı Kayseri + saatlik veriye göre genişlet | — |
| types/index.ts | ✓ | Kayseri saatlik yolcu tipleri ekle | — |
| index.css | Refactor | Çakışan base kaldır | — |
| App.css | Refactor | #root kısıtlarını kaldır/sınırla | — |
| Yeni | — | — | StatCard, SectionHeader, ChartContainer, services/data, utils/aggregation |

---

## 4. Veri Farkındalığı (Kayseri Saat Bazlı Yolcu)

Tasarım aşağıdaki alanlara uygun olacak:
- **date** (tarih)
- **stationId** / **stationName** (durak)
- **hour** (0–23)
- **passengerCount** (yolcu sayısı)

Yapılacaklar:
- Ham kayıt tipi: `HourlyPassengerRecord` veya benzeri.
- İstasyon özeti: toplam/ortalama yolcu, en yoğun saat.
- Agregasyon: saatlik toplam, günlük toplam, durak bazlı toplam.
- Grafik verisi: Recharts için hazır dizi (hour, count vb.).
- Excel: Projede doğrudan .xlsx okuma zorunlu değil; kullanıcı Excel’i JSON/CSV’ye aktarıp `public/data/` veya API ile besleyebilir; kod bu yapıyı destekleyecek.

Bu belge, uygulama geliştikçe güncellenebilir.

---

## 5. Phase 1 Tamamlandı — Özet

**Yapılanlar:**
- **index.css:** Vite varsayılan dark theme, link ve button stilleri kaldırıldı; sadece design tokens (CSS değişkenleri) ve Tailwind base kaldı. Primary rengi koyu mavi (222 47% 18%) yapıldı; chart ve density token’ları eklendi.
- **App.css:** #root max-width / text-align kaldırıldı; sadece `.auth-layout` için isteğe bağlı sınır bırakıldı.
- **Ortak bileşenler:** `StatCard`, `SectionHeader`, `ChartContainer` eklendi (`src/components/shared/`). StatCard variant’lar: default, muted, primary, success, warning, destructive.
- **Layout:** `main` için `max-w-7xl` ve tutarlı padding (`px-4 py-6 sm:px-6 lg:px-8`).
- **Tipler:** `HourlyPassengerRecord`, `StationSummary`, `HourlyAggregate` eklendi (`src/types/index.ts`).
- **Dashboard, İstatistikler, Admin:** Sayfa başlıkları `SectionHeader`, KPI’lar `StatCard` ile değiştirildi; İstatistikler sayfası grafikleri `ChartContainer` ile sarıldı; chart renkleri `hsl(var(--chart-1))` vb. kullanacak şekilde güncellendi.
- **Navbar:** Marka metni “Kayseri Raylı Sistem” olarak güncellendi.
- **index.html:** `lang="tr"`, sayfa başlığı “Kayseri Raylı Sistem — Yolcu Yoğunluk Analizi”.
- **TS/UI:** App.tsx, store, MapComponent, StatisticsPage, AdminPage ve ui/calendar, ui/chart için build hataları giderildi.

**Değişen dosyalar:**  
`src/index.css`, `src/App.css`, `src/types/index.ts`, `src/components/layout/Layout.tsx`, `src/components/layout/Navbar.tsx`, `src/App.tsx`, `src/components/dashboard/DashboardPage.tsx`, `src/components/statistics/StatisticsPage.tsx`, `src/components/admin/AdminPage.tsx`, `src/components/dashboard/MapComponent.tsx`, `src/store/useStore.ts`, `src/components/ui/calendar.tsx`, `src/components/ui/chart.tsx`, `index.html`.  
**Yeni dosyalar:**  
`src/components/shared/StatCard.tsx`, `src/components/shared/SectionHeader.tsx`, `src/components/shared/ChartContainer.tsx`, `docs/AUDIT_AND_PLAN.md`.

**Sıradaki adımlar (Phase 2):** Veri katmanı (services/data, aggregation utils), store’da Kayseri/saatlik veri, Dashboard’da gerçek metrikler, durak bazlı analiz sayfası veya paneli.

---

## 6. Phase 2 Tamamlandı — Özet

**Hedef:** Kayseri raylı sistem için yapılandırılmış saatlik yolcu verisi katmanı ve UI bağlantısı.

**Yapılanlar:**
- **Veri katmanı:** `src/services/data/passengerLoader.ts` — JSON kaynağından (varsayılan: `/data/passenger-data.json`) veri yükleme ve `HourlyPassengerRecord[]` normalizasyonu.
- **Agregasyon:** `src/utils/aggregation/index.ts` — `getTotalPassengers`, `getBusiestStation`, `getBusiestHour`, `getAvailableStations`, `getTopStations`, `getStationHourlySeries`, `getStationSummary`, `getAvailableDates`, `getAvailableMonths`; tarih/ay filtreleme (`DateFilter`).
- **Biçimlendirme:** `src/utils/formatters.ts` — `formatPassengerCount`, `formatHourLabel`.
- **Sabitler:** `src/constants/data.ts` — `PASSENGER_DATA_URL`.
- **Hook:** `src/hooks/usePassengerAnalytics.ts` — yükleme, hata, toplam yolcu, en yoğun durak/saat, durak listesi, top N, seçili durak saatlik seri ve özeti.
- **Store:** `selectedPassengerStationId`, `setSelectedPassengerStationId`, `passengerDateFilter`, `setPassengerDateFilter` eklendi.
- **Dashboard:** Kartlar gerçek veriye bağlandı (Toplam Yolcu, En Yoğun Durak, En Yoğun Saat, Durak Sayısı); ay filtresi; saatlik dağılım ve En Yoğun Duraklar (Top 5) grafikleri; hata/tekrar dene.
- **İstatistikler → Durak Bazlı Analiz:** Durak Seçin (arama + select), Ay filtresi, Seçili Durak Özeti, Saatlik Yolcu Dağılımı, En Yoğun Duraklar, Filtreleri Temizle, Veri Bulunamadı durumları.
- **Veri:** Uygulama `public/data/passenger-data.json` kullanır. `npm run convert-excel` sonrası `npm run prepare-data` ile kopyalanabilir.

**Değişen:** `src/store/useStore.ts`, `src/components/dashboard/DashboardPage.tsx`, `src/components/statistics/StatisticsPage.tsx`, `package.json`.

**Yeni:** `src/constants/data.ts`, `src/services/data/passengerLoader.ts`, `src/utils/formatters.ts`, `src/utils/aggregation/index.ts`, `src/hooks/usePassengerAnalytics.ts`.

**Sıradaki (Phase 3):** Harita iyileştirmesi, içgörü kartları.

---

## 7. Phase 3 — ML Tahmin Pipeline Tamamlandı

**Hedef:** Gerçek ML tabanlı yolcu tahmini ve tahmin verisinin uygulamada gösterilmesi.

**Python ML pipeline (ml/):**
- `ml/utils.py` — Veri/çıktı yolları.
- `ml/preprocess.py` — CSV/JSON yükleme, sıralama.
- `ml/features.py` — Saat, gün, ay, hafta sonu, durak encoding, lag_1/24/168, rolling mean; gelecek satırları için tarih bazlı lookup.
- `ml/train_model.py` — Zaman sıralı train/val bölme, RandomForestRegressor, MAE/RMSE, model ve encoder kaydetme, `ml/outputs/evaluation.json`.
- `ml/predict_future.py` — Gelecek gün/saat/durak grid’i, tahmin, `public/data/passenger-predictions.json` çıktısı.
- `ml/evaluate.py` — evaluation.json özeti.
- `ml/requirements-ml.txt` — pandas, scikit-learn, joblib.
- `ml/README.md` — Eğitim, tahmin, sınırlamalar ve iyileştirme önerileri.

**Frontend:**
- `src/types/index.ts` — ForecastRecord, ForecastResponse.
- `src/constants/data.ts` — PREDICTIONS_DATA_URL.
- `src/services/data/predictionLoader.ts` — loadPredictions().
- `src/utils/aggregation/forecast.ts` — Tahmin agregasyonu (toplam, en yoğun durak/saat, saatlik seri, tarih aralığı, top N).
- `src/hooks/usePassengerForecast.ts` — Tahmin verisi, yarın en yoğun saat, ilk tahmin günü serisi.

**Dashboard:** "Tahmini Yoğunluk" bölümü — Yarın En Yoğun Saat, Tahmini En Yoğun Durak, Gelecek 7 Gün Tahmini, Tahmin Aralığı; Tahmini Yolcu Yoğunluğu (çizgi grafik); Tahmini En Yoğun Duraklar (Top 5). Tahmin her zaman "tahmin" olarak etiketlenir.

**İstatistikler:** Gelecek Saat Tahmini (seçili durak veya tümü, ilk tahmin günü); Geçmiş ve Tahmin Karşılaştırması (iki çizgi: geçmiş veri / tahmini veri). Boş/hata durumları ve "Tahmin Verisi Bulunamadı" mesajı.

**Çıktılar:** Model `ml/models/`, değerlendirme `ml/outputs/evaluation.json`, tahminler `public/data/passenger-predictions.json`. Yeniden eğitim: `python -m ml.train_model`; tahmin: `python -m ml.predict_future --days 7`.

**Sıradaki:** Harita iyileştirmesi, periyodik model güncellemesi.

---

## 8. Phase — Model Değerlendirme + Güvenilirlik Katmanı Tamamlandı

**Hedef:** ML tahmin modeli için tam değerlendirme ve güven katmanı; kullanıcının “model ne kadar doğru?”, “hangi duraklar/saatler zayıf?” sorularını yanıtlaması.

**Python (ml/):**
- `ml/evaluation_metrics.py` — Genel metrikler (MAE, RMSE, güvenli MAPE, R²), durak/saat/yoğun-saat metrikleri, karşılaştırma serisi, en büyük hatalar, güven etiketleri (yüksek/orta/düşük güven; dokümante eşikler), frontend için birleşik payload.
- `ml/train_model.py` — Eğitim sonrası doğrulama seti ile tüm değerlendirme çıktılarını üretir: `evaluation.json`, `station-metrics.json`, `hour-metrics.json`, `peak-hour-metrics.json`, `comparison-series.json`, `top-errors.json`, `public/data/model-evaluation.json`.
- Doğrulama satır sırası, `build_features` ile uyumlu olacak şekilde sıralanmış `val_df` kullanılarak sabitlendi.

**Frontend:**
- `src/types/index.ts` — ModelEvaluationSummary, StationEvaluationMetric, HourEvaluationMetric, PeakHourEvaluationMetric, ComparisonRecord, TopErrorRecord, ReliabilityLevel, ModelEvaluationPayload.
- `src/constants/data.ts` — MODEL_EVALUATION_URL.
- `src/services/data/evaluationLoader.ts` — loadModelEvaluation().
- `src/hooks/useModelEvaluation.ts` — Değerlendirme verisi, durak arama/sıralama, saat bazlı ve karşılaştırma serisi.
- `src/components/evaluation/ForecastEvaluationPage.tsx` — Tahmin Değerlendirme sayfası: KPI kartları (Genel MAE/RMSE, örnek sayısı, en güvenilir/zayıf durak, yoğun saat performansı), güvenilirlik özeti, saat bazlı hata grafiği, gerçek–tahmin karşılaştırma grafiği (durak seçilebilir), durak bazlı performans tablosu (arama, MAE/RMSE/sapma sıralama), en büyük hatalar tablosu, model açıklaması (MAE/RMSE/güven).
- `src/components/evaluation/EvaluationInsights.tsx` — Metriklerden türetilmiş kısa özet cümleleri.
- `src/components/evaluation/ReliabilityExplanation.tsx` — MAE, RMSE ve güven seviyesi açıklaması (Türkçe).
- Route: `/forecast-evaluation`; Navbar’da “Tahmin Değerlendirme” linki.

**Veri sözleşmeleri:** evaluation.json (camelCase: trainSize, validationSize, mae, rmse, mape, r2, peakHourDefinition, notes); station/hour/peak/comparison/top-errors JSON’ları; model-evaluation.json birleşik yapı.

**Sınırlamalar:** Değerlendirme yalnızca doğrulama setine aittir; MAPE düşük hacimde anlamsız olabilir (backend’de güvenli hesaplama, frontend’de yüksek değerler isteğe bağlı gizlenir). Karşılaştırma serisi büyük olabilir; frontend saat bazlı ortalama veya durak filtresi ile sadeleştirir.

**Sıradaki öneriler:** Harita iyileştirmesi; periyodik model yeniden eğitimi; isteğe bağlı MAPE/R² görünürlük ayarı.

---

## 9. Backend API + Production-Style Mimari

**Durum (backend öncesi):** Frontend yalnızca statik JSON kullanıyordu (`/data/passenger-data.json`, `/data/passenger-predictions.json`, `/data/model-evaluation.json`). Aktif backend yoktu; ML yalnızca offline script’lerle (train_model, predict_future) çalışıyordu.

**Yapılanlar:**
- **Backend (Node.js + Express):** `server/` — giriş `server/index.js`, config `server/config.js`, veri erişimi `server/services/dataSource.js`, iş mantığı `server/services/passengerService.js`, `forecastService.js`, `evaluationService.js`. Route’lar: `health`, `stations`, `analytics`, `passengers`, `forecast`, `modelEvaluation`. Veri kaynağı: dosya (public/data, ml/outputs); ileride DB/API adapter ile değiştirilebilir.
- **API uç noktaları:** GET /health; GET /api/stations, /api/stations/:id; GET /api/passengers (query: date, month, dateFrom, dateTo); GET /api/analytics/overview, hourly-distribution, top-stations, station-summary, available-months; GET /api/forecast, /api/forecast/overview, hourly, top-stations, range; POST /api/forecast/predict (501 — batch kullanım); GET /api/model-evaluation, summary, stations, hours, top-errors, comparison.
- **Frontend API katmanı:** `src/services/api/client.ts` (getApiBase, isApiMode, apiGet), `analytics.ts`, `forecast.ts`, `evaluation.ts`, `stations.ts`. Loader’lar (`passengerLoader`, `predictionLoader`, `evaluationLoader`) VITE_API_URL set ise API’den, değilse statik dosyadan veri alır; mevcut hook’lar ve sayfalar değişmeden çalışır.
- **CORS:** Backend tüm origin’lere açık (demo ve mobil tüketim).
- **Env:** `.env.example` — VITE_API_URL, PORT, DATA_DIR, ML_OUTPUTS_DIR. Dokümantasyon: `docs/ARCHITECTURE.md`.

**Çalıştırma:** `npm run server` (port 3001); frontend’de `.env` ile `VITE_API_URL=http://localhost:3001` ayarlanıp `npm run dev` ile API modu.

**Tam bağlı:** Frontend ↔ Backend (VITE_API_URL ile). Backend ↔ Dosya.  
**Batch / manuel:** ML eğitim ve tahmin (Python); backend sadece çıktıları sunar.  
**Production/Demo hazır:** API sözleşmeleri, health, CORS, env, hata yanıtları.
