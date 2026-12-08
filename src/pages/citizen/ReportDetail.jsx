import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Hash, CheckCircle2, Clock, MapPin, Image as ImageIcon } from 'lucide-react'
import SeverityMeter from '../../components/common/SeverityMeter.jsx'
import CoordinateLabel from '../../components/common/CoordinateLabel.jsx'
import NearbyMap from '../../components/map/NearbyMap.jsx'
import { Loading } from '../../components/common/StateFrames.jsx'
import { reportsApi } from '../../services/reportsApi.js'
import { useSocket, useSocketEvent } from '../../services/socket.js'

const PIPELINE = [
  { k: 'submitted',   label: 'Report submitted' },
  { k: 'analyzed',    label: 'AI analysis complete' },
  { k: 'verified',    label: 'Verified by authority' },
  { k: 'assigned',    label: 'Rescue team assigned' },
  { k: 'in_progress', label: 'Mission in progress' },
  { k: 'resolved',    label: 'Incident resolved' },
]

export default function ReportDetail() {
  const { ref } = useParams()
  const [report, setReport] = useState(null)
  const [err, setErr] = useState(null)
  useEffect(() => {
    reportsApi.byRef(ref)
      .then(r => setReport(r.report))
      .catch(e => setErr(e.message))
  }, [ref])

  const sock = useSocket()
  useEffect(() => {
    if (!sock || !ref) return
    sock.emit('incident:watch', ref)
    return () => sock.emit('incident:unwatch', ref)
  }, [sock, ref])
  useSocketEvent('incident:updated', ({ incident }) => {
    if (incident?.ref === ref) {
      reportsApi.byRef(ref).then(r => setReport(r.report)).catch(() => {})
    }
  })

  if (err) return (
    <div className="px-6 lg:px-10 py-10">
      <div className="label text-critical">Not found</div>
      <h1 className="mt-2 text-[28px] tracking-display">We couldn't find <span className="font-mono text-high">{ref}</span>.</h1>
      <Link to="/app/reports" className="mt-6 inline-flex items-center gap-2 text-high hover:underline text-[13px]">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to my reports
      </Link>
    </div>
  )
  if (!report) return <div className="p-8"><Loading label="Fetching report…" /></div>

  const ai = report.aiAnalysis || {}
  const curIdx = Math.max(0, PIPELINE.findIndex(p => p.k === report.status))

  return (
    <div className="px-6 lg:px-10 py-10 max-w-6xl">
      <Link to="/app/reports" className="inline-flex items-center gap-2 text-[12.5px] text-ink-mut hover:text-ink">
        <ArrowLeft className="w-3.5 h-3.5" /> All my reports
      </Link>

      <div className="mt-4 flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="label text-ink-faint">Reference</div>
          <div className="mt-1 flex items-center gap-2 font-mono text-[18px] text-ink">
            <Hash className="w-4 h-4 text-high" /> {report.ref}
          </div>
          <div className="mt-3 text-[26px] md:text-[32px] tracking-display font-medium capitalize leading-[1.1]">
            {report.category} · {report.address || 'Unknown location'}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <SeverityMeter level={ai.severity || 'medium'} />
          <div className="text-right">
            <div className="label text-ink-faint">Priority</div>
            <div className="font-display italic text-high text-[36px] leading-none mt-1">{ai.priorityScore ?? '—'}</div>
          </div>
        </div>
      </div>

      <div className="mt-8 grid lg:grid-cols-[1.4fr_1fr] gap-5">
        {/* LEFT · AI + description */}
        <section className="space-y-5">
          <div className="panel p-5 md:p-6">
            <div className="label text-ink-faint">Summary</div>
            <p className="mt-2 text-[14px] text-ink leading-relaxed">{ai.summary || report.description}</p>
            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-hair pt-5">
              <Field label="Category" value={ai.category || report.category} meta={`${Math.round((ai.categoryConfidence||0)*100)}%`} />
              <Field label="Severity" value={ai.severity} meta={`${Math.round((ai.severityConfidence||0)*100)}%`} />
              <Field label="Nearby" value={`${ai.nearbyCount ?? 0}`} meta="same-type · 1.5 km" />
            </div>
          </div>

          <div className="panel p-5 md:p-6">
            <div className="label text-ink-faint">Description you submitted</div>
            <p className="mt-2 text-[14px] text-ink leading-relaxed whitespace-pre-wrap">{report.description || '—'}</p>
          </div>

          {report.media?.length > 0 && (
            <div className="panel p-5 md:p-6">
              <div className="label text-ink-faint inline-flex items-center gap-1.5">
                <ImageIcon className="w-3 h-3" /> Media · {report.media.length}
              </div>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {report.media.map((m, i) => (
                  <div key={i} className="aspect-video rounded-[3px] overflow-hidden border border-hair bg-base">
                    {m.kind === 'video'
                      ? <video src={m.url} controls className="w-full h-full object-cover" />
                      : <img src={m.url} alt="" className="w-full h-full object-cover" />}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT · map + timeline */}
        <aside className="space-y-5">
          <div className="panel overflow-hidden">
            <div className="px-5 py-3 border-b border-hair flex items-center justify-between">
              <div className="label text-ink-faint inline-flex items-center gap-1.5"><MapPin className="w-3 h-3" /> Location</div>
              <CoordinateLabel lat={report.location?.coordinates?.[1]} lng={report.location?.coordinates?.[0]} />
            </div>
            <NearbyMap reports={[report]} className="h-[220px]" centre={[report.location?.coordinates?.[1], report.location?.coordinates?.[0]]} />
          </div>

          <div className="panel p-5">
            <div className="label text-ink-faint">Response pipeline</div>
            <ol className="mt-4 relative pl-6">
              <span className="absolute left-[9px] top-2 bottom-2 w-px bg-hair" />
              {PIPELINE.map((p, i) => {
                const done = i < curIdx
                const active = i === curIdx
                return (
                  <li key={p.k} className="relative py-2.5 pl-2">
                    <span className="absolute -left-[0px] top-[14px] w-4 h-4 rounded-full grid place-items-center bg-base">
                      {done
                        ? <CheckCircle2 className="w-4 h-4 text-resolved" />
                        : active
                          ? <span className="w-2 h-2 rounded-full bg-high animate-pulse" />
                          : <span className="w-2 h-2 rounded-full border border-hairStrong" />}
                    </span>
                    <div className={`text-[13px] ${done ? 'text-ink' : active ? 'text-high' : 'text-ink-faint'}`}>
                      {p.label}
                    </div>
                  </li>
                )
              })}
            </ol>
            <div className="mt-5 pt-4 border-t border-hair coord inline-flex items-center gap-2 text-ink-faint">
              <Clock className="w-3 h-3" /> Updated {new Date(report.updatedAt).toLocaleString('en-IN', { hour12: false })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

function Field({ label, value, meta }) {
  return (
    <div>
      <div className="label text-ink-faint">{label}</div>
      <div className="mt-1 text-[14px] text-ink capitalize">{value}</div>
      {meta && <div className="coord mt-0.5">{meta}</div>}
    </div>
  )
}
