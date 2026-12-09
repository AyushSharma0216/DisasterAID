import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LayoutDashboard, List, Map as MapIcon, BarChart3, Shield, LogOut, Bell, UserCircle2, Users as UsersIcon } from 'lucide-react'
import Logo from '../brand/Logo.jsx'
import StatusPill from '../common/StatusPill.jsx'
import LiveIndicator from '../common/LiveIndicator.jsx'
import { useAuth } from '../../store/auth.js'

const LINKS = [
  { to: '/command',             label: 'Overview',      Icon: LayoutDashboard, end: true },
  { to: '/command/map',         label: 'Full map',      Icon: MapIcon },
  { to: '/command/incidents',   label: 'All incidents', Icon: List },
  { to: '/command/users',       label: 'Citizens',      Icon: UsersIcon },
  { to: '/command/analytics',   label: 'Analytics',     Icon: BarChart3 },
]

export default function CommandShell() {
  const user = useAuth(s => s.user)
  const logout = useAuth(s => s.logout)
  const nav = useNavigate()
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t) }, [])

  const utc = now.toISOString().slice(11, 19)
  const ist = now.toLocaleTimeString('en-IN', { hour12: false })

  return (
    <div className="min-h-screen bg-base text-ink flex">
      {/* Sidebar */}
      <aside className="hidden md:flex flex-col w-[220px] shrink-0 border-r border-hair bg-base/70">
        <div className="h-[56px] px-4 flex items-center border-b border-hair">
          <Logo />
        </div>
        <nav className="p-3 space-y-0.5">
          <div className="label text-ink-faint px-3 py-2">Operations</div>
          {LINKS.map(({ to, label, Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-[3px] text-[13.5px] transition-colors ${
                  isActive ? 'bg-high/10 text-high' : 'text-ink-mut hover:text-ink hover:bg-elev'
                }`
              }>
              <Icon className="w-4 h-4" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto p-5 border-t border-hair bg-topo/30">
          <div className="flex items-center gap-2 label text-ink-faint">
            <Shield className="w-3 h-3" /> Clearance
          </div>
          <div className="mt-1.5 text-[13px] text-ink">{user?.name}</div>
          <div className="font-mono text-[11px] text-ink-faint">{user?.email}</div>
          <div className="mt-3 coord">{user?.region || 'MH-07'} · Mumbai</div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="h-[56px] px-4 md:px-6 border-b border-hair flex items-center justify-between gap-4 sticky top-0 bg-base/90 backdrop-blur z-30">
          <div className="flex items-center gap-4">
            <div className="md:hidden"><Logo /></div>
            <span className="label text-ink-faint">Command Centre · {user?.region || 'MH-07'}</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden md:flex items-center gap-3 coord">
              <span><span className="text-ink-faint">UTC</span> {utc}</span>
              <span className="w-px h-3 bg-hair" />
              <span><span className="text-ink-faint">IST</span> {ist}</span>
            </span>
            <LiveIndicator />
            <StatusPill tone="resolved">Session</StatusPill>
            <button className="btn-ghost !h-8 !px-2.5" title="Notifications"><Bell className="w-3.5 h-3.5" /></button>
            <Link to="/command/profile" className="btn-ghost !h-8 !px-2.5" title={user?.name || 'Profile'}>
              <UserCircle2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline max-w-[100px] truncate">{user?.name?.split(' ')[0] || 'Profile'}</span>
            </Link>
            <button onClick={() => { logout(); nav('/') }} className="btn-ghost !h-8 !px-2.5" title="Sign out">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0"><Outlet /></main>
      </div>
    </div>
  )
}
