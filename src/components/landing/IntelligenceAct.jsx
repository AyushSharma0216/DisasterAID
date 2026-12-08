import { motion } from 'framer-motion'
import { Sparkles, Image as ImageIcon, MapPin, Users } from 'lucide-react'
import SeverityMeter from '../common/SeverityMeter.jsx'
import IncidentRef from '../common/IncidentRef.jsx'
import CoordinateLabel from '../common/CoordinateLabel.jsx'

const DEMO_IMG = 'https://images.unsplash.com/photo-1601987077223-1e39c6a97e7f?auto=format&fit=crop&w=1600&q=80'

export default function IntelligenceAct() {
  return (
    <section className="relative py-24 md:py-32 bg-graphite/40">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10">
        <div className="grid lg:grid-cols-12 gap-10 items-start">
          {/* Left — copy */}
          <div className="lg:col-span-5 lg:pt-6">
            <div className="flex items-center gap-3 label text-ink-mut mb-6">
              <span className="w-8 h-px bg-high" />
              Act 04 · Intelligence
            </div>
            <h2 className="text-[36px] md:text-[56px] font-medium tracking-display leading-[1.02]">
              Our AI reads<br />
              <span className="font-display italic font-normal text-high">what citizens see.</span>
            </h2>
            <p className="mt-6 text-[15.5px] leading-[1.75] text-ink-mut max-w-[40ch]">
              Every submission is categorised, scored for severity and cross-matched with nearby reports. Authorities see a structured incident card — not raw noise.
            </p>
            <div className="mt-8 space-y-3 text-[13.5px] text-ink-mut">
              {[
                ['Classify', 'Flood / Fire / Landslide / Earthquake / Collapse / Road'],
                ['Estimate', 'Severity · Confidence · Priority score'],
                ['Deduplicate', 'Geographic clustering · Text similarity · Image hash'],
                ['Summarise', 'A one-line brief dispatch can act on'],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[110px_1fr] gap-4">
                  <span className="label text-high">{k}</span>
                  <span>{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Right — live demo widget */}
          <div className="lg:col-span-7">
            <div className="relative panel overflow-hidden">
              {/* Header strip */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-hair bg-base/50">
                <div className="flex items-center gap-2 label text-ink-faint">
                  <Sparkles className="w-3.5 h-3.5 text-high" /> AI Verdict · Report preview
                </div>
                <IncidentRef value="00412" />
              </div>

              <div className="grid md:grid-cols-5 gap-0">
                {/* Image with overlay chips */}
                <div className="md:col-span-3 relative aspect-[4/3] overflow-hidden bg-base">
                  <img src={DEMO_IMG} alt="Flood on a city street" className="w-full h-full object-cover" />
                  {/* Vignette */}
                  <div className="absolute inset-0 pointer-events-none"
                       style={{ background: 'radial-gradient(ellipse at 60% 50%, transparent, rgba(0,0,0,0.5))' }}/>
                  {/* Detection box */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.5 }}
                    className="absolute left-[10%] top-[32%] w-[65%] h-[48%] border border-high rounded-[2px]"
                    style={{ boxShadow: '0 0 0 1px rgba(13,14,16,0.6) inset' }}
                  >
                    <span className="absolute -top-[22px] left-0 bg-high text-base text-[10.5px] font-mono tracking-[0.08em] px-1.5 py-0.5 rounded-[2px]">
                      FLOOD · 94%
                    </span>
                  </motion.div>
                  {/* Corner coords */}
                  <div className="absolute bottom-2 left-3">
                    <CoordinateLabel lat={19.1197} lng={72.8469} label="Andheri E" />
                  </div>
                </div>

                {/* Right · structured incident */}
                <div className="md:col-span-2 p-5 space-y-4">
                  <div>
                    <div className="label text-ink-faint">Category</div>
                    <div className="mt-1 text-[16px] text-ink">Flood</div>
                  </div>
                  <div>
                    <div className="label text-ink-faint">Severity</div>
                    <div className="mt-2"><SeverityMeter level="high" /></div>
                  </div>
                  <div>
                    <div className="label text-ink-faint">Priority</div>
                    <div className="mt-1 flex items-baseline gap-1.5">
                      <span className="font-display italic text-[40px] leading-none text-high">87</span>
                      <span className="coord text-ink-faint">/ 100</span>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-hair">
                    <div className="label text-ink-faint">AI summary</div>
                    <p className="mt-1.5 text-[13px] leading-[1.6] text-ink-mut">
                      Submerged main road. Stranded vehicles. Drainage overwhelmed. 2 similar reports in 400m.
                    </p>
                  </div>
                  <div className="pt-3 border-t border-hair grid grid-cols-2 gap-3 text-[12px]">
                    <div className="flex items-center gap-1.5 text-ink-mut"><ImageIcon className="w-3 h-3" /> 2 images</div>
                    <div className="flex items-center gap-1.5 text-ink-mut"><Users className="w-3 h-3" /> 3 reports</div>
                    <div className="flex items-center gap-1.5 text-ink-mut col-span-2"><MapPin className="w-3 h-3" /> 19.1197° N · 72.8469° E</div>
                  </div>
                </div>
              </div>

              {/* Footer meta */}
              <div className="flex items-center justify-between px-4 py-2.5 border-t border-hair bg-base/50 text-[11px] text-ink-faint">
                <span className="font-mono">Model · OpenCLIP ViT-B/32 · v1.0</span>
                <span className="font-mono">Processed · 240ms</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
