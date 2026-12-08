import { Link } from 'react-router-dom'
import { ArrowRight, LogOut, Terminal } from 'lucide-react'
import Logo from '../../components/brand/Logo.jsx'
import CoordinateLabel from '../../components/common/CoordinateLabel.jsx'
import StatusPill from '../../components/common/StatusPill.jsx'
import { useAuth } from '../../store/auth.js'

export default function AdminHome() {
  const user = useAuth(s => s.user)
  const logout = useAuth(s => s.logout)
  return (
    <div className="min-h-screen bg-base text-ink relative overflow-hidden">
      <header className="h-[56px] border-b border-hair flex items-center justify-between px-6 lg:px-10">
        <div className="flex items-center gap-6">
          <Logo />
          <span className="label text-ink-faint pl-4 border-l border-hair">Admin · System console</span>
        </div>
        <div className="flex items-center gap-3">
          <StatusPill tone="resolved">Session</StatusPill>
          <button onClick={logout} className="btn-ghost !h-8 !px-3 !text-[12px]">
            <LogOut className="w-3.5 h-3.5" /> Sign out
          </button>
        </div>
      </header>

      <main className="relative">
        <div className="pointer-events-none absolute inset-0 bg-topo opacity-70" />
        <div className="relative mx-auto max-w-[1100px] px-6 lg:px-10 py-16">
          <div className="flex items-center gap-3 label text-ink-mut mb-4">
            <span className="w-8 h-px bg-high" /> Signed in as {user?.name}
          </div>

          <h1 className="text-[36px] md:text-[52px] tracking-display font-medium leading-[1.02]">
            System console<span className="text-high">.</span>
          </h1>
          <p className="mt-4 max-w-xl text-ink-mut text-[14.5px] leading-relaxed">
            Minimal by design. Real operational power lives in the Command Centre.
            User provisioning and audit log viewer land in the final-polish stage.
          </p>

          <div className="mt-10 grid md:grid-cols-3 gap-3">
            <Link to="/command" className="panel p-5 hover:border-high/40 transition-colors">
              <div className="label text-high">Command centre</div>
              <div className="mt-2 text-[15px] text-ink">Open the operations dashboard</div>
              <div className="mt-4 text-[12.5px] text-high inline-flex items-center gap-1.5">
                Enter <ArrowRight className="w-3 h-3" />
              </div>
            </Link>
            <Link to="/app" className="panel p-5 hover:border-high/40 transition-colors">
              <div className="label text-high">Citizen app</div>
              <div className="mt-2 text-[15px] text-ink">Preview the citizen experience</div>
              <div className="mt-4 text-[12.5px] text-high inline-flex items-center gap-1.5">
                Open <ArrowRight className="w-3 h-3" />
              </div>
            </Link>
            <Link to="/" className="panel p-5 hover:border-high/40 transition-colors">
              <div className="label text-high">Public site</div>
              <div className="mt-2 text-[15px] text-ink">The landing page</div>
              <div className="mt-4 text-[12.5px] text-high inline-flex items-center gap-1.5">
                Open <ArrowRight className="w-3 h-3" />
              </div>
            </Link>
          </div>

          <div className="mt-14 flex items-center gap-3 text-ink-faint">
            <Terminal className="w-3.5 h-3.5" />
            <span className="coord">v0.1.0 · auth online · AI bridge wired</span>
            <span className="ml-auto"><CoordinateLabel lat={19.0760} lng={72.8777} label="OPS · Mumbai" /></span>
          </div>
        </div>
      </main>
    </div>
  )
}
