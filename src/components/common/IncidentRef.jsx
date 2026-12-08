// Formats like INC-2024-00412 or EMR-...
export default function IncidentRef({ value, kind = 'INC', className = '' }) {
  return (
    <span className={`font-mono text-[11px] tracking-[0.1em] text-ink-faint uppercase ${className}`}>
      <span className="text-ink-mut">{kind}</span>
      <span className="opacity-50 mx-0.5">·</span>
      <span className="text-ink-mut">{value}</span>
    </span>
  )
}
