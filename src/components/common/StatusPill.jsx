export default function StatusPill({ tone = 'resolved', children }) {
  const TONES = {
    resolved: '#579875',
    high: '#E77B45',
    critical: '#D94B45',
    medium: '#D8A54A',
    low: '#8A9B8F',
    pending: '#7A7670',
  }
  const c = TONES[tone] || TONES.resolved
  return (
    <span
      className="inline-flex items-center gap-2 h-6 pl-2 pr-3 border rounded-[2px] text-[11px] tracking-[0.06em]"
      style={{ color: c, borderColor: `${c}44`, background: `${c}10` }}
    >
      <span className="relative inline-block w-1.5 h-1.5 rounded-full" style={{ background: c }}>
        <span className="absolute inset-0 rounded-full animate-ping" style={{ background: c, opacity: 0.5 }} />
      </span>
      {children}
    </span>
  )
}
