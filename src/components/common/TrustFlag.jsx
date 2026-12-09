import { ShieldAlert, AlertTriangle, Info } from 'lucide-react'

/**
 * Compact fake-report indicator.
 * - `variant="chip"`  (default)  tiny pill for list rows
 * - `variant="row"`              single-line with first reason inline
 * - `variant="panel"`            full card with all reasons (for inspector)
 *
 * Reads `trust = { verdict, confidence, reasons[] }` from aiAnalysis.
 */
export default function TrustFlag({ trust, variant = 'chip', className = '' }) {
  if (!trust || trust.verdict === 'genuine') return null
  const fake = trust.verdict === 'likely_fake'
  const Icon = fake ? ShieldAlert : AlertTriangle
  const toneCls = fake ? 'text-critical' : 'text-medium'
  const bgCls   = fake ? 'bg-critical/10 border-critical/50' : 'bg-medium/10 border-medium/50'
  const label   = fake ? 'LIKELY FAKE' : 'SUSPICIOUS'

  if (variant === 'chip') {
    const first = trust.reasons?.[0] || ''
    return (
      <span
        title={first ? `${label} — ${first}` : label}
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[9.5px] tracking-widest border rounded-[2px] ${bgCls} ${toneCls} ${className}`}>
        <Icon className="w-2.5 h-2.5" /> {label}
      </span>
    )
  }

  if (variant === 'row') {
    const first = trust.reasons?.[0] || 'Image, description and category don\'t line up.'
    return (
      <div className={`flex items-start gap-2 text-[12px] ${toneCls} ${className}`}>
        <Icon className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span className="min-w-0 flex-1">
          <span className="font-mono text-[10px] tracking-widest uppercase mr-1.5">{label}</span>
          <span className="text-ink">{first}</span>
        </span>
      </div>
    )
  }

  // panel
  return (
    <div className={`panel p-4 border ${bgCls} ${className}`}>
      <div className="flex items-start gap-3">
        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${toneCls}`} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={`label ${toneCls}`}>
              {fake ? 'Likely fake report' : 'Suspicious — needs human review'}
            </span>
            <span className="font-mono text-[10px] tracking-widest text-ink-faint">
              {Math.round((trust.confidence || 0) * 100)}% · GEMINI
            </span>
          </div>
          {trust.reasons?.length > 0 ? (
            <ul className="mt-2 space-y-1 text-[13px] text-ink">
              {trust.reasons.map((r, i) => (
                <li key={i} className="flex gap-2">
                  <span className={toneCls}>·</span>{r}
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-2 text-[12.5px] text-ink-mut italic">
              Flagged without concrete reasons — treat as uncertain. Verify manually.
            </div>
          )}
          <div className="mt-3 text-[11.5px] text-ink-mut inline-flex items-center gap-1.5">
            <Info className="w-3 h-3" />
            Priority was automatically dampened. Use overrides to restore if genuine.
          </div>
        </div>
      </div>
    </div>
  )
}
