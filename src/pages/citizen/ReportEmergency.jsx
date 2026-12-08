import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Flame, Waves, Mountain, Activity, MoreHorizontal, Wind, Building2, Car,
  Upload, Image as ImageIcon, Video as VideoIcon, Camera, X,
  Loader2, ArrowRight, CheckCircle2, AlertTriangle, Hash, Copy, Zap
} from 'lucide-react'
import MapPicker from '../../components/map/MapPicker.jsx'
import SeverityMeter from '../../components/common/SeverityMeter.jsx'
import IncidentRef from '../../components/common/IncidentRef.jsx'
import CoordinateLabel from '../../components/common/CoordinateLabel.jsx'
import { reportsApi } from '../../services/reportsApi.js'

const CATEGORIES = [
  { id: 'flood',      label: 'Flood',       Icon: Waves },
  { id: 'fire',       label: 'Fire',        Icon: Flame },
  { id: 'landslide',  label: 'Landslide',   Icon: Mountain },
  { id: 'earthquake', label: 'Earthquake',  Icon: Activity },
  { id: 'collapse',   label: 'Collapse',    Icon: Building2 },
  { id: 'road',       label: 'Road block',  Icon: Car },
  { id: 'other',      label: 'Other',       Icon: MoreHorizontal },
]

const SEVERITY_HINTS = [
  { id: '', label: 'Let AI decide' },
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'critical', label: 'Critical' },
]

const SEVERITY_TONE = { low: '#8A9B8F', medium: '#D8A54A', high: '#E77B45', critical: '#D94B45' }
const MAX_FILES = 6
const MAX_MB    = 25

