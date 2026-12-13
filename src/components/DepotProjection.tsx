import { useState } from "react"
import { useStore } from "../lib/store"
import { Disclosure, Metric, Panel, ProvBadge, Segmented } from "./ui"
import { C, TimeChart } from "./charts"
import { FORECAST_MODEL_VERSION } from "../services"
import { NOW, STEPS, fmtT, forecastSeries } from "../lib/sim"

export function DepotProjection() {
  const { sim } = useStore()
  const [hz, setHz] = useState<number>(24)
  const [kind, setKind] = useState<"demand" | "pv">("demand")
  const pts = forecastSeries(sim, kind)
  const from = Math.max(0, NOW - 16)
  const to = Math.min(STEPS, NOW + hz)
  const view = pts.slice(from, to)
  const ahead = pts.slice(NOW, to)
  const energy = ahead.reduce((a, p) => a + (p.forecast ?? 0) * 0.25, 0)
  const peak = ahead.reduce((m, p) => ((p.forecast ?? 0) > m.v ? { v: p.forecast ?? 0, t: p.t } : m), { v: 0, t: NOW })
  const label = kind === "demand" ? "Site demand" : "Solar output"
  return (
    <>
      <p role="note" className="mb-5 rounded-lg bg-warn-soft px-4 py-3 text-sm text-warn-ink">
        <b>This is a simulation, not a model.</b> It is a daily pattern plus your scheduled sessions and a weather factor. No real depot measurements are used.
      </p>
      <Panel
        title={`${label} · simulated projection`}
        sub="Demo day"
        right={
          <div className="flex max-w-full flex-wrap gap-2">
            <ProvBadge p="simulated" />
            <Segmented label="Series" value={kind} onChange={setKind} options={[{ v: "demand", label: "Demand" }, { v: "pv", label: "Solar" }]} />
            <Segmented label="Look ahead" value={hz} onChange={setHz} options={[{ v: 24, label: "6 h" }, { v: 48, label: "12 h" }, { v: STEPS - NOW, label: "Rest of day" }]} />
          </div>
        }
      >
        <TimeChart
          title={`${label} projection`}
          summary={`Expect about ${energy.toFixed(0)} kWh over the next ${(to - NOW) / 4} hours, busiest at ${fmtT(peak.t)} (${peak.v.toFixed(0)} kW).`}
          unit="kW"
          height={300}
          xLabels={view.map((p) => fmtT(p.t))}
          marker={{ x: NOW - from, label: "Now" }}
          band={{ lo: view.map((p) => p.lo), hi: view.map((p) => p.hi), color: C.cyan, label: "Rough range (rule of thumb)" }}
          series={[
            { key: "o", label: "Simulated history", color: C.ink, kind: "line", values: view.map((p) => p.observed) },
            { key: "f", label: "Projection", color: C.cyan, kind: "dashed", values: view.map((p) => p.forecast) },
          ]}
        />
        <div className="mt-5 grid grid-cols-2 gap-6 border-t border-line pt-5 sm:grid-cols-3">
          <Metric label="Projected energy" value={energy.toFixed(0)} unit="kWh" hint={`${fmtT(NOW)}–${fmtT(to)}`} />
          <Metric label="Projected peak" value={peak.v.toFixed(0)} unit="kW" hint={`at ${fmtT(peak.t)}`} />
          <Metric label="Range at the end" value={`± ${(((ahead.at(-1)?.hi ?? 0) - (ahead.at(-1)?.lo ?? 0)) / 2).toFixed(1)}`} unit="kW" hint="wider further ahead" />
        </div>
      </Panel>
      <Disclosure id="fc-model" label="How this is worked out" className="mt-5">
        <p>Version {FORECAST_MODEL_VERSION}. Uses scheduled sessions, a base-load profile and a solar curve adjusted for weather.</p>
        <p className="mt-2">The range is ±5% plus 1.8% for each hour ahead. It is not a statistical interval.</p>
      </Disclosure>
    </>
  )
}
