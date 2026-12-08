import Nav from '../../components/common/Nav.jsx'
import Footer from '../../components/common/Footer.jsx'
import HorizonRule from '../../components/common/HorizonRule.jsx'
import CoordinateLabel from '../../components/common/CoordinateLabel.jsx'
import { Link } from 'react-router-dom'
import { ArrowRight, AlertTriangle, Users, GraduationCap } from 'lucide-react'

const PRINCIPLES = [
  { k: 'Clarity over polish',       body: 'Operations UI first. No decoration that does not carry meaning. Every colour is semantic.' },
  { k: 'AI as estimate, never as truth', body: 'Severity, category and priority are AI *estimates*. Dispatchers override; overrides are audit-logged.' },
  { k: 'Explainable score',          body: 'Priority is a transparent formula. The inputs are visible so no one treats it as a black box.' },
  { k: 'Degrade gracefully',         body: 'If the Python service is down the app falls back to a keyword classifier. If MongoDB is down the server returns 503 with a clear hint.' },
]

export default function About() {
  return (
    <div className="min-h-screen bg-base text-ink">
      <Nav overlay={false} />
      <main className="pt-20 pb-24">
        <section className="section py-24">
          <div className="flex items-center gap-3 label text-ink-mut mb-6">
            <span className="w-8 h-px bg-high" /> About · File 01
          </div>
          <h1 className="font-medium tracking-display text-[44px] md:text-[72px] leading-[1.02] max-w-4xl">
            Built for the people <br />
            <span className="font-display italic text-high">who pick up</span> the call.
          </h1>
          <p className="mt-6 max-w-2xl text-[15.5px] text-ink-mut leading-[1.75]">
            DisasterAid AI is a capstone project exploring what a modern disaster-response platform can look like when citizen reporting, machine intelligence and operational decision-making share one surface.
          </p>

          <div className="mt-10"><CoordinateLabel lat={19.0760} lng={72.8777} label="Theatre · Mumbai · MH-07" /></div>
        </section>

        <HorizonRule label="FILE 02 · DESIGN PRINCIPLES" />

        <section className="section py-20">
          <div className="grid md:grid-cols-2 gap-10">
            <div>
              <div className="flex items-center gap-3 label text-ink-mut mb-6">
                <Users className="w-3 h-3 text-high" />
                Principles
              </div>
              <h2 className="font-medium tracking-display text-[32px] md:text-[44px] leading-[1.05]">
                A short list we return to.
              </h2>
            </div>
            <ol className="space-y-5">
              {PRINCIPLES.map((p, i) => (
                <li key={p.k} className="panel p-5">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[10.5px] text-high tracking-widest">0{i+1}</span>
                    <div>
                      <div className="text-[15px] text-ink">{p.k}</div>
                      <div className="mt-1 text-[13px] text-ink-mut leading-relaxed">{p.body}</div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <HorizonRule label="FILE 03 · NOT A DISPATCH SYSTEM" />

        <section className="section py-20">
          <div className="panel p-6 md:p-8 flex items-start gap-5 border-critical/40">
            <AlertTriangle className="w-5 h-5 text-critical shrink-0 mt-1" />
            <div>
              <div className="label text-critical">Disclaimer</div>
              <div className="mt-2 text-[15px] text-ink leading-relaxed max-w-2xl">
                This is an academic project. It is <strong>not</strong> a certified emergency-dispatch system. In a real emergency dial your country's emergency number — <strong>112</strong> in India. Nothing shown here replaces trained responders or official infrastructure.
              </div>
            </div>
          </div>
        </section>

        <HorizonRule label="FILE 04 · TRY IT" />

        <section className="section py-24">
          <div className="grid md:grid-cols-[1fr_auto] gap-6 items-end">
            <div>
              <div className="flex items-center gap-3 label text-ink-mut mb-6">
                <GraduationCap className="w-3 h-3 text-high" /> Try it
              </div>
              <h2 className="font-medium tracking-display text-[32px] md:text-[44px] leading-[1.05]">
                Two accounts, one workflow.
              </h2>
              <p className="mt-4 max-w-xl text-[14.5px] text-ink-mut leading-[1.7]">
                Sign in as a citizen, file a report, then switch to the authority account to watch it land in the command centre within a second — complete with AI severity and priority.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/auth/login" className="btn-primary">Sign in <ArrowRight className="w-4 h-4" /></Link>
              <Link to="/" className="btn-ghost">Back to landing</Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
