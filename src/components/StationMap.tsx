import { memo } from "react"
import type { Station } from "../services/ml"

const LON = [68, 97.5]
const LAT = [6.5, 37.5]
const K = 0.927 // cos(22°): keeps India's shape without a map library
const W = (LON[1] - LON[0]) * K * 10
const H = (LAT[1] - LAT[0]) * 10
const px = (lon: number) => (lon - LON[0]) * K * 10
const py = (lat: number) => (LAT[1] - lat) * 10

export const onMap = (s: Station) =>
  s.latitude !== null && s.longitude !== null &&
  s.latitude >= LAT[0] && s.latitude <= LAT[1] && s.longitude >= LON[0] && s.longitude <= LON[1]

const Dots = memo(({ stations }: { stations: Station[] }) => (
  <g fill="#0d7584" fillOpacity={0.55}>
    {stations.map((s) => (
      <circle key={s.station_id} cx={px(s.longitude!)} cy={py(s.latitude!)} r={1.6} />
    ))}
  </g>
))

/** Mouse/touch shortcut only; the station list is the keyboard and screen reader route. */
export function StationMap({ stations, selected, onSelect }: { stations: Station[]; selected?: Station; onSelect: (s: Station) => void }) {
  const click = (e: React.MouseEvent<SVGSVGElement>) => {
    const m = e.currentTarget.getScreenCTM()
    if (!m) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    let best: Station | undefined
    let dist = 100 // nearest dot within 10 units
    for (const s of stations) {
      const d = (px(s.longitude!) - p.x) ** 2 + (py(s.latitude!) - p.y) ** 2
      if (d < dist) [best, dist] = [s, d]
    }
    if (best) onSelect(best)
  }
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Position of ${stations.length} stations by latitude and longitude. Use the list to read or choose a station.`}
      onClick={click}
      className="mx-auto block w-full max-w-md cursor-pointer rounded-lg bg-soft"
    >
      <Dots stations={stations} />
      {selected && onMap(selected) && (
        <g fill="none" stroke="#111827" strokeWidth={1.5}>
          <circle cx={px(selected.longitude!)} cy={py(selected.latitude!)} r={7} />
          <circle cx={px(selected.longitude!)} cy={py(selected.latitude!)} r={2} fill="#111827" />
        </g>
      )}
    </svg>
  )
}