export default function ReportEmergency() {
  const nav = useNavigate()

  const [category, setCategory]       = useState('')
  const [description, setDescription] = useState('')
  const [coords, setCoords]           = useState(null) // [lat, lng]
  const [address, setAddress]         = useState('')
  const [severityHint, setSeverityHint] = useState('')
  const [media, setMedia]             = useState([])    // {file, preview, name, size, mimeType, kind}
  const [submitting, setSubmitting]   = useState(false)
  const [progress, setProgress]       = useState(0)
  const [result, setResult]           = useState(null)
  const [err, setErr]                 = useState(null)

  useEffect(() => () => media.forEach(m => m.preview && URL.revokeObjectURL(m.preview)), []) // eslint-disable-line

  function addFiles(files) {
    const arr = Array.from(files || [])
    const remaining = MAX_FILES - media.length
    const next = []
    for (const f of arr.slice(0, remaining)) {
      if (!/^image\//.test(f.type) && !/^video\//.test(f.type)) continue
      if (f.size > MAX_MB * 1024 * 1024) continue
      next.push({
        file: f,
        preview: URL.createObjectURL(f),
        name: f.name,
        size: f.size,
        mimeType: f.type,
        kind: f.type.startsWith('video') ? 'video' : 'image',
      })
    }
    if (next.length) setMedia(m => [...m, ...next])
  }
  function removeMedia(i) {
    setMedia(m => {
      const t = m[i]; if (t?.preview) URL.revokeObjectURL(t.preview)
      return m.filter((_, idx) => idx !== i)
    })
  }

  const canSubmit =
    !!category &&
    description.trim().length >= 10 &&
    Array.isArray(coords) && coords.length === 2

  async function submit(e) {
    e.preventDefault()
    if (!canSubmit || submitting) return
    setSubmitting(true); setProgress(0); setErr(null)
    try {
      // 1. upload media (if any)
      let uploaded = []
      if (media.length) {
        setProgress(10)
        const r = await reportsApi.upload(media.map(m => m.file))
        uploaded = r.files || []
        setProgress(70)
      } else {
        setProgress(70)
      }
      // 2. create report
      const { report } = await reportsApi.create({
        category,
        description: description.trim(),
        address,
        coords: [coords[1], coords[0]], // API expects [lng, lat]
        media: uploaded,
        reporterSeverityHint: severityHint,
        submittedVia: 'web',
      })
      setProgress(100)
      setResult(report)
    } catch (e) {
      setErr(e.message || 'submit_failed')
    } finally {
      setSubmitting(false)
    }
  }

  function reset() {
    media.forEach(m => m.preview && URL.revokeObjectURL(m.preview))
    setCategory(''); setDescription(''); setCoords(null); setAddress('')
    setSeverityHint(''); setMedia([]); setResult(null); setErr(null); setProgress(0)
  }

  if (result) return <ResultView report={result} onReset={reset} />

  return (
    <div className="px-6 lg:px-10 py-10">
      <div className="max-w-5xl">
        <div className="flex items-center gap-3 label text-ink-mut mb-4">
          <span className="w-8 h-px bg-high" /> File · 01 — New report
        </div>
        <h1 className="text-[32px] md:text-[44px] tracking-display font-medium leading-[1.05]">
          Tell us what's <span className="font-display italic text-high">happening</span>.
        </h1>
        <p className="mt-3 text-ink-mut text-[14px] leading-relaxed max-w-2xl">
          Everything you submit is classified, grouped with nearby reports and sent to the operations floor. Clear detail helps AI score severity accurately.
        </p>
      </div>

      <form onSubmit={submit} className="mt-10 grid lg:grid-cols-5 gap-5">
        {/* LEFT · fields */}
        <div className="lg:col-span-3 space-y-5">

          <Section n="01" title="Emergency type">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {CATEGORIES.map(({ id, label, Icon }) => {
                const active = category === id
                return (
                  <button
                    type="button" key={id} onClick={() => setCategory(id)}
                    className={`flex items-center gap-3 px-3 py-3 rounded-[3px] border text-left transition-colors text-[13px] ${
                      active ? 'border-high/60 bg-high/10 text-high' : 'border-hair bg-graphite hover:border-hairStrong'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-high' : 'text-ink-faint'}`} />
                    <span>{label}</span>
                  </button>
                )
              })}
            </div>
          </Section>

          <Section n="02" title="Describe what you see" required>
            <textarea
              value={description} onChange={e => setDescription(e.target.value)}
              rows={6} maxLength={1500}
              placeholder="People affected, injuries, hazards, time it started…"
              className="w-full bg-graphite border border-hair rounded-[4px] p-4 text-[13.5px] leading-[1.65] focus:outline-none focus:border-high/60"
            />
            <div className="mt-1.5 flex items-center justify-between coord">
              <span>{description.length >= 10 ? 'Looks good.' : 'Minimum 10 characters.'}</span>
              <span>{description.length}/1500</span>
            </div>
          </Section>

          <Section n="03" title="Photos or video" subtitle="Optional but strongly helpful. Max 6 files, 25 MB each.">
            <MediaUploader media={media} onAdd={addFiles} onRemove={removeMedia} />
          </Section>

          <Section n="04" title="Your sense of severity" subtitle="AI estimates independently — this is only a hint.">
            <div className="flex flex-wrap gap-2">
              {SEVERITY_HINTS.map(s => {
                const on = severityHint === s.id
                const tone = s.id ? SEVERITY_TONE[s.id] : '#B6B1A8'
                return (
                  <button
                    type="button" key={s.id || 'auto'} onClick={() => setSeverityHint(s.id)}
                    className={`inline-flex items-center gap-2 px-3 h-8 rounded-[2px] border text-[12px] transition-colors`}
                    style={on
                      ? { color: tone, borderColor: `${tone}66`, background: `${tone}18` }
                      : { color: '#B6B1A8', borderColor: 'rgba(244,242,237,0.14)' }}
                  >
                    {s.id && <span className="w-1.5 h-1.5 rounded-full" style={{ background: tone }} />}
                    {s.label}
                  </button>
                )
              })}
            </div>
          </Section>
        </div>

        {/* RIGHT · location */}
        <div className="lg:col-span-2">
          <Section n="05" title="Location" required sticky>
            <MapPicker
              coords={coords}
              onChange={({ coords: c, address: a }) => { setCoords(c); if (a != null) setAddress(a) }}
            />
          </Section>
        </div>

        {/* Submit bar */}
        <div className="lg:col-span-5 relative panel p-5 md:p-6 flex flex-col md:flex-row md:items-center gap-4 justify-between overflow-hidden">
          {submitting && (
            <div className="absolute inset-0 bg-base/90 backdrop-blur z-20 grid place-items-center">
              <div className="w-full max-w-sm text-center px-6">
                <div className="relative w-12 h-12 mx-auto mb-4">
                  <div className="absolute inset-0 rounded-full border border-high/20" />
                  <div className="absolute inset-0 rounded-full border-2 border-high border-t-transparent animate-spin" />
                  <Zap className="absolute inset-0 m-auto w-4 h-4 text-high" />
                </div>
                <div className="text-[13.5px] text-ink">AI is analysing your report…</div>
                <div className="mt-3 h-[2px] bg-hair rounded-full overflow-hidden">
                  <div className="h-full bg-high transition-all" style={{ width: `${progress}%` }} />
                </div>
                <div className="mt-2 coord">{progress}%</div>
              </div>
            </div>
          )}
          <div className="flex items-center gap-x-6 gap-y-2 flex-wrap coord">
            <SummaryChip k="Type" v={category || '—'} on={!!category} />
            <SummaryChip k="Location" v={address || (coords ? 'Pinned' : '—')} on={!!coords} />
            <SummaryChip k="Media" v={`${media.length} file${media.length === 1 ? '' : 's'}`} on />
            {err && (
              <span className="inline-flex items-center gap-1.5 text-critical">
                <AlertTriangle className="w-3.5 h-3.5" />
                {err === 'database_unavailable' ? 'Database offline — start Mongo and the server.' : err}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/app" className="btn-ghost">Cancel</Link>
            <button type="submit" disabled={!canSubmit || submitting} className={canSubmit ? 'btn-primary' : 'btn-ghost opacity-60 cursor-not-allowed'}>
              Submit report <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}

function Section({ n, title, subtitle, children, required, sticky }) {
  return (
    <div className={`panel p-5 md:p-6 ${sticky ? 'lg:sticky lg:top-20' : ''}`}>
      <div className="flex items-baseline gap-3 mb-4">
        <span className="font-mono text-[10.5px] tracking-widest text-high">{n}</span>
        <div>
          <h2 className="text-[16px] font-medium tracking-[-0.01em]">
            {title}
            {required && <span className="ml-2 font-mono text-[10px] text-high">· required</span>}
          </h2>
          {subtitle && <div className="mt-0.5 coord">{subtitle}</div>}
        </div>
      </div>
      {children}
    </div>
  )
}

function SummaryChip({ k, v, on }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className="label text-ink-faint">{k}</span>
      <span className={`text-[12px] ${on ? 'text-ink' : 'text-ink-faint'} capitalize`}>{v}</span>
    </span>
  )
}

function formatBytes(n) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n/1024).toFixed(1)} KB`
  return `${(n/1024/1024).toFixed(1)} MB`
}

function MediaUploader({ media, onAdd, onRemove }) {
  const inputRef = useRef(null)
  const cameraRef = useRef(null)
  const [drag, setDrag] = useState(false)
  return (
    <div>
      <div
        onDragOver={e => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); onAdd(e.dataTransfer.files) }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-[3px] border-2 border-dashed p-5 text-center transition-colors ${
          drag ? 'border-high bg-high/[0.05]' : 'border-hair bg-graphite/40 hover:border-hairStrong'
        }`}
      >
        <input ref={inputRef} type="file" accept="image/*,video/*" multiple className="hidden"
               onChange={e => { onAdd(e.target.files); e.target.value = '' }} />
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden"
               onChange={e => { onAdd(e.target.files); e.target.value = '' }} />
        <div className="flex items-center justify-center gap-4 text-left">
          <div className="w-10 h-10 grid place-items-center rounded-[3px] bg-graphite border border-hair">
            <Upload className="w-4 h-4 text-high" />
          </div>
          <div className="min-w-0">
            <div className="text-[13.5px] text-ink">Drag &amp; drop files, or click to browse</div>
            <div className="coord mt-0.5">JPG · PNG · HEIC · MP4 · up to 6 files</div>
          </div>
          <button type="button" onClick={e => { e.stopPropagation(); cameraRef.current?.click() }}
                  className="ml-auto btn-ghost !h-8 !px-3 !text-[12px]">
            <Camera className="w-3.5 h-3.5" /> Camera
          </button>
        </div>
      </div>
      {media.length > 0 && (
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {media.map((m, i) => (
            <div key={i} className="relative group aspect-video rounded-[3px] overflow-hidden border border-hair bg-base">
              {m.kind === 'video'
                ? <video src={m.preview} muted playsInline className="w-full h-full object-cover" />
                : <img src={m.preview} alt={m.name} className="w-full h-full object-cover" />}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/20" />
              <div className="absolute top-2 left-2 inline-flex items-center gap-1 px-1.5 py-0.5 bg-base/70 text-[10px] uppercase tracking-widest text-ink-mut rounded-[2px]">
                {m.kind === 'video' ? <VideoIcon className="w-3 h-3" /> : <ImageIcon className="w-3 h-3" />} {m.kind}
              </div>
              <button type="button" onClick={e => { e.stopPropagation(); onRemove(i) }}
                      className="absolute top-2 right-2 w-6 h-6 grid place-items-center rounded-[2px] bg-base/80 hover:bg-critical/80 text-ink">
                <X className="w-3.5 h-3.5" />
              </button>
              <div className="absolute bottom-2 inset-x-2 flex items-center justify-between gap-2 text-[11px] text-ink">
                <span className="truncate">{m.name}</span>
                <span className="text-ink-mut shrink-0">{formatBytes(m.size)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ResultView({ report, onReset }) {
  const [copied, setCopied] = useState(false)
  const nav = useNavigate()
  const ai = report.aiAnalysis || {}

  return (
    <div className="px-6 lg:px-10 py-10 max-w-4xl">
      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 text-resolved"
      >
        <span className="w-10 h-10 grid place-items-center rounded-full border border-resolved/40 bg-resolved/10">
          <CheckCircle2 className="w-5 h-5" />
        </span>
        <div>
          <div className="label text-resolved">Received · 01 complete</div>
          <div className="text-[13.5px] text-ink mt-0.5">Your report is in the dispatch queue.</div>
        </div>
      </motion.div>

      <h1 className="mt-6 text-[32px] md:text-[40px] font-medium tracking-display leading-[1.05]">
        AI verdict<span className="text-high">.</span>
      </h1>

      <div className="mt-6 panel p-6 md:p-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="label text-ink-faint">Reference</div>
            <div className="mt-1 flex items-center gap-2 font-mono text-[18px] text-ink">
              <Hash className="w-4 h-4 text-high" /> {report.ref}
              <button
                type="button"
                onClick={() => { navigator.clipboard.writeText(report.ref); setCopied(true); setTimeout(() => setCopied(false), 1200) }}
                className="text-ink-faint hover:text-ink">
                <Copy className="w-3.5 h-3.5" />
              </button>
              {copied && <span className="coord text-resolved">copied</span>}
            </div>
          </div>
          <div className="flex items-center gap-4">
            <SeverityMeter level={ai.severity || 'medium'} />
            <div className="text-right">
              <div className="label text-ink-faint">Priority</div>
              <div className="font-display italic text-high text-[36px] leading-none mt-1">{ai.priorityScore ?? '—'}</div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid md:grid-cols-3 gap-4">
          <Field label="Detected category" value={<span className="capitalize">{ai.category}</span>} meta={`${Math.round((ai.categoryConfidence||0)*100)}% confidence`} />
          <Field label="Severity" value={<span className="capitalize">{ai.severity}</span>} meta={`${Math.round((ai.severityConfidence||0)*100)}% confidence`} />
          <Field label="Nearby same-type" value={`${ai.nearbyCount ?? 0} in 1.5 km`} meta="within past window" />
        </div>

        <div className="mt-6 panel-tight p-4">
          <div className="label text-ink-faint mb-2">Summary</div>
          <p className="text-[13.5px] text-ink leading-relaxed">{ai.summary}</p>
        </div>

        <div className="mt-6 grid md:grid-cols-2 gap-4">
          <div className="panel-tight p-4">
            <div className="label text-ink-faint">Location</div>
            <div className="mt-1 text-[13px]">{report.address || '—'}</div>
            {report.location?.coordinates && (
              <div className="mt-1 coord">
                {report.location.coordinates[1].toFixed(5)}° N · {report.location.coordinates[0].toFixed(5)}° E
              </div>
            )}
          </div>
          <div className="panel-tight p-4">
            <div className="label text-ink-faint">Signals</div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {(ai.keywords || []).length === 0 && <span className="coord">—</span>}
              {(ai.keywords || []).map(k => (
                <span key={k} className="font-mono text-[10.5px] px-1.5 py-0.5 border border-hair rounded-[2px] text-ink-mut">{k}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between text-ink-faint">
          <div className="font-mono text-[10.5px] tracking-wide">
            Model · {ai.modelVersion || 'stub-v1'} · processed {ai.processedAt ? new Date(ai.processedAt).toLocaleTimeString('en-IN', { hour12: false }) : '—'} IST
          </div>
          <CoordinateLabel lat={19.0760} lng={72.8777} label="OPS · Mumbai" />
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between flex-wrap gap-3">
        <button type="button" onClick={onReset} className="btn-ghost">File another report</button>
        <div className="flex items-center gap-3">
          <Link to="/app/reports" className="btn-ghost">My reports</Link>
          <Link to={`/app/reports/${report.ref}`} className="btn-primary">Track this report <ArrowRight className="w-4 h-4" /></Link>
        </div>
      </div>
    </div>
  )
}

function Field({ label, value, meta }) {
  return (
    <div className="panel-tight p-4">
      <div className="label text-ink-faint">{label}</div>
      <div className="mt-1 text-[15px] text-ink">{value}</div>
      {meta && <div className="mt-1 coord">{meta}</div>}
    </div>
  )
}
