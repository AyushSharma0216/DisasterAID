import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import SeverityMeter from '../../components/common/SeverityMeter.jsx'
import IncidentRef from '../../components/common/IncidentRef.jsx'
import SosBadge from '../../components/common/SosBadge.jsx'
import TrustFlag from '../../components/common/TrustFlag.jsx'
import { Empty, RowSkeleton } from '../../components/common/StateFrames.jsx'
import { incidentsApi } from '../../services/incidentsApi.js'

const CATS = ['all','flood','fire','landslide','earthquake','collapse','road','other']
const SEVS = ['all','critical','high','medium','low']
const STAT = ['all','submitted','analyzed','verified','assigned','in_progress','resolved','rejected']

export default function AllIncidents() {
  const [data, setData] = useState(null)
  const [q, setQ] = useState('')
  const [filters, setFilters] = useState({ category: 'all', severity: 'all', status: 'all' })

  useEffect(() => {
    setData(null)
    incidentsApi.list({ ...filters, q, limit: 500 })
      .then(d => setData(d.incidents || []))
      .catch(() => setData([]))
  }, [filters, q])

  return (
    <div className="p-5 md:p-6 lg:p-8">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3 label text-ink-mut mb-3">
            <span className="w-6 h-px bg-high" /> File · 02 — Case book
          </div>
          <h1 className="text-[28px] md:text-[36px] tracking-display font-medium leading-[1.05]">All incidents<span className="text-high">.</span></h1>
        </div>
        <div className="coord">{data?.length ?? 0} records</div>
      </div>

      {/* Filters */}
      <div className="mt-6 panel p-4 flex flex-wrap items-center gap-3">
        <div className="field !h-10 min-w-[260px] flex-1">
          <Search className="w-4 h-4 text-ink-faint" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search ref, address, description…" className="input" />
        </div>
        <Pills label="Category" value={filters.category} options={CATS} onChange={v => setFilters(f => ({ ...f, category: v }))} />
        <Pills label="Severity" value={filters.severity} options={SEVS} onChange={v => setFilters(f => ({ ...f, severity: v }))} />
        <Pills label="Status"   value={filters.status}   options={STAT} onChange={v => setFilters(f => ({ ...f, status: v }))} />
      </div>

      {/* Table */}
      <div className="mt-5 panel overflow-hidden">
        <div className="hidden md:grid grid-cols-[1fr_200px_120px_90px_110px_40px] gap-4 px-5 py-3 label text-ink-faint bg-base/40">
          <span>Incident</span><span>Location</span><span>Status</span><span className="text-right">Score</span><span>Severity</span><span />
        </div>
        {data === null && <div className="p-3 space-y-1.5">{[0,1,2,3,4,5].map(i => <RowSkeleton key={i} />)}</div>}
        {data?.length === 0 && <Empty title="No incidents match these filters." body="Try widening the category, severity or status." />}
        <div className="divide-y divide-hair max-h-[calc(100vh-320px)] overflow-y-auto">
          {data?.map(r => <Row key={r.ref} r={r} />)}
        </div>
      </div>
    </div>
  )
}

function Row({ r }) {
  return (
    <Link to={`/command/incidents/${r.ref}`} className="block px-5 py-3 hover:bg-elev/50 transition-colors">
      <div className="grid md:grid-cols-[1fr_200px_120px_90px_110px_40px] gap-4 items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="capitalize text-[13.5px] text-ink truncate">{r.category}</span>
            <IncidentRef value={r.ref.replace(/^EMR-\d{4}-/, '')} kind="EMR" />
            <SosBadge submittedVia={r.submittedVia} size="xs" />
            <TrustFlag trust={r.aiAnalysis?.trust} variant="chip" />
          </div>
          {r.aiAnalysis?.trust && r.aiAnalysis.trust.verdict !== 'genuine' && r.aiAnalysis.trust.reasons?.[0] ? (
            <div className="mt-1 text-[11.5px] text-ink-mut truncate">
              <span className={r.aiAnalysis.trust.verdict === 'likely_fake' ? 'text-critical' : 'text-medium'}>Why:</span>{' '}
              {r.aiAnalysis.trust.reasons[0]}
            </div>
          ) : (
            <div className="mt-1 coord truncate">{r.description?.slice(0, 80) || '—'}</div>
          )}
        </div>
        <div className="coord truncate md:text-ink-mut">{r.address || '—'}</div>
        <div className="font-mono text-[10.5px] tracking-widest uppercase text-ink-mut">{r.status}</div>
        <div className="text-right font-display italic text-high text-[18px] leading-none">{r.aiAnalysis?.priorityScore ?? '—'}</div>
        <div><SeverityMeter level={r.aiAnalysis?.severity || 'medium'} showLabel={false} /></div>
        <ArrowRight className="w-3.5 h-3.5 text-ink-faint justify-self-end" />
      </div>
    </Link>
  )
}

function Pills({ label, value, options, onChange }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="label text-ink-faint mr-1">{label}</span>
      {options.map(o => (
        <button key={o} type="button" onClick={() => onChange(o)}
          className={`h-8 px-2.5 rounded-[2px] border text-[11.5px] capitalize ${
            value === o ? 'border-high/60 bg-high/10 text-high' : 'border-hair text-ink-mut hover:text-ink'
          }`}>{o}</button>
      ))}
    </div>
  )
}
