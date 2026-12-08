import { motion } from 'framer-motion'
import { ArrowRight, Siren, ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import CoordinateLabel from '../common/CoordinateLabel.jsx'
import StatusPill from '../common/StatusPill.jsx'

// A wide, documentary aerial of a flooded city at dusk.
// Multiple fallbacks for reliability.
const HERO_IMG = 'https://images.unsplash.com/photo-1583245177184-4e6c69d3fbc0?auto=format&fit=crop&w=2400&q=80'

export default function HeroAct() {
  return (
    <section className="relative isolate overflow-hidden h-[100svh] min-h-[720px] grain">
      {/* Background */}
      <div className="absolute inset-0 -z-20">
        <img
          src={HERO_IMG}
          alt="Aerial view of a flood-affected city at dusk"
          className="w-full h-full object-cover"
          style={{ filter: 'brightness(0.55) contrast(1.05) saturate(0.95)' }}
        />
      </div>
      {/* Overlays */}
      <div className="absolute inset-0 -z-10 pointer-events-none">
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-base/95 via-base/60 to-transparent" />
        <div className="absolute inset-y-0 left-0 w-[70%] md:w-[58%]"
             style={{ background: 'linear-gradient(90deg, rgba(13,14,16,0.96) 0%, rgba(13,14,16,0.86) 40%, rgba(13,14,16,0.42) 75%, rgba(13,14,16,0) 100%)' }}/>
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-base via-base/80 to-transparent" />
      </div>

      {/* Hairline frame — operational chrome */}
      <div className="pointer-events-none hidden md:block absolute inset-5 border border-hair rounded-[2px]" />

      {/* Top-right ops status */}
      <div className="absolute top-20 right-6 lg:right-10 z-20 hidden md:flex items-center gap-3">
        <StatusPill tone="resolved">All systems operational</StatusPill>
        <span className="coord-strong hidden lg:inline">24 field teams · online</span>
      </div>

      {/* Left vertical rail */}
      <div className="pointer-events-none hidden lg:flex absolute top-1/2 -translate-y-1/2 left-7 z-20 items-center gap-3 rotate-180"
           style={{ writingMode: 'vertical-rl' }}>
        <span className="mono">File · 01 — Operations Brief</span>
        <span className="w-10 h-px bg-hairStrong" />
      </div>

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col pt-[112px] md:pt-[128px] pb-10 px-6 lg:px-14 max-w-[1440px] mx-auto">
        <div className="flex-1 max-w-[780px]">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-3 label text-ink-mut"
          >
            <span className="w-8 h-px bg-high" />
            Act 01 · Observation
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08, duration: 0.7 }}
            className="mt-6 font-medium tracking-display text-[56px] leading-[1.0] md:text-[96px] md:leading-[0.95]"
          >
            When disaster strikes,<br />
            <span className="font-display italic font-normal text-high">every second</span> matters.
          </motion.h1>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.18, duration: 0.6 }}
            className="mt-8 flex items-start gap-5 max-w-[540px]"
          >
            <span className="mt-2 w-8 h-px bg-high/70 shrink-0" />
            <p className="text-[16px] leading-[1.7] text-ink-mut">
              Transforming scattered emergency reports into intelligent, coordinated disaster response.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.26, duration: 0.6 }}
            className="mt-10 flex items-center gap-3 flex-wrap"
          >
            <Link to="/platform" className="btn-primary">
              Explore the platform <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/report/public" className="btn-ghost">
              <Siren className="w-4 h-4 text-high" />
              Report an emergency
            </Link>
          </motion.div>

          <div className="mt-14 flex items-center gap-8 text-ink-faint">
            <CoordinateLabel lat={19.0760} lng={72.8777} label="Mumbai, IN" />
            <span className="hidden sm:inline coord">
              TS <span className="text-ink-mut">14:03</span> UTC ·
              <span className="text-ink-mut ml-1">19:33</span> IST
            </span>
          </div>
        </div>

        {/* Bottom-right micro telemetry */}
        <div className="hidden md:flex items-end justify-between">
          <div className="flex items-center gap-2 text-ink-faint mono">
            <ChevronDown className="w-3.5 h-3.5 animate-bounce" />
            Scroll
          </div>
          <div className="text-right space-y-1">
            <div className="coord-strong">SAT · MOD-13A2 · 2024-12-05</div>
            <div className="coord">Imagery · Documentary stock</div>
          </div>
        </div>
      </div>
    </section>
  )
}
