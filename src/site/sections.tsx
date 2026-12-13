import { useState, type ReactNode } from "react"
import { ArrowRight, ChevronRight } from "lucide-react"
import { ButtonLink, SimBadge, Slider, Status, cx } from "../components/ui"
import EnergySchematic from "../components/EnergySchematic"
import Architecture from "../components/Architecture"
import { Link } from "../lib/router"
import { useStore } from "../lib/store"
import { CHARGERS, NOW, STEPS, fmtT, inr } from "../lib/sim"

export const WRAP = "mx-auto w-full max-w-[1200px] px-5 md:px-8"

export function H2({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-3xl leading-[1.12] font-semibold tracking-tight text-balance md:text-[44px]">
      {children}
    </h2>
  )
}

export function Hero() {
  const { sim, alerts, acked } = useStore()
  const t = sim.totals
  const n = sim.vehicles.length
  const ready = sim.vehicles.filter((v) => v.readiness === "Ready").length
  const open = alerts.filter((a) => !acked.has(a.id))
  const stats = [
    ["Fleet ready", `${ready}/${n}`],
    ["Energy today", `${t.load.toFixed(0)} kWh`],
    ["Solar-derived", `${Math.round(t.renewableShare * 100)}%`],
    ["Estimated cost", inr(t.cost)],
  ]
  return (
    <section
      id="overview"
      tabIndex={-1}
      className="flex min-h-svh items-center bg-deep pt-28 pb-16 text-white outline-none"
    >
      <div
        className={cx(
          WRAP,
          "grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16",
        )}
      >
        <div className="site-enter">
          <p className="text-sm text-cyan">
            Electric Vehicles Operations & Sustainability
          </p>
          <h1 className="mt-4 text-[40px] leading-[1.05] font-semibold tracking-tight text-balance md:text-[60px]">
            EV depot charging you can inspect.
          </h1>
          <p className="mt-6 max-w-xl text-[17px] leading-relaxed text-white/70">
            EVOS is a prototype that schedules a depot&rsquo;s chargers around
            departure times, splits demand between solar, storage and grid, and
            shows why it decided. The depot is simulated.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <ButtonLink to="/app/overview" size="lg">
              Open fleet manager <ArrowRight size={16} aria-hidden />
            </ButtonLink>
            <ButtonLink to="/app/driver" variant="onDark" size="lg">
              Open driver view
            </ButtonLink>
          </div>
        </div>
        <div className="site-enter site-enter-late rounded-2xl bg-white p-5 text-ink md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div>
              <p className="text-sm font-semibold">Depot at {fmtT(NOW)}</p>
              <p className="text-xs text-muted">
                {n} vehicles, {CHARGERS.length} chargers, {sim.a.pvKWp} kWp
                solar
              </p>
            </div>
            <SimBadge />
          </div>
          <dl className="grid grid-cols-2 gap-6 py-6">
            {stats.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-muted">{k}</dt>
                <dd className="tnum mt-1 text-3xl font-semibold">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="rounded-lg bg-soft p-4">
            <p className="flex justify-between text-xs font-medium">
              Active alerts <span className="tnum">{open.length}</span>
            </p>
            <ul className="mt-2 space-y-1.5">
              {open.slice(0, 3).map((a) => (
                <li key={a.id} className="flex items-center gap-2 text-sm">
                  <Status s={a.severity} />
                  <span className="truncate">
                    {a.asset} · {a.title}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

const STEPS_COPY = [
  [
    "Model the depot",
    "Vehicles, departures, chargers, solar, storage and the grid limit.",
  ],
  [
    "Schedule and dispatch",
    "Sessions are placed by priority; demand takes solar, then storage, then grid.",
  ],
  ["Explain", "Each assignment shows its inputs, constraints and reason."],
  [
    "Compare",
    "Change an assumption and see readiness, cost and emissions move.",
  ],
]

export function HowItWorks() {
  const { sim } = useStore()
  const [step, setStep] = useState(52)
  return (
    <section
      id="how-it-works"
      tabIndex={-1}
      className="bg-white py-24 outline-none md:py-32"
    >
      <div className={WRAP}>
        <H2>How a day at the depot is decided</H2>
        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS_COPY.map(([t, d], i) => (
            <li key={t} className="border-t-2 border-deep pt-4">
              <h3 className="font-semibold">
                <span className="tnum mr-2 text-teal">{i + 1}</span>
                {t}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 rounded-2xl bg-deep p-4 text-white md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium">
              Power flow at <span className="tnum">{fmtT(step)}</span>
            </p>
            <SimBadge dark />
          </div>
          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[600px]">
              <EnergySchematic
                assets={sim.a}
                f={sim.flows[step]}
                sessions={sim.sessions}
                faultAC4={sim.a.chargerFault}
                dark
                compact
              />
            </div>
          </div>
        </div>
        <div className="mt-5">
          <label htmlFor="site-time" className="text-sm text-muted">
            Move through the simulated day
          </label>
          <Slider
            id="site-time"
            value={step}
            min={0}
            max={STEPS - 1}
            step={1}
            onChange={setStep}
            fmt={fmtT}
          />
        </div>
        <details className="group mt-10 border-y border-line">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-medium hover:text-teal">
            Technical method and software layers
            <ChevronRight
              size={16}
              aria-hidden
              className="transition-transform duration-200 group-open:rotate-90"
            />
          </summary>
          <p className="max-w-3xl pb-8 text-sm leading-relaxed text-muted">
            The demo day runs in 15-minute steps. Three strategies
            (first-come-first-served, earliest deadline and the EVOS weighted
            heuristic) place sessions on compatible chargers within a site power
            cap. Dispatch serves demand from solar, then storage above its
            reserve, then grid. Cost and emissions come from tariff and
            carbon-intensity assumptions. Identical inputs give identical
            outputs.
          </p>
          <div className="pb-8">
            <Architecture inApp />
          </div>
        </details>
      </div>
    </section>
  )
}

const ML = [
  {
    to: "/app/forecasts",
    title: "Next-hour charging load",
    body: "A research model forecasts station load 15 to 60 minutes ahead. It was evaluated on eight Chinese research stations, with power derived from charging sessions. It is not proven in India and does not feed the depot simulation.",
    link: "See the forecast replay",
  },
  {
    to: "/app/stations",
    title: "India charging stations",
    body: "Explore 1,872 stations registered in Open Charge Map. This is a registry, not live availability, and there are no Indian load forecasts yet.",
    link: "Explore the stations",
  },
]

export function Research() {
  return (
    <section
      id="research"
      tabIndex={-1}
      className="bg-soft py-24 outline-none md:py-32"
    >
      <div className={WRAP}>
        <H2>Forecast research and India stations</H2>
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {ML.map((m) => (
            <Link
              key={m.to}
              to={m.to}
              className="group flex flex-col rounded-2xl border border-line bg-white p-7 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card active:translate-y-0 md:p-9"
            >
              <h3 className="text-xl font-semibold">{m.title}</h3>
              <p className="mt-3 flex-1 leading-relaxed text-muted">{m.body}</p>
              <span className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-teal">
                {m.link}
                <ArrowRight
                  size={14}
                  aria-hidden
                  className="transition-transform group-hover:translate-x-1"
                />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
