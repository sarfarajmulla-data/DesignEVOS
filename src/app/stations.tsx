import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from "react"
import { PageHeader } from "./Shell"
import { Button, Empty, Metric, Panel, cx, inputCls } from "../components/ui"
import { MlProblem, useMl } from "../components/mlState"
import { StationMap, onMap } from "../components/StationMap"
import { fetchCoverage, fetchStations, type Coverage, type Station } from "../services/ml"

const PAGE = 25
const NONE = "Not recorded"
const name = (s: Station) => s.name || NONE
const power = (v: number | null) => (v ? `${v} kW` : NONE)
const connType = (t: string | null) => {
  const v = t?.trim()
  return !v || v === "Unknown" ? NONE : v
}
const date = (s: string | null) =>
  s ? new Date(s).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : NONE
const uniq = (v: string[]) => [...new Set(v)].sort()

export default function Stations() {
  const load = useMl(() => Promise.all([fetchStations(), fetchCoverage()]), [])
  return (
    <>
      <PageHeader source="Open Charge Map records" title="India charging stations" sub="Public station records from Open Charge Map. They show what was recorded, not whether a charger is free or working now." />
      {load.data ? <Explorer stations={load.data[0]} coverage={load.data[1]} /> : <MlProblem error={load.error} retry={load.retry} />}
    </>
  )
}

const EMPTY = { q: "", state: "", conn: "", min: 0 }

