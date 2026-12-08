import { motion } from 'framer-motion'
import SeverityMeter from '../common/SeverityMeter.jsx'
import IncidentRef from '../common/IncidentRef.jsx'
import CoordinateLabel from '../common/CoordinateLabel.jsx'

const QUEUE = [
  { score: 94, type: 'Flood',    loc: 'Andheri E',       sev: 'critical' },
  { score: 88, type: 'Collapse', loc: 'Khar W',          sev: 'critical' },
  { score: 82, type: 'Fire',     loc: 'Bhiwandi',        sev: 'high' },
  { score: 76, type: 'Flood',    loc: 'Sion',            sev: 'high' },
  { score: 71, type: 'Road',     loc: 'Bandra',          sev: 'medium' },
  { score: 68, type: 'Flood',    loc: 'Powai',           sev: 'medium' },
]

export default function CommandAct() {
  return (
    <section className="relative py-24 md:py-32 overflow-hidden">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-10 items-end mb-12">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3 label text-ink-mut mb-6">
              <span className="w-8 h-px bg-high" />
              Act 05 · The command centre
            </div>
            <h2 className="text-[36px] md:text-[56px] font-medium tracking-display leading-[1.02]">
              One shared picture<br />
              for <span className="font-display italic font-normal text-high">every responder.</span>
            </h2>
          </div>
          <div className="lg:col-span-5 text-ink-mut text-[14.5px] leading-[1.75]">
            A geospatial war-room. Severity-ranked incidents on the map, AI-ranked queue to the right, live activity in the feed. Every override is auditable.
          </div>
        </div>

        {/* Dashboard preview mock */}
        <div className="relative panel overflow-hidden">
          {/* Chrome */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-hair bg-base/70">
            <div className="flex items-center gap-4">
              <div className="flex gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2a2e34]"/>
                <span className="w-2.5 h-2.5 rounded-full bg-[#2a2e34]"/>
                <span className="w-2.5 h-2.5 rounded-full bg-[#2a2e34]"/>
              </div>
              <span className="mono text-ink-faint">command.disasteraid.ai / overview</span>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <span className="coord">OPS CLOCK · 14:03 UTC · 19:33 IST</span>
              <span className="w-px h-3.5 bg-hair"/>
              <span className="coord-strong text-high">OPERATOR · P. MEHTA</span>
            </div>
          </div>

          <div className="grid md:grid-cols-[180px_1fr_300px] min-h-[520px]">
            {/* Sidebar */}
            <div className="hidden md:block border-r border-hair py-4 px-3 text-[13px]">
              <div className="label text-ink-faint px-2 mb-2">Operations</div>
              {['Overview','Queue','Map','Incidents','Teams','Analytics','Audit'].map((x, i) => (
                <div key={x}
                     className={`px-3 py-2 rounded-[3px] mb-0.5 ${i===0 ? 'bg-high/10 text-high' : 'text-ink-mut hover:text-ink'}`}>
                  {x}
                </div>
              ))}
            </div>

            {/* Centre — map mock + stats */}
            <div className="p-4 bg-base/40">
              <div className="grid grid-cols-4 gap-3 mb-4">
                {[
                  { k: 'Active', v: 47,   tone: 'ink' },
                  { k: 'Critical', v: 6,  tone: 'critical' },
                  { k: 'Unassigned', v: 12, tone: 'high' },
                  { k: 'Teams',  v: '18/24', tone: 'resolved' },
                ].map((s) => (
                  <div key={s.k} className="panel p-3">
                    <div className="label text-ink-faint">{s.k}</div>
                    <div className={`mt-1 text-[22px] font-medium ${
                      s.tone === 'critical' ? 'text-critical' :
                      s.tone === 'high'     ? 'text-high' :
                      s.tone === 'resolved' ? 'text-resolved' : 'text-ink'
                    }`}>{s.v}</div>
                  </div>
                ))}
              </div>

              {/* Map mock */}
              <div className="relative h-[280px] md:h-[340px] rounded-[3px] border border-hair bg-graphite overflow-hidden">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                  <defs>
                    <pattern id="cmg" width="10" height="10" patternUnits="userSpaceOnUse">
                      <path d="M 10 0 L 0 0 0 10" fill="none" stroke="rgba(244,242,237,0.06)" strokeWidth="0.1"/>
                    </pattern>
                  </defs>
                  <rect width="100" height="100" fill="url(#cmg)"/>
                  <g fill="none" stroke="rgba(244,242,237,0.09)" strokeWidth="0.15">
                    <path d="M-5 60 C 20 50, 35 70, 55 60 S 90 55, 110 65"/>
                    <path d="M-5 68 C 20 58, 35 78, 55 68 S 90 63, 110 73"/>
                    <path d="M-5 50 C 25 40, 40 60, 60 50 S 95 45, 115 55"/>
                  </g>
                  {/* Hazard zone */}
                  <ellipse cx="38" cy="45" rx="18" ry="12" fill="rgba(217,75,69,0.08)" stroke="rgba(217,75,69,0.3)" strokeWidth="0.3" strokeDasharray="1,1"/>
                  <text x="38" y="46" textAnchor="middle" fill="rgba(217,75,69,0.7)" fontSize="2" fontFamily="monospace">HAZARD · FLOOD ZONE A</text>
                </svg>

                {/* Markers */}
                {[
                  { x: 30, y: 36, sev: 'critical' },
                  { x: 42, y: 48, sev: 'critical' },
                  { x: 55, y: 42, sev: 'high' },
                  { x: 62, y: 56, sev: 'high' },
                  { x: 48, y: 64, sev: 'medium' },
                  { x: 72, y: 50, sev: 'medium' },
                  { x: 78, y: 70, sev: 'resolved' },
                  { x: 22, y: 66, sev: 'low' },
                ].map((m, i) => (
                  <motion.span
                    key={i}
                    initial={{ opacity: 0, scale: 0.6 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.08 }}
                    className={`marker-dot ${m.sev}`}
                    style={{ left: `${m.x}%`, top: `${m.y}%` }}
                  />
                ))}

                {/* Team markers (squares) */}
                {[{x: 36, y: 28}, {x: 66, y: 32}].map((t, i) => (
                  <span
                    key={i}
                    className="absolute"
                    style={{
                      left: `${t.x}%`, top: `${t.y}%`,
                      transform: 'translate(-50%,-50%)',
                      width: 10, height: 10,
                      background: '#579875',
                      border: '2px solid #0D0E10',
                    }}
                  />
                ))}

                <div className="absolute bottom-3 left-3">
                  <CoordinateLabel lat={19.0760} lng={72.8777} label="MUMBAI" />
                </div>
                <div className="absolute top-3 right-3 panel px-2 py-1 flex items-center gap-3 text-[10px]">
                  <span className="label text-ink-faint">Layers</span>
                  <span className="text-ink">Incidents</span>
                  <span className="text-ink-mut">Teams</span>
                  <span className="text-ink-mut">Hazards</span>
                </div>
              </div>
            </div>

            {/* Right — priority queue */}
            <div className="border-l border-hair px-4 py-4 bg-graphite/40">
              <div className="flex items-center justify-between mb-3">
                <div className="label text-ink-faint">Priority queue</div>
                <span className="coord">AI · updated 03s</span>
              </div>
              <div className="space-y-2">
                {QUEUE.map((q, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: 8 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.06 }}
                    className="panel px-3 py-2 flex items-center gap-3"
                  >
                    <span className={`w-9 h-9 grid place-items-center rounded-[3px] text-[13px] font-mono ${
                      q.sev==='critical' ? 'bg-critical/15 text-critical' : q.sev==='high' ? 'bg-high/15 text-high' : 'bg-medium/15 text-medium'
                    }`}>{q.score}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] text-ink">{q.type} · {q.loc}</div>
                      <IncidentRef value={`004${11+i}`} />
                    </div>
                    <SeverityMeter level={q.sev} showLabel={false} />
                  </motion.div>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t border-hair">
                <div className="label text-ink-faint">Live feed</div>
                <ul className="mt-2 space-y-1 text-[12px] text-ink-mut">
                  <li><span className="font-mono text-ink-faint">14:03</span> TEAM-07 accepted INC-00412</li>
                  <li><span className="font-mono text-ink-faint">14:02</span> 3 reports merged → INC-00402</li>
                  <li><span className="font-mono text-ink-faint">13:59</span> Severity override · INC-00417</li>
                  <li><span className="font-mono text-ink-faint">13:56</span> INC-00398 marked resolved</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
