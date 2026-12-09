import { Waves, Flame, Mountain, Activity, Building2, Car } from 'lucide-react'
import SafetyChat from '../../components/citizen/SafetyChat.jsx'

const GUIDES = [
  {
    Icon: Waves, title: 'Flood', kicker: '01 · Hydrological',
    dos: [
      'Move to higher ground immediately if water is rising.',
      'Avoid walking through moving water — six inches can knock you down.',
      'Turn off electricity at the mains if safe to do so.',
      'Fill bathtubs and containers with clean water.',
    ],
    donts: [
      'Do not drive through flooded roads — most flood deaths are in vehicles.',
      'Do not touch electrical equipment while wet or standing in water.',
      'Do not return home until authorities declare it safe.',
    ],
  },
  {
    Icon: Flame, title: 'Fire', kicker: '02 · Combustion',
    dos: [
      'Get out, stay out — crawl low under smoke.',
      'Feel doors with the back of your hand before opening.',
      'Close doors as you leave to slow the spread.',
      'Call 112 once you are safely outside.',
    ],
    donts: [
      'Do not use lifts — always take the stairs.',
      'Do not re-enter to collect belongings or pets.',
      'Do not try to fight anything larger than a wastebasket fire alone.',
    ],
  },
  {
    Icon: Mountain, title: 'Landslide', kicker: '03 · Geological',
    dos: [
      'Move away from the slope path — go perpendicular to its direction.',
      'Listen for unusual sounds like trees cracking or boulders knocking.',
      'If driving, watch for collapsed pavement and mud on the road.',
      'Report to authorities with photo + exact location.',
    ],
    donts: [
      'Do not stop under or on bridges that cross flow paths.',
      'Do not approach the landslide to investigate.',
    ],
  },
  {
    Icon: Activity, title: 'Earthquake', kicker: '04 · Seismic',
    dos: [
      'Drop, cover and hold — get under sturdy furniture.',
      'Stay away from windows and heavy objects that could fall.',
      'If outdoors, move to an open area away from buildings and power lines.',
      'After shaking stops, check for injuries and gas leaks.',
    ],
    donts: [
      'Do not use lifts.',
      'Do not light matches or candles after shaking — gas leaks.',
      'Do not re-enter damaged buildings.',
    ],
  },
  {
    Icon: Building2, title: 'Structural collapse', kicker: '05 · Structural',
    dos: [
      'Call 112 and share the exact address.',
      'If trapped, tap on pipes or walls so rescuers can hear you.',
      'Cover your mouth with cloth to avoid dust inhalation.',
    ],
    donts: [
      'Do not move heavy debris alone — you may cause further collapse.',
      'Do not shout unless necessary — conserve energy and air.',
    ],
  },
  {
    Icon: Car, title: 'Road block / accident', kicker: '06 · Traffic',
    dos: [
      'Switch on hazard lights and move clear if possible.',
      'Call 112 with road name, direction and the nearest landmark.',
      'Keep traffic moving around the scene — do not stop to gawk.',
    ],
    donts: [
      'Do not move seriously injured people unless there is immediate danger.',
      'Do not block emergency vehicle access.',
    ],
  },
]

export default function Safety() {
  return (
    <div className="px-6 lg:px-10 py-10 max-w-5xl">
      <div className="flex items-center gap-3 label text-ink-mut mb-4">
        <span className="w-8 h-px bg-high" /> File · 04 — Field guides
      </div>
      <h1 className="text-[32px] md:text-[40px] tracking-display font-medium leading-[1.05]">
        Safety guides<span className="text-high">.</span>
      </h1>
      <p className="mt-3 text-ink-mut text-[14px] leading-relaxed max-w-2xl">
        Short, practical actions for the most common emergencies. Not a substitute for official guidance — dial 112 in India.
      </p>

      <div className="mt-10">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-8 h-px bg-high" />
          <div className="label text-ink-mut">Ask the assistant</div>
        </div>
        <SafetyChat />
      </div>

      <div className="mt-12 flex items-center gap-3 mb-4">
        <div className="w-8 h-px bg-high" />
        <div className="label text-ink-mut">Field guides</div>
      </div>

      <div className="space-y-5">
        {GUIDES.map(({ Icon, title, kicker, dos, donts }) => (
          <article key={title} className="panel p-6 md:p-7 grid md:grid-cols-[180px_1fr_1fr] gap-6">
            <div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 grid place-items-center rounded-[3px] bg-graphite border border-hair">
                  <Icon className="w-5 h-5 text-high" />
                </div>
                <div>
                  <div className="font-mono text-[10.5px] tracking-widest text-high">{kicker}</div>
                  <div className="text-[16px] text-ink">{title}</div>
                </div>
              </div>
            </div>
            <div>
              <div className="label text-resolved">Do</div>
              <ul className="mt-3 space-y-1.5 text-[13.5px] text-ink leading-relaxed">
                {dos.map((d, i) => <li key={i} className="flex gap-2"><span className="text-resolved">·</span>{d}</li>)}
              </ul>
            </div>
            <div>
              <div className="label text-critical">Avoid</div>
              <ul className="mt-3 space-y-1.5 text-[13.5px] text-ink leading-relaxed">
                {donts.map((d, i) => <li key={i} className="flex gap-2"><span className="text-critical">·</span>{d}</li>)}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
