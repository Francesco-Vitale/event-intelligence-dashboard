import { useState, useCallback, useRef } from 'react'
import type { FireEventResponse, Region, ConfidenceFilter, DayRange } from '../types'

const API_BASE = '/api'

export function useFireData() {
  const [data, setData] = useState<FireEventResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const fetchFires = useCallback(async (
    regions: string[],
    days: DayRange,
    confidence: ConfidenceFilter,
    limit = 5000
  ) => {
    if (abortRef.current) abortRef.current.abort()
    abortRef.current = new AbortController()

    setLoading(true)
    setError(null)

    const params = new URLSearchParams({
      regions: regions.join(','),
      days: String(days),
      limit: String(limit),
    })
    if (confidence !== 'all') params.set('min_confidence', confidence)

    try {
      const res = await fetch(`${API_BASE}/fires?${params}`, {
        signal: abortRef.current.signal,
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `HTTP ${res.status}`)
      }
      const json: FireEventResponse = await res.json()
      setData(json)
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [])

  return { data, loading, error, fetchFires }
}

export async function fetchRegions(): Promise<Region[]> {
  const res = await fetch(`${API_BASE}/regions`)
  const json = await res.json()
  return json.regions
}
