// Typed client for the ML service, reached through the EVOS backend (/api/v1/ml).
// Nothing here feeds the depot simulation: it is a different quantity at a different site.

export interface ForecastPoint {
  horizon_minutes: 15 | 30 | 45 | 60
  interval_start: string
  power_kw: number
  actual_kw: number
  previous_day_kw: number
}

export interface Replay {
  station_id: string
  dataset: string
  issue_time: string
  available: { from: string; to: string }
  history: { interval_start: string; power_kw: number }[]
  forecast: ForecastPoint[]
}

export interface Station {
  station_id: string
  name: string | null
  latitude: number | null
  longitude: number | null
  state: string | null
  city: string | null
  operator: string | null
  max_rated_power_kw: number | null
  attribution: string | null
  licence: string | null
  source_last_update: string | null
  forecast_status: string
  connectors: { type: string | null; rated_power_kw: number | null; quantity: number | null }[]
}

export interface Metric {
  mae_kw: number
  rmse_kw: number
  wape_percent: number
  r2: number
}

export type HorizonKey = "15_min" | "30_min" | "45_min" | "60_min"
export type MethodKey =
  | "random_forest"
  | "linear_regression"
  | "previous_day"
  | "previous_week"
  | "persistence"

export interface Evaluation {
  model_name: string
  model_version: string
  target: string
  approval: { beats_baselines_on_test: boolean; operational: boolean; reason: string }
  test_period: unknown
  test: Record<
    MethodKey,
    {
      mae_ratio_vs_persistence: number
      pooled: Metric
      per_horizon: Record<HorizonKey, Metric>
      stations: Record<
        string,
        { mae_ratio_vs_persistence: number; horizons: Record<HorizonKey, Metric> }
      >
    }
  >
}

export interface Coverage {
  india: {
    registered_stations: number
    forecast_status_counts: Record<string, number>
    coverage_percent: number
    by_state: Record<string, number>
    last_sync: { synced_at: string; source_url: string } | null
  }
  research: { note: string; stations: Record<string, string> }
}

export class MlError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message)
  }
}

const BASE = `${(import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? ""}/api/v1/ml`

async function get<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE}/${path}`)
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw new MlError("ML_UNAVAILABLE", "The forecasting service is not reachable")
  const body = await response.json()
  if (!response.ok)
    throw new MlError(body?.error?.code ?? "ML_REQUEST_FAILED", body?.error?.message ?? "Request failed")
  return body as T
}

export const fetchReplay = (stationId: string, at?: string, hours = 24) =>
  get<Replay>(
    `replay/${stationId}?${new URLSearchParams({ ...(at && { at }), hours: String(hours) })}`,
  )

export const fetchEvaluation = () => get<Evaluation>("evaluation")
export const fetchCoverage = () => get<Coverage>("coverage")

let registry: Promise<Station[]> | null = null

/** Every registered Indian station. Loaded once; the registry changes only on a sync. */
export function fetchStations(): Promise<Station[]> {
  registry ??= (async () => {
    const all: Station[] = []
    for (let offset = 0; ; offset += 500) {
      const page = await get<{ total: number; stations: Station[] }>(
        `stations?limit=500&offset=${offset}`,
      )
      all.push(...page.stations)
      if (!page.stations.length || all.length >= page.total) return all
    }
  })().catch((error) => {
    registry = null
    throw error
  })
  return registry
}
