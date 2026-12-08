import { Link } from 'react-router-dom'
import Logo from '../brand/Logo.jsx'
import CoordinateLabel from './CoordinateLabel.jsx'

const COLS = [
  { title: 'Platform',    links: [['Overview','/platform'],['Command centre','/command'],['Rescue portal','/field']] },
  { title: 'Citizens',    links: [['Report emergency','/report/public'],['Track a report','/track'],['Safety guides','/app/safety']] },
  { title: 'For authorities', links: [['Command login','/auth/login'],['API documentation','/platform'],['Team onboarding','/about']] },
  { title: 'About',       links: [['Our mission','/about'],['Open data','/about'],['Press','/about']] },
]

export default function Footer() {
  return (
    <footer className="relative mt-24 border-t border-hair">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 pt-16 pb-10 grid grid-cols-2 md:grid-cols-6 gap-8">
        <div className="col-span-2">
          <Logo />
          <p className="mt-5 text-[13px] text-ink-mut leading-relaxed max-w-xs">
            Better intelligence. Faster coordination. Stronger disaster response.
          </p>
          <div className="mt-6">
            <CoordinateLabel lat={19.0760} lng={72.8777} label="OPS · Mumbai" />
          </div>
        </div>
        {COLS.map(c => (
          <div key={c.title}>
            <div className="label mb-4">{c.title}</div>
            <ul className="space-y-2">
              {c.links.map(([label, to]) => (
                <li key={label}>
                  <Link to={to} className="text-[13px] text-ink-mut hover:text-ink transition-colors">{label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-hair">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-10 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 text-[11.5px] text-ink-faint">
          <div>© {new Date().getFullYear()} DisasterAid AI · Academic capstone project.</div>
          <div className="flex items-center gap-x-5 gap-y-2 flex-wrap">
            <span className="font-mono">v0.1.0</span>
            <span>Map data © OpenStreetMap contributors</span>
            <span className="text-ink-mut">Not a substitute for official emergency services · Dial 112 in India.</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
