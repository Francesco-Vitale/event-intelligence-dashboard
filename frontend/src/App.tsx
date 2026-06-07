import { useState, useEffect, useCallback } from 'react'
import { useFireData } from './hooks/useFireData'
import { FireMap } from './components/FireMap'
import { Sidebar } from './components/Sidebar'
import { Header } from './components/Header'
import { StatsBar } from './components/StatsBar'
import type { ConfidenceFilter, DayRange, FireEvent } from './types'

const DEFAULT_REGIONS = ['global']

export default function App() {
  const { data, loading, error, fetchFires } = useFireData()
  const [selectedRegions, setSelectedRegions] = useState<string[]>(DEFAULT_REGIONS)
  const [days, setDays] = useState<DayRange>(1)
  const [confidence, setConfidence] = useState<ConfidenceFilter>('all')
  const [selectedFire, setSelectedFire] = useState<FireEvent | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [hasLoaded, setHasLoaded] = useState(false)

  const load = useCallback(() => {
    fetchFires(selectedRegions, days, confidence)
    setHasLoaded(true)
  }, [selectedRegions, days, confidence, fetchFires])

  // Auto-load on mount
  useEffect(() => {
    load()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg-deep)', overflow: 'hidden' }}>
      <Header
        loading={loading}
        total={data?.total ?? 0}
        fetchedAt={data?.fetched_at ?? null}
        cacheHit={data?.cache_hit ?? false}
        onRefresh={load}
      />

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
        {/* Sidebar */}
        <Sidebar
          open={sidebarOpen}
          onToggle={() => setSidebarOpen(o => !o)}
          selectedRegions={selectedRegions}
          onRegionsChange={setSelectedRegions}
          days={days}
          onDaysChange={setDays}
          confidence={confidence}
          onConfidenceChange={setConfidence}
          onApply={load}
          loading={loading}
          events={data?.events ?? []}
          selectedFire={selectedFire}
          onSelectFire={setSelectedFire}
        />

        {/* Map */}
        <div style={{ flex: 1, position: 'relative' }}>
          <FireMap
            events={data?.events ?? []}
            loading={loading}
            selectedFire={selectedFire}
            onSelectFire={setSelectedFire}
            hasLoaded={hasLoaded}
          />

          {/* Stats bar at bottom of map */}
          {data && (
            <StatsBar
              events={data.events}
              regions={data.regions_fetched}
            />
          )}

          {/* Error overlay */}
          {error && (
            <div style={{
              position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'rgba(8,10,15,0.85)', zIndex: 10
            }}>
              <div style={{
                background: 'var(--bg-card)', border: '1px solid var(--accent-high)',
                borderRadius: 12, padding: '32px 40px', textAlign: 'center', maxWidth: 420
              }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>⚠️</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18, marginBottom: 8 }}>
                  Failed to fetch fire data
                </div>
                <div style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)', fontSize: 12, marginBottom: 20 }}>
                  {error}
                </div>
                <button
                  onClick={load}
                  style={{
                    background: 'var(--accent-fire)', color: '#fff', border: 'none',
                    borderRadius: 6, padding: '10px 24px', cursor: 'pointer',
                    fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14
                  }}
                >
                  Retry
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
