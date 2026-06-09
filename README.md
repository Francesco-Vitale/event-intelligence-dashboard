# 🔥 Event Intelligence Dashboard

A fullstack real-time wildfire visualization platform powered by **NASA FIRMS** satellite data.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Docker Compose                          │
│                                                             │
│  ┌─────────────────────┐     ┌────────────────────────┐    │
│  │  Frontend (Nginx)   │────▶│  Backend (FastAPI)     │    │
│  │  React + TypeScript │     │  Python 3.12 + asyncio │    │
│  │  MapLibre GL JS     │     │  httpx async HTTP      │    │
│  │  Port: 3000         │     │  Port: 8000            │    │
│  └─────────────────────┘     └────────────────────────┘    │
│                                        │                    │
│                                        ▼                    │
│                              NASA FIRMS MODIS C6.1          │
│                              (free, no API key needed)      │
└─────────────────────────────────────────────────────────────┘
```

### Stack
| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| Map | MapLibre GL JS (free, no token needed) |
| Styling | Tailwind CSS + CSS custom properties |
| Backend | FastAPI (async), Python 3.12 |
| HTTP client | httpx (async) |
| Data source | NASA FIRMS MODIS Collection 6.1 |
| Container | Docker + Docker Compose |
| Frontend server | Nginx (production) |

---

## 🚀 Quick Start

### Prerequisites
- Docker ≥ 24
- Docker Compose v2

### Run it

```bash
git clone <repo-url>
cd event-intelligence-dashboard
docker compose up --build
```

Open **http://localhost:3000** — fire data loads automatically on first visit.

> **First build:** ~2–3 minutes (npm install + pip install). Subsequent starts: ~10 seconds.

---

## 🗺️ Features

### Map
- **Interactive dark globe** with CartoDB Dark Matter basemap (free, no API key)
- **Color-coded fires** by confidence: 🔴 High · 🟠 Nominal · 🟡 Low
- **Size-coded fires** by Fire Radiative Power (FRP in megawatts)
- **Click any fire** for a detail popup with brightness, FRP, satellite, time, coordinates
- **Fly-to animation** when selecting a fire from the list

### Controls
- **13 region filters** — including Global (all regions at once)
- **1–7 day range** — how many days of satellite passes to include
- **Confidence filter** — filter to only nominal/high confidence detections
- **Top Fires list** — top 100 most intense fires by FRP, click to fly to location

### Stats Bar
Shows live aggregate metrics: total fire count, total FRP output (megawatts), max single-fire FRP, % high-confidence, % night detections.

---

## 🔌 API Reference

Base URL: `http://localhost:8000`

### `GET /api/fires`
Fetch active fire events.

| Parameter | Type | Default | Description |
|---|---|---|---|
| `regions` | string | `global` | Comma-separated region keys |
| `days` | int | `1` | Days of data (1–7) |
| `limit` | int | `5000` | Max events returned |
| `min_confidence` | string | — | `low`, `nominal`, or `high` |

**Valid region keys:** `global`, `usa`, `canada`, `alaska`, `central_america`, `south_america`, `europe`, `north_africa`, `southern_africa`, `russia_asia`, `south_asia`, `southeast_asia`, `australia`

**Example:**
```bash
curl "http://localhost:8000/api/fires?regions=usa,europe&days=2&min_confidence=nominal"
```

**Response:**
```json
{
  "events": [
    {
      "id": "usa_0_2024-07-15_1430_34.5678",
      "latitude": 34.5678,
      "longitude": -118.2345,
      "brightness": 342.7,
      "frp": 87.3,
      "confidence": "high",
      "acq_date": "2024-07-15",
      "acq_time": "1430",
      "satellite": "Terra",
      "daynight": "D",
      "region": "USA"
    }
  ],
  "total": 1247,
  "fetched_at": "2024-07-15T14:32:00Z",
  "regions_fetched": ["USA", "Europe"],
  "cache_hit": false
}
```

### `GET /api/regions`
List all available regions.

### `GET /health`
Health check endpoint.

---

## 🔥 Data Source

**NASA FIRMS (Fire Information for Resource Management System)**
- Satellite: Terra & Aqua MODIS (Collection 6.1)
- Latency: ~3 hours behind real-time
- Resolution: 1km² per detection
- Free access, no API key required for CSV endpoints
- More: https://firms.modaps.eosdis.nasa.gov/

**Key fields:**
- **FRP** (Fire Radiative Power, MW) — energy output of the fire
- **Brightness** (Kelvin) — thermal brightness of the pixel
- **Confidence** — algorithm confidence: low / nominal / high

---

## ⚙️ Configuration

### Backend caching
Edit `CACHE_TTL_SECONDS` in `backend/main.py` (default: 300s = 5 min).  
NASA FIRMS data updates ~every 3 hours, so caching aggressively is fine.

### Environment variables
No required environment variables. All config is in source.

---

## 📁 Project Structure

```
event-intelligence-dashboard/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── main.py              # FastAPI app + FIRMS fetcher
└── frontend/
    ├── Dockerfile
    ├── nginx.conf            # API proxy + SPA routing
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── index.html
    └── src/
        ├── main.tsx
        ├── App.tsx
        ├── index.css
        ├── types.ts
        ├── hooks/
        │   └── useFireData.ts
        └── components/
            ├── FireMap.tsx   # MapLibre GL rendering
            ├── Header.tsx
            ├── Sidebar.tsx   # Controls + fire list
            └── StatsBar.tsx
```

---

## 🛠️ Local Development (without Docker)

**Backend:**
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev   # proxies /api → localhost:8000
```

---

## 📷 Screenshot
<img width="956" height="503" alt="image" src="https://github.com/user-attachments/assets/c85e1045-332a-4c58-8fba-3d670728c6dc" />

---

## 📄 License

MIT — use freely, attribution appreciated.

Data provided by NASA FIRMS under their open data policy.
