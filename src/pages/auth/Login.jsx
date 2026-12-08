import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, ArrowRight, Loader2, AlertTriangle } from 'lucide-react'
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

  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')

  async function submit(e) {
    e.preventDefault()
    try {
      const user = await login({ email, password })
      nav(next || roleHome(user.role), { replace: true })
    } catch { /* store carries the error */ }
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

        {err && (
          <div className="flex items-center gap-2 text-[12.5px] text-critical">
            <AlertTriangle className="w-3.5 h-3.5" />
            {err === 'invalid_credentials' ? 'Incorrect email or password.' :
             err === 'database_unavailable' ? 'Database is not reachable. Start MongoDB and the server.' :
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
