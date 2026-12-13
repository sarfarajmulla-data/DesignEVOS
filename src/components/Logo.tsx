import logoArt from "../assets/evos-logo.jpg"
import { cx } from "./ui"

export default function Logo({ dark }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      {/* Brand mark: icon cropped from the supplied EVOS logo artwork. */}
      <span
        aria-hidden
        className="relative block h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-[#071624] ring-1 ring-white/10"
      >
        <img
          src={logoArt}
          alt=""
          width={1024}
          height={1024}
          decoding="async"
          className="absolute max-w-none"
          style={{ width: 112, height: 112, left: -12.4, top: -40.5, clipPath: "inset(0 64.5% 0 0)" }}
        />
      </span>
      <span
        className={cx(
          "text-[15px] font-semibold tracking-[0.14em]",
          dark ? "text-white" : "text-ink",
        )}
      >
        EVOS
      </span>
    </span>
  )
}
