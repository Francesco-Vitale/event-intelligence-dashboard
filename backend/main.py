import asyncio
import csv
import io
import json
import logging
import os
from datetime import datetime
from pathlib import Path
from typing import List, Optional

import httpx
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

SEED_PATH = Path(__file__).parent / "seed_fires.json"

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Event Intelligence Dashboard API",
    description="Real-time wildfire active fire data from NASA FIRMS",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# NASA FIRMS base URL — public CSV endpoint, no key required for MODIS
FIRMS_BASE_URL = "https://firms.modaps.eosdis.nasa.gov/data/active_fire/modis-c6.1/csv"

# Regions available for fetching
REGIONS = {
    "Global": "MODIS_C6_1_Global",
    "USA": "MODIS_C6_1_USA_contiguous_and_Hawaii",
    "Canada": "MODIS_C6_1_Canada",
    "Alaska": "MODIS_C6_1_Alaska",
    "Central_America": "MODIS_C6_1_Central_America",
    "South_America": "MODIS_C6_1_South_America",
    "Europe": "MODIS_C6_1_Europe",
    "North_and_Central_Africa": "MODIS_C6_1_North_and_Central_Africa",
    "Southern_Africa": "MODIS_C6_1_Southern_Africa",
    "Russia_and_Asia": "MODIS_C6_1_Russia_and_Asia",
    "South_Asia": "MODIS_C6_1_South_Asia",
    "SouthEast_Asia": "MODIS_C6_1_SouthEast_Asia",
    "Australia_and_New_Zealand": "MODIS_C6_1_Australia_and_New_Zealand",
}

_cache: dict = {}
CACHE_TTL_SECONDS = 300  # 5 minutes


class FireEvent(BaseModel):
    id: str
    latitude: float
    longitude: float
    brightness: float
    scan: float
    track: float
    acq_date: str
    acq_time: str
    satellite: str
    confidence: str
    frp: float  # Fire Radiative Power (MW)
    daynight: str
    region: str


class FireEventResponse(BaseModel):
    events: List[FireEvent]
    total: int
    fetched_at: str
    regions_fetched: List[str]
    cache_hit: bool


def load_seed_events(region_name: str) -> List[FireEvent]:
    """Return seed data filtered by region (or all if global)."""
    if not SEED_PATH.exists():
        return []
    try:
        raw = json.loads(SEED_PATH.read_text())
        events = []
        for item in raw:
            if region_name == "Global" or item.get("region") == region_name:
                try:
                    events.append(FireEvent(**item))
                except Exception:
                    continue
        logger.info(f"Loaded {len(events)} seed events for {region_name}")
        return events
    except Exception as e:
        logger.warning(f"Could not load seed data: {e}")
        return []


async def fetch_region_csv(client: httpx.AsyncClient, region_key: str, region_name: str, days: int = 1) -> List[FireEvent]:
    dataset = FIRMS_REGIONS[region_key]
    url = f"{FIRMS_BASE_URL}/{dataset}_{days}d.csv"
    logger.info(f"Fetching {region_name} from {url}")

    try:
        response = await client.get(url, timeout=30.0)
        response.raise_for_status()
    except (httpx.HTTPStatusError, httpx.RequestError) as e:
        logger.warning(f"FIRMS fetch failed for {region_name}: {e} — using seed data")
        return load_seed_events(region_name)

    events = []
    content = response.text
    reader = csv.DictReader(io.StringIO(content))

    for i, row in enumerate(reader):
        try:
            event = FireEvent(
                id=f"{region_key}_{i}_{row.get('acq_date', '')}_{row.get('acq_time', '')}_{row.get('latitude', '')}",
                latitude=float(row["latitude"]),
                longitude=float(row["longitude"]),
                brightness=float(row.get("brightness", 0)),
                scan=float(row.get("scan", 0)),
                track=float(row.get("track", 0)),
                acq_date=row.get("acq_date", ""),
                acq_time=row.get("acq_time", ""),
                satellite=row.get("satellite", ""),
                confidence=row.get("confidence", ""),
                frp=float(row.get("frp", 0)),
                daynight=row.get("daynight", ""),
                region=region_name,
            )
            events.append(event)
        except (KeyError, ValueError) as e:
            logger.debug(f"Skipping malformed row: {e}")
            continue

    if not events:
        logger.warning(f"Empty response from FIRMS for {region_name}, using seed data")
        return load_seed_events(region_name)

    logger.info(f"Parsed {len(events)} fire events for {region_name}")
    return events


