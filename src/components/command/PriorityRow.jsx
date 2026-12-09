import { Link } from 'react-router-dom'
import SeverityMeter from '../common/SeverityMeter.jsx'
import IncidentRef from '../common/IncidentRef.jsx'
import SosBadge from '../common/SosBadge.jsx'
import TrustFlag from '../common/TrustFlag.jsx'

const SEV_TONE = { critical: '#D94B45', high: '#E77B45', medium: '#D8A54A', low: '#8A9B8F' }

function timeAgo(iso) {
  const ms = Date.now() - new Date(iso).getTime()
  const m = Math.max(1, Math.round(ms / 60000))
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60); if (h < 24) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}

export default function PriorityRow({ incident, active, onClick }) {
  const sev = incident.aiAnalysis?.severity || 'medium'
  const score = incident.aiAnalysis?.priorityScore ?? 0
  const tone = SEV_TONE[sev] || SEV_TONE.medium
  const Comp = onClick ? 'button' : Link
  const linkProps = onClick ? { onClick, type: 'button' } : { to: `/command/incidents/${incident.ref}` }

  return (
    <Comp
      {...linkProps}
      className={`w-full text-left panel-tight px-3 py-2.5 flex items-center gap-3 transition-colors ${
        active ? 'border-high/60 bg-high/[0.05]' : 'hover:bg-elev'
      }`}
    >
      <span className="w-9 h-9 grid place-items-center rounded-[3px] font-mono text-[13px] shrink-0"
            style={{ background: `${tone}18`, color: tone, border: `1px solid ${tone}44` }}>
        {score}
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[13px] text-ink capitalize truncate">{incident.category} · {incident.address || '—'}</div>
        <div className="mt-0.5 flex items-center gap-3 flex-wrap">
          <IncidentRef value={incident.ref.replace(/^EMR-\d{4}-/, '')} kind="EMR" />
          <span className="coord">{timeAgo(incident.createdAt)}</span>
          <SosBadge submittedVia={incident.submittedVia} size="xs" />
          <TrustFlag trust={incident.aiAnalysis?.trust} variant="chip" />
        </div>
        {incident.aiAnalysis?.trust && incident.aiAnalysis.trust.verdict !== 'genuine' &&
         incident.aiAnalysis.trust.reasons?.[0] && (
          <div className="mt-1 text-[11.5px] text-ink-mut truncate">
            <span className={incident.aiAnalysis.trust.verdict === 'likely_fake' ? 'text-critical' : 'text-medium'}>
              Why:
            </span>{' '}
            {incident.aiAnalysis.trust.reasons[0]}
          </div>
        )}
      </div>
      <div className="shrink-0 flex items-center gap-2">
        <SeverityMeter level={sev} showLabel={false} />
        <span className="font-mono text-[10.5px] tracking-widest uppercase text-ink-mut">{incident.status}</span>
      </div>
    </Comp>
  )
}
