import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useState as useReactState } from 'react'
import {
  ArrowLeft, Hash, CheckCircle2, X, Sliders, UserCog,
  Image as ImageIcon, ShieldAlert, AlertTriangle, ShieldOff, Loader2,
  Mail, Phone, UserCircle, ExternalLink,
} from 'lucide-react'
import { api } from '../../services/apiClient.js'
import { pushToast } from '../../components/common/ToastHost.jsx'
import SeverityMeter from '../../components/common/SeverityMeter.jsx'
import SosBadge from '../../components/common/SosBadge.jsx'
import TrustFlag from '../../components/common/TrustFlag.jsx'
import CoordinateLabel from '../../components/common/CoordinateLabel.jsx'
import OpsMap from '../../components/command/OpsMap.jsx'
import UserDetailDrawer from '../../components/command/UserDetailDrawer.jsx'
import { Loading } from '../../components/common/StateFrames.jsx'
import { incidentsApi } from '../../services/incidentsApi.js'
import { useSocket, useSocketEvent } from '../../services/socket.js'

const SEVS = ['low','medium','high','critical']
const STAT = ['submitted','analyzed','verified','assigned','in_progress','resolved','rejected']

export default function IncidentInspector() {
  const { ref } = useParams()
  const [inc, setInc] = useState(null)
  const [reporter, setReporter] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const [drawerId, setDrawerId] = useState(null)

  useEffect(() => {
    setInc(null); setReporter(null); setErr(null)
    incidentsApi.byRef(ref).then(d => { setInc(d.incident); setReporter(d.reporter || null) }).catch(e => setErr(e.message))
  }, [ref])

  // Watch this incident for live updates from anywhere else.
  const sock = useSocket()
  useEffect(() => {
    if (!sock) return
    sock.emit('incident:watch', ref)
    return () => sock.emit('incident:unwatch', ref)
  }, [sock, ref])
  useSocketEvent('incident:updated', ({ incident }) => {
    if (incident?.ref === ref) {
      // Pull fresh full detail (slim payload omits some fields)
      incidentsApi.byRef(ref).then(d => setInc(d.incident)).catch(() => {})
    }
  })

  async function action(fn) {
    setBusy(true); setErr(null)
    try { const d = await fn(); setInc(d.incident) }
    catch (e) { setErr(e.message) }
    finally { setBusy(false) }
  }

  if (err && !inc) return (
    <div className="p-8">
      <div className="label text-critical">Not found</div>
      <h1 className="mt-2 text-[24px] tracking-display">No incident with ref <span className="font-mono text-high">{ref}</span></h1>
      <Link to="/command/incidents" className="mt-5 inline-flex items-center gap-2 text-[13px] text-high hover:underline"><ArrowLeft className="w-3.5 h-3.5" /> Back</Link>
    </div>
  )
  if (!inc) return <div className="p-8"><Loading label="Fetching incident…" /></div>

  const ai = inc.aiAnalysis || {}
  const closed = inc.status === 'resolved' || inc.status === 'rejected'

  return (
    <div className="p-5 md:p-6 lg:p-8 max-w-6xl">
      <Link to="/command/incidents" className="inline-flex items-center gap-2 text-[12.5px] text-ink-mut hover:text-ink">
        <ArrowLeft className="w-3.5 h-3.5" /> All incidents
      </Link>

      {/* Header */}
      <div className="mt-4 flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="label text-ink-faint">Reference</div>
          <div className="mt-1 flex items-center gap-2 font-mono text-[18px]">
            <Hash className="w-4 h-4 text-high" /> {inc.ref}
            <SosBadge submittedVia={inc.submittedVia} />
          </div>
          <div className="mt-3 text-[26px] md:text-[32px] tracking-display font-medium capitalize leading-[1.1]">
            {inc.category} · {inc.address || 'Unknown location'}
          </div>
        </div>
        <div className="flex items-center gap-5">
          <SeverityMeter level={ai.severity || 'medium'} />
          <div className="text-right">
            <div className="label text-ink-faint">Priority</div>
            <div className="font-display italic text-high text-[36px] leading-none mt-1">{ai.priorityScore ?? '—'}</div>
          </div>
          <div className="text-right">
            <div className="label text-ink-faint">Status</div>
            <div className="mt-1 font-mono text-[11px] tracking-widest uppercase text-ink">{inc.status}</div>
          </div>
        </div>
      </div>

      {/* Primary actions */}
      <div className="mt-6 flex items-center gap-2 flex-wrap">
        {inc.status !== 'verified' && !closed && (
          <button onClick={() => action(() => incidentsApi.verify(inc.ref))} disabled={busy}
                  className="btn-primary !h-9"><CheckCircle2 className="w-4 h-4" /> Verify</button>
        )}
        {!closed && (
          <button onClick={() => action(() => incidentsApi.reject(inc.ref, 'Not an emergency'))} disabled={busy}
                  className="btn-ghost !h-9"><X className="w-4 h-4 text-critical" /> Reject</button>
        )}
        <AssignControl incident={inc} busy={busy} onSave={team => action(() => incidentsApi.assign(inc.ref, team))} />
        <StatusControl incident={inc} busy={busy} onSave={s => action(() => incidentsApi.status(inc.ref, s))} />
        {inc.reporterId && (
          <ModerateReporter reporterId={inc.reporterId} ref_={inc.ref} />
        )}
        {err && <span className="coord text-critical ml-auto">{err}</span>}
      </div>

      {/* Fake-report banner (above everything else when flagged) */}
      <TrustFlag trust={ai.trust} variant="panel" className="mt-6" />

      <div className="mt-6 grid lg:grid-cols-[1.4fr_1fr] gap-5">
        {/* LEFT — AI + overrides + description */}
        <section className="space-y-5">
          <div className="panel p-5">
            <div className="label text-ink-faint">AI summary</div>
            <p className="mt-2 text-[14px] text-ink leading-relaxed">{ai.summary || '—'}</p>
            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-hair pt-5 text-[13px]">
              <Meta label="Category"  value={ai.category || inc.category} meta={ai.categoryConfidence != null ? `${Math.round(ai.categoryConfidence*100)}%` : null} />
              <Meta label="Severity"  value={ai.severity} meta={ai.severityConfidence != null ? `${Math.round(ai.severityConfidence*100)}%` : null} />
              <Meta label="Model"     value={ai.modelVersion || '—'} meta={ai.processedAt ? new Date(ai.processedAt).toLocaleTimeString('en-IN', { hour12: false }) : null} />
            </div>
            {(ai.keywords || []).length > 0 && (
              <div className="mt-5 pt-5 border-t border-hair">
                <div className="label text-ink-faint">Signals</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {ai.keywords.map(k => <span key={k} className="font-mono text-[10.5px] px-1.5 py-0.5 border border-hair rounded-[2px] text-ink-mut">{k}</span>)}
                </div>
              </div>
            )}
            {ai.imageVerdict && (
              <div className="mt-5 pt-5 border-t border-hair">
                <div className="label text-ink-faint flex items-center gap-2">
                  Image verdict
                  <span className="font-mono text-[9.5px] text-high tracking-widest">GEMINI</span>
                </div>
                <p className="mt-2 text-[13.5px] text-ink leading-relaxed">{ai.imageVerdict}</p>
              </div>
            )}
          </div>

          <OverridesPanel incident={inc} busy={busy} onSeverity={(s, r) => action(() => incidentsApi.severity(inc.ref, s, r))}
                          onPriority={(p, r) => action(() => incidentsApi.priority(inc.ref, p, r))} />

          <div className="panel p-5">
            <div className="label text-ink-faint">Description</div>
            <p className="mt-2 text-[14px] text-ink leading-relaxed whitespace-pre-wrap">{inc.description || '—'}</p>
          </div>

          {inc.media?.length > 0 && (
            <div className="panel p-5">
              <div className="label text-ink-faint inline-flex items-center gap-1.5"><ImageIcon className="w-3 h-3" /> Media · {inc.media.length}</div>
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {inc.media.map((m, i) => (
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

        {/* RIGHT — map + history */}
        <aside className="space-y-5">
          <div className="panel overflow-hidden">
            <div className="px-5 py-3 border-b border-hair flex items-center justify-between">
              <div className="label text-ink-faint">Location</div>
              <CoordinateLabel lat={inc.location?.coordinates?.[1]} lng={inc.location?.coordinates?.[0]} />
            </div>
            <OpsMap incidents={[inc]} showAll className="h-[240px] border-0 rounded-none"
                    centre={[inc.location?.coordinates?.[1], inc.location?.coordinates?.[0]]} showHazard={false} />
          </div>

          {reporter && (
            <div className="panel p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="label text-ink-faint">Reporter</div>
                  <div className="mt-1 text-[16px] text-ink font-medium truncate">{reporter.name}</div>
                  <div className={`inline-block mt-1 font-mono text-[9.5px] tracking-widest uppercase px-1.5 py-0.5 rounded-[2px] border ${
                    reporter.status === 'suspended' ? 'border-critical/60 text-critical bg-critical/8'
                                                    : reporter.warningCount > 0 ? 'border-medium/60 text-medium bg-medium/8'
                                                    : 'border-resolved/60 text-resolved bg-resolved/8'}`}>
                    {reporter.status} · {reporter.warningCount} warnings
                  </div>
                </div>
                <button
                  onClick={() => setDrawerId(reporter.id)}
                  className="btn-ghost !h-8 !px-2.5 !text-[11.5px] shrink-0"
                  title="Open full citizen file">
                  <UserCircle className="w-3.5 h-3.5" /> Full profile
                  <ExternalLink className="w-3 h-3 ml-0.5 text-ink-faint" />
                </button>
              </div>

              <div className="mt-4 space-y-2 text-[12.5px]">
                <a href={`mailto:${reporter.email}?subject=DisasterAid%20report%20${inc.ref}`}
                   className="flex items-center gap-2 text-ink hover:text-high">
                  <Mail className="w-3.5 h-3.5 text-ink-faint" />
                  <span className="truncate">{reporter.email}</span>
                </a>
                {reporter.phoneNumber ? (
                  <a href={`tel:${reporter.phoneNumber}`}
                     className="flex items-center gap-2 text-ink hover:text-high">
                    <Phone className="w-3.5 h-3.5 text-ink-faint" />
                    <span>{reporter.phoneNumber}</span>
                    <span className="coord ml-auto">tap to call</span>
                  </a>
                ) : (
                  <div className="flex items-center gap-2 text-ink-faint">
                    <Phone className="w-3.5 h-3.5" /> No phone on file
                  </div>
                )}
                {reporter.region && (
                  <div className="coord">Region · {reporter.region}</div>
                )}
                {reporter.memberSince && (
                  <div className="coord">Member since {new Date(reporter.memberSince).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</div>
                )}
              </div>
            </div>
          )}

          <div className="panel p-5">
            <div className="label text-ink-faint">Status history</div>
            <ol className="mt-4 relative pl-6">
              <span className="absolute left-[9px] top-2 bottom-2 w-px bg-hair" />
              {(inc.statusHistory || []).map((s, i) => (
                <li key={i} className="relative py-2.5 pl-5">
                  <span className="absolute -left-[3px] top-[14px] w-3 h-3 rounded-full grid place-items-center bg-base ring-2 ring-base">
                    <span className="w-1.5 h-1.5 rounded-full bg-high" />
                  </span>
                  <div className="text-[12.5px] text-ink capitalize">{s.status}</div>
                  <div className="coord mt-0.5">{new Date(s.at).toLocaleString('en-IN', { hour12: false })}</div>
                  {s.note && <div className="text-[12px] text-ink-mut mt-1">{s.note}</div>}
                </li>
              ))}
            </ol>
          </div>

          {inc.assignedTeam && (
            <div className="panel p-5">
              <div className="label text-ink-faint">Assigned to</div>
              <div className="mt-1 text-[14px] text-ink">{inc.assignedTeam}</div>
            </div>
          )}
        </aside>
      </div>

      {drawerId && (
        <UserDetailDrawer
          id={drawerId}
          onClose={() => setDrawerId(null)}
        />
      )}
    </div>
  )
}

function Meta({ label, value, meta }) {
  return (
    <div>
      <div className="label text-ink-faint">{label}</div>
      <div className="mt-1 text-ink capitalize">{value}</div>
      {meta && <div className="coord mt-0.5">{meta}</div>}
    </div>
  )
}

function OverridesPanel({ incident, busy, onSeverity, onPriority }) {
  const ai = incident.aiAnalysis || {}
  const [sev, setSev] = useState(ai.severity || 'medium')
  const [score, setScore] = useState(ai.priorityScore ?? 50)
  const sevReason = 'Operator override'
  return (
    <div className="panel p-5">
      <div className="flex items-center gap-2 mb-3">
        <Sliders className="w-3.5 h-3.5 text-high" />
        <div className="label text-ink-faint">Override AI</div>
        <span className="coord ml-auto">audit-logged</span>
      </div>
      <div className="grid md:grid-cols-2 gap-5">
        <div>
          <div className="label text-ink-faint mb-2">Severity</div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {SEVS.map(s => (
              <button key={s} onClick={() => setSev(s)} disabled={busy}
                className={`h-8 px-2.5 rounded-[2px] border text-[11.5px] capitalize ${
                  sev === s ? 'border-high/60 bg-high/10 text-high' : 'border-hair text-ink-mut hover:text-ink'
                }`}>{s}</button>
            ))}
          </div>
          <button type="button" disabled={busy || sev === ai.severity} onClick={() => onSeverity(sev, sevReason)}
                  className="mt-3 btn-primary !h-8 !px-3 !text-[12px]">Apply severity</button>
        </div>
        <div>
          <div className="label text-ink-faint mb-2">Priority ({score})</div>
          <input type="range" min="0" max="100" value={score} onChange={e => setScore(Number(e.target.value))}
                 disabled={busy} className="w-full accent-[#E77B45]" />
          <button type="button" disabled={busy || score === ai.priorityScore} onClick={() => onPriority(score, sevReason)}
                  className="mt-3 btn-primary !h-8 !px-3 !text-[12px]">Apply priority</button>
        </div>
      </div>
      {(incident.overrides?.severity || incident.overrides?.priorityScore) && (
        <div className="mt-5 pt-4 border-t border-hair text-[12px] text-ink-mut space-y-1">
          <div className="label text-ink-faint">Previous overrides</div>
          {incident.overrides?.severity && (
            <div>Severity · {incident.overrides.severity.oldValue} → {incident.overrides.severity.newValue} · {new Date(incident.overrides.severity.at).toLocaleString('en-IN', { hour12: false })}</div>
          )}
          {incident.overrides?.priorityScore && (
            <div>Priority · {incident.overrides.priorityScore.oldValue} → {incident.overrides.priorityScore.newValue} · {new Date(incident.overrides.priorityScore.at).toLocaleString('en-IN', { hour12: false })}</div>
          )}
        </div>
      )}
    </div>
  )
}

function AssignControl({ incident, busy, onSave }) {
  const [team, setTeam] = useState(incident.assignedTeam || '')
  const [open, setOpen] = useState(false)
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-ghost !h-9">
        <UserCog className="w-4 h-4 text-high" /> {incident.assignedTeam ? 'Reassign' : 'Assign team'}
      </button>
    )
  }
  return (
    <div className="inline-flex items-center gap-2">
      <input value={team} onChange={e => setTeam(e.target.value)} placeholder="e.g. Fire Station Alpha"
             className="h-9 w-56 bg-graphite border border-hair rounded-[3px] px-3 text-[13px] focus:outline-none focus:border-high/60" />
      <button onClick={() => { onSave(team.trim()); setOpen(false) }} disabled={busy || !team.trim()}
              className="btn-primary !h-9 !px-3">Assign</button>
      <button onClick={() => setOpen(false)} className="btn-ghost !h-9 !px-2.5"><X className="w-4 h-4" /></button>
    </div>
  )
}

function StatusControl({ incident, busy, onSave }) {
  return (
    <select disabled={busy} value={incident.status}
      onChange={e => onSave(e.target.value)}
      className="h-9 bg-graphite border border-hair rounded-[3px] px-3 text-[13px] text-ink-mut focus:outline-none focus:border-high/60">
      {STAT.map(s => <option key={s} value={s}>{s}</option>)}
    </select>
  )
}

// Opens a small modal that pre-fills the current EMR ref so the warning / ban
// explicitly names the ticket it's issued against.
function ModerateReporter({ reporterId, ref_ }) {
  const [mode, setMode] = useReactState(null) // 'warn' | 'ban' | null
  const [reason, setReason] = useReactState('')
  const [busy, setBusy] = useReactState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const body = { reason, relatedRef: ref_ }
      if (mode === 'warn') {
        const r = await api.post(`/users/${reporterId}/warn`, body)
        pushToast({
          tone: r.autoBanned ? 'critical' : 'medium',
          title: r.autoBanned ? 'Reporter auto-banned' : `Warning sent (${r.warningCount}/${r.warningLimit})`,
          body: `Tied to ${ref_}.`,
        })
      } else {
        await api.post(`/users/${reporterId}/ban`, body)
        pushToast({ tone: 'critical', title: 'Reporter banned', body: `Tied to ${ref_}.` })
      }
      setMode(null); setReason('')
    } catch (e2) {
      pushToast({ tone: 'critical', title: 'Action failed', body: e2.body?.error || e2.message })
    } finally { setBusy(false) }
  }

  return (
    <>
      <button onClick={() => setMode('warn')} className="btn-ghost !h-9 !px-2.5 !text-[12px] border-medium/40 text-medium" title="Warn reporter">
        <AlertTriangle className="w-3.5 h-3.5" /> Warn reporter
      </button>
      <button onClick={() => setMode('ban')} className="btn-ghost !h-9 !px-2.5 !text-[12px] border-critical/40 text-critical" title="Ban reporter">
        <ShieldOff className="w-3.5 h-3.5" /> Ban reporter
      </button>
      {mode && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-4"
             onClick={() => !busy && setMode(null)}>
          <form onClick={e => e.stopPropagation()} onSubmit={submit}
            className="panel w-full max-w-[460px] p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="label text-ink-faint">Moderation</div>
                <div className="mt-0.5 font-display text-[22px] tracking-display">
                  {mode === 'warn' ? 'Warn reporter' : 'Ban reporter'}
                </div>
              </div>
              <button type="button" onClick={() => setMode(null)} className="text-ink-faint hover:text-ink"><X className="w-4 h-4" /></button>
            </div>
            <div className="panel-tight p-3 text-[12.5px]">
              <span className="text-ink-faint">Related ticket · </span>
              <span className="font-mono text-high">{ref_}</span>
              <div className="coord mt-1">This id is prefixed to the reason so the user sees exactly which report caused it.</div>
            </div>
            <div>
              <label className="label">Reason</label>
              <textarea className="input mt-1.5 !h-auto !py-2" rows={3}
                value={reason} onChange={e => setReason(e.target.value)}
                placeholder={mode === 'warn' ? 'e.g. Attached photo clearly unrelated to the described emergency.' : 'e.g. Repeat malicious reporter.'} />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button type="button" onClick={() => setMode(null)} disabled={busy} className="btn-ghost !h-9 !px-3">Cancel</button>
              <button type="submit" disabled={busy || reason.trim().length < 3}
                className={`btn !h-9 !px-3 ${mode === 'ban' ? 'bg-critical' : 'bg-medium'} text-base`}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : (mode === 'warn' ? <AlertTriangle className="w-4 h-4" /> : <ShieldOff className="w-4 h-4" />)}
                {mode === 'warn' ? 'Send warning' : 'Ban reporter'}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
