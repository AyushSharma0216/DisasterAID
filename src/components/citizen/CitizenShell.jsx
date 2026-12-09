import { useState, useEffect } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Siren, LayoutDashboard, FilePlus2, FileClock, Map, BookOpen, LogOut, Menu, X, UserCircle2 } from 'lucide-react'
import Logo from '../brand/Logo.jsx'
import StatusPill from '../common/StatusPill.jsx'
import LiveIndicator from '../common/LiveIndicator.jsx'
import CoordinateLabel from '../common/CoordinateLabel.jsx'
import { useAuth } from '../../store/auth.js'
import { getCurrentLocation, reverseGeocode } from '../../services/locationApi.js'
import NotificationBell from '../common/NotificationBell.jsx'

const FALLBACK = { lat: 19.0760, lng: 72.8777, label: 'Mumbai · MH-07' }

const LINKS = [
  { to: '/app',          label: 'Dashboard',         Icon: LayoutDashboard, end: true },
  { to: '/app/report',   label: 'Report emergency',  Icon: FilePlus2 },
  { to: '/app/reports',  label: 'My reports',        Icon: FileClock },
  { to: '/app/nearby',   label: 'Nearby incidents',  Icon: Map },
  { to: '/app/safety',   label: 'Safety guides',     Icon: BookOpen },
]

export default function CitizenShell() {
  const user = useAuth(s => s.user)
  const logout = useAuth(s => s.logout)
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [now, setNow] = useState(new Date())
  const [loc, setLoc] = useState(FALLBACK)
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const g = await getCurrentLocation()
        const [lat, lng] = g.coords
        const rev = await reverseGeocode(lat, lng).catch(() => null)
        const addr = rev?.short || `${lat.toFixed(4)}°, ${lng.toFixed(4)}°`
        if (!cancelled) setLoc({ lat, lng, label: addr })
      } catch {
        // permission denied or no GPS — keep the Mumbai fallback
      }
    })()
    return () => { cancelled = true }
  }, [])

  return (
    <div className="min-h-screen bg-base text-ink flex flex-col">
      {/* Topbar */}
      <header className="h-[56px] border-b border-hair px-4 md:px-6 flex items-center justify-between gap-4 sticky top-0 bg-base z-40">
        <div className="flex items-center gap-4">
          <button className="md:hidden btn-ghost !h-9 !px-2.5" onClick={() => setOpen(v => !v)}>
            {open ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
          <Logo />
          <span className="hidden md:flex items-center gap-3 label text-ink-faint pl-4 border-l border-hair">
            <span className="w-6 h-px bg-high" />
            Citizen · {user?.region || 'MH-07'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden md:inline coord">
            {now.toLocaleTimeString('en-IN', { hour12: false })} IST
          </span>
          <LiveIndicator />
          <StatusPill tone="resolved">Session</StatusPill>
          <Link to="/app/sos" className="btn-critical !h-9 !px-3 !text-[12px]">
            <Siren className="w-3.5 h-3.5" /> SOS
          </Link>
          <NotificationBell />
          <Link to="/app/profile" className="btn-ghost !h-9 !px-2.5" title={user?.name || 'Profile'}>
            <UserCircle2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline max-w-[90px] truncate">{user?.name?.split(' ')[0] || 'Profile'}</span>
          </Link>
          <button onClick={() => { logout(); nav('/') }} className="btn-ghost !h-9 !px-2.5" title="Sign out">
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      <div className="flex-1 grid md:grid-cols-[240px_1fr]">
        {/* Sidebar */}
        <aside className={`${open ? 'block' : 'hidden'} md:block border-r border-hair bg-base/60`}>
          <nav className="p-3 space-y-0.5">
            <div className="label text-ink-faint px-3 py-2">Operations</div>
            {LINKS.map(({ to, label, Icon, end }) => (
              <NavLink
                key={to} to={to} end={end}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-[3px] text-[13.5px] transition-colors ${
                    isActive ? 'bg-high/10 text-high' : 'text-ink-mut hover:text-ink hover:bg-elev'
                  }`
                }
              >
                <Icon className="w-4 h-4" /> {label}
              </NavLink>
            ))}
          </nav>
          <div className="px-5 pt-6 pb-8 border-t border-hair mt-3 bg-topo/30">
            <div className="label text-ink-faint">Signed in as</div>
            <div className="mt-1 text-[13px] text-ink">{user?.name}</div>
            <div className="mt-0.5 font-mono text-[11px] text-ink-faint">{user?.email}</div>
            <div className="mt-5">
              <CoordinateLabel lat={loc.lat} lng={loc.lng} label={loc.label} stacked />
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0"><Outlet /></main>
      </div>
    </div>
  )
}
