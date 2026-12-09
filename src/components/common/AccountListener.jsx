// Global listener for account-moderation events (warnings, bans, restores).
// Mounted once in App.jsx so toasts fire no matter which route the user is on,
// and bans auto-logout and redirect to /auth/login with a visible notice.
import { useNavigate } from 'react-router-dom'
import { useSocketEvent } from '../../services/socket.js'
import { useAuth } from '../../store/auth.js'
import { useNotifications } from '../../store/notifications.js'
import { pushToast } from './ToastHost.jsx'

const STATUS_LABELS = {
  verified:    { title: 'Verified by authority',       body: 'A responder is being assigned.' },
  assigned:    { title: 'Team assigned',               body: 'A response team is on it.' },
  in_progress: { title: 'Response in progress',        body: 'Responders are on the ground.' },
  resolved:    { title: 'Resolved',                    body: 'This incident has been closed.' },
  rejected:    { title: 'Closed — not actionable',     body: 'Authorities did not escalate this report.' },
}
const TONE_FOR = { verified: 'high', assigned: 'high', in_progress: 'medium', resolved: 'resolved', rejected: 'critical' }

export default function AccountListener() {
  const nav = useNavigate()
  const user = useAuth(s => s.user)
  const forceLogout = useAuth(s => s.forceLogout)
  const addNotif = useNotifications(s => s.add)

  useSocketEvent('account:warning', ({ reason, by, count, limit, relatedRef }) => {
    const remaining = Math.max(0, (limit || 3) - (count || 0))
    const title = `Warning ${count}/${limit} from ${by || 'authority'}`
    const body  = `${reason}${relatedRef ? ` (report ${relatedRef})` : ''} · ${remaining === 0 ? 'Next violation will suspend your account.' : `${remaining} more before auto-ban.`}`
    pushToast({ tone: 'medium', title, body, ttlMs: 10000 })
    addNotif(user?.id, { kind: 'warning', title, body, ref: relatedRef || null })
  })

  useSocketEvent('account:banned', ({ reason, by, relatedRef }) => {
    // Persist before logout so the record survives.
    addNotif(user?.id, {
      kind: 'banned',
      title: 'Account suspended',
      body: `${reason}${relatedRef ? ` (report ${relatedRef})` : ''}`,
      ref: relatedRef || null,
    })
    forceLogout({ reason, by })
    nav('/auth/login', { replace: true })
  })

  useSocketEvent('account:restored', ({ by }) => {
    const title = 'Account restored'
    const body  = `${by || 'An authority'} lifted your suspension. Welcome back.`
    pushToast({ tone: 'resolved', title, body, ttlMs: 7000 })
    addNotif(user?.id, { kind: 'restored', title, body })
  })

  // Status changes on the citizen's own reports.
  useSocketEvent('incident:updated', ({ incident, meta }) => {
    if (!incident || String(incident.reporterId) !== String(user?.id)) return
    if (meta?.kind === 'severity_override' || meta?.kind === 'priority_override') return
    const status = meta?.kind === 'status' ? meta.new
                 : ['verified','rejected','assigned'].includes(meta?.kind) ? meta.kind
                 : incident.status
    const label = STATUS_LABELS[status]
    if (!label) return
    const extra = meta?.kind === 'assigned' && meta?.team ? ` Team: ${meta.team}.` : ''
    pushToast({
      tone: TONE_FOR[status] || 'high',
      title: label.title,
      body: `${incident.ref} · ${label.body}${extra}`,
      ttlMs: 7000,
    })
    addNotif(user?.id, {
      kind: 'status',
      title: label.title,
      body: `${label.body}${extra}`,
      ref: incident.ref,
    })
  })

  return null
}
