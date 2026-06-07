import { RefreshCw, Flame, Wifi } from 'lucide-react'

interface Props {
  loading: boolean
  total: number
  fetchedAt: string | null
  cacheHit: boolean
  onRefresh: () => void
}

export function Header({ loading, total, fetchedAt, cacheHit, onRefresh }: Props) {
  const formattedTime = fetchedAt
    ? new Date(fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null

  return (
    <header style={{
      background: 'var(--bg-panel)',
      borderBottom: '1px solid var(--border)',
      padding: '0 20px',
      height: 56,
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      flexShrink: 0,
      zIndex: 20,
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8,
          background: 'linear-gradient(135deg, var(--accent-fire), var(--accent-ember))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 12px var(--accent-fire-glow)',
        }}>
          <Flame size={18} color="#fff" strokeWidth={2.5} />
        </div>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 15, letterSpacing: '-0.02em', lineHeight: 1 }}>
            EVENT INTELLIGENCE
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--text-muted)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            Active Fire Dashboard
          </div>
        </div>
      </div>

      <div style={{ flex: 1 }} />

      {/* Status */}
      {fetchedAt && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%',
            background: cacheHit ? 'var(--accent-ember)' : 'var(--accent-cool)',
            boxShadow: `0 0 6px ${cacheHit ? 'var(--accent-ember)' : 'var(--accent-cool)'}`,
          }} />
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-secondary)' }}>
            {cacheHit ? 'CACHED' : 'LIVE'} · {formattedTime}
          </span>
        </div>
      )}

      {/* Event count */}
      {total > 0 && (
        <div style={{
          background: 'var(--accent-fire-glow)', border: '1px solid var(--accent-fire)',
          borderRadius: 20, padding: '3px 12px',
          fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--accent-fire-bright)',
          fontWeight: 700,
        }}>
          {total.toLocaleString()} FIRES
        </div>
      )}

      {/* Data source badge */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)' }}>
        <Wifi size={12} />
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.06em' }}>
          NASA FIRMS MODIS C6.1
        </span>
      </div>

      {/* Refresh */}
      <button
        onClick={onRefresh}
        disabled={loading}
        style={{
          background: 'var(--bg-card)', border: '1px solid var(--border-bright)',
          borderRadius: 6, padding: '6px 14px', cursor: loading ? 'not-allowed' : 'pointer',
          display: 'flex', alignItems: 'center', gap: 6,
          color: loading ? 'var(--text-muted)' : 'var(--text-primary)',
          fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 13,
          transition: 'all 0.15s',
        }}
      >
        <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
        Refresh
      </button>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </header>
  )
}