# Map short region keys to FIRMS dataset names
FIRMS_REGIONS = {
    "global": "MODIS_C6_1_Global",
    "usa": "MODIS_C6_1_USA_contiguous_and_Hawaii",
    "canada": "MODIS_C6_1_Canada",
    "alaska": "MODIS_C6_1_Alaska",
    "central_america": "MODIS_C6_1_Central_America",
    "south_america": "MODIS_C6_1_South_America",
    "europe": "MODIS_C6_1_Europe",
    "north_africa": "MODIS_C6_1_North_and_Central_Africa",
    "southern_africa": "MODIS_C6_1_Southern_Africa",
    "russia_asia": "MODIS_C6_1_Russia_and_Asia",
    "south_asia": "MODIS_C6_1_South_Asia",
    "southeast_asia": "MODIS_C6_1_SouthEast_Asia",
    "australia": "MODIS_C6_1_Australia_and_New_Zealand",
}

REGION_DISPLAY_NAMES = {
    "global": "Global",
    "usa": "USA",
    "canada": "Canada",
    "alaska": "Alaska",
    "central_america": "Central America",
    "south_america": "South America",
    "europe": "Europe",
    "north_africa": "North & Central Africa",
    "southern_africa": "Southern Africa",
    "russia_asia": "Russia & Asia",
    "south_asia": "South Asia",
    "southeast_asia": "Southeast Asia",
    "australia": "Australia & New Zealand",
}


@app.get("/health")
async def health():
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}


@app.get("/api/fires", response_model=FireEventResponse)
async def get_fires(
    regions: Optional[str] = Query(
        default="global",
        description="Comma-separated region keys. Options: global, usa, canada, alaska, central_america, south_america, europe, north_africa, southern_africa, russia_asia, south_asia, southeast_asia, australia",
    ),
    days: int = Query(default=1, ge=1, le=7, description="Days of data (1-7)"),
    limit: int = Query(default=5000, ge=1, le=50000, description="Max events to return"),
    min_confidence: Optional[str] = Query(default=None, description="Filter by confidence: low, nominal, high"),
):
    region_keys = [r.strip().lower() for r in regions.split(",")]
    invalid = [r for r in region_keys if r not in FIRMS_REGIONS]
    if invalid:
        raise HTTPException(status_code=400, detail=f"Invalid region(s): {invalid}. Valid: {list(FIRMS_REGIONS.keys())}")

    cache_key = f"{','.join(sorted(region_keys))}_{days}_{min_confidence}"
    now = datetime.utcnow()

    if cache_key in _cache:
        cached_data, cached_at = _cache[cache_key]
        if (now - cached_at).total_seconds() < CACHE_TTL_SECONDS:
            events = cached_data[:limit]
            return FireEventResponse(
                events=events,
                total=len(events),
                fetched_at=cached_at.isoformat() + "Z",
                regions_fetched=[REGION_DISPLAY_NAMES[r] for r in region_keys],
                cache_hit=True,
            )

    async with httpx.AsyncClient() as client:
        tasks = [fetch_region_csv(client, key, REGION_DISPLAY_NAMES[key], days) for key in region_keys]
        results = await asyncio.gather(*tasks, return_exceptions=True)

    all_events: List[FireEvent] = []
    for result in results:
        if isinstance(result, Exception):
            logger.error(f"Task error: {result}")
        elif isinstance(result, list):
            all_events.extend(result)

    # Optional confidence filter
    if min_confidence:
        confidence_rank = {"low": 0, "nominal": 1, "high": 2}
        min_rank = confidence_rank.get(min_confidence.lower(), 0)
        all_events = [
            e for e in all_events
            if confidence_rank.get(e.confidence.lower(), 0) >= min_rank
        ]

    # Sort by FRP descending (most intense fires first)
    all_events.sort(key=lambda e: e.frp, reverse=True)

    _cache[cache_key] = (all_events, now)

    events = all_events[:limit]
    return FireEventResponse(
        events=events,
        total=len(events),
        fetched_at=now.isoformat() + "Z",
        regions_fetched=[REGION_DISPLAY_NAMES[r] for r in region_keys],
        cache_hit=False,
    )


@app.get("/api/regions")
async def get_regions():
    return {
        "regions": [
            {"key": k, "name": v}
            for k, v in REGION_DISPLAY_NAMES.items()
        ]
    }


@app.get("/api/stats")
async def get_stats():
    """Return aggregate stats from cached data if available."""
    total_cached = sum(len(v[0]) for v in _cache.values())
    return {
        "cached_regions": len(_cache),
        "total_cached_events": total_cached,
        "cache_ttl_seconds": CACHE_TTL_SECONDS,
    }
