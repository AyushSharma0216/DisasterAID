import { motion } from 'framer-motion'
import { CheckCircle2, Clock } from 'lucide-react'
import IncidentRef from '../common/IncidentRef.jsx'

const STEPS = [
  { k: '01', label: 'Assigned',   time: '14:03', note: 'Mission routed to TEAM-07 (Fire & Rescue)' },
  { k: '02', label: 'Accepted',   time: '14:04', note: 'Lead · S. Rao · 6 members en route' },
  { k: '03', label: 'En route',   time: '14:07', note: 'ETA 11 min · optimal path via SV Rd' },
  { k: '04', label: 'Arrived',    time: '14:16', note: 'On scene · perimeter established' },
  { k: '05', label: 'In progress',time: '14:18', note: 'Extraction of 3 stranded residents' },
  { k: '06', label: 'Completed',  time: '14:47', note: 'Incident resolved · after-action logged' },
]

const PHOTO = 'https://images.unsplash.com/photo-1600207438283-45ced9eecbe8?auto=format&fit=crop&w=1800&q=80'

export default function RescueAct() {
  return (
    <section className="relative py-24 md:py-32 overflow-hidden bg-topo">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
        <div className="flex items-center gap-3 label text-ink-mut mb-6">
          <span className="w-8 h-px bg-high" />
          Act 06 · Rescue coordination
        </div>

        <div className="grid lg:grid-cols-12 gap-10 items-start">
          {/* Left · photo */}
          <div className="lg:col-span-6 relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[3px] border border-hair">
              <img src={PHOTO} alt="Rescue team on a mission" className="w-full h-full object-cover grayscale-[0.2]"
                   style={{ filter: 'brightness(0.78) contrast(1.05)' }}/>
              {/* corner telemetry */}
              <div className="absolute top-3 left-3 panel px-2.5 py-1.5">
                <div className="label text-ink-faint">Mission</div>
                <IncidentRef value="00412" kind="MIS" />
              </div>
              <div className="absolute bottom-3 left-3 panel px-2.5 py-1.5 coord">
                CAM · body-worn · TEAM-07
              </div>
              <div className="absolute bottom-3 right-3 panel px-2.5 py-1.5 coord-strong">
                14:16 · ON SCENE
              </div>
            </div>
          </div>

          {/* Right · story + timeline */}
          <div className="lg:col-span-6">
            <h2 className="text-[36px] md:text-[56px] font-medium tracking-display leading-[1.02]">
              Intelligence only matters<br />
              when it <span className="font-display italic font-normal text-high">leads to action.</span>
            </h2>
            <p className="mt-6 text-[15.5px] leading-[1.75] text-ink-mut max-w-[46ch]">
              Once an incident is verified, the nearest qualified team is dispatched. Status updates flow back to the command centre in real time.
            </p>

            <ol className="mt-10 relative pl-6">
              <span className="absolute left-[9px] top-2 bottom-2 w-px bg-hair" />
              {STEPS.map((s, i) => (
                <motion.li
                  key={s.k}
                  initial={{ opacity: 0, x: -10 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: '-10%' }}
                  transition={{ duration: 0.45, delay: i * 0.08 }}
                  className="relative py-3 grid grid-cols-[72px_1fr] gap-4"
                >
                  <span className="absolute -left-[0px] top-[18px] w-4 h-4 rounded-full grid place-items-center bg-base">
                    {i <= 4
                      ? <span className="w-2 h-2 rounded-full bg-high" />
                      : <CheckCircle2 className="w-4 h-4 text-resolved" />}
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.12em] uppercase text-ink-faint tabular-nums">{s.time}</span>
                  <div>
                    <div className="text-[14px] text-ink flex items-center gap-2">
                      {s.label}
                      {i === STEPS.length - 1 && <span className="text-[10.5px] text-resolved">· logged</span>}
                    </div>
                    <div className="text-[12.5px] text-ink-mut mt-0.5">{s.note}</div>
                  </div>
                </motion.li>
              ))}
            </ol>

            <div className="mt-10 flex items-center gap-5 coord">
              <span className="inline-flex items-center gap-1.5"><Clock className="w-3 h-3 text-high" /> 44 min · total response</span>
              <span className="text-ink-faint">·</span>
              <span>TEAM-07 · available in 00:35</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
