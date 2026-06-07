import { useEffect, useRef, useCallback } from 'react'
import maplibregl from 'maplibre-gl'
import type { FireEvent } from '../types'

interface Props {
  events: FireEvent[]
  loading: boolean
  selectedFire: FireEvent | null
  onSelectFire: (fire: FireEvent | null) => void
  hasLoaded: boolean
}

function getColor(confidence: string): string {
  switch (confidence.toLowerCase()) {
    case 'high': return '#ff2244'
    case 'nominal': return '#ff8c00'
    case 'low': return '#ffcc00'
    default: return '#ff4d00'
  }
}

function frpToRadius(frp: number): number {
  if (frp <= 0) return 4
  if (frp < 10) return 5
  if (frp < 50) return 7
  if (frp < 200) return 10
  if (frp < 500) return 14
  return 18
}

function buildPopupHTML(fire: FireEvent): string {
  const confidenceColor = getColor(fire.confidence)
  const time = fire.acq_time.padStart(4, '0')
  const timeFormatted = `${time.slice(0, 2)}:${time.slice(2)}`

  return `
    <div style="padding:14px 16px;font-family:var(--font-display)">
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
        <div style="width:10px;height:10px;border-radius:50%;background:${confidenceColor};box-shadow:0 0 8px ${confidenceColor};flex-shrink:0"></div>
        <span style="font-weight:700;font-size:13px;color:var(--text-primary)">${fire.region}</span>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;font-size:11px">
        <div>
          <div style="color:var(--text-muted);font-family:var(--font-mono);font-size:9px;letter-spacing:0.08em;margin-bottom:2px">FRP</div>
          <div style="color:var(--accent-fire-bright);font-family:var(--font-mono);font-weight:700">${fire.frp.toFixed(1)} MW</div>
        </div>
        <div>
          <div style="color:var(--text-muted);font-family:var(--font-mono);font-size:9px;letter-spacing:0.08em;margin-bottom:2px">BRIGHTNESS</div>
          <div style="color:var(--text-primary);font-family:var(--font-mono)">${fire.brightness.toFixed(1)} K</div>
        </div>
        <div>
          <div style="color:var(--text-muted);font-family:var(--font-mono);font-size:9px;letter-spacing:0.08em;margin-bottom:2px">CONFIDENCE</div>
          <div style="color:${confidenceColor};font-family:var(--font-mono);font-weight:700;text-transform:uppercase">${fire.confidence}</div>
        </div>
        <div>
          <div style="color:var(--text-muted);font-family:var(--font-mono);font-size:9px;letter-spacing:0.08em;margin-bottom:2px">TIME (UTC)</div>
          <div style="color:var(--text-primary);font-family:var(--font-mono)">${fire.acq_date} ${timeFormatted}</div>
        </div>
        <div>
          <div style="color:var(--text-muted);font-family:var(--font-mono);font-size:9px;letter-spacing:0.08em;margin-bottom:2px">SATELLITE</div>
          <div style="color:var(--text-primary);font-family:var(--font-mono)">${fire.satellite}</div>
        </div>
        <div>
          <div style="color:var(--text-muted);font-family:var(--font-mono);font-size:9px;letter-spacing:0.08em;margin-bottom:2px">DAY/NIGHT</div>
          <div style="color:var(--text-primary);font-family:var(--font-mono)">${fire.daynight === 'D' ? '☀️ Day' : '🌙 Night'}</div>
        </div>
      </div>
      <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border);font-family:var(--font-mono);font-size:9px;color:var(--text-muted)">
        ${fire.latitude.toFixed(4)}°, ${fire.longitude.toFixed(4)}°
      </div>
    </div>
  `
}

