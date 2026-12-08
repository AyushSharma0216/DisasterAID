import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import CoordinateLabel from '../common/CoordinateLabel.jsx'
import IncidentRef from '../common/IncidentRef.jsx'
import SeverityMeter from '../common/SeverityMeter.jsx'

// A stylised SVG "ops map" of the Mumbai region with incident markers that
// appear progressively as the user scrolls. Not a real map; the point is
// atmosphere + story, not accuracy.
const MARKERS = [
  { x: 24, y: 32, sev: 'critical', ref: '00412', type: 'Flood' },
  { x: 40, y: 28, sev: 'high',     ref: '00409', type: 'Fire' },
  { x: 58, y: 45, sev: 'high',     ref: '00417', type: 'Collapse' },
  { x: 71, y: 36, sev: 'medium',   ref: '00421', type: 'Flood' },
  { x: 35, y: 58, sev: 'critical', ref: '00402', type: 'Flood' },
  { x: 52, y: 66, sev: 'medium',   ref: '00419', type: 'Road' },
  { x: 65, y: 72, sev: 'low',      ref: '00428', type: 'Fire' },
  { x: 48, y: 48, sev: 'high',     ref: '00415', type: 'Flood' },
  { x: 18, y: 54, sev: 'medium',   ref: '00430', type: 'Road' },
  { x: 76, y: 60, sev: 'critical', ref: '00401', type: 'Collapse' },
  { x: 32, y: 40, sev: 'medium',   ref: '00435', type: 'Flood' },
  { x: 60, y: 24, sev: 'high',     ref: '00410', type: 'Flood' },
]

const FRAGMENTS = [
  { t: 'Water up to waist near Andheri subway', loc: 'Andheri E · 19.1197° N', time: '14:02' },
  { t: 'Building wall collapsed on Khar W lane', loc: 'Khar W · 19.0696° N', time: '14:05' },
  { t: 'Fire at warehouse, thick smoke rising', loc: 'Bhiwandi · 19.3002° N', time: '14:11' },
  { t: 'Road blocked by uprooted trees', loc: 'Bandra · 19.0544° N', time: '14:18' },
  { t: 'Flooding in basement parking lots', loc: 'Powai · 19.1176° N', time: '14:22' },
  { t: 'Submerged cars on highway', loc: 'Sion · 19.0433° N', time: '14:27' },
  { t: 'People stuck on rooftops, send help', loc: 'Kurla · 19.0728° N', time: '14:34' },
  { t: 'Landslide on hill road blocking access', loc: 'Vikhroli · 19.1104° N', time: '14:41' },
]

export default function ChaosAct() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const revealed = useTransform(scrollYProgress, [0.1, 0.75], [0, MARKERS.length])
  const [count, setCount] = useState(0)

  useEffect(() => {
    return revealed.on('change', v => setCount(Math.round(v)))
  }, [revealed])

  return (
    <section ref={ref} className="relative py-24 md:py-32 overflow-hidden bg-topo">
      {/* Operational label */}
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 mb-10 flex items-center justify-between">
        <div className="label text-ink-mut">Act 02 · Information chaos</div>
        <div className="coord-strong hidden md:block">
          Signals received · <span className="text-high">{count}</span> / {MARKERS.length}
        </div>
      </div>

      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 grid lg:grid-cols-12 gap-10">
        {/* LEFT · narrative + report fragments */}
        <div className="lg:col-span-5 lg:pt-6">
          <h2 className="text-[36px] md:text-[56px] font-medium tracking-display leading-[1.02]">
            Every disaster creates<br />
            <span className="font-display italic font-normal text-high">thousands of signals.</span>
          </h2>
          <p className="mt-6 text-[15.5px] leading-[1.75] text-ink-mut max-w-[36ch]">
            Reports come in from everywhere. Photos. Half-sentences. Grid coordinates typed in a hurry. The challenge is turning that noise into something a dispatcher can act on in under a minute.
          </p>

          <div className="mt-10 space-y-2 pr-2">
            {FRAGMENTS.slice(0, Math.min(count, FRAGMENTS.length)).map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4 }}
                className="panel px-3.5 py-2.5 flex items-center gap-3 text-[12.5px]"
              >
                <span className="font-mono text-[10.5px] text-ink-faint tabular-nums shrink-0">{f.time}</span>
                <span className="w-px h-3 bg-hair" />
                <span className="text-ink flex-1 truncate">{f.t}</span>
                <span className="coord hidden sm:inline shrink-0">{f.loc}</span>
              </motion.div>
            ))}
            {count >= FRAGMENTS.length && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="pt-3 label text-ink-faint"
              >
                + {MARKERS.length - FRAGMENTS.length} more reports arriving…
              </motion.div>
            )}
          </div>
        </div>

        {/* RIGHT · operational map */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 h-[480px] md:h-[600px]">
          <OpsMap count={count} />
        </div>
      </div>
    </section>
  )
}

