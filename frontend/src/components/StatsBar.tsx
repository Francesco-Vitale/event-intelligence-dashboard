import type { FireEvent } from '../types'

interface Props {
  events: FireEvent[]
  regions: string[]
}

export function StatsBar({ events, regions }: Props) {
  if (events.length === 0) return null

  const totalFRP = events.reduce((s, e) => s + e.frp, 0)
  const maxFRP = Math.max(...events.map(e => e.frp))
  const highConfidence = events.filter(e => e.confidence.toLowerCase() === 'high').length
  const nightFires = events.filter(e => e.daynight === 'N').length
  const pctHigh = Math.round((highConfidence / events.length) * 100)

  const stats = [
    { label: 'TOTAL FIRES', value: events.length.toLocaleString(), color: 'var(--accent-fire-bright)' },
    { label: 'TOTAL FRP', value: `${(totalFRP / 1000).toFixed(1)}k MW`, color: 'var(--accent-ember)' },
    { label: 'MAX FRP', value: `${maxFRP.toFixed(0)} MW`, color: '#ff2244' },
    { label: 'HIGH CONF.', value: `${pctHigh}%`, color: '#ff2244' },
    { label: 'NIGHT', value: `${Math.round((nightFires / events.length) * 100)}%`, color: 'var(--accent-cool)' },
    { label: 'REGIONS', value: regions.length > 2 ? `${regions.length} areas` : regions.join(', '), color: 'var(--text-secondary)' },
  ]

  return (
    <div style={{
      position: 'absolute', bottom: 0, left: 0, right: 0,
      background: 'rgba(13,16,23,0.92)', borderTop: '1px solid var(--border)',
      backdropFilter: 'blur(12px)',
      display: 'flex', alignItems: 'center',
      padding: '0 20px', height: 44, gap: 4, zIndex: 4,
    }}>
      {stats.map(({ label, value, color }, i) => (
        <div key={label} style={{ display: 'flex', alignItems: 'center', gap: i < stats.length - 1 ? 0 : 0 }}>
          <div style={{ padding: '0 16px', textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.1em', marginBottom: 2 }}>
              {label}
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color }}>
              {value}
            </div>
          </div>
          {i < stats.length - 1 && (
            <div style={{ width: 1, height: 24, background: 'var(--border)', flexShrink: 0 }} />
          )}
        </div>
      ))}
    </div>
  )
}
