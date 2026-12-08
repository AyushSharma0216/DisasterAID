import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Siren, LogOut, LayoutGrid } from 'lucide-react'
import Logo from '../brand/Logo.jsx'
import { useAuth, roleHome } from '../../store/auth.js'

const LINKS = [
  { to: '/',         label: 'Overview' },
  { to: '/platform', label: 'Platform' },
  { to: '/about',    label: 'About' },
]

export default function Nav({ overlay = true }) {
  const [scrolled, setScrolled] = useState(false)
  const user = useAuth(s => s.user)
  const logout = useAuth(s => s.logout)
  const nav = useNavigate()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`${overlay ? 'absolute' : 'sticky'} top-0 inset-x-0 z-50 transition-colors duration-300 ease-op ${
        scrolled ? 'bg-base/85 backdrop-blur-xl border-b border-hair' : 'bg-transparent'
      }`}
    >
      <nav className="mx-auto max-w-[1440px] h-[64px] px-6 lg:px-10 flex items-center justify-between gap-6">
        <Logo />

        <div className="hidden md:flex items-center gap-7 absolute left-1/2 -translate-x-1/2">
          {LINKS.map(l => (
            <NavLink key={l.to} to={l.to}
              className={({ isActive }) => `text-[13px] transition-colors ${isActive ? 'text-ink' : 'text-ink-mut hover:text-ink'}`}>
              {l.label}
            </NavLink>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link to={roleHome(user.role)} className="btn-ghost !h-9">
                <LayoutGrid className="w-3.5 h-3.5 text-high" />
                <span className="hidden sm:inline">
                  {user.role === 'authority' ? 'Command centre' :
                   user.role === 'admin' ? 'Admin console' : 'My dashboard'}
                </span>
              </Link>
              <button onClick={() => { logout(); nav('/') }} className="btn-ghost !h-9 !px-3">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <>
              <Link to="/auth/login" className="text-[13px] text-ink-mut hover:text-ink transition-colors">Sign in</Link>
              <Link to="/auth/login" className="btn-primary !h-9">
                <Siren className="w-3.5 h-3.5" />
                Report Emergency
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  )
}
