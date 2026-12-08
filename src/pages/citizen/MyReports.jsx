import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FileClock, Filter } from 'lucide-react'
import SeverityMeter from '../../components/common/SeverityMeter.jsx'
import IncidentRef from '../../components/common/IncidentRef.jsx'
import { Empty, RowSkeleton } from '../../components/common/StateFrames.jsx'
import { reportsApi } from '../../services/reportsApi.js'
import { useSocketEvent } from '../../services/socket.js'
import { pushToast } from '../../components/common/ToastHost.jsx'

const STATUS_ORDER = ['submitted','analyzed','verified','assigned','in_progress','resolved','rejected','merged']

export default function MyReports() {
  const [reports, setReports] = useState(null)
  const [filter, setFilter] = useState('all')

  function refresh() {
    reportsApi.mine().then(r => setReports(r.reports || [])).catch(() => setReports([]))
  }
  useEffect(() => { refresh() }, [])

  useSocketEvent('incident:updated', ({ incident, meta }) => {
    refresh()
    const label = meta?.kind === 'verified' ? 'verified'
      : meta?.kind === 'rejected' ? 'rejected'
      : meta?.kind === 'assigned' ? `assigned to ${meta.team}`
      : meta?.kind === 'status' ? `${meta.old} → ${meta.new}`
      : 'updated'
    pushToast({ tone: incident?.aiAnalysis?.severity || 'high', title: `Your report ${label}`, body: incident.ref })
  })

  const loading = reports === null
  const filtered = loading ? [] : (filter === 'all' ? reports : reports.filter(r => r.status === filter))
  const by = loading ? {} : STATUS_ORDER.reduce((acc, s) => {
    acc[s] = reports.filter(r => r.status === s).length
    return acc
  }, {})

  return (
    <div className="px-6 lg:px-10 py-10 max-w-6xl">
      <div className="flex items-center gap-3 label text-ink-mut mb-4">
        <span className="w-8 h-px bg-high" /> File · 02 — My submissions
      </div>
      <h1 className="text-[32px] md:text-[40px] tracking-display font-medium leading-[1.05]">
        My reports<span className="text-high">.</span>
      </h1>
      <p className="mt-3 text-ink-mut text-[14px] leading-relaxed">
        Every report you have filed and where it stands in the response pipeline.
      </p>

      {/* Filter bar */}
      <div className="mt-8 flex items-center gap-2 flex-wrap">
        <span className="label text-ink-faint inline-flex items-center gap-1.5"><Filter className="w-3 h-3" /> Status</span>
        {['all', ...STATUS_ORDER.filter(s => by[s] > 0)].map(s => (
          <button
            key={s} type="button" onClick={() => setFilter(s)}
            className={`px-3 h-8 rounded-[2px] border text-[12px] capitalize ${
              filter === s ? 'border-high/60 bg-high/10 text-high' : 'border-hair text-ink-mut hover:text-ink'
            }`}
          >
            {s} {s !== 'all' && <span className="ml-1 text-ink-faint">· {by[s]}</span>}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="mt-6 panel overflow-hidden">
        {loading ? (
          <div className="p-3 space-y-1.5">{[0,1,2,3].map(i => <RowSkeleton key={i} />)}</div>
        ) : filtered.length === 0 ? (
          reports.length === 0 ? (
            <Empty
              Icon={FileClock}
              title="You haven't filed a report yet."
              body="Reports you submit will land here and update live as dispatch verifies and assigns them."
              action={<Link to="/app/report" className="btn-primary !h-9">File a report</Link>}
            />
          ) : (
            <Empty title="No reports match this filter." body={`Try another status — you have ${reports.length} total.`} />
          )
        ) : (
          <div className="divide-y divide-hair">
            <div className="hidden md:grid grid-cols-[1fr_160px_120px_100px_40px] gap-4 px-5 py-3 label text-ink-faint bg-base/50">
              <span>Incident</span>
              <span>Location</span>
              <span>Status</span>
              <span className="text-right">Priority</span>
              <span />
            </div>
            {filtered.map(r => <Row key={r._id || r.ref} r={r} />)}
          </div>
        )}
      </div>
    </div>
  )
}

function Row({ r }) {
  const sev = r.aiAnalysis?.severity || 'medium'
  return (
    <Link to={`/app/reports/${r.ref}`} className="block px-5 py-4 hover:bg-elev/60 transition-colors" key={r.ref}>
      <div className="grid md:grid-cols-[1fr_160px_120px_100px_40px] gap-4 items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <SeverityMeter level={sev} showLabel={false} />
            <span className="capitalize text-[14px] text-ink truncate">{r.category}</span>
            <IncidentRef value={r.ref.replace(/^EMR-\d{4}-/, '')} kind="EMR" />
          </div>
          <div className="mt-1 coord truncate">{new Date(r.createdAt).toLocaleString('en-IN', { hour12: false })}</div>
        </div>
        <div className="coord truncate md:text-ink-mut">{r.address || '—'}</div>
        <div><span className="font-mono text-[10.5px] tracking-widest uppercase text-ink-mut">{r.status}</span></div>
        <div className="text-right font-display italic text-high text-[18px] leading-none">{r.aiAnalysis?.priorityScore ?? '—'}</div>
        <ArrowRight className="w-3.5 h-3.5 text-ink-faint justify-self-end" />
      </div>
    </Link>
  )
}
