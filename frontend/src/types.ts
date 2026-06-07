export interface FireEvent {
  id: string
  latitude: number
  longitude: number
  brightness: number
  scan: number
  track: number
  acq_date: string
  acq_time: string
  satellite: string
  confidence: string
  frp: number
  daynight: string
  region: string
}

export interface FireEventResponse {
  events: FireEvent[]
  total: number
  fetched_at: string
  regions_fetched: string[]
  cache_hit: boolean
}

export interface Region {
  key: string
  name: string
}

export type ConfidenceFilter = 'all' | 'low' | 'nominal' | 'high'
export type DayRange = 1 | 2 | 3 | 7
