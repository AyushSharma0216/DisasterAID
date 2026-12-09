import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Activity, AlertOctagon, CheckCircle2, Clock, FileClock } from 'lucide-react'
import OpsMap from '../../components/command/OpsMap.jsx'
import PriorityRow from '../../components/command/PriorityRow.jsx'
import { incidentsApi, analyticsApi } from '../../services/incidentsApi.js'
import { useSocketEvent } from '../../services/socket.js'
import { pushToast } from '../../components/common/ToastHost.jsx'
import { Empty, ErrorBanner, RowSkeleton } from '../../components/common/StateFrames.jsx'

const TONE = { base: '#F4F2ED', critical: '#D94B45', high: '#E77B45', resolved: '#579875' }

export default function Overview() {
  const [overview, setOverview] = useState(null)
  const [queue, setQueue] = useState(null)       // null = loading
  const [active, setActive] = useState(null)
  const [selected, setSelected] = useState(null)
  const [pulseRef, setPulseRef] = useState(null)
  const [err, setErr] = useState(null)

  function refresh() {
    setErr(null)
    Promise.all([
      analyticsApi.overview(),
      incidentsApi.queue(12),
      incidentsApi.list({ limit: 200 }),
    ]).then(([ov, q, a]) => {
      setOverview(ov); setQueue(q.incidents || []); setActive(a.incidents || [])
    }).catch(e => setErr(e.message || 'request_failed'))
  }
  useEffect(() => { refresh() }, [])

  useSocketEvent('incident:created', ({ ref, category, aiAnalysis, address, submittedVia }) => {
    const sev = aiAnalysis?.severity || 'medium'
    const isSos = submittedVia === 'sos'
    const trust = aiAnalysis?.trust
    const flagged = trust && trust.verdict !== 'genuine'
    let title, tone
    if (flagged) {
      title = trust.verdict === 'likely_fake' ? `Flagged fake · ${category}` : `Suspicious · ${category}`
      tone  = trust.verdict === 'likely_fake' ? 'critical' : 'medium'
    } else if (isSos) {
      title = `SOS · ${category}`; tone = 'critical'
    } else {
      title = `New ${category} · ${sev}`; tone = sev
    }
    const whyBit = flagged && trust.reasons?.[0] ? ` — ${trust.reasons[0]}` : ''
    pushToast({
      tone,
      title,
      body: `${ref} · ${address || 'location pending'}${whyBit}`,
    })
    setPulseRef(ref); setTimeout(() => setPulseRef(null), 2200)
    refresh()
  })

  useSocketEvent('incident:updated', ({ meta }) => {
    // Any mutation potentially shifts queue / stats. Cheap refresh.
    refresh()
    if (meta?.kind === 'severity_override') {
      pushToast({ tone: 'high', title: 'Severity override', body: `${meta.old} → ${meta.new}` })
    }
  })

  return (
    <div className="p-5 md:p-6 lg:p-8 space-y-6">
      <div className="flex items-end justify-between gap-6 flex-wrap">
        <div>
          <div className="flex items-center gap-3 label text-ink-mut mb-3">
            <span className="w-6 h-px bg-high" /> Theatre · MH-07 · Mumbai
          </div>
          <h1 className="text-[28px] md:text-[36px] tracking-display font-medium leading-[1.05]">
            Operations overview<span className="text-high">.</span>
          </h1>
        </div>
        <div className="coord">
          Updated · {new Date().toLocaleTimeString('en-IN', { hour12: false })} IST
        </div>
      </div>

      {err && <ErrorBanner message="Couldn't reach the operations backend." hint={err} onRetry={refresh} />}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Active"     value={overview?.active ?? '—'}     Icon={Activity}    tone={TONE.base} />
        <Stat label="Critical"   value={overview?.critical ?? '—'}   Icon={AlertOctagon} tone={TONE.critical} />
        <Stat label="Unassigned" value={overview?.unassigned ?? '—'} Icon={FileClock}   tone={TONE.high} delta={overview ? `+${overview.newToday} today` : null} />
        <Stat label="Resolved"   value={overview?.resolved ?? '—'}   Icon={CheckCircle2} tone={TONE.resolved} delta={overview ? `${overview.resolvedToday} today` : null} />
      </div>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4">
        <div className="panel overflow-hidden">
          <div className="px-5 py-3 border-b border-hair flex items-center justify-between">
            <div className="label text-ink-faint">Operations map · {active?.length ?? '—'} active</div>
            <Link to="/command/map" className="text-[12.5px] text-high hover:underline">Open full map</Link>
          </div>
          <OpsMap incidents={active || []} selectedRef={selected?.ref}
                  onSelect={setSelected}
                  follow={selected?.location?.coordinates ? [selected.location.coordinates[1], selected.location.coordinates[0]] : null}
                  className="h-[460px]" />
        </div>

        <div className="panel overflow-hidden flex flex-col">
          <div className="px-5 py-3 border-b border-hair flex items-center justify-between">
            <div className="label text-ink-faint">Priority queue</div>
            <Link to="/command/incidents" className="text-[12.5px] text-high hover:underline">All incidents</Link>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {queue === null && <>{[0,1,2,3,4].map(i => <RowSkeleton key={i} />)}</>}
            {queue && queue.length === 0 && <Empty title="Queue is clear." body="No open incidents in Mumbai right now." />}
            {queue?.map(i => (
              <div key={i.ref} className={pulseRef === i.ref ? 'animate-[reveal_600ms_ease-out_both]' : ''}>
                <PriorityRow incident={i}
                  active={selected?.ref === i.ref}
                  onClick={() => setSelected(i)} />
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className="panel p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="label text-ink-faint inline-flex items-center gap-2">
            <Clock className="w-3 h-3" /> Live activity · last {Math.min(active?.length || 0, 10)}
          </div>
          <span className="coord">socket-driven · auto-refreshes</span>
        </div>
        {active === null
          ? <div className="space-y-1.5">{[0,1,2].map(i => <RowSkeleton key={i} />)}</div>
          : active.length === 0
            ? <Empty title="No activity yet." body="New reports will stream in here." />
            : (
              <ul className="divide-y divide-hair">
                {active.slice(0, 10).map(r => {
                  const last = r.statusHistory?.[r.statusHistory.length - 1]
                  if (!last) return null
                  return (
                    <li key={r.ref} className="py-2 flex items-center gap-4 text-[13px]">
                      <span className="font-mono text-[11px] text-ink-faint tabular-nums shrink-0">
                        {new Date(last.at).toLocaleTimeString('en-IN', { hour12: false })}
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-high shrink-0" />
                      <span className="text-ink flex-1 truncate">
                        <span className="font-mono text-[11px] text-ink-mut mr-2">{r.ref}</span>
                        {last.note || last.status}
                      </span>
                      <span className="coord shrink-0">{r.address}</span>
                    </li>
                  )
                })}
              </ul>
            )}
      </section>
    </div>
  )
}

function Stat({ label, value, Icon, tone, delta }) {
  return (
    <div className="panel p-4">
      <div className="flex items-center justify-between">
        <div className="label text-ink-faint">{label}</div>
        <div className="w-7 h-7 grid place-items-center rounded-[3px] border" style={{ borderColor: `${tone}44`, background: `${tone}12`, color: tone }}>
          <Icon className="w-3.5 h-3.5" />
        </div>
      </div>
      <div className="mt-2 font-display italic text-[36px] leading-none" style={{ color: tone }}>{value}</div>
      {delta && <div className="mt-1 coord">{delta}</div>}
    </div>
  )
}