function Explorer({ stations, coverage }: { stations: Station[]; coverage: Coverage }) {
  const [f, setF] = useState(EMPTY)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<Station>()
  const detail = useRef<HTMLDivElement>(null)
  const q = useDeferredValue(f.q).trim().toLowerCase()

  const states = useMemo(() => uniq(stations.map((s) => s.state ?? NONE)), [stations])
  const types = useMemo(() => uniq(stations.flatMap((s) => s.connectors.map((c) => connType(c.type)))), [stations])
  const found = useMemo(
    () =>
      stations.filter(
        (s) =>
          (!q || [s.name, s.city, s.operator].some((v) => v?.toLowerCase().includes(q))) &&
          (!f.state || (s.state ?? NONE) === f.state) &&
          (!f.conn || s.connectors.some((c) => connType(c.type) === f.conn)) &&
          (!f.min || (s.max_rated_power_kw ?? 0) >= f.min),
      ),
    [stations, q, f.state, f.conn, f.min],
  )
  const mapped = useMemo(() => found.filter(onMap), [found])

  const set = (patch: Partial<typeof EMPTY>) => {
    setF({ ...f, ...patch })
    setPage(0)
  }
  const reset = () => set(EMPTY)
  const select = (s: Station) => {
    setSelected(s)
    requestAnimationFrame(() => detail.current?.scrollIntoView({ block: "nearest" }))
  }
  const pages = Math.max(1, Math.ceil(found.length / PAGE))
  const at = Math.min(page, pages - 1)
  const withForecast = stations.filter((s) => s.forecast_status !== "no_usage_data").length

  return (
    <div className="space-y-5">
      <Panel>
        <div className="grid grid-cols-3 gap-4">
          <Metric label="Stations" value={coverage.india.registered_stations.toLocaleString("en-IN")} />
          <Metric label="States and territories" value={states.filter((s) => s !== NONE).length} />
          <Metric label="With a forecast" value={withForecast} />
        </div>
        {!withForecast && <p className="mt-3 text-sm text-muted">No station has a forecast because there is no Indian charging usage data to learn from.</p>}
      </Panel>

      <Panel>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm font-medium">
            Search name, city or operator
            <input type="search" className={`${inputCls} mt-1.5`} value={f.q} onChange={(e) => set({ q: e.target.value })} />
          </label>
          <Select label="State" value={f.state} onChange={(v) => set({ state: v })} any="All states" options={states} />
          <Select label="Connector type" value={f.conn} onChange={(v) => set({ conn: v })} any="Any connector" options={types} />
          <label className="text-sm font-medium">
            Minimum rated power
            <select className={`${inputCls} mt-1.5`} value={f.min} onChange={(e) => set({ min: Number(e.target.value) })}>
              <option value={0}>Any power</option>
              {[7, 15, 30, 60, 120].map((v) => (
                <option key={v} value={v}>{v} kW or more</option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p role="status" className="text-sm">
            <b className="tnum">{found.length.toLocaleString("en-IN")}</b> of {stations.length.toLocaleString("en-IN")} stations
            {f.min > 0 && <span className="text-muted"> · stations with no recorded power are hidden</span>}
          </p>
          <Button size="sm" variant="secondary" onClick={reset} disabled={JSON.stringify(f) === JSON.stringify(EMPTY)}>Reset filters</Button>
        </div>
      </Panel>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Stations" pad={false}>
          {found.length ? (
            <>
              <ul key={at} className="swap divide-y divide-line border-t border-line">
                {found.slice(at * PAGE, (at + 1) * PAGE).map((s) => {
                  const on = s.station_id === selected?.station_id
                  return (
                    <li key={s.station_id}>
                      <button type="button" aria-pressed={on} onClick={() => select(s)} className={cx("w-full px-5 py-3 text-left", on ? "bg-soft" : "hover:bg-soft/60")}>
                        <span className="block text-sm font-medium break-words">{on && "✓ "}{name(s)}</span>
                        <span className="block text-xs text-muted">
                          {s.city ?? "City not recorded"}, {s.state ?? "state not recorded"} · Power: {power(s.max_rated_power_kw)}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
              <nav aria-label="Station list pages" className="flex items-center justify-between gap-3 border-t border-line px-5 py-3">
                <Button size="sm" variant="secondary" disabled={at === 0} onClick={() => setPage(at - 1)}>Previous</Button>
                <span className="tnum text-xs text-muted">Page {at + 1} of {pages}</span>
                <Button size="sm" variant="secondary" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</Button>
              </nav>
            </>
          ) : (
            <div className="px-5 pb-5">
              <Empty title="No stations match these filters">
                <Button size="sm" variant="secondary" onClick={reset}>Reset filters</Button>
              </Empty>
            </div>
          )}
        </Panel>

        <div className="space-y-5">
          <div ref={detail} aria-live="polite">
            {selected ? (
              <Detail key={selected.station_id} s={selected} />
            ) : (
              <Panel><p className="text-sm text-muted">Choose a station from the list or the map to see its details.</p></Panel>
            )}
          </div>
          <Panel title="Where they are" sub="Each dot is a station that matches your filters. No base map.">
            <StationMap stations={mapped} selected={selected} onSelect={select} />
            {found.length > mapped.length && (
              <p className="mt-2 text-xs text-muted">{found.length - mapped.length} not shown: their recorded position is missing or outside India.</p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  )
}

function Select({ label, value, onChange, any, options }: { label: string; value: string; onChange: (v: string) => void; any: string; options: string[] }) {
  return (
    <label className="text-sm font-medium">
      {label}
      <select className={`${inputCls} mt-1.5`} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{any}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  )
}

function Detail({ s }: { s: Station }) {
  const ocm = s.station_id.match(/\d+$/)?.[0]
  return (
    <Panel title={name(s)} sub={`Record last updated ${date(s.source_last_update)}`} className="swap">
      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <Row label="City and state">{s.city ?? NONE}, {s.state ?? NONE}</Row>
        <Row label="Operator">{s.operator ?? NONE}</Row>
        <Row label="Highest rated power">{power(s.max_rated_power_kw)}</Row>
        <Row label="Forecast">
          {s.forecast_status === "no_usage_data" ? "None. There is no usage data for this station." : s.forecast_status.split("_").join(" ")}
        </Row>
      </dl>
      <h3 className="mt-4 text-xs text-muted">Connectors</h3>
      {s.connectors.length ? (
        <ul className="mt-1 space-y-1 text-sm">
          {s.connectors.map((c, i) => (
            <li key={i}>
              {connType(c.type) === NONE ? "Type not recorded" : connType(c.type)} · power: {power(c.rated_power_kw)} · how many: {c.quantity || NONE}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-sm">{NONE}</p>
      )}
      <p className="mt-4 text-xs text-muted">{s.attribution ?? "Source not recorded"}. {s.licence ?? "Licence not recorded"}.</p>
      {ocm && (
        <a className="mt-2 inline-block text-sm font-medium text-info-ink underline" href={`https://openchargemap.org/site/poi/details/${ocm}`} target="_blank" rel="noreferrer">
          View on Open Charge Map (opens in a new tab)
        </a>
      )}
    </Panel>
  )
}
