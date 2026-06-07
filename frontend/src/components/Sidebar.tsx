import { useState } from 'react'
import { ChevronLeft, ChevronRight, SlidersHorizontal, List } from 'lucide-react'
import type { FireEvent, ConfidenceFilter, DayRange } from '../types'

const REGION_OPTIONS = [
  { key: 'global', label: 'Global' },
  { key: 'usa', label: 'USA' },
  { key: 'canada', label: 'Canada' },
  { key: 'alaska', label: 'Alaska' },
  { key: 'central_america', label: 'Central America' },
  { key: 'south_america', label: 'South America' },
  { key: 'europe', label: 'Europe' },
  { key: 'north_africa', label: 'N. & C. Africa' },
  { key: 'southern_africa', label: 'Southern Africa' },
  { key: 'russia_asia', label: 'Russia & Asia' },
  { key: 'south_asia', label: 'South Asia' },
  { key: 'southeast_asia', label: 'SE Asia' },
  { key: 'australia', label: 'Australia & NZ' },
]

interface Props {
  open: boolean
  onToggle: () => void
  selectedRegions: string[]
  onRegionsChange: (r: string[]) => void
  days: DayRange
  onDaysChange: (d: DayRange) => void
  confidence: ConfidenceFilter
  onConfidenceChange: (c: ConfidenceFilter) => void
  onApply: () => void
  loading: boolean
  events: FireEvent[]
  selectedFire: FireEvent | null
  onSelectFire: (f: FireEvent | null) => void
}