function OpsMap({ count }) {
  return (
    <div className="relative w-full h-full rounded-[3px] border border-hair bg-graphite overflow-hidden">
      {/* Corner coords */}
      <div className="absolute top-3 left-4 z-10">
        <div className="label text-ink-faint">Operational grid · Region MH-07</div>
        <div className="mt-1"><CoordinateLabel lat={19.0760} lng={72.8777} label="ORIGIN" /></div>
      </div>
      <div className="absolute top-3 right-4 z-10 text-right">
        <div className="coord-strong">Zoom · 11 · OSM</div>
        <div className="coord mt-1">Updated · 14:03 UTC</div>
      </div>
      <div className="absolute bottom-3 left-4 z-10 coord">
        SCALE · 5km <span className="inline-block w-10 h-[2px] bg-hairStrong align-middle mx-2"/> approx
      </div>

      {/* Grid */}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        <defs>
          <pattern id="minor" width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="M 5 0 L 0 0 0 5" fill="none" stroke="rgba(244,242,237,0.04)" strokeWidth="0.1"/>
          </pattern>
          <pattern id="major" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(244,242,237,0.09)" strokeWidth="0.2"/>
          </pattern>
          <radialGradient id="topo" cx="50%" cy="60%">
            <stop offset="0%" stopColor="rgba(231,123,69,0.08)"/>
            <stop offset="100%" stopColor="transparent"/>
          </radialGradient>
        </defs>
        <rect width="100" height="100" fill="url(#minor)"/>
        <rect width="100" height="100" fill="url(#major)"/>
        <rect width="100" height="100" fill="url(#topo)"/>

        {/* Stylised contour lines */}
        <g fill="none" stroke="rgba(244,242,237,0.09)" strokeWidth="0.15">
          <path d="M-5 60 C 20 50, 35 70, 55 60 S 90 55, 110 65"/>
          <path d="M-5 68 C 20 58, 35 78, 55 68 S 90 63, 110 73"/>
          <path d="M-5 50 C 25 40, 40 60, 60 50 S 95 45, 115 55"/>
        </g>
        {/* Coastline-ish curve */}
        <path d="M-5 85 C 10 78, 25 90, 42 85 S 70 92, 90 82 L 110 82 L 110 110 L -10 110 Z"
              fill="rgba(13,14,16,0.6)" stroke="rgba(244,242,237,0.12)" strokeWidth="0.2"/>
      </svg>

      {/* Markers */}
      {MARKERS.map((m, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            left: `${m.x}%`, top: `${m.y}%`,
            transform: 'translate(-50%,-50%)',
            opacity: i < count ? 1 : 0,
            transition: 'opacity 500ms cubic-bezier(0.2,0.9,0.3,1)'
          }}
        >
          <span className={`marker-dot ${m.sev}`} />
          {i < count && (
            <div className="absolute left-3 top-3 pl-2 pr-1 py-0.5 bg-base/85 border border-hair rounded-[2px] whitespace-nowrap">
              <IncidentRef value={m.ref} />
              <span className="ml-1.5 text-[10.5px] text-ink-faint">{m.type}</span>
            </div>
          )}
        </div>
      ))}

      {/* Severity legend */}
      <div className="absolute bottom-3 right-4 panel px-3 py-2 flex items-center gap-4 text-[10.5px]">
        <span className="label text-ink-faint">Severity</span>
        {['critical','high','medium','low'].map(s => (
          <span key={s} className="inline-flex items-center gap-1.5">
            <span className={`marker-dot ${s} !relative !w-2 !h-2 !shadow-none`} style={{position:'relative'}}>
            </span>
            <span className="uppercase font-mono tracking-[0.1em] text-ink-mut">{s}</span>
          </span>
        ))}
      </div>

      {/* Overlaid severity meters floating in the empty corner */}
      <div className="absolute bottom-16 right-4 hidden md:block panel px-3 py-2 space-y-1.5 min-w-[180px]">
        <div className="label text-ink-faint mb-1">Live classification</div>
        <div className="flex items-center justify-between gap-3"><span className="text-[11.5px] text-ink-mut">Flood</span><SeverityMeter level="high" /></div>
        <div className="flex items-center justify-between gap-3"><span className="text-[11.5px] text-ink-mut">Fire</span><SeverityMeter level="medium" /></div>
        <div className="flex items-center justify-between gap-3"><span className="text-[11.5px] text-ink-mut">Collapse</span><SeverityMeter level="critical" /></div>
      </div>
    </div>
  )
}