export function FireMap({ events, loading, selectedFire, onSelectFire }: Props) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const popupRef = useRef<maplibregl.Popup | null>(null)
  const markersRef = useRef<maplibregl.Marker[]>([])

  // Init map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          'carto-dark': {
            type: 'raster',
            tiles: [
              'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
              'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
              'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
            ],
            tileSize: 256,
            attribution: '© CartoDB © OpenStreetMap',
            maxzoom: 19,
          },
        },
        layers: [{ id: 'carto-dark-layer', type: 'raster', source: 'carto-dark' }],
      },
      center: [0, 20],
      zoom: 2,
      minZoom: 1,
      maxZoom: 16,
      attributionControl: false,
    })

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Render fire markers when events change
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    // Clear existing markers
    markersRef.current.forEach(m => m.remove())
    markersRef.current = []

    if (popupRef.current) {
      popupRef.current.remove()
      popupRef.current = null
    }

    if (events.length === 0) return

    // Use canvas-based rendering for performance at scale
    // For very large datasets, we use a GeoJSON source + circle layer
    const geojson: GeoJSON.FeatureCollection = {
      type: 'FeatureCollection',
      features: events.map(e => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [e.longitude, e.latitude] },
        properties: {
          id: e.id,
          confidence: e.confidence,
          frp: e.frp,
          brightness: e.brightness,
          region: e.region,
          satellite: e.satellite,
          acq_date: e.acq_date,
          acq_time: e.acq_time,
          daynight: e.daynight,
          latitude: e.latitude,
          longitude: e.longitude,
          color: getColor(e.confidence),
          radius: frpToRadius(e.frp),
        },
      })),
    }

    const addLayers = () => {
      // Remove old layers/sources
      if (map.getLayer('fire-glow')) map.removeLayer('fire-glow')
      if (map.getLayer('fire-dots')) map.removeLayer('fire-dots')
      if (map.getLayer('fire-dots-high')) map.removeLayer('fire-dots-high')
      if (map.getSource('fires')) map.removeSource('fires')

      map.addSource('fires', { type: 'geojson', data: geojson })

      // Glow layer (blurred, for ambiance)
      map.addLayer({
        id: 'fire-glow',
        type: 'circle',
        source: 'fires',
        paint: {
          'circle-radius': ['*', ['get', 'radius'], 2.5],
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.12,
          'circle-blur': 1,
        },
      })

      // Base dot layer
      map.addLayer({
        id: 'fire-dots',
        type: 'circle',
        source: 'fires',
        paint: {
          'circle-radius': ['get', 'radius'],
          'circle-color': ['get', 'color'],
          'circle-opacity': 0.85,
          'circle-stroke-width': 0.5,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-opacity': 0.3,
        },
      })

      // High-confidence overlay dots
      map.addLayer({
        id: 'fire-dots-high',
        type: 'circle',
        source: 'fires',
        filter: ['==', ['get', 'confidence'], 'high'],
        paint: {
          'circle-radius': 3,
          'circle-color': '#ffffff',
          'circle-opacity': 0.6,
        },
      })

      // Click handler
      map.on('click', 'fire-dots', (e) => {
        if (!e.features || e.features.length === 0) return
        const props = e.features[0].properties as FireEvent & { latitude: number; longitude: number }
        onSelectFire(props as unknown as FireEvent)

        if (popupRef.current) popupRef.current.remove()
        popupRef.current = new maplibregl.Popup({ offset: 12, closeButton: true })
          .setLngLat([props.longitude, props.latitude])
          .setHTML(buildPopupHTML(props as unknown as FireEvent))
          .addTo(map)
      })

      // Cursor
      map.on('mouseenter', 'fire-dots', () => { map.getCanvas().style.cursor = 'crosshair' })
      map.on('mouseleave', 'fire-dots', () => { map.getCanvas().style.cursor = '' })
    }

    if (map.isStyleLoaded()) {
      addLayers()
    } else {
      map.once('load', addLayers)
    }
  }, [events, onSelectFire])

  // Fly to selected fire
  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedFire) return
    map.flyTo({
      center: [selectedFire.longitude, selectedFire.latitude],
      zoom: Math.max(map.getZoom(), 6),
      duration: 800,
      essential: true,
    })
    if (popupRef.current) popupRef.current.remove()
    popupRef.current = new maplibregl.Popup({ offset: 12, closeButton: true })
      .setLngLat([selectedFire.longitude, selectedFire.latitude])
      .setHTML(buildPopupHTML(selectedFire))
      .addTo(map)
  }, [selectedFire])

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      {/* Loading overlay */}
      {loading && (
        <div style={{
          position: 'absolute', inset: 0, background: 'rgba(8,10,15,0.65)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          zIndex: 5, backdropFilter: 'blur(2px)',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div style={{ position: 'relative', width: 64, height: 64 }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  position: 'absolute', inset: i * 10,
                  borderRadius: '50%',
                  border: `2px solid var(--accent-fire)`,
                  opacity: 1 - i * 0.25,
                  animation: `pulse-fire 1.4s ease-in-out ${i * 0.2}s infinite`,
                }} />
              ))}
              <div style={{
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: 24,
              }}>🔥</div>
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text-secondary)', letterSpacing: '0.1em' }}>
              FETCHING FIRE DATA...
            </div>
          </div>
        </div>
      )}

      {/* Legend */}
      <div style={{
        position: 'absolute', top: 16, right: 56,
        background: 'rgba(13,16,23,0.9)', border: '1px solid var(--border)',
        borderRadius: 8, padding: '10px 14px',
        backdropFilter: 'blur(8px)', zIndex: 4,
      }}>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 8 }}>
          CONFIDENCE
        </div>
        {[
          { label: 'High', color: '#ff2244' },
          { label: 'Nominal', color: '#ff8c00' },
          { label: 'Low', color: '#ffcc00' },
        ].map(({ label, color }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 5 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, boxShadow: `0 0 5px ${color}` }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>{label}</span>
          </div>
        ))}
        <div style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 8 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 6 }}>
            FRP (MW)
          </div>
          {[
            { label: '< 10', size: 5 },
            { label: '10–50', size: 7 },
            { label: '50–200', size: 10 },
            { label: '> 200', size: 14 },
          ].map(({ label, size }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 4 }}>
              <div style={{
                width: size, height: size, borderRadius: '50%',
                background: 'var(--accent-fire)', flexShrink: 0,
                boxShadow: '0 0 4px var(--accent-fire)',
                margin: `0 ${(14 - size) / 2}px`,
              }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-secondary)' }}>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