export function Sidebar({
  open, onToggle, selectedRegions, onRegionsChange,
  days, onDaysChange, confidence, onConfidenceChange,
  onApply, loading, events, selectedFire, onSelectFire,
}: Props) {
  const [tab, setTab] = useState<'controls' | 'list'>('controls')

  const toggleRegion = (key: string) => {
    if (key === 'global') {
      onRegionsChange(['global'])
      return
    }
    const without = selectedRegions.filter(r => r !== 'global')
    if (without.includes(key)) {
      const next = without.filter(r => r !== key)
      onRegionsChange(next.length === 0 ? ['global'] : next)
    } else {
      onRegionsChange([...without, key])
    }
  }

  const topFires = [...events].sort((a, b) => b.frp - a.frp).slice(0, 100)

  return (
    <>
      {/* Sidebar panel */}
      <div style={{
        width: open ? 280 : 0,
        minWidth: open ? 280 : 0,
        background: 'var(--bg-panel)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        transition: 'width 0.3s cubic-bezier(0.22, 1, 0.36, 1), min-width 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
        flexShrink: 0,
        zIndex: 15,
      }}>
        {open && (
          <>
            {/* Tabs */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border)' }}>
              {([['controls', SlidersHorizontal, 'FILTERS'], ['list', List, 'TOP FIRES']] as const).map(([t, Icon, label]) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  style={{
                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                    padding: '12px 0', border: 'none', cursor: 'pointer',
                    background: tab === t ? 'var(--bg-card)' : 'transparent',
                    borderBottom: tab === t ? '2px solid var(--accent-fire)' : '2px solid transparent',
                    color: tab === t ? 'var(--text-primary)' : 'var(--text-muted)',
                    fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.08em',
                    transition: 'all 0.15s',
                  }}
                >
                  <Icon size={12} />
                  {label}
                </button>
              ))}
            </div>

            {tab === 'controls' ? (
              <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
                {/* Regions */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.12em', color: 'var(--text-muted)', marginBottom: 10 }}>
                    REGIONS
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {REGION_OPTIONS.map(({ key, label }) => {
                      const active = selectedRegions.includes(key)
                      return (
                        <button
                          key={key}
                          onClick={() => toggleRegion(key)}
                          style={{
                            padding: '5px 10px', borderRadius: 4,
                            border: `1px solid ${active ? 'var(--accent-fire)' : 'var(--border)'}`,
                            background: active ? 'var(--accent-fire-glow)' : 'transparent',
                            color: active ? 'var(--accent-fire-bright)' : 'var(--text-secondary)',
                            fontFamily: 'var(--font-mono)', fontSize: 10, cursor: 'pointer',
                            transition: 'all 0.15s',
                          }}
                        >
                          {label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Days */}
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.12em', color: 'var(--text-muted)', marginBottom: 10 }}>
                    DATA RANGE
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {([1, 2, 3, 7] as DayRange[]).map(d => (
                      <button
                        key={d}
                        onClick={() => onDaysChange(d)}
                        style={{
                          flex: 1, padding: '7px 0', borderRadius: 4,
                          border: `1px solid ${days === d ? 'var(--accent-cool)' : 'var(--border)'}`,
                          background: days === d ? 'var(--accent-cool-dim)' : 'transparent',
                          color: days === d ? 'var(--accent-cool)' : 'var(--text-secondary)',
                          fontFamily: 'var(--font-mono)', fontSize: 11, cursor: 'pointer',
                          transition: 'all 0.15s',
                        }}
                      >
                        {d}d
                      </button>
                    ))}
                  </div>
                </div>

                {/* Confidence */}
                <div style={{ marginBottom: 24 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, letterSpacing: '0.12em', color: 'var(--text-muted)', marginBottom: 10 }}>
                    MIN. CONFIDENCE
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {(['all', 'low', 'nominal', 'high'] as ConfidenceFilter[]).map(c => {
                      const color = c === 'all' ? 'var(--text-secondary)' : c === 'high' ? '#ff2244' : c === 'nominal' ? '#ff8c00' : '#ffcc00'
                      const active = confidence === c
                      return (
                        <button
                          key={c}
                          onClick={() => onConfidenceChange(c)}
                          style={{
                            flex: 1, padding: '7px 2px', borderRadius: 4,
                            border: `1px solid ${active ? color : 'var(--border)'}`,
                            background: active ? `${color}22` : 'transparent',
                            color: active ? color : 'var(--text-muted)',
                            fontFamily: 'var(--font-mono)', fontSize: 9, cursor: 'pointer',
                            textTransform: 'uppercase', letterSpacing: '0.06em',
                            transition: 'all 0.15s',
                          }}
                        >
                          {c}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Apply */}
                <button
                  onClick={onApply}
                  disabled={loading}
                  style={{
                    width: '100%', padding: '12px 0', borderRadius: 6,
                    background: 'linear-gradient(135deg, var(--accent-fire), var(--accent-ember))',
                    border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
                    color: '#fff', fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14,
                    letterSpacing: '-0.01em',
                    boxShadow: '0 0 16px var(--accent-fire-glow)',
                    opacity: loading ? 0.6 : 1,
                    transition: 'all 0.15s',
                  }}
                >
                  {loading ? 'Loading...' : 'Fetch Fire Data'}
                </button>

                {/* Info note */}
                <div style={{
                  marginTop: 16, padding: '10px 12px',
                  background: 'var(--bg-card)', borderRadius: 6,
                  border: '1px solid var(--border)',
                }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                    Data from NASA FIRMS MODIS C6.1.<br />
                    FRP = Fire Radiative Power (megawatts).<br />
                    Cache TTL: 5 minutes.
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ flex: 1, overflowY: 'auto' }}>
                {topFires.length === 0 ? (
                  <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                    No fire data loaded
                  </div>
                ) : (
                  topFires.map((fire, i) => {
                    const isSelected = selectedFire?.id === fire.id
                    const color = fire.confidence.toLowerCase() === 'high' ? '#ff2244'
                      : fire.confidence.toLowerCase() === 'nominal' ? '#ff8c00' : '#ffcc00'

                    return (
                      <button
                        key={fire.id}
                        onClick={() => onSelectFire(isSelected ? null : fire)}
                        style={{
                          width: '100%', textAlign: 'left', padding: '10px 14px',
                          background: isSelected ? 'var(--bg-card-hover)' : 'transparent',
                          border: 'none', borderBottom: '1px solid var(--border)',
                          borderLeft: isSelected ? `3px solid var(--accent-fire)` : '3px solid transparent',
                          cursor: 'pointer', transition: 'all 0.1s',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', width: 20 }}>
                            #{i + 1}
                          </span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                              <div style={{ width: 6, height: 6, borderRadius: '50%', background: color, flexShrink: 0 }} />
                              <span style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 12, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {fire.region}
                              </span>
                            </div>
                            <div style={{ display: 'flex', gap: 12 }}>
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent-fire-bright)', fontWeight: 700 }}>
                                {fire.frp.toFixed(0)} MW
                              </span>
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                                {fire.latitude.toFixed(2)}°, {fire.longitude.toFixed(2)}°
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Toggle button */}
      <button
        onClick={onToggle}
        style={{
          position: 'absolute', left: open ? 280 : 0, top: '50%',
          transform: 'translateY(-50%)',
          zIndex: 16, width: 20, height: 48,
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderLeft: 'none', borderRadius: '0 6px 6px 0',
          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--text-muted)', transition: 'left 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {open ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
      </button>
    </>
  )
}
