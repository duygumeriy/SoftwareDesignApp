# Kayseri Raylı Sistem — Mimari ve API

## Mevcut entegrasyon durumu (backend sonrası)

- **Backend:** Var. Node.js + Express, `server/`. Veri kaynağı: dosya (public/data, ml/outputs). İleride DB/API adapter ile değiştirilebilir.
- **Frontend:** API veya statik mod. `VITE_API_URL` set ise tüm veri backend’den; değilse `public/data` JSON’larından.
- **ML:** Eğitim ve tahmin batch (Python script’ler). Backend tahminleri dosyadan sunar; eğitim API dışında çalıştırılır.

## Backend API

- **Giriş:** `npm run server` → `node server/index.js` (port: `PORT` veya 3001).
- **CORS:** Açık (tüm origin), demo ve mobil tüketim için.
- **Sağlık:** `GET /health` → `{ status, service, timestamp }`.

### Uç noktalar

| Yöntem | Path | Açıklama |
|--------|------|-----------|
| GET | /health | Sağlık kontrolü |
| GET | /api/stations | Tüm duraklar |
| GET | /api/stations/:stationId | Tek durak |
| GET | /api/passengers | Ham yolcu kayıtları (query: date, month, dateFrom, dateTo) |
| GET | /api/analytics/overview | Özet: toplam, en yoğun durak/saat, durak sayısı |
| GET | /api/analytics/hourly-distribution | Saatlik dağılım (0–23) |
| GET | /api/analytics/top-stations | En yoğun N durak (query: n, date, month, …) |
| GET | /api/analytics/station-summary | Durak özeti (query: stationId, date, month, …) |
| GET | /api/analytics/available-months | Mevcut aylar (YYYY-MM) |
| GET | /api/forecast | Tahmin payload (metadata + predictions) |
| GET | /api/forecast/overview | Tahmin özeti |
| GET | /api/forecast/hourly | Saatlik tahmin (query: stationId, date) |
| GET | /api/forecast/top-stations | Tahminte en yoğun N durak |
| GET | /api/forecast/range | Tahmin tarih aralığı |
| POST | /api/forecast/predict | On-demand tahmin (501 — batch kullanılır) |
| GET | /api/model-evaluation | Tam değerlendirme payload |
| GET | /api/model-evaluation/summary | Özet metrikler |
| GET | /api/model-evaluation/stations | Durak metrikleri |
| GET | /api/model-evaluation/hours | Saat metrikleri |
| GET | /api/model-evaluation/top-errors | En büyük hatalar (query: limit) |
| GET | /api/model-evaluation/comparison | Karşılaştırma serisi (query: stationId, limit) |

## Çalıştırma (demo / production-style)

1. **Veri ve ML çıktıları:**  
   - `public/data/passenger-data.json`  
   - `public/data/passenger-predictions.json`  
   - `public/data/model-evaluation.json`  
   (İsteğe bağlı: `npm run convert-excel`, `python -m ml.train_model`, `python -m ml.predict_future`.)

2. **Backend:**  
   ```bash
   npm run server
   ```  
   Varsayılan: http://localhost:3001

3. **Frontend (API modu):**  
   `.env` içinde:  
   ```bash
   VITE_API_URL=http://localhost:3001
   ```  
   Sonra:  
   ```bash
   npm run dev
   ```  
   Frontend veriyi backend’den alır.

4. **Frontend (sadece statik):**  
   `VITE_API_URL` tanımlı değilse `npm run dev` veya `npm run build && npm run preview` — veri doğrudan `public/data` dosyalarından.

## Mobil tüketim

- Tüm yanıtlar JSON.
- Filtreler query parametresi ile (stationId, date, month, dateFrom, dateTo, n, limit).
- CORS açık; mobil uygulama aynı API base URL’i kullanabilir.
- Önerilen kullanım:  
  - Liste/özet için: `/api/analytics/overview`, `/api/forecast/overview`, `/api/model-evaluation/summary`.  
  - Detay için: `/api/analytics/station-summary`, `/api/forecast/hourly`, `/api/model-evaluation/comparison`.

## Ne tam bağlı, ne batch, ne production/demo

- **Tam bağlı:** Frontend ↔ Backend (VITE_API_URL ile). Backend ↔ Dosya (passenger, forecast, model-evaluation).
- **Batch / manuel:** ML eğitimi ve tahmin üretimi (`train_model`, `predict_future`); backend sadece çıktıları sunar.
- **Production-ready:** API sözleşmeleri, CORS, health, hata dönüşleri, env ile port/veri yolu.
- **Demo-ready:** `npm run server` + `VITE_API_URL` + `npm run dev` ile tek makinede çalışan canlı demo.
