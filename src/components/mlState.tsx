import { useState, type ReactNode } from "react"
import { Button, Panel, Spinner, useLoad } from "./ui"
import type { MlError } from "../services/ml"

/** useLoad that keeps the ML error code, so each failure can say how to fix it. */
export function useMl<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [n, setN] = useState(0)
  const s = useLoad<{ data?: T; error?: MlError }>(
    () =>
      fn().then(
        (data) => ({ data }),
        (error: MlError) => ({ error }),
      ),
    [...deps, n],
  )
  const r = s.status === "ready" ? s.data : undefined
  return { data: r?.data, error: r?.error, retry: () => setN(n + 1) }
}

export function MlProblem({ error, retry }: { error?: MlError; retry: () => void }) {
  if (!error)
    return (
      <Panel>
        <Spinner label="Loading…" />
      </Panel>
    )
  const code = error.code?.toUpperCase()
  const [title, help]: [string, ReactNode] =
    code === "ML_UNAVAILABLE"
      ? ["The forecasting service is not running", <>Start it in the ML repo: <code className="break-all">python scripts/start_api.py</code></>]
      : code === "REPLAY_UNAVAILABLE"
        ? ["The replay data has not been built yet", <>In the ML repo, run: <code className="break-all">python scripts/train_final.py</code></>]
        : ["Could not load data", error.message]
  return (
    <Panel>
      <div role="alert" className="space-y-2 text-sm">
        <p className="font-semibold">⚠ {title}</p>
        <p className="text-muted">{help}</p>
        <Button size="sm" variant="secondary" onClick={retry}>
          Try again
        </Button>
      </div>
    </Panel>
  )
}
