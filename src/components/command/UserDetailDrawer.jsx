import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle, ShieldOff, ShieldCheck, X, Hash, Mail, Phone, MapPin,
  Calendar, ChevronRight, Copy, Check, Clock,
} from 'lucide-react'
import { api } from '../../services/apiClient.js'
import { pushToast } from '../common/ToastHost.jsx'

export default function UserDetailDrawer({ id, onClose, onAct, onActionCompleted }) {
  const [data, setData] = useState(null)
  const [err, setErr]   = useState(null)
  const [copied, setCopied] = useState('')

  useEffect(() => {
    let cancelled = false
    api.get(`/users/${id}`)
      .then(d => { if (!cancelled) setData(d) })
      .catch(e => { if (!cancelled) setErr(e.body?.error || e.message) })
    return () => { cancelled = true }
  }, [id])

  const u = data?.user
  const joined = u?.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'
  const lastLogin = u?.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString('en-IN', { hour12: false }) : '—'
  const initials = (u?.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')

  async function copy(kind, value) {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(kind)
      setTimeout(() => setCopied(''), 1200)
    } catch { pushToast({ tone: 'critical', title: 'Copy failed' }) }
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <aside className="relative w-full max-w-[580px] h-full bg-base border-l border-hair overflow-y-auto">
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
                <div className={`inline-block font-mono text-[10.5px] tracking-widest uppercase px-2 py-0.5 rounded-[2px] border ${
                  u.status === 'suspended' ? 'border-critical/60 text-critical bg-critical/8'
                                            : u.warningCount > 0 ? 'border-medium/60 text-medium bg-medium/8'
                                            : 'border-resolved/60 text-resolved bg-resolved/8'}`}>
                  {u.status} · {u.warningCount}/{data.warningLimit} warnings
                </div>
                <div className="mt-1 coord">Member since {joined}</div>
                <div className="coord flex items-center gap-1.5"><Clock className="w-3 h-3" /> Last login {lastLogin}</div>
              </div>
            </div>

            {/* Contact — clickable + copyable */}
            <div className="panel p-4 space-y-2.5">
              <div className="label text-ink-faint">Contact</div>
              <ContactRow icon={Mail} label="Email" value={u.email}
                href={`mailto:${u.email}?subject=Regarding your DisasterAid report`}
                copyKey="email" copied={copied === 'email'} onCopy={() => copy('email', u.email)} />
              {u.phoneNumber ? (
                <ContactRow icon={Phone} label="Phone" value={u.phoneNumber}
                  href={`tel:${u.phoneNumber}`}
                  copyKey="phone" copied={copied === 'phone'} onCopy={() => copy('phone', u.phoneNumber)} />
              ) : (
                <div className="flex items-center gap-2 text-[12.5px] text-ink-faint">
                  <Phone className="w-3 h-3" /> No phone on file
                </div>
              )}
              <div className="flex items-center gap-2 text-[12.5px] text-ink-mut">
                <MapPin className="w-3 h-3" /> {u.region || 'Region not set'}
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-2">
              <StatMini label="Reports"  value={data.stats?.total    ?? 0} />
              <StatMini label="Verified" value={data.stats?.verified ?? 0} tone="text-high" />
              <StatMini label="Rejected" value={data.stats?.rejected ?? 0} tone="text-critical" />
              <StatMini label="SOS"      value={data.stats?.sos      ?? 0} tone="text-critical" />
            </div>

            {u.status === 'suspended' && (
              <div className="panel p-4 border border-critical/50 bg-critical/8">
                <div className="label text-critical flex items-center gap-2"><ShieldOff className="w-3 h-3" /> Suspended</div>
                <div className="mt-1 text-[12.5px] text-ink">{u.suspensionReason}</div>
                <div className="mt-1 coord">{u.suspendedAt && new Date(u.suspendedAt).toLocaleString('en-IN', { hour12: false })}</div>
              </div>
            )}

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

            <div>
              <div className="flex items-center justify-between">
                <div className="label text-ink-faint">All reports ({data.reports?.length || 0})</div>
                <div className="coord">Click to open</div>
              </div>
              <ul className="mt-2 divide-y divide-hair border border-hair rounded-[3px]">
                {(data.reports || []).map(r => (
                  <li key={r._id}>
                    <Link to={`/command/incidents/${r.ref}`} onClick={onClose}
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

            {onAct && (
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
            )}
          </div>
        )}
      </aside>
    </div>
  )
}

function ContactRow({ icon: Icon, label, value, href, copied, onCopy }) {
  return (
    <div className="flex items-center gap-2 text-[12.5px]">
      <Icon className="w-3.5 h-3.5 text-ink-faint shrink-0" />
      <span className="font-mono text-[10.5px] tracking-widest uppercase text-ink-faint w-12 shrink-0">{label}</span>
      <a href={href} className="text-ink hover:text-high truncate flex-1" title={value}>{value}</a>
      <button onClick={onCopy} className="text-ink-faint hover:text-ink" title={`Copy ${label.toLowerCase()}`}>
        {copied ? <Check className="w-3.5 h-3.5 text-resolved" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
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
