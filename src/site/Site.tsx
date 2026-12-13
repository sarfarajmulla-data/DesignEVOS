import { useEffect, useRef, useState } from "react"
import {
  ArrowRight,
  Menu,
  X,
  BatteryMedium,
  CalendarClock,
  Zap,
  Activity,
  Leaf,
  ScanSearch,
  ChevronRight,
} from "lucide-react"
import {
  ButtonLink,
  SimBadge,
  cx,
} from "../components/ui"
import { Donut, Legend, TimeChart, C } from "../components/charts"
import { H2, Hero, HowItWorks, Research, WRAP } from "./sections"
import EnergySchematic from "../components/EnergySchematic"
import Logo from "../components/Logo"
import { Link, scrollToId } from "../lib/router"
import { useStore } from "../lib/store"
import { NOW, fmtT, STEPS } from "../lib/sim"

const NAV = [
  { id: "how-it-works", label: "How it works" },
  { id: "capabilities", label: "Capabilities" },
  { id: "research", label: "Forecast & stations" },
  { id: "sustainability", label: "Sustainability" },
  { id: "trust", label: "Data trust" },
]

const DEMO_MENU = [
  {
    group: "Operate",
    items: [
      [
        "Overview dashboard",
        "/app/overview",
        "Readiness, energy and alerts at a glance",
      ],
      [
        "Charging scheduler",
        "/app/scheduler",
        "Compare FCFS, rule-based and EVOS",
      ],
      ["Energy manager", "/app/energy", "Solar, storage and grid flows"],
      ["Driver view", "/app/driver", "Charge level, departure and free plugs"],
    ],
  },
  {
    group: "Analyse",
    items: [
      ["Battery health", "/app/battery", "Estimated SoH with uncertainty"],
      [
        "Sustainability",
        "/app/sustainability",
        "Estimated emissions vs baseline",
      ],
      ["Explainability", "/app/explain", "Why each decision was made"],
      ["Load forecast", "/app/forecasts", "Next hour, research model"],
    ],
  },
  {
    group: "Data & method",
    items: [
      [
        "Datasets & sources",
        "/app/datasets",
        "What is connected, and importing",
      ],
      ["India stations", "/app/stations", "Open Charge Map registry"],
      ["Methodology", "/app/methodology", "Models, assumptions, limitations"],
    ],
  },
] as { group: string; items: [string, string, string][] }[]

function DemoMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) =>
      !ref.current?.contains(e.target as Node) && setOpen(false)
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        ref.current?.querySelector<HTMLButtonElement>("button")?.focus()
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const links = [
          ...(ref.current?.querySelectorAll<HTMLAnchorElement>(
            "[role=menuitem]",
          ) ?? []),
        ]
        const i = links.indexOf(document.activeElement as HTMLAnchorElement)
        e.preventDefault()
        links[
          (i + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length
        ]?.focus()
      }
    }
    document.addEventListener("mousedown", off)
    document.addEventListener("keydown", key)
    return () => {
      document.removeEventListener("mousedown", off)
      document.removeEventListener("keydown", key)
    }
  }, [open])
  return (
    <div ref={ref} className="relative">
      <button
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cx(
          "inline-flex items-center gap-1 rounded-md px-3 py-2 text-sm transition-colors duration-150 hover:text-white",
          open ? "text-white" : "text-white/65",
        )}
      >
        Explore the demo
        <ChevronRight
          size={14}
          aria-hidden
          className={cx(
            "transition-transform duration-200",
            open ? "-rotate-90" : "rotate-90",
          )}
        />
      </button>
      <div
        role="menu"
        aria-label="Explore the demo"
        className={cx(
          "absolute top-full right-0 mt-2 w-[560px] origin-top-right rounded-xl border border-line bg-white p-2 shadow-[0_24px_48px_-16px_rgba(11,18,32,.35)] transition-[opacity,transform] duration-180 ease-out",
          open
            ? "visible translate-y-0 opacity-100"
            : "invisible -translate-y-1 opacity-0",
        )}
      >
        <div className="grid grid-cols-3 gap-1">
          {DEMO_MENU.map((g) => (
            <div key={g.group} className="p-2">
              <p className="mb-1.5 px-2 text-[11px] font-medium tracking-wider text-muted uppercase">
                {g.group}
              </p>
              <ul>
                {g.items.map(([l, to, d]) => (
                  <li key={to}>
                    <Link
                      role="menuitem"
                      tabIndex={open ? 0 : -1}
                      to={to}
                      onClick={() => setOpen(false)}
                      className="block rounded-lg px-2 py-2 transition-colors duration-150 hover:bg-soft focus-visible:bg-soft"
                    >
                      <span className="block text-sm font-medium text-ink">
                        {l}
                      </span>
                      <span className="block text-xs leading-snug text-muted">
                        {d}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState("")
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let raf = 0
    const on = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        setScrolled(window.scrollY > 40)
        const max = document.documentElement.scrollHeight - window.innerHeight
        if (bar.current)
          bar.current.style.transform = `scaleX(${
            max > 0 ? window.scrollY / max : 0
          })`
      })
    }
    on()
    window.addEventListener("scroll", on, { passive: true })
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    )
    ;[{ id: "overview" }, ...NAV].forEach((n) => {
      const el = document.getElementById(n.id)
      if (el) io.observe(el)
    })
    return () => {
      window.removeEventListener("scroll", on)
      io.disconnect()
      cancelAnimationFrame(raf)
    }
  }, [])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [open])
  const go = (id: string) => {
    setOpen(false)
    scrollToId(id)
  }
  return (
    <header
      className={cx(
        "fixed inset-x-0 top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-200",
        scrolled || open
          ? "bg-deep/92 backdrop-blur-md shadow-[0_1px_0_rgba(255,255,255,.06)]"
          : "bg-transparent",
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 md:px-8">
        <button onClick={() => go("overview")} aria-label="EVOS home">
          <Logo dark />
        </button>
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              aria-current={active === n.id ? "true" : undefined}
              className={cx(
                "relative rounded-md px-3 py-2 text-sm transition-colors duration-150 hover:text-white",
                active === n.id ? "text-white" : "text-white/65",
              )}
            >
              {n.label}
              <span
                aria-hidden
                className={cx(
                  "absolute inset-x-3 -bottom-0.5 h-px bg-cyan transition-[opacity,transform] duration-250 ease-out",
                  active === n.id
                    ? "scale-x-100 opacity-100"
                    : "scale-x-50 opacity-0",
                )}
              />
            </button>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          <div className="hidden xl:block">
            <DemoMenu />
          </div>
          <ButtonLink to="/app/overview" size="sm">
            Open fleet manager
          </ButtonLink>
        </div>
        <button
          className="grid h-11 w-11 place-items-center rounded-lg text-white lg:hidden"
          aria-expanded={open}
          aria-controls="mnav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <div
        ref={bar}
        aria-hidden
        className={cx(
          "absolute inset-x-0 bottom-0 h-px origin-left bg-cyan/70 transition-opacity duration-200",
          scrolled ? "opacity-100" : "opacity-0",
        )}
        style={{ transform: "scaleX(0)" }}
      />
      <div
        id="mnav"
        className={cx(
          "overflow-hidden transition-[max-height,opacity] duration-250 ease-out lg:hidden",
          open
            ? "max-h-[80vh] overflow-y-auto opacity-100"
            : "max-h-0 opacity-0",
        )}
      >
        <nav aria-label="Mobile" className="flex flex-col gap-1 px-5 pb-5">
          {NAV.map((n) => (
            <button
              key={n.id}
              tabIndex={open ? 0 : -1}
              onClick={() => go(n.id)}
              className="h-11 rounded-lg px-3 text-left text-white/80 hover:bg-white/5"
            >
              {n.label}
            </button>
          ))}
          <details className="group rounded-lg">
            <summary className="flex h-11 cursor-pointer list-none items-center justify-between rounded-lg px-3 text-white/80 hover:bg-white/5">
              Explore the demo{" "}
              <ChevronRight
                size={15}
                aria-hidden
                className="transition-transform duration-200 group-open:rotate-90"
              />
            </summary>
            <ul className="pb-2 pl-3">
              {DEMO_MENU.flatMap((g) => g.items).map(([l, to]) => (
                <li key={to}>
                  <Link
                    to={to}
                    tabIndex={open ? 0 : -1}
                    onClick={() => setOpen(false)}
                    className="flex h-10 items-center rounded-lg px-3 text-sm text-white/65 hover:bg-white/5 hover:text-white"
                  >
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
          <ButtonLink to="/app/overview" className="mt-2">
            Open fleet manager
          </ButtonLink>
          <ButtonLink to="/app/driver" variant="secondary" className="mt-2">
            Open driver view
          </ButtonLink>
        </nav>
      </div>
    </header>
  )
}

const CAPS = [
  {
    icon: CalendarClock,
    t: "Priority-aware scheduling",
    d: "Explore charging priorities using state of charge, departure needs, charger availability and power constraints.",
    to: "/app/scheduler",
  },
  {
    icon: Zap,
    t: "Energy coordination",
    d: "Compare solar, stationary storage and grid supply under demand, reserve and import-limit assumptions.",
    to: "/app/energy",
  },
  {
    icon: BatteryMedium,
    t: "Battery-health estimation",
    d: "Surface estimated state of health (SoH) indicators and ageing signals with clear limitations and provenance.",
    to: "/app/battery",
  },
  {
    icon: Activity,
    t: "Demand outlook",
    d: "See expected depot demand for the rest of the simulated day. This outlook comes from the simulation, not the research model.",
    to: "/app/forecasts",
  },
  {
    icon: Leaf,
    t: "Sustainability analytics",
    d: "Review energy mix and estimated emissions using explicit assumptions and units.",
    to: "/app/sustainability",
  },
  {
    icon: ScanSearch,
    t: "Explainability & what-if",
    d: "Inspect why a recommendation was selected and compare scenario outcomes against a baseline.",
    to: "/app/explain",
  },
]
function Capabilities() {
  const [i, setI] = useState(0)
  const c = CAPS[i]
  return (
    <section
      id="capabilities"
      tabIndex={-1}
      className="bg-white py-24 outline-none md:py-32"
    >
      <div className={WRAP}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <H2>What you can try</H2>
          <p className="max-w-sm text-muted">
            These previews read the same simulated depot, so a schedule change
            shows up in energy, cost and emissions.
          </p>
        </div>
        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <ul
            role="tablist"
            aria-label="Capabilities"
            className="border-t border-line"
          >
            {CAPS.map((x, k) => (
              <li key={x.t} className="border-b border-line">
                <button
                  role="tab"
                  aria-selected={k === i}
                  onClick={() => setI(k)}
                  className="group flex w-full items-start gap-4 py-5 text-left"
                >
                  <x.icon
                    size={20}
                    className={cx(
                      "mt-0.5 shrink-0 transition-colors duration-150",
                      k === i ? "text-cyan" : "text-muted",
                    )}
                    aria-hidden
                  />
                  <span className="flex-1">
                    <span
                      className={cx(
                        "block text-[17px] font-semibold transition-colors duration-150",
                        k === i
                          ? "text-ink"
                          : "text-muted group-hover:text-ink",
                      )}
                    >
                      {x.t}
                    </span>
                    <span
                      className={cx(
                        "grid transition-[grid-template-rows,opacity] duration-250 ease-out",
                        k === i
                          ? "grid-rows-[1fr] opacity-100"
                          : "grid-rows-[0fr] opacity-0",
                      )}
                    >
                      <span className="overflow-hidden">
                        <span className="block pt-2 leading-relaxed text-muted">
                          {x.d}
                        </span>
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div
            className="relative overflow-hidden rounded-2xl bg-deep p-6 text-white md:p-8"
            role="tabpanel"
            aria-label={c.t}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white/80">{c.t}</span>
              <SimBadge dark />
            </div>
            <div key={i} className="pop-in mt-6 min-h-[260px]">
              <CapPreview i={i} />
            </div>
            <Link
              to={c.to}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-cyan hover:underline"
            >
              Open in the demo <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

function CapPreview({ i }: { i: number }) {
  const { sim } = useStore()
  const t = sim.totals
  if (i === 0)
    return (
      <ul className="space-y-2.5">
        {sim.sessions.slice(0, 6).map((s) => (
          <li key={s.vehicleId} className="flex items-center gap-3 text-sm">
            <span className="tnum w-6 text-white/60">#{s.rank}</span>
            <span className="w-16 font-medium">{s.vehicleId}</span>
            <div className="relative h-2 flex-1 rounded-full bg-white/8">
              <div
                className={cx(
                  "absolute h-2 rounded-full",
                  s.late ? "bg-warn" : "bg-cyan",
                )}
                style={{
                  left: `${((s.start - NOW) / (STEPS - NOW)) * 100}%`,
                  width: `${((s.end - s.start) / (STEPS - NOW)) * 100}%`,
                }}
              />
            </div>
            <span className="tnum w-24 text-right text-xs text-white/55">
              {s.chargerId} · {fmtT(s.start)}
            </span>
          </li>
        ))}
      </ul>
    )
  if (i === 1)
    return (
      <div className="overflow-x-auto">
        <div className="min-w-[520px]">
          <EnergySchematic
            assets={sim.a}
            f={sim.flows[52]}
            sessions={sim.sessions}
            faultAC4={sim.a.chargerFault}
            dark
            compact
          />
        </div>
      </div>
    )
  if (i === 2)
    return (
      <ul className="space-y-3">
        {sim.vehicles
          .slice()
          .sort((a, b) => a.estSoH - b.estSoH)
          .slice(0, 5)
          .map((v) => (
            <li key={v.id} className="text-sm">
              <div className="flex justify-between">
                <span>{v.id}</span>
                <span className="tnum text-white/70">
                  {v.estSoH}% ± {v.sohUnc}
                </span>
              </div>
              <div className="relative mt-1.5 h-1.5 rounded-full bg-white/8">
                <div
                  className="absolute h-1.5 rounded-full bg-teal"
                  style={{ width: `${v.estSoH}%` }}
                />
                <div
                  className="absolute h-1.5 bg-white/25"
                  style={{
                    left: `${v.estSoH - v.sohUnc}%`,
                    width: `${v.sohUnc * 2}%`,
                  }}
                />
              </div>
            </li>
          ))}
        <li className="pt-1 text-xs text-white/50">
          Estimated from cycle count, age and fast-charge share. Not a
          diagnosis.
        </li>
      </ul>
    )
  if (i === 3) {
    const hrs = Array.from({ length: 24 }, (_, k) => k * 4)
    return (
      <TimeChart
        dark
        title="Demand forecast"
        summary="Solid line is simulated demand up to 10:00; the dashed line after it is the expected demand."
        unit="kW"
        height={230}
        xLabels={hrs.map(fmtT)}
        marker={{ x: 10, label: "Now" }}
        series={[
          {
            key: "o",
            label: "Observed (simulated)",
            color: "#fff",
            kind: "line",
            values: hrs.map((s) => (s < NOW ? sim.flows[s].load : undefined)),
          },
          {
            key: "f",
            label: "Forecast",
            color: C.cyan,
            kind: "dashed",
            values: hrs.map((s) =>
              s >= NOW - 4 ? sim.flows[s].load : undefined,
            ),
          },
        ]}
      />
    )
  }
  if (i === 4)
    return (
      <div className="flex flex-wrap items-center gap-8">
        <Donut
          size={170}
          label="Energy mix"
          parts={[
            { label: "PV", value: t.pvToLoad, color: C.teal },
            { label: "Storage", value: t.storageToLoad, color: C.storage },
            { label: "Grid", value: t.grid, color: C.grid },
          ]}
          center={
            <>
              <span className="tnum text-2xl font-semibold">
                {Math.round(t.renewableShare * 100)}%
              </span>
              <span className="text-[11px] text-white/55">solar-derived</span>
            </>
          }
        />
        <div className="min-w-48 flex-1">
          <Legend
            dark
            items={[
              {
                label: "Rooftop PV",
                color: C.teal,
                value: `${t.pvToLoad.toFixed(0)} kWh`,
              },
              {
                label: "Storage",
                color: C.storage,
                value: `${t.storageToLoad.toFixed(0)} kWh`,
              },
              {
                label: "Grid",
                color: C.grid,
                value: `${t.grid.toFixed(0)} kWh`,
              },
            ]}
          />
          <p className="mt-4 text-xs text-white/50">
            Estimated {t.emissionsKg.toFixed(0)} kg CO₂e at {sim.a.carbonG}{" "}
            g/kWh grid intensity (assumption).
          </p>
        </div>
      </div>
    )
  const s = sim.sessions[0]
  return (
    <div className="space-y-4 text-sm">
      <div>
        <span className="text-white/50">Selected action</span>
        <p className="mt-1 font-medium">
          Assign {s.vehicleId} to {s.chargerId} from {fmtT(s.start)} to{" "}
          {fmtT(s.end)} at {s.powerKW} kW
        </p>
      </div>
      <div>
        <span className="text-white/50">Why this assignment?</span>
        <p className="mt-1 leading-relaxed text-white/80">{s.rationale}</p>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {(["urgency", "deficit", "slack", "classWeight"] as const).map((k) => (
          <div key={k}>
            <div className="text-[11px] text-white/50 capitalize">
              {k === "classWeight" ? "Class" : k}
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-white/10">
              <div
                className="h-1.5 rounded-full bg-cyan"
                style={{ width: `${s.score[k] * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Sustainability() {
  const { sim } = useStore()
  const t = sim.totals
  const max = Math.max(t.emissionsKg, t.baselineKg, 1)
  const bars = [
    ["EVOS scenario", t.emissionsKg, "bg-teal"],
    ["Grid-only baseline", t.baselineKg, "bg-idle"],
  ] as const
  return (
    <section
      id="sustainability"
      tabIndex={-1}
      className="bg-soft py-24 outline-none md:py-32"
    >
      <div className={cx(WRAP, "grid gap-12 lg:grid-cols-2 lg:gap-20")}>
        <div>
          <H2>Emissions, with the assumptions on show</H2>
          <p className="mt-6 text-[17px] leading-relaxed text-muted">
            Results depend on data quality, grid carbon intensity and the
            scenario. EVOS does not promise a fixed reduction.
          </p>
          <div className="mt-8 rounded-2xl border border-line bg-white p-6">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium">Demo day, estimated CO₂e</p>
              <SimBadge label="Simulated" />
            </div>
            {bars.map(([label, kg, color]) => (
              <div key={label} className="mt-5">
                <p className="flex justify-between text-sm">
                  <span className="text-muted">{label}</span>
                  <span className="tnum font-semibold">{kg.toFixed(0)} kg</span>
                </p>
                <div className="mt-2 h-2.5 rounded-full bg-soft">
                  <div
                    className={cx("h-full rounded-full", color)}
                    style={{ width: `${(kg / max) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <dl className="divide-y divide-line self-end border-y border-line text-sm">
          {[
            [
              "Comparison baseline",
              "All demand met from grid import, same day and schedule",
            ],
            [
              "Grid carbon intensity",
              `${sim.a.carbonG} g CO₂e/kWh, editable assumption`,
            ],
            [
              "Solar output",
              `Modelled from ${sim.a.pvKWp} kWp capacity and a daily weather factor`,
            ],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-6 py-5">
              <dt className="font-medium">{k}</dt>
              <dd className="max-w-[60%] text-right text-muted">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

const PROVENANCE = [
  [
    "Measured",
    "Recorded by an external source",
    "External research datasets and the station registry. Nothing at this depot is measured.",
  ],
  [
    "Simulated",
    "Generated by the EVOS demo model",
    "Depot fleet, chargers and energy flows",
  ],
  [
    "Estimated",
    "Derived with a stated method",
    "Battery health, emissions, cost, research station power",
  ],
  [
    "Forecast",
    "Expected values for a future period",
    "Depot demand and solar outlook; next-hour load at research stations",
  ],
]

function Trust() {
  return (
    <section
      id="trust"
      tabIndex={-1}
      className="bg-white py-24 outline-none md:py-32"
    >
      <div
        className={cx(WRAP, "grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20")}
      >
        <div>
          <H2>Know where each number comes from</H2>
          <p className="mt-6 text-[17px] leading-relaxed text-muted">
            EVOS labels data so that measurements, simulations, estimates and
            forecasts are not mistaken for one another.
          </p>
          <ButtonLink to="/app/explain" variant="secondary" className="mt-8">
            View a decision rationale <ArrowRight size={15} aria-hidden />
          </ButtonLink>
        </div>
        <div className="overflow-hidden rounded-2xl border border-line">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Data provenance categories</caption>
            <thead className="bg-soft text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium md:px-5">Label</th>
                <th className="hidden px-5 py-3 font-medium sm:table-cell">
                  Meaning
                </th>
                <th className="px-4 py-3 font-medium md:px-5">Used for</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {PROVENANCE.map(([l, m, u]) => (
                <tr key={l}>
                  <th scope="row" className="px-4 py-4 align-top md:px-5">
                    {l}
                  </th>
                  <td className="hidden px-5 py-4 align-top text-muted sm:table-cell">
                    {m}
                  </td>
                  <td className="px-4 py-4 align-top text-muted md:px-5">{u}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

function Closing() {
  return (
    <section id="cta" className="border-b border-white/8 bg-deep py-20 text-white">
      <div
        className={cx(WRAP, "flex flex-wrap items-center justify-between gap-8")}
      >
        <H2>Open the depot</H2>
        <div className="flex flex-wrap gap-3">
          <ButtonLink to="/app/overview" size="lg">
            Open fleet manager <ArrowRight size={16} aria-hidden />
          </ButtonLink>
          <ButtonLink to="/app/driver" variant="onDark" size="lg">
            Open driver view
          </ButtonLink>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="bg-deep py-12 text-sm text-white/55">
      <div
        className={cx(
          WRAP,
          "flex flex-col gap-8 md:flex-row md:items-start md:justify-between",
        )}
      >
        <div className="max-w-sm">
          <Logo dark />
          <p className="mt-3 text-xs leading-relaxed">
            Electric Vehicles Operations and Sustainability. A research
            framework demo — all fleet, energy and cost values shown are
            illustrative simulations, not measurements from a real deployment.
          </p>
        </div>
        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-12 gap-y-6 sm:grid-cols-3"
        >
          <div>
            <p className="mb-2 text-xs font-medium tracking-wider text-white/60 uppercase">
              Explore
            </p>
            <ul className="space-y-1.5">
              {NAV.map((n) => (
                <li key={n.id}>
                  <button
                    onClick={() => scrollToId(n.id)}
                    className="hover:text-white"
                  >
                    {n.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium tracking-wider text-white/60 uppercase">
              Product demo
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link to="/app/overview" className="hover:text-white">
                  Open the demo
                </Link>
              </li>
              <li>
                <Link to="/app/driver" className="hover:text-white">
                  Driver view
                </Link>
              </li>
              <li>
                <Link to="/app/scheduler" className="hover:text-white">
                  Scheduler
                </Link>
              </li>
              <li>
                <Link to="/app/experiments" className="hover:text-white">
                  Experiments
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium tracking-wider text-white/60 uppercase">
              Transparency
            </p>
            <ul className="space-y-1.5">
              <li>
                <Link to="/app/methodology" className="hover:text-white">
                  Methodology
                </Link>
              </li>
              <li>
                <Link to="/app/datasets" className="hover:text-white">
                  Datasets & sources
                </Link>
              </li>
              <li>
                <Link to="/app/settings" className="hover:text-white">
                  Assumptions
                </Link>
              </li>
            </ul>
          </div>
        </nav>
      </div>
      <p className={cx(WRAP, "mt-10 text-xs leading-relaxed text-white/60")}>
        Station registry:{" "}
        <a
          href="https://openchargemap.org"
          className="underline hover:text-white"
        >
          Open Charge Map
        </a>{" "}
        and its data providers. Forecast research:{" "}
        <a
          href="https://doi.org/10.6084/m9.figshare.29882366"
          className="underline hover:text-white"
        >
          MP-EVData
        </a>
        , CC BY 4.0.
      </p>
    </footer>
  )
}

export default function Site() {
  return (
    <div className="route-enter overflow-x-clip">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          scrollToId("how-it-works")
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Hero />
        <HowItWorks />
        <Capabilities />
        <Research />
        <Sustainability />
        <Trust />
        <Closing />
      </main>
      <Footer />
    </div>
  )
}
