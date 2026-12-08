import { motion } from 'framer-motion'
import { Camera, Cpu, Radar, Radio } from 'lucide-react'

const NODES = [
  { Icon: Camera, label: 'Citizen reports',    sub: 'Photo · Location · 20s' },
  { Icon: Cpu,    label: 'AI intelligence',    sub: 'Classify · Score · Cluster' },
  { Icon: Radar,  label: 'Command centre',     sub: 'Verify · Prioritise · Route' },
  { Icon: Radio,  label: 'Rescue operations',  sub: 'Dispatch · Update · Resolve' },
]

export default function TransformationAct() {
  return (
    <section className="relative py-24 md:py-32">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
        <div className="flex items-center gap-3 label text-ink-mut mb-6">
          <span className="w-8 h-px bg-high" />
          Act 03 · The transformation
        </div>
        <h2 className="text-[36px] md:text-[56px] font-medium tracking-display leading-[1.02] max-w-[22ch]">
          From scattered signals to <span className="font-display italic font-normal text-high">coordinated action.</span>
        </h2>

        <div className="mt-16 relative">
          {/* Dashed connector */}
          <div className="hidden md:block absolute top-[36px] left-[10%] right-[10%] h-px">
            <div className="w-full h-full border-t border-dashed border-hairStrong relative">
              <motion.div
                initial={{ width: 0 }} whileInView={{ width: '100%' }}
                viewport={{ once: true, margin: '-15%' }}
                transition={{ duration: 1.6, ease: [0.2,0.9,0.3,1] }}
                className="absolute left-0 top-0 h-full border-t border-high"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-4">
            {NODES.map(({ Icon, label, sub }, i) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-10%' }}
                transition={{ duration: 0.5, delay: i * 0.14 }}
                className="relative flex flex-col items-center text-center"
              >
                <div className="relative w-[72px] h-[72px] rounded-[4px] bg-graphite border border-hairStrong grid place-items-center">
                  <Icon className="w-6 h-6 text-high" />
                  <span className="absolute -top-2 -left-2 font-mono text-[10px] text-ink-faint tracking-[0.1em]">
                    {String(i+1).padStart(2,'0')}
                  </span>
                </div>
                <div className="mt-5 text-[15px] text-ink">{label}</div>
                <div className="mt-1.5 coord text-ink-faint">{sub}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
