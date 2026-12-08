import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Lock, Phone, ArrowRight, Loader2, AlertTriangle, MapPin } from 'lucide-react'
import AuthShell from './AuthShell.jsx'
import { useAuth, roleHome } from '../../store/auth.js'

export default function Register() {
  const nav = useNavigate()
  const register = useAuth(s => s.register)
  const status   = useAuth(s => s.status)
  const err      = useAuth(s => s.error)

  const [form, setForm] = useState({
    name: '', email: '', phoneNumber: '', password: '', region: 'MH-07',
  })
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  async function submit(e) {
    e.preventDefault()
    try {
      const user = await register(form)
      nav(roleHome(user.role), { replace: true })
    } catch {}
  }

  return (
    <AuthShell
      kicker="Access · 02 — Register"
      title="Join the citizen reporting network."
      aside={
        <div className="mt-10 panel p-4 text-[12.5px] text-ink-mut">
          <div className="label text-ink-faint mb-2">What you get</div>
          <ul className="space-y-1.5">
            <li>— File emergency reports from your phone or browser</li>
            <li>— Automatic location detection</li>
            <li>— Live status for every report you submit</li>
            <li>— Nearby incident map · safety guides</li>
          </ul>
        </div>
      }
    >
      <form onSubmit={submit} className="mt-8 space-y-4">
        <div className="field">
          <User className="w-4 h-4 text-ink-faint" />
          <input required value={form.name} onChange={e => set('name', e.target.value)}
                 placeholder="Full name" className="input" />
        </div>
        <div className="field">
          <Mail className="w-4 h-4 text-ink-faint" />
          <input type="email" required value={form.email} onChange={e => set('email', e.target.value)}
                 placeholder="you@example.com" className="input" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="field">
            <Phone className="w-4 h-4 text-ink-faint" />
            <input value={form.phoneNumber} onChange={e => set('phoneNumber', e.target.value)}
                   placeholder="+91 90…" className="input" />
          </div>
          <div className="field">
            <MapPin className="w-4 h-4 text-ink-faint" />
            <input value={form.region} onChange={e => set('region', e.target.value.toUpperCase())}
                   placeholder="MH-07" className="input font-mono" />
          </div>
        </div>
        <div className="field">
          <Lock className="w-4 h-4 text-ink-faint" />
          <input type="password" required value={form.password} onChange={e => set('password', e.target.value)}
                 placeholder="Password · min 8 chars" className="input" />
        </div>

        {err && (
          <div className="flex items-center gap-2 text-[12.5px] text-critical">
            <AlertTriangle className="w-3.5 h-3.5" />
            {err === 'email_taken' ? 'That email is already registered. Try signing in.' :
             err === 'validation_failed' ? 'Please check the highlighted fields.' :
             err === 'database_unavailable' ? 'Database is not reachable. Start MongoDB and the server.' :
             err}
          </div>
        )}

        <button type="submit" disabled={status === 'loading'} className="btn-primary w-full">
          {status === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Create account <ArrowRight className="w-4 h-4" /></>}
        </button>
      </form>

      <div className="mt-6 text-[13px] text-ink-mut">
        Already have one? <Link to="/auth/login" className="text-high hover:underline">Sign in</Link>
      </div>
      <div className="mt-2 text-[12px] text-ink-faint">
        By registering you agree our data use policy. This is an academic project.
      </div>
    </AuthShell>
  )
}
