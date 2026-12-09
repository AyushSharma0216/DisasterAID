import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, ArrowRight, Loader2, AlertTriangle, ShieldOff } from 'lucide-react'
import AuthShell from './AuthShell.jsx'
import { useAuth, roleHome } from '../../store/auth.js'

const SEED_ACCOUNTS = [
  { label: 'Citizen',   email: 'citizen@disasteraid.local' },
  { label: 'Authority', email: 'authority@disasteraid.local' },
]

export default function Login() {
  const nav = useNavigate()
  const loc = useLocation()
  const next = new URLSearchParams(loc.search).get('next')
  const login = useAuth(s => s.login)
  const status = useAuth(s => s.status)
  const err = useAuth(s => s.error)
  const bannedNotice = useAuth(s => s.bannedNotice)
  const clearBanNotice = useAuth(s => s.clearBanNotice)

  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [blocked, setBlocked]   = useState(null) // {reason, at}

  async function submit(e) {
    e.preventDefault()
    setBlocked(null)
    try {
      const user = await login({ email, password })
      clearBanNotice()
      nav(next || roleHome(user.role), { replace: true })
    } catch (e2) {
      if (e2.body?.error === 'account_blocked') {
        setBlocked({ reason: e2.body.reason, at: e2.body.at })
      }
    }
  }

  function fill(seedEmail) {
    setEmail(seedEmail); setPassword('password123')
  }

  return (
    <AuthShell
      kicker="Access · 01 — Sign in"
      title="Sign in to the operations network."
      aside={
        <div className="mt-10 panel p-4 text-[12.5px] text-ink-mut">
          <div className="label text-ink-faint mb-2">Demo accounts (dev)</div>
          <div className="space-y-1.5">
            {SEED_ACCOUNTS.map(a => (
              <div key={a.email} className="flex items-center justify-between gap-3">
                <span>{a.label}</span>
                <code className="text-ink font-mono text-[11px]">{a.email}</code>
              </div>
            ))}
            <div className="flex items-center justify-between gap-3 pt-1 border-t border-hair mt-2">
              <span>Password (all)</span>
              <code className="text-ink font-mono text-[11px]">password123</code>
            </div>
          </div>
        </div>
      }
    >
      <form onSubmit={submit} className="mt-8 space-y-4">
        <div className="field">
          <Mail className="w-4 h-4 text-ink-faint" />
          <input
            type="email" required autoFocus
            value={email} onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com" className="input"
          />
        </div>
        <div className="field">
          <Lock className="w-4 h-4 text-ink-faint" />
          <input
            type="password" required
            value={password} onChange={e => setPassword(e.target.value)}
            placeholder="Password" className="input"
          />
        </div>

        {(bannedNotice || blocked) && (
          <div className="panel p-4 border border-critical/60 bg-critical/8">
            <div className="flex items-start gap-2.5">
              <ShieldOff className="w-4 h-4 text-critical shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="label text-critical">
                  {bannedNotice ? 'You have been signed out — account suspended' : 'Account blocked'}
                </div>
                <div className="mt-1.5 text-[12.5px] text-ink leading-relaxed">
                  {(blocked?.reason || bannedNotice?.reason) || 'Repeated violations of reporting guidelines.'}
                </div>
                {bannedNotice?.by && (
                  <div className="mt-1 coord">By {bannedNotice.by}</div>
                )}
                <div className="mt-2 text-[11.5px] text-ink-mut">
                  Contact an authority in person if you believe this is in error. You cannot sign in until a dispatcher restores your account.
                </div>
              </div>
            </div>
          </div>
        )}

        {err && !blocked && !bannedNotice && (
          <div className="flex items-center gap-2 text-[12.5px] text-critical">
            <AlertTriangle className="w-3.5 h-3.5" />
            {err === 'invalid_credentials' ? 'Incorrect email or password.' :
             err === 'database_unavailable' ? 'Database is not reachable. Start MongoDB and the server.' :
             err === 'account_blocked'      ? 'This account is suspended.' :
             err}
          </div>
        )}

        <button type="submit" disabled={status === 'loading'} className="btn-primary w-full">
          {status === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Sign in <ArrowRight className="w-4 h-4" /></>}
        </button>
      </form>

      <div className="mt-6 flex items-center gap-4">
        <span className="h-px flex-1 bg-hair" />
        <span className="label text-ink-faint">Quick fill</span>
        <span className="h-px flex-1 bg-hair" />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {SEED_ACCOUNTS.map(a => (
          <button
            key={a.email} type="button" onClick={() => fill(a.email)}
            className="btn-ghost !h-9 !px-3 !text-[12px]"
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="mt-8 text-[13px] text-ink-mut">
        New here? <Link to="/auth/register" className="text-high hover:underline">Create a citizen account</Link>
      </div>
      <div className="mt-2 text-[12px] text-ink-faint">
        Authority accounts are provisioned by an administrator.
      </div>
    </AuthShell>
  )
}
