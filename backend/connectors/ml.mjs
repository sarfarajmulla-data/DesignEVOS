// Read-only gateway to the EVOS ML service (Python, FastAPI).
// The browser only ever talks to this backend; the ML address stays server-side.

const ROUTES = [
  [/^health$/, () => "/health"],
  [/^(model|coverage|evaluation|stations)$/, (m) => `/v1/${m[1]}`],
  [/^(stations|replay)\/([A-Za-z0-9:_-]{1,64})$/, (m) => `/v1/${m[1]}/${m[2]}`],
]

export function mlUpstreamPath(path) {
  for (const [pattern, build] of ROUTES) {
    const match = path.match(pattern)
    if (match) return build(match)
  }
  return null
}

export async function fetchMl(path, search = "", fetcher = fetch) {
  const upstream = mlUpstreamPath(path)
  if (!upstream) {
    return { status: 404, body: { error: { code: "NOT_FOUND", message: "Route not found" } } }
  }
  const base = (process.env.EVOS_ML_URL || "http://127.0.0.1:8000").replace(/\/$/, "")
  try {
    const response = await fetcher(`${base}${upstream}${search}`, {
      signal: AbortSignal.timeout(15_000),
    })
    const body = await response.json()
    if (response.ok) return { status: 200, body }
    const detail = body?.detail
    return {
      status: response.status,
      body: {
        error: {
          code: detail?.code || "ML_REQUEST_FAILED",
          message: detail?.message || "The ML service rejected the request",
        },
      },
    }
  } catch {
    return {
      status: 502,
      body: {
        error: { code: "ML_UNAVAILABLE", message: "The forecasting service is not reachable" },
      },
    }
  }
}
