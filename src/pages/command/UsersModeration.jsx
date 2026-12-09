import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, ShieldOff, ShieldCheck, Search, UserX, Loader2, X, Hash, Mail, Phone, MapPin, Calendar, ChevronRight } from 'lucide-react'
import { api } from '../../services/apiClient.js'
import { pushToast } from '../../components/common/ToastHost.jsx'

export default function UsersModeration() {
  const [data, setData]       = useState(null)
  const [q, setQ]             = useState('')
  const [filter, setFilter]   = useState('all') // all | active | suspended | warned
  const [modal, setModal]     = useState(null) // {kind, user}
  const [drawerId, setDrawerId] = useState(null) // userId whose detail is shown

  async function refresh() {
    try {
      const d = await api.get('/users?role=citizen' + (q ? `&q=${encodeURIComponent(q)}` : ''))
      setData(d)
    } catch (e) { pushToast({ tone: 'critical', title: 'Load failed', body: e.message }) }
  }
  useEffect(() => { refresh() }, []) // eslint-disable-line

  const visible = (data?.users || []).filter(u => {
    if (filter === 'active')    return u.status === 'active' && u.warningCount === 0
    if (filter === 'suspended') return u.status === 'suspended'
    if (filter === 'warned')    return u.warningCount > 0 && u.status === 'active'
    return true
  })

  return (
    <div className="px-6 lg:px-10 py-10 max-w-[1200px] mx-auto">
      <div className="flex items-center gap-3 label text-ink-mut mb-6">
        <span className="w-8 h-px bg-high" /> Command · 06 — Citizen moderation
      </div>
      <h1 className="text-[32px] md:text-[40px] tracking-display font-medium leading-[1.02]">
        Citizens<span className="text-high">.</span>
      </h1>
      <div className="mt-1 coord">
        Warning limit {data?.warningLimit ?? 3} · auto-suspension on reaching it
      </div>

      {/* Toolbar */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="field !h-10 !px-3">
          <Search className="w-3.5 h-3.5 text-ink-faint" />
          <input className="input !h-9" placeholder="Search name or email"
                 value={q} onChange={e => setQ(e.target.value)}
                 onKeyDown={e => e.key === 'Enter' && refresh()} />
        </div>
        <div className="flex items-center gap-1 text-[12px]">
          {['all','active','warned','suspended'].map(k => (
            <button key={k} onClick={() => setFilter(k)}
              className={`px-3 h-9 border rounded-[3px] capitalize ${filter === k ? 'border-high/60 text-high bg-high/5' : 'border-hair text-ink-mut hover:border-hairStrong'}`}>
              {k}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="mt-5 panel overflow-hidden">
        <div className="grid grid-cols-[1.4fr_120px_80px_110px_1fr_200px] gap-3 px-4 py-3 border-b border-hair label text-ink-faint">
          <div>Name · email</div>
          <div>Status</div>
          <div>Warns</div>
          <div>Reports</div>
          <div>Latest warning</div>
          <div className="text-right">Actions</div>
        </div>
        {data === null ? (
          <div className="p-8 text-center coord">Loading…</div>
        ) : visible.length === 0 ? (
          <div className="p-8 text-center coord">No users match.</div>
        ) : (
          <div className="divide-y divide-hair">
            {visible.map(u => (
              <Row key={u.id} u={u}
                onOpen={() => setDrawerId(u.id)}
                onAct={(kind) => setModal({ kind, user: u })} />
            ))}
          </div>
        )}
      </div>

      {modal && (
        <ActionModal
          modal={modal} onClose={() => setModal(null)}
          onDone={() => { setModal(null); refresh() }}
        />
      )}

      {drawerId && (
        <UserDetailDrawer id={drawerId}
          onClose={() => setDrawerId(null)}
          onAct={(kind, user) => setModal({ kind, user })}
          onActionCompleted={refresh} />
      )}
    </div>
  )
}

function Row({ u, onAct, onOpen }) {
  const tone = u.status === 'suspended' ? 'text-critical' : u.warningCount > 0 ? 'text-medium' : 'text-resolved'
  const latest = u.warnings?.[u.warnings.length - 1]
  return (
    <div className="grid grid-cols-[1.4fr_120px_80px_110px_1fr_200px] gap-3 px-4 py-3 items-center text-[13px] hover:bg-elev/40 transition-colors group">
      <button onClick={onOpen} className="min-w-0 text-left group/name">
        <div className="truncate flex items-center gap-1.5">
          {u.name}
          <ChevronRight className="w-3 h-3 text-ink-faint group-hover/name:text-high transition-colors" />
        </div>
        <div className="coord truncate">{u.email}</div>
      </button>
      <div className={`font-mono text-[10.5px] tracking-widest uppercase ${tone}`}>{u.status}</div>
      <div className="font-mono text-[12px]">
        <span className={u.warningCount >= 2 ? 'text-critical' : u.warningCount > 0 ? 'text-medium' : 'text-ink-mut'}>
          {u.warningCount}/3
        </span>
      </div>
      <div className="coord">
        {u.reportsTotal} · <span className="text-critical">{u.reportsRejected} rejected</span>
      </div>
      <div className="min-w-0 truncate text-[12.5px] text-ink-mut">
        {latest ? `"${latest.reason}" — ${latest.by}` : '—'}
      </div>
      <div className="flex items-center justify-end gap-2">
        {u.status === 'suspended' ? (
          <button onClick={() => onAct('unban')} className="btn-ghost !h-8 !px-2.5 !text-[12px] border-resolved/40 text-resolved">
            <ShieldCheck className="w-3.5 h-3.5" /> Unban
          </button>
        ) : (
          <>
            <button onClick={() => onAct('warn')} className="btn-ghost !h-8 !px-2.5 !text-[12px] border-medium/40 text-medium">
              <AlertTriangle className="w-3.5 h-3.5" /> Warn
            </button>
            <button onClick={() => onAct('ban')} className="btn-ghost !h-8 !px-2.5 !text-[12px] border-critical/40 text-critical">
              <ShieldOff className="w-3.5 h-3.5" /> Ban
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function ActionModal({ modal, onClose, onDone }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy]     = useState(false)
  const [err, setErr]       = useState(null)
  const { kind, user } = modal

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setErr(null)
    try {
      if (kind === 'warn') {
        const r = await api.post(`/users/${user.id}/warn`, { reason })
        pushToast({
          tone: r.autoBanned ? 'critical' : 'medium',
          title: r.autoBanned ? `${user.name} auto-banned` : `Warning issued (${r.warningCount}/${r.warningLimit})`,
          body: r.autoBanned ? 'Reached warning limit.' : 'User has been notified in real time.',
        })
      } else if (kind === 'ban') {
        await api.post(`/users/${user.id}/ban`, { reason })
        pushToast({ tone: 'critical', title: `${user.name} banned`, body: 'Account suspended and signed out.' })
      } else if (kind === 'unban') {
        await api.post(`/users/${user.id}/unban`)
        pushToast({ tone: 'resolved', title: `${user.name} restored`, body: 'They can sign in again.' })
      }
      onDone()
    } catch (e2) {
      setErr(e2.body?.error || e2.message)
    } finally { setBusy(false) }
  }

  const title = kind === 'warn' ? 'Issue warning' : kind === 'ban' ? 'Ban account' : 'Unban account'
  const needsReason = kind === 'warn' || kind === 'ban'

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-4" onClick={onClose}>
      <form onClick={e => e.stopPropagation()} onSubmit={submit}
            className="panel w-full max-w-[460px] p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="label text-ink-faint">{kind === 'unban' ? 'Restore' : 'Moderation'}</div>
            <div className="mt-0.5 font-display text-[22px] tracking-display">{title}</div>
          </div>
          <button type="button" onClick={onClose} className="text-ink-faint hover:text-ink"><X className="w-4 h-4" /></button>
        </div>
        <div className="text-[13px]">
          <div><span className="text-ink-faint">User · </span>{user.name}</div>
          <div className="coord">{user.email} · {user.warningCount}/3 warnings</div>
        </div>
        {needsReason && (
          <div>
            <label className="label">Reason {kind === 'warn' && user.warningCount >= 2 && <span className="text-critical">· will auto-ban</span>}</label>
            <textarea className="input mt-1.5 !h-auto !py-2" rows={3}
              value={reason} onChange={e => setReason(e.target.value)}
              placeholder={kind === 'warn' ? 'e.g. Submitted an unrelated image as emergency evidence.' : 'e.g. Repeated malicious reports.'} />
            <div className="coord mt-1">3–240 characters. The user will see this exact message.</div>
          </div>
        )}
        {kind === 'unban' && (
          <div className="text-[12.5px] text-ink-mut panel-tight p-3">
            This will clear <span className="text-high">all {user.warningCount} warnings</span> and restore full access. Fresh slate.
          </div>
        )}
        {err && (
          <div className="text-[12.5px] text-critical flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5" />
            {err === 'cannot_moderate_self' ? "You can't moderate your own account." :
             err === 'only_citizens_can_be_warned' || err === 'only_citizens_can_be_banned' ? 'Only citizens can be moderated.' :
             err === 'already_suspended' ? 'This account is already suspended.' : err}
          </div>
        )}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost !h-9 !px-3">Cancel</button>
          <button type="submit" disabled={busy || (needsReason && reason.trim().length < 3)}
            className={`btn !h-9 !px-3 ${kind === 'ban' ? 'bg-critical text-base hover:bg-[#E0665F]' : kind === 'unban' ? 'bg-resolved text-base' : 'bg-medium text-base'}`}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> :
             kind === 'warn' ? <><AlertTriangle className="w-4 h-4" /> Send warning</> :
             kind === 'ban'  ? <><UserX className="w-4 h-4" /> Ban user</> :
                               <><ShieldCheck className="w-4 h-4" /> Restore</>}
          </button>
        </div>
      </form>
    </div>
  )
}

// Slide-over drawer with the user's full profile, warning history, and all
// their reports. Each report deep-links to the inspector.
function UserDetailDrawer({ id, onClose, onAct, onActionCompleted }) {
  const [data, setData] = useState(null)
  const [err, setErr]   = useState(null)

  useEffect(() => {
    let cancelled = false
    api.get(`/users/${id}`)
      .then(d => { if (!cancelled) setData(d) })
      .catch(e => { if (!cancelled) setErr(e.body?.error || e.message) })
    return () => { cancelled = true }
  }, [id])

  const u = data?.user
  const joined = u?.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'
  const initials = (u?.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <aside className="relative w-full max-w-[560px] h-full bg-base border-l border-hair overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-base/95 backdrop-blur border-b border-hair px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <div className="label text-ink-faint">Citizen file</div>
            <div className="mt-0.5 font-display text-[22px] tracking-display leading-none">
              {u?.name || 'Loading…'}
            </div>
          </div>
          <button onClick={onClose} className="text-ink-faint hover:text-ink"><X className="w-4 h-4" /></button>
        </div>

        {err && <div className="m-6 text-critical text-[12.5px]">{err}</div>}
        {!data && !err && <div className="p-6 coord">Loading…</div>}

        {u && (
          <div className="p-6 space-y-6">
            {/* Identity */}
            <div className="flex items-start gap-4">
              <div className="w-[72px] h-[72px] rounded-[4px] border border-hairStrong bg-elev grid place-items-center font-display text-[28px] text-high">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] text-ink-mut space-y-1">
                  <div className="flex items-center gap-2"><Mail className="w-3 h-3" /> {u.email}</div>
                  {u.phoneNumber && <div className="flex items-center gap-2"><Phone className="w-3 h-3" /> {u.phoneNumber}</div>}
                  <div className="flex items-center gap-2"><MapPin className="w-3 h-3" /> {u.region || '—'}</div>
                  <div className="flex items-center gap-2"><Calendar className="w-3 h-3" /> Joined {joined}</div>
                </div>
                <div className={`mt-2 inline-block font-mono text-[10.5px] tracking-widest uppercase px-2 py-0.5 rounded-[2px] border ${
                  u.status === 'suspended' ? 'border-critical/60 text-critical bg-critical/8'
                                            : u.warningCount > 0 ? 'border-medium/60 text-medium bg-medium/8'
                                            : 'border-resolved/60 text-resolved bg-resolved/8'}`}>
                  {u.status} · {u.warningCount}/{data.warningLimit} warnings
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-2">
              <StatMini label="Reports"  value={data.stats?.total    ?? 0} />
              <StatMini label="Verified" value={data.stats?.verified ?? 0} tone="text-high" />
              <StatMini label="Rejected" value={data.stats?.rejected ?? 0} tone="text-critical" />
              <StatMini label="SOS"      value={data.stats?.sos      ?? 0} tone="text-critical" />
            </div>

            {/* Suspension notice */}
            {u.status === 'suspended' && (
              <div className="panel p-4 border border-critical/50 bg-critical/8">
                <div className="label text-critical flex items-center gap-2"><ShieldOff className="w-3 h-3" /> Suspended</div>
                <div className="mt-1 text-[12.5px] text-ink">{u.suspensionReason}</div>
                <div className="mt-1 coord">{u.suspendedAt && new Date(u.suspendedAt).toLocaleString('en-IN', { hour12: false })}</div>
              </div>
            )}

            {/* Warning history */}
            {u.warnings?.length > 0 && (
              <div>
                <div className="label text-ink-faint">Warning history</div>
                <ul className="mt-2 space-y-2">
                  {u.warnings.slice().reverse().map((w, i) => (
                    <li key={i} className="panel-tight p-3 text-[12.5px]">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-3 h-3 text-medium" />
                        <span className="text-ink">{w.reason}</span>
                      </div>
                      <div className="mt-1 coord">By {w.by} · {new Date(w.at).toLocaleString('en-IN', { hour12: false })}</div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Reports */}
            <div>
              <div className="flex items-center justify-between">
                <div className="label text-ink-faint">All reports ({data.reports?.length || 0})</div>
                <div className="coord">Click to open</div>
              </div>
              <ul className="mt-2 divide-y divide-hair border border-hair rounded-[3px]">
                {(data.reports || []).map(r => (
                  <li key={r._id}>
                    <Link to={`/command/incidents/${r.ref}`}
                      className="flex items-center gap-3 px-3 py-2.5 hover:bg-elev/50 transition-colors">
                      <Hash className="w-3 h-3 text-high" />
                      <span className="font-mono text-[12px] text-ink">{r.ref}</span>
                      <span className="text-[12.5px] text-ink capitalize">{r.category}</span>
                      {r.submittedVia === 'sos' && (
                        <span className="font-mono text-[9.5px] px-1.5 py-0.5 bg-critical/15 border border-critical/50 text-critical rounded-[2px]">SOS</span>
                      )}
                      <span className="font-mono text-[10.5px] tracking-widest uppercase text-ink-mut ml-auto">{r.status}</span>
                      <ChevronRight className="w-3 h-3 text-ink-faint" />
                    </Link>
                  </li>
                ))}
                {(data.reports?.length || 0) === 0 && (
                  <li className="px-3 py-3 coord">No reports yet.</li>
                )}
              </ul>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-2 border-t border-hair">
              {u.status === 'suspended' ? (
                <button onClick={() => onAct('unban', u)}
                  className="btn-ghost !h-9 !px-3 border-resolved/40 text-resolved">
                  <ShieldCheck className="w-3.5 h-3.5" /> Unban user
                </button>
              ) : (
                <>
                  <button onClick={() => onAct('warn', u)}
                    className="btn-ghost !h-9 !px-3 border-medium/40 text-medium">
                    <AlertTriangle className="w-3.5 h-3.5" /> Issue warning
                  </button>
                  <button onClick={() => onAct('ban', u)}
                    className="btn-ghost !h-9 !px-3 border-critical/40 text-critical">
                    <ShieldOff className="w-3.5 h-3.5" /> Ban user
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </aside>
    </div>
  )
}

function StatMini({ label, value, tone = 'text-ink' }) {
  return (
    <div className="panel-tight p-3">
      <div className="label text-ink-faint">{label}</div>
      <div className={`mt-1 font-display italic text-[22px] leading-none ${tone}`}>{value}</div>
    </div>
  )
}
