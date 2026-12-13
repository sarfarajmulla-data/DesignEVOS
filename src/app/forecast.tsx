import { useState } from "react"
import { PageHeader } from "./Shell"
import { Badge, Button, Disclosure, Metric, Panel, Segmented, Tabs, inputCls } from "../components/ui"
import { C, TimeChart, type Series } from "../components/charts"
import { MlProblem, useMl } from "../components/mlState"
import { DepotProjection } from "../components/DepotProjection"
import { fetchEvaluation, fetchReplay, type Evaluation, type HorizonKey, type Replay } from "../services/ml"

const STATIONS = [
  ["A1", "taxi"], ["A2", "taxi"], ["A3", "bus depot"], ["A4", "bus depot"],
  ["A5", "residential"], ["A6", "residential"], ["A9", "heavy truck"], ["A10", "heavy truck"],
]
const STEP = 15 * 60_000

// Times are plain local strings. Doing the arithmetic as if UTC avoids any timezone or DST shift.
const ms = (s: string) => Date.parse(`${s}Z`)
const plain = (t: number) => new Date(t).toISOString().slice(0, 19)
const hm = (s: string) => s.slice(11, 16)
const day = (s: string) =>
  new Date(ms(s)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
const kw = (v: number) => `${Math.round(v).toLocaleString("en-IN")} kW`

export default function Forecasts() {
  const [tab, setTab] = useState<"ml" | "depot">("ml")
  return (
    <>
      <PageHeader source="Research model and depot simulation, labelled per tab" title="Load forecast" sub="A research model replayed on past station data, and a simulated projection for your depot." />
      <Tabs value={tab} onChange={setTab} tabs={[{ v: "ml", label: "Station forecast (ML)" }, { v: "depot", label: "Depot projection (simulation)" }]} />
      <div key={tab} role="tabpanel" className="swap mt-5">
        {tab === "ml" ? <StationForecast /> : <DepotProjection />}
      </div>
    </>
  )
}

function StationForecast() {
  const [id, setId] = useState("mpev:A1")
  const [at, setAt] = useState<string>()
  const [draft, setDraft] = useState<string>()
  const replay = useMl(() => fetchReplay(id, at), [id, at])
  const ev = useMl(fetchEvaluation, [])
  const d = replay.data
  const [range, setRange] = useState<Replay["available"]>()
  if (d && (d.available.from !== range?.from || d.available.to !== range?.to)) setRange(d.available)

  const go = (next?: string) => {
    setDraft(undefined)
    setAt(next)
  }
  const current = at ?? d?.issue_time
  const step = (dir: number) => {
    if (!range || !current) return
    const t = Math.floor(ms(current) / STEP) * STEP + dir * STEP
    go(plain(Math.min(ms(range.to), Math.max(ms(range.from), t))))
  }

  return (
    <div className="space-y-5">
      <p role="note" className="rounded-lg bg-warn-soft px-4 py-3 text-sm text-warn-ink">
        <b>Not your depot, and not live.</b> This replays November–December 2024 data from Chinese research stations. Power is worked out from charging sessions, not read from a meter.{" "}
        {ev.data?.approval.reason ?? "Research model only, not for operational use."}
      </p>

      <Panel>
        <div className="flex flex-wrap items-end gap-3">
          <label className="w-full text-sm font-medium sm:w-56">
            Research station
            <select className={`${inputCls} mt-1.5`} value={id} onChange={(e) => setId(e.target.value)}>
              {STATIONS.map(([s, type]) => (
                <option key={s} value={`mpev:${s}`}>{s} · {type}</option>
              ))}
            </select>
          </label>
          <label className="w-full text-sm font-medium sm:w-60">
            Forecast made at
            <input
              type="datetime-local"
              step={900}
              className={`${inputCls} mt-1.5`}
              min={range?.from.slice(0, 16)}
              max={range?.to.slice(0, 16)}
              value={draft ?? current?.slice(0, 16) ?? ""}
              onChange={(e) => {
                const v = e.target.value
                setDraft(v)
                // Ignore half-typed dates; only load moments inside the replay window.
                if (range && v >= range.from.slice(0, 16) && v <= range.to.slice(0, 16)) setAt(`${v}:00`)
              }}
              onBlur={() => setDraft(undefined)}
            />
          </label>
          <Button size="sm" variant="secondary" disabled={!range || !current || current <= range.from} onClick={() => step(-1)}>← 15 min earlier</Button>
          <Button size="sm" variant="secondary" disabled={!range || !current || current >= range.to} onClick={() => step(1)}>15 min later →</Button>
        </div>
        {range && <p className="mt-3 text-xs text-muted">Available: {day(range.from)} to {day(range.to)}.</p>}
      </Panel>

      {d ? <Result d={d} ev={ev.data} /> : <MlProblem error={replay.error} retry={replay.retry} />}
      {ev.data ? <Quality ev={ev.data} /> : d && <MlProblem error={ev.error} retry={ev.retry} />}
    </div>
  )
}

function Result({ d, ev }: { d: Replay; ev?: Evaluation }) {
  const [hours, setHours] = useState(24)
  const [actual, setActual] = useState(true)
  const [yesterday, setYesterday] = useState(false)

  const history = d.history.slice(-hours * 4)
  const now = history.at(-1)
  if (!now || !d.forecast.length) return <Panel><p className="text-sm">No data for this moment. Try another time.</p></Panel>
  const peak = d.forecast.reduce((a, b) => (b.power_kw > a.power_kw ? b : a))
  const change = peak.power_kw - now.power_kw
  const trend =
    Math.abs(change) <= now.power_kw * 0.05 ? "about the same as" : change > 0 ? "▲ rising from" : "▼ falling from"

  const past = history.map((h) => h.power_kw)
  const times = [...history, ...d.forecast].map((p) => p.interval_start)
  const gap = history.map(() => undefined)
  const series: Series[] = [
    { key: "m", label: "Measured (before now)", color: C.ink, kind: "line", values: [...past, ...d.forecast.map(() => undefined)] },
    { key: "f", label: "Forecast", color: C.cyan, kind: "dashed", values: [...gap, ...d.forecast.map((p) => p.power_kw)] },
  ]
  if (actual)
    series.push({ key: "a", label: "What actually happened", color: C.warn, kind: "line", values: [...gap.slice(1), now.power_kw, ...d.forecast.map((p) => p.actual_kw)] })
  if (yesterday)
    series.push({ key: "y", label: "Same time yesterday", color: C.storage, kind: "dashed", values: [...gap, ...d.forecast.map((p) => p.previous_day_kw)] })

  const errors = ev?.test.random_forest.stations[d.station_id]

  return (
    <div className="space-y-5">
      <Panel>
        <p className="text-lg font-semibold leading-snug sm:text-xl" aria-live="polite">
          Station {d.station_id.replace("mpev:", "")}: expected peak of {kw(peak.power_kw)} in the next hour, at {hm(peak.interval_start)}, {trend} {kw(now.power_kw)} now ({hm(d.issue_time)}, {day(d.issue_time)}).
        </p>
        <div className="my-4 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Segmented label="History shown" value={hours} onChange={setHours} options={[{ v: 24, label: "Last 24 h" }, { v: 6, label: "Last 6 h" }]} />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-cyan" checked={actual} onChange={(e) => setActual(e.target.checked)} /> Show what happened
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-cyan" checked={yesterday} onChange={(e) => setYesterday(e.target.checked)} /> Show same time yesterday
          </label>
        </div>
        <TimeChart
          title="Station power and next-hour forecast"
          summary={`Measured power over the last ${hours} hours ranged from ${kw(Math.min(...past))} to ${kw(Math.max(...past))}. The table below lists the forecast values.`}
          hideSummary
          unit="kW"
          height={280}
          xLabels={times.map(hm)}
          fmtX={(i) => `${day(times[i])} ${hm(times[i])}`}
          marker={{ x: history.length - 1, label: "Now" }}
          series={series}
        />
      </Panel>

      <Panel title="The next hour in numbers">
        <div className="overflow-x-auto">
          <table className="tnum w-full text-right text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th scope="col" className="pb-2 text-left font-medium">Time</th>
                <th scope="col" className="pb-2 pl-3 font-medium">Forecast kW</th>
                <th scope="col" className="pb-2 pl-3 font-medium">Actual kW</th>
                <th scope="col" className="pb-2 pl-3 font-medium">Difference</th>
                <th scope="col" className="pb-2 pl-3 font-medium">Typical error</th>
                {yesterday && <th scope="col" className="pb-2 pl-3 font-medium">Yesterday kW</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {d.forecast.map((p) => {
                const diff = Math.round(p.power_kw - p.actual_kw)
                const typical = errors?.horizons[`${p.horizon_minutes}_min` as HorizonKey]
                return (
                  <tr key={p.horizon_minutes}>
                    <th scope="row" className="py-2 text-left font-medium">
                      {hm(p.interval_start)} <span className="block text-xs font-normal text-muted">+{p.horizon_minutes} min</span>
                    </th>
                    <td className="pl-3">{Math.round(p.power_kw)}</td>
                    <td className="pl-3">{Math.round(p.actual_kw)}</td>
                    <td className="pl-3">{diff === 0 ? "0" : `${Math.abs(diff)} ${diff > 0 ? "high" : "low"}`}</td>
                    <td className="pl-3">{typical ? `about ${Math.round(typical.mae_kw)} kW` : "Not recorded"}</td>
                    {yesterday && <td className="pl-3">{Math.round(p.previous_day_kw)}</td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">
          Typical error is the average miss for this station on past data. It is not a limit or a confidence interval.
          {errors && errors.mae_ratio_vs_persistence > 1 && " At this station, assuming power stays the same was slightly more accurate than the model."}
        </p>
      </Panel>
    </div>
  )
}

function Quality({ ev }: { ev: Evaluation }) {
  const mae = (m: "random_forest" | "persistence" | "previous_day") => ev.test[m].pooled.mae_kw.toFixed(1)
  return (
    <Panel title="How good is it?" sub="Average miss across all 8 stations on data the model had not seen. Lower is better." right={<Badge tone="warn">Research only</Badge>}>
      <div className="grid gap-5 sm:grid-cols-3">
        <Metric label="This model" value={mae("random_forest")} unit="kW" />
        <Metric label="Guessing “same as now”" value={mae("persistence")} unit="kW" />
        <Metric label="Guessing “same time yesterday”" value={mae("previous_day")} unit="kW" />
      </div>
      <p className="mt-4 text-sm">
        The model clearly beats both single guesses. But a weighted mix of simple rules scored 80.7 kW against the model’s {mae("random_forest")} kW. That is a tie.
      </p>
      <Disclosure id="fc-ml-model" label="Model details" className="mt-4">
        {ev.model_name}, version {ev.model_version}. It predicts: {ev.target}.
      </Disclosure>
    </Panel>
  )
}
