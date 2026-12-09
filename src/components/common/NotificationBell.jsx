// Persistent notification inbox for citizens. Shows a red badge with unread
// count; opens a dropdown with the last 50 entries (warnings, bans, status
// changes). Clicking an item with an EMR ref deep-links to that report.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Trash2, CheckCircle2, AlertTriangle, ShieldOff, ShieldCheck, Hash } from 'lucide-react'
import { useAuth } from '../../store/auth.js'
import { useNotifications } from '../../store/notifications.js'

const KIND_ICON = {
  warning:  { Icon: AlertTriangle, cls: 'text-medium' },
  banned:   { Icon: ShieldOff,     cls: 'text-critical' },
  restored: { Icon: ShieldCheck,   cls: 'text-resolved' },
  status:   { Icon: Hash,          cls: 'text-high' },
  info:     { Icon: CheckCircle2,  cls: 'text-ink-mut' },
}

function timeAgo(iso) {
  const ms = Date.now() - new Date(iso).getTime()
  const m = Math.round(ms / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.round(h / 24)}d ago`
}

export default function NotificationBell() {
  const nav = useNavigate()
  const user = useAuth(s => s.user)
  // Select the stable bucket reference, then derive items/unread from it so
  // every render doesn't produce a new array and trigger an infinite loop.
  const bucket = useNotifications(s => (user?.id ? s.byUser[user.id] : null))
  const items  = useMemo(() => bucket?.items || [], [bucket])
  const unread = bucket?.unread || 0
  const markAllRead = useNotifications(s => s.markAllRead)
  const clear       = useNotifications(s => s.clear)
  const [open, setOpen] = useState(false)
  const anchorRef = useRef(null)

  useEffect(() => {
    if (!open) return
    function onDown(e) { if (anchorRef.current && !anchorRef.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  function toggle() {
    setOpen(v => {
      if (!v) markAllRead(user?.id)
      return !v
    })
  }
  function openItem(it) {
    setOpen(false)
    if (it.ref) nav(`/app/reports/${it.ref}`)
  }

  return (
    <div className="relative" ref={anchorRef}>
      <button onClick={toggle}
        className="btn-ghost !h-9 !px-2.5 relative" title="Notifications">
        <Bell className="w-3.5 h-3.5" />
        {unread > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1
            bg-critical text-base text-[9.5px] font-mono font-bold
            rounded-full grid place-items-center animate-pulse border border-base">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[360px] max-h-[520px] overflow-hidden
          panel z-50 flex flex-col shadow-2xl">
          <div className="flex items-center justify-between px-4 py-3 border-b border-hair">
            <div>
              <div className="label text-ink-faint">Inbox</div>
              <div className="font-display text-[16px] tracking-display leading-none mt-0.5">
                Notifications
              </div>
            </div>
            {items.length > 0 && (
              <button onClick={() => clear(user?.id)} title="Clear all"
                className="text-ink-faint hover:text-critical transition-colors">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="flex-1 grid place-items-center py-10 text-center">
              <div>
                <Bell className="w-5 h-5 text-ink-faint mx-auto mb-2 opacity-50" />
                <div className="coord">All quiet.</div>
                <div className="mt-1 text-[12px] text-ink-mut">You'll be notified when your reports change or an authority reaches out.</div>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto divide-y divide-hair">
              {items.map(it => {
                const { Icon, cls } = KIND_ICON[it.kind] || KIND_ICON.info
                return (
                  <button key={it.id} onClick={() => openItem(it)}
                    className={`w-full text-left px-4 py-3 hover:bg-elev/50 transition-colors ${!it.read ? 'bg-high/[0.03]' : ''}`}>
                    <div className="flex items-start gap-3">
                      <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${cls}`} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <div className={`text-[12.5px] ${cls} font-medium truncate`}>{it.title}</div>
                          {!it.read && <span className="w-1.5 h-1.5 rounded-full bg-high shrink-0" />}
                        </div>
                        <div className="mt-0.5 text-[12px] text-ink leading-snug">{it.body}</div>
                        <div className="mt-1 flex items-center gap-2 coord">
                          {it.ref && <span className="font-mono text-high">{it.ref}</span>}
                          <span>{timeAgo(it.at)}</span>
                        </div>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
