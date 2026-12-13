import { useState } from "react"
import { ChevronRight } from "lucide-react"
import { cx } from "./ui"

const LAYERS = [
  {
    n: "User Layer",
    d: "Operator and reviewer inputs: departure needs, overrides, scenario assumptions and decisions.",
  },
  {
    n: "Fleet Layer",
    d: "Simulated vehicles, chargers, rooftop PV, stationary battery, grid connection and fault scenarios.",
  },
  {
    n: "Data Layer",
    d: "Validation, storage, provenance and an audit trail so every value can be traced to its source.",
  },
  {
    n: "Intelligence Layer",
    d: "Scheduler, energy manager, forecasting, battery-health estimation, maintenance signals and explainability.",
  },
  {
    n: "Analytics Layer",
    d: "Operational, energy, battery, environmental and trust metrics computed from the same model.",
  },
  {
    n: "Visualization Layer",
    d: "This website, the dashboard, charts, the live-system schematic and scenario comparison.",
  },
]
export default function Architecture({ inApp }: { inApp?: boolean }) {
  const [sel, setSel] = useState(3)
  return (
    <div
      className={cx(
        "grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center",
        inApp ? "" : "reveal mt-20",
      )}
    >
      <div>
        {!inApp && (
          <h3 className="text-2xl font-semibold tracking-tight text-ink">
            A six-layer architecture
          </h3>
        )}
        {!inApp && (
          <p className="mt-3 max-w-md text-muted">
            Each layer has one responsibility. Select a layer to see what it
            does.
          </p>
        )}
        <div
          className={cx(
            "rounded-xl border border-line bg-white p-6",
            !inApp && "mt-6",
          )}
          aria-live="polite"
        >
          <span className="tnum text-xs font-medium text-teal">
            Layer {6 - sel} of 6
          </span>
          <h4 key={sel} className="fade-in mt-1 text-lg font-semibold">
            {LAYERS[5 - sel].n}
          </h4>
          <p
            key={`d${sel}`}
            className="fade-in mt-2 leading-relaxed text-muted"
          >
            {LAYERS[5 - sel].d}
          </p>
        </div>
      </div>
      <ul className="space-y-2" aria-label="Architecture layers, top to bottom">
        {LAYERS.slice()
          .reverse()
          .map((l, i) => (
            <li key={l.n}>
              <button
                onClick={() => setSel(i)}
                aria-pressed={sel === i}
                className={cx(
                  "group flex w-full items-center justify-between rounded-xl border px-5 py-4 text-left transition-[background-color,border-color,transform] duration-200 ease-out",
                  sel === i
                    ? "border-deep bg-deep text-white"
                    : "border-line bg-white hover:border-[#b8c6d6] hover:translate-x-1",
                )}
                style={{ marginLeft: `${(5 - i) * 0}px` }}
              >
                <span className="flex items-center gap-4">
                  <span
                    className={cx(
                      "tnum text-xs",
                      sel === i ? "text-cyan" : "text-muted",
                    )}
                  >
                    {String(6 - i).padStart(2, "0")}
                  </span>
                  <span className="font-medium">{l.n}</span>
                </span>
                <ChevronRight
                  size={16}
                  className={cx(
                    "transition-transform duration-200",
                    sel === i ? "text-cyan translate-x-0.5" : "text-muted",
                  )}
                  aria-hidden
                />
              </button>
            </li>
          ))}
      </ul>
    </div>
  )
}
