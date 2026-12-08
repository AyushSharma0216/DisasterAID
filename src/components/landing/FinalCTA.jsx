import { Link } from 'react-router-dom'
import { ArrowRight, Siren } from 'lucide-react'
import CoordinateLabel from '../common/CoordinateLabel.jsx'

const CTA_IMG = 'https://images.unsplash.com/photo-1574866408242-6bf15a3c0e5d?auto=format&fit=crop&w=2400&q=80'

export default function FinalCTA() {
  return (
    <section className="relative isolate overflow-hidden min-h-[640px] grain">
      <div className="absolute inset-0 -z-20">
        <img src={CTA_IMG} alt="Flooded street" className="w-full h-full object-cover"
             style={{ filter: 'brightness(0.42) contrast(1.05) saturate(0.95)' }} />
      </div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-base via-base/70 to-base/30" />

      {/* Hairline frame */}
      <div className="pointer-events-none hidden md:block absolute inset-5 border border-hair rounded-[2px]" />

      <div className="relative z-10 mx-auto max-w-[1440px] px-6 lg:px-10 py-24 md:py-36">
        <div className="flex items-center gap-3 label text-ink-mut mb-8">
          <span className="w-8 h-px bg-high" />
          Act 07 · Operational readiness
        </div>

        <h2 className="text-[40px] md:text-[80px] font-medium tracking-display leading-[1.0] max-w-[16ch]">
          Better intelligence.<br />
          Faster coordination.<br />
          <span className="font-display italic font-normal text-high">Stronger disaster response.</span>
        </h2>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link to="/platform" className="btn-primary">
            Explore the platform <ArrowRight className="w-4 h-4" />
          </Link>
          <Link to="/report/public" className="btn-ghost">
            <Siren className="w-4 h-4 text-high" />
            Report an emergency
          </Link>
        </div>

        <div className="mt-20 grid md:grid-cols-3 gap-4 text-ink-mut">
          <div className="border-t border-hair pt-4">
            <div className="label text-ink-faint">Built for</div>
            <div className="mt-1 text-[14px]">Citizens · Authorities · Rescue teams</div>
          </div>
          <div className="border-t border-hair pt-4">
            <div className="label text-ink-faint">AI engine</div>
            <div className="mt-1 text-[14px]">Classify · Score · Cluster · Summarise</div>
          </div>
          <div className="border-t border-hair pt-4">
            <div className="label text-ink-faint">Theatre of operation</div>
            <div className="mt-1 text-[14px]">
              <CoordinateLabel lat={19.0760} lng={72.8777} label="Mumbai · MH-07" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
