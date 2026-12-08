// Formats a coordinate pair as `19.0760° N  72.8777° E` with a leading tick.
export default function CoordinateLabel({ lat, lng, label, className = '' }) {
  const fmt = (v, pos, neg) =>
    `${Math.abs(v).toFixed(4)}° ${v >= 0 ? pos : neg}`
  return (
    <span className={`inline-flex items-center gap-2 coord ${className}`}>
      <span className="inline-block w-3 h-px bg-high" />
      {label && <span className="text-ink-mut">{label}</span>}
      {label && <span className="text-ink-faint">·</span>}
      <span className="tabular-nums">{fmt(lat, 'N', 'S')}</span>
      <span className="text-ink-faint">·</span>
      <span className="tabular-nums">{fmt(lng, 'E', 'W')}</span>
    </span>
  )
}
