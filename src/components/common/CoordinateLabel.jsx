// Formats a coordinate pair as `19.0760° N  72.8777° E` with a leading tick.
// Pass `stacked` to render label on one line and coords on the next — use in
// narrow sidebars where the full inline string would overflow.
export default function CoordinateLabel({ lat, lng, label, stacked = false, className = '' }) {
  const fmt = (v, pos, neg) =>
    `${Math.abs(v).toFixed(4)}° ${v >= 0 ? pos : neg}`

  if (stacked) {
    return (
      <div className={`coord ${className}`}>
        {label && (
          <div className="flex items-center gap-2 text-ink-mut truncate">
            <span className="inline-block w-3 h-px bg-high flex-shrink-0" />
            <span className="truncate">{label}</span>
          </div>
        )}
        <div className="mt-1 flex items-center gap-2 tabular-nums text-ink-faint">
          <span>{fmt(lat, 'N', 'S')}</span>
          <span>·</span>
          <span>{fmt(lng, 'E', 'W')}</span>
        </div>
      </div>
    )
  }

  return (
    <span className={`inline-flex flex-wrap items-center gap-x-2 gap-y-1 coord ${className}`}>
      <span className="inline-block w-3 h-px bg-high" />
      {label && <span className="text-ink-mut">{label}</span>}
      {label && <span className="text-ink-faint">·</span>}
      <span className="tabular-nums">{fmt(lat, 'N', 'S')}</span>
      <span className="text-ink-faint">·</span>
      <span className="tabular-nums">{fmt(lng, 'E', 'W')}</span>
    </span>
  )
}
