// One-tap SOS — big red button that fires an emergency report with current GPS,
// no form, no category picker. AI decides. Severity hint is "critical".
// Hold-to-send (1.2s) prevents pocket-dial triggers.
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Siren, Phone, MapPin, CheckCircle2, AlertCircle, Loader2, ArrowRight, X } from 'lucide-react'
import { reportsApi } from '../../services/reportsApi.js'
import { getCurrentLocation, reverseGeocode } from '../../services/locationApi.js'

const HOLD_MS = 1200

export default function SOS() {
  const nav = useNavigate()
  const [coords, setCoords] = useState(null)
  const [address, setAddress] = useState('')
  const [gpsState, setGpsState] = useState('locking')   // locking · ok · denied
  const [note, setNote] = useState('')
  const [progress, setProgress] = useState(0)            // 0..1 while held
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(null)                 // { ref } on success
  const [error, setError] = useState('')
  const timerRef = useRef(null)
  const startRef = useRef(0)

  // Grab GPS the moment the page opens
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const g = await getCurrentLocation()
        if (cancelled) return
        setCoords(g.coords)
        setGpsState('ok')
        const r = await reverseGeocode(g.coords[0], g.coords[1]).catch(() => null)
        if (!cancelled && r) setAddress(r.short || r.name)
      } catch {
        if (!cancelled) setGpsState('denied')
      }
    })()
    return () => { cancelled = true }
  }, [])

  function startHold() {
    if (sending || sent || gpsState !== 'ok') return
    setError('')
    startRef.current = performance.now()
    timerRef.current = requestAnimationFrame(tick)
  }
  function tick() {
    const elapsed = performance.now() - startRef.current
    const p = Math.min(1, elapsed / HOLD_MS)
    setProgress(p)
    if (p >= 1) { fire(); return }
    timerRef.current = requestAnimationFrame(tick)
  }
  function stopHold() {
    if (timerRef.current) cancelAnimationFrame(timerRef.current)
    timerRef.current = null
    if (!sending && !sent) setProgress(0)
  }

  async function fire() {
    if (sending || sent) return
    setSending(true)
    try {
      const { report } = await reportsApi.create({
        category: 'other',                              // AI will re-classify
        description: note.trim() || 'SOS — citizen triggered one-tap emergency alert.',
        address,
        coords: [coords[1], coords[0]],                 // [lng, lat]
        media: [],
        reporterSeverityHint: 'critical',
        submittedVia: 'sos',
      })
      setSent({ ref: report.ref, category: report.aiAnalysis?.category, severity: report.aiAnalysis?.severity })
    } catch (e) {
      setError(e.message || 'Failed to send SOS')
    } finally {
      setSending(false)
      setProgress(0)
    }
  }

  // ─── Success screen ────────────────────────────────────────
  if (sent) {
    return (
      <div className="px-6 lg:px-10 py-10 max-w-3xl">
        <div className="panel p-8 md:p-10">
          <div className="flex items-center gap-3 label text-resolved mb-5">
            <span className="w-8 h-px bg-resolved" /> SOS sent · 03
          </div>
          <div className="flex items-start gap-4">
            <CheckCircle2 className="w-10 h-10 text-resolved shrink-0" strokeWidth={1.4} />
            <div>
              <h1 className="text-[28px] md:text-[36px] tracking-display font-medium leading-[1.05]">
                Help is on its way.
              </h1>
              <p className="mt-3 text-ink-mut text-[14px] leading-relaxed">
                Dispatch has been alerted with your live location. Keep this page open — status updates arrive here.
              </p>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-4 border-t border-hair pt-6">
            <Meta label="Reference" value={sent.ref} mono />
            <Meta label="AI category" value={sent.category || '—'} />
            <Meta label="Severity" value={sent.severity || 'critical'} />
          </div>

          <div className="mt-8 flex items-center gap-3">
            <Link to={`/app/reports/${encodeURIComponent(sent.ref)}`} className="btn-primary">
              Track status <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <a href="tel:112" className="btn-ghost">
              <Phone className="w-3.5 h-3.5 text-critical" /> Also dial 112
            </a>
          </div>

          <div className="mt-10 border-t border-hair pt-6">
            <div className="label text-ink-faint mb-3">While you wait</div>
            <ul className="space-y-2 text-[13px] text-ink">
              <li className="flex gap-2"><span className="text-resolved">·</span>Stay where you are if it is safe — responders are using your exact GPS.</li>
              <li className="flex gap-2"><span className="text-resolved">·</span>Keep your phone unlocked and charged. We may try to reach you.</li>
              <li className="flex gap-2"><span className="text-resolved">·</span>If the situation worsens, dial 112 immediately.</li>
            </ul>
          </div>
        </div>
      </div>
    )
  }

  // ─── SOS screen ────────────────────────────────────────────
  const held = progress > 0 && progress < 1

  return (
    <div className="px-6 lg:px-10 py-10 max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3 label text-critical">
          <span className="w-8 h-px bg-critical" /> Emergency · 00 — One-tap SOS
        </div>
        <button onClick={() => nav('/app')} className="btn-ghost !h-9 !px-3" title="Cancel">
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <h1 className="text-[32px] md:text-[44px] tracking-display font-medium leading-[1.05]">
        Press and hold <span className="font-display italic text-critical">to send SOS</span>.
      </h1>
      <p className="mt-3 text-ink-mut text-[14px] leading-relaxed max-w-xl">
        One tap, no form. Your GPS, severity hint and optional note are sent to dispatch — AI classifies the rest. For life-threatening emergencies, dial <a href="tel:112" className="text-critical underline-offset-2 hover:underline">112</a> first.
      </p>

      {/* GPS status line */}
      <div className="mt-8 panel p-4 flex items-center gap-3">
        {gpsState === 'locking' && (<>
          <Loader2 className="w-4 h-4 text-high animate-spin" />
          <div className="text-[13px] text-ink">Locking on to your location…</div>
        </>)}
        {gpsState === 'ok' && (<>
          <MapPin className="w-4 h-4 text-resolved" />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] text-ink truncate">{address || 'Location acquired'}</div>
            <div className="font-mono text-[10.5px] text-ink-faint">
              {coords[0].toFixed(5)}°, {coords[1].toFixed(5)}°
            </div>
          </div>
        </>)}
        {gpsState === 'denied' && (<>
          <AlertCircle className="w-4 h-4 text-critical" />
          <div className="text-[13px] text-critical">
            Location permission denied. SOS needs your GPS — enable it in your browser settings and reload.
          </div>
        </>)}
      </div>

      {/* Optional one-line note */}
      <div className="mt-5">
        <label className="label text-ink-faint">Optional · tell dispatch what's happening (5–15 words)</label>
        <input
          value={note}
          onChange={e => setNote(e.target.value.slice(0, 160))}
          placeholder="e.g. Car accident, person unconscious"
          className="mt-2 input !bg-graphite w-full border border-hair rounded-[3px] px-3 py-3 text-[14px] text-ink placeholder:text-ink-faint focus:border-high focus:outline-none"
          disabled={sending}
        />
        <div className="mt-1 text-right font-mono text-[10px] text-ink-faint">{note.length}/160</div>
      </div>

      {/* Big SOS button */}
      <div className="mt-6 flex flex-col items-center gap-3">
        <button
          type="button"
          onMouseDown={startHold} onMouseUp={stopHold} onMouseLeave={stopHold}
          onTouchStart={startHold} onTouchEnd={stopHold} onTouchCancel={stopHold}
          disabled={sending || gpsState !== 'ok'}
          className="relative w-[200px] h-[200px] md:w-[240px] md:h-[240px] rounded-full grid place-items-center select-none disabled:opacity-40 disabled:cursor-not-allowed transition-transform active:scale-[0.98]"
          style={{
            background: `radial-gradient(circle, #D94B45 0%, #8a1f1b 100%)`,
            boxShadow: held
              ? '0 0 0 12px rgba(217,75,69,0.25), 0 0 40px rgba(217,75,69,0.5)'
              : '0 0 0 0 rgba(217,75,69,0), 0 0 30px rgba(217,75,69,0.35)',
            transition: 'box-shadow 160ms ease',
          }}
        >
          {/* Progress ring */}
          <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="2.5" />
            <circle
              cx="50" cy="50" r="46" fill="none"
              stroke="#F4F2ED" strokeWidth="2.5"
              strokeDasharray={`${progress * 289} 289`}
              strokeLinecap="round"
              style={{ transition: progress === 0 ? 'stroke-dasharray 180ms ease' : 'none' }}
            />
          </svg>

          <div className="relative text-ink text-center">
            {sending ? (
              <>
                <Loader2 className="w-9 h-9 mx-auto animate-spin" />
                <div className="mt-2 label">Sending…</div>
              </>
            ) : (
              <>
                <Siren className="w-12 h-12 mx-auto" strokeWidth={1.4} />
                <div className="mt-2 text-[24px] font-display italic">SOS</div>
                <div className="mt-1 label text-ink/80">
                  {held ? `${Math.round(progress * 100)}%` : 'Hold 1.2s'}
                </div>
              </>
            )}
          </div>
        </button>

        <a href="tel:112" className="mt-2 inline-flex items-center gap-2 text-[13px] text-critical hover:underline underline-offset-2">
          <Phone className="w-3.5 h-3.5" /> Or dial 112 right now
        </a>
      </div>

      {error && (
        <div className="mt-5 panel p-4 border-critical/50 text-critical text-[13px] flex items-center gap-2">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}

      <p className="mt-10 text-center font-mono text-[10.5px] text-ink-faint tracking-widest uppercase">
        This is an academic project. For real emergencies, always call 112.
      </p>
    </div>
  )
}

function Meta({ label, value, mono }) {
  return (
    <div>
      <div className="label text-ink-faint">{label}</div>
      <div className={`mt-1 text-[14px] text-ink ${mono ? 'font-mono' : 'capitalize'}`}>{value}</div>
    </div>
  )
}
