import { useEffect, useState } from 'react'
import { Phone, MapPin, Mail, Save, KeyRound, CheckCircle2, AlertTriangle, Loader2, Siren, FileClock, ShieldCheck, Hash } from 'lucide-react'
import { useAuth } from '../../store/auth.js'
import { api } from '../../services/apiClient.js'

export default function Profile() {
  const user = useAuth(s => s.user)
  const updateProfile = useAuth(s => s.updateProfile)
  const changePassword = useAuth(s => s.changePassword)

  const [name, setName]   = useState(user?.name || '')
  const [phone, setPhone] = useState(user?.phoneNumber || '')
  const [region, setRegion] = useState(user?.region || '')
  const [busy, setBusy]   = useState(false)
  const [msg, setMsg]     = useState(null)
  const [err, setErr]     = useState(null)

  const [curPw, setCurPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [pwBusy, setPwBusy] = useState(false)
  const [pwMsg, setPwMsg]   = useState(null)
  const [pwErr, setPwErr]   = useState(null)

  const [data, setData] = useState(null)
  useEffect(() => {
    api.get('/reports/mine/stats').then(setData).catch(() => setData({ stats: {}, firstReportAt: null }))
  }, [])

  async function onSave(e) {
    e.preventDefault()
    setBusy(true); setMsg(null); setErr(null)
    try {
      await updateProfile({ name: name.trim(), phoneNumber: phone.trim(), region: region.trim() })
      setMsg('Profile updated')
      setTimeout(() => setMsg(null), 3200)
    } catch (e2) { setErr(e2.message) }
    finally { setBusy(false) }
  }
  async function onChangePw(e) {
    e.preventDefault()
    setPwBusy(true); setPwMsg(null); setPwErr(null)
    try {
      await changePassword({ currentPassword: curPw, newPassword: newPw })
      setPwMsg('Password changed'); setCurPw(''); setNewPw('')
      setTimeout(() => setPwMsg(null), 3200)
    } catch (e2) { setPwErr(e2.message === 'invalid_current_password' ? 'Current password is wrong' : e2.message) }
    finally { setPwBusy(false) }
  }

  const s = data?.stats || {}
  const since = data?.firstReportAt ? new Date(data.firstReportAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' }) : null
  const joined = user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : '—'
  const initials = (user?.name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('')

  return (
    <div className="px-6 lg:px-10 py-10 max-w-[1100px] mx-auto">
      {/* Breadcrumb kicker */}
      <div className="flex items-center gap-3 label text-ink-mut mb-6">
        <span className="w-8 h-px bg-high" /> File · 07 — Account
      </div>

      {/* HERO */}
      <div className="panel p-6 md:p-8 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
        <div className="flex items-start gap-5 min-w-0">
          <div className="shrink-0 w-[88px] h-[88px] rounded-[4px] border border-hairStrong bg-elev grid place-items-center font-display text-[36px] text-high">
            {initials || <span className="text-ink-faint text-[20px]">—</span>}
          </div>
          <div className="min-w-0">
            <div className="label text-ink-faint">Signed in as</div>
            <h1 className="mt-1 text-[36px] md:text-[44px] tracking-display font-medium leading-[1.02] truncate">
              {user?.name}<span className="text-high">.</span>
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-ink-mut">
              <span className="inline-flex items-center gap-1.5"><Mail className="w-3 h-3" /> {user?.email}</span>
              <span className="inline-flex items-center gap-1.5"><MapPin className="w-3 h-3" /> {user?.region || '—'}</span>
              <span className="coord">Member since {joined}</span>
            </div>
          </div>
        </div>
        <div className="shrink-0 font-mono text-[10.5px] tracking-widest uppercase text-ink-faint">
          Citizen tier
        </div>
      </div>

      {/* Stat row */}
      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Reports filed"     value={s.total ?? 0}    Icon={FileClock} />
        <Stat label="Verified / active" value={s.verified ?? 0} Icon={ShieldCheck} tone="high" />
        <Stat label="Resolved"          value={s.resolved ?? 0} Icon={CheckCircle2} tone="resolved" />
        <Stat label="SOS sent"          value={s.sos ?? 0}      Icon={Siren} tone="critical" />
      </div>
      {since && <div className="coord mt-3">First report filed {since}</div>}

      {s.rejected > 0 && (
        <div className="mt-6 panel p-4 border border-medium/50 bg-medium/5 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-medium shrink-0 mt-0.5" />
          <div className="text-[12.5px] text-ink leading-relaxed">
            <span className="text-medium font-medium">{s.rejected} of your reports</span> {s.rejected === 1 ? 'has' : 'have'} been closed by authorities as not actionable. Make sure photos and descriptions clearly show the emergency. Repeated non-actionable reports may lead to account review.
          </div>
        </div>
      )}

      {/* FORMS */}
      <div className="mt-8 grid lg:grid-cols-2 gap-6">
        <form onSubmit={onSave} className="panel p-6 md:p-7 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="label text-ink-faint">Section</div>
              <div className="mt-0.5 font-display text-[22px] tracking-display leading-none">Account details</div>
            </div>
            <Hash className="w-3.5 h-3.5 text-high" />
          </div>

          <div className="space-y-4">
            <Input label="Full name"   value={name}   onChange={setName}   minLength={2} maxLength={80} required />
            <Input label="Email"       value={user?.email || ''} readOnly help="Email can't be changed from here." icon={<Mail className="w-3 h-3" />} />
            <Input label="Phone"       value={phone}  onChange={setPhone}  placeholder="+91…"  maxLength={20} icon={<Phone className="w-3 h-3" />} />
            <Input label="Region code" value={region} onChange={setRegion} placeholder="MH-07" maxLength={40} icon={<MapPin className="w-3 h-3" />} />
          </div>

          {msg && <Banner tone="ok" text={msg} />}
          {err && <Banner tone="err" text={err} />}

          <div className="pt-1">
            <button type="submit" disabled={busy} className="btn-primary w-full md:w-auto">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save changes
            </button>
          </div>
        </form>

        <form onSubmit={onChangePw} className="panel p-6 md:p-7 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="label text-ink-faint">Section</div>
              <div className="mt-0.5 font-display text-[22px] tracking-display leading-none">Password</div>
            </div>
            <KeyRound className="w-3.5 h-3.5 text-high" />
          </div>

          <div className="space-y-4">
            <Input label="Current password" type="password" value={curPw} onChange={setCurPw} minLength={8} required />
            <Input label="New password"     type="password" value={newPw} onChange={setNewPw} minLength={8} required help="At least 8 characters. Pick something you haven't used elsewhere." />
          </div>

          {pwMsg && <Banner tone="ok" text={pwMsg} />}
          {pwErr && <Banner tone="err" text={pwErr} />}

          <div className="pt-1">
            <button type="submit" disabled={pwBusy} className="btn-primary w-full md:w-auto">
              {pwBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              Update password
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Stat({ label, value, Icon, tone }) {
  const toneCls = tone === 'high' ? 'text-high' : tone === 'critical' ? 'text-critical' : tone === 'resolved' ? 'text-resolved' : 'text-ink'
  return (
    <div className="panel-tight p-4 hover:border-hairStrong transition-colors">
      <div className="flex items-start justify-between">
        <div className="label text-ink-faint">{label}</div>
        {Icon && <Icon className={`w-3.5 h-3.5 ${toneCls} opacity-70`} />}
      </div>
      <div className={`mt-2 font-display italic text-[32px] leading-none ${toneCls}`}>{value}</div>
    </div>
  )
}

function Input({ label, value, onChange, type = 'text', readOnly, help, icon, ...rest }) {
  return (
    <div>
      <label className="label flex items-center gap-1.5">{icon}{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange ? e => onChange(e.target.value) : undefined}
        readOnly={readOnly}
        className={`input mt-1.5 ${readOnly ? 'opacity-60 cursor-not-allowed' : ''}`}
        {...rest}
      />
      {help && <div className="coord mt-1.5">{help}</div>}
    </div>
  )
}

function Banner({ tone, text }) {
  const cls = tone === 'ok'
    ? 'border-resolved/50 bg-resolved/8 text-resolved'
    : 'border-critical/50 bg-critical/8 text-critical'
  const Icon = tone === 'ok' ? CheckCircle2 : AlertTriangle
  return (
    <div className={`text-[12.5px] px-3 py-2.5 rounded-[2px] border ${cls} flex items-center gap-2`}>
      <Icon className="w-3.5 h-3.5 shrink-0" /> <span>{text}</span>
    </div>
  )
}
