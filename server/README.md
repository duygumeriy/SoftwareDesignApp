# Kayseri Rail API (Backend)

Express server that serves analytics, forecast, and model evaluation from file-based data.

## Run

From project root:

```bash
npm run server
```

Listens on `http://localhost:3001` (or `PORT` env).

## Env (optional)

- `PORT` — default 3001
- `DATA_DIR` — directory for passenger-data.json, passenger-predictions.json, model-evaluation.json (default: `./public/data`)
- `ML_OUTPUTS_DIR` — directory for ml outputs if reading from there (default: `./ml/outputs`)

## Endpoints

See `docs/ARCHITECTURE.md` for the full list. Key:

- `GET /health` — health check
- `GET /api/passengers` — raw passenger records (query: date, month, dateFrom, dateTo)
- `GET /api/analytics/*` — overview, hourly-distribution, top-stations, station-summary, available-months
- `GET /api/forecast`, `GET /api/forecast/*` — forecast payload and aggregated endpoints
- `GET /api/model-evaluation`, `GET /api/model-evaluation/*` — evaluation payload and sub-resources

Data is read from files; no training or inference runs in the API. For on-demand prediction, use `POST /api/forecast/predict` (returns 501; batch output is used).
