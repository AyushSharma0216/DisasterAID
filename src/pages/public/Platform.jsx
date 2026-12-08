import Nav from '../../components/common/Nav.jsx'
import Footer from '../../components/common/Footer.jsx'
import HorizonRule from '../../components/common/HorizonRule.jsx'
import { Link } from 'react-router-dom'
import { ArrowRight, Camera, Cpu, Radar, Radio, Shield, Map as MapIcon, BarChart3, Activity } from 'lucide-react'

const PILLARS = [
  { Icon: Camera, k: 'Citizen reports',    body: 'Citizens file a report in under 30 seconds — photos, GPS or map-pin, a short description, done.' },
  { Icon: Cpu,    k: 'AI intelligence',    body: 'Sentence-transformer embeddings classify category and severity; optional CLIP reads the image; Claude drafts a brief.' },
  { Icon: Radar,  k: 'Command centre',     body: 'A single ranked queue, severity-coded map, one-click verify / override / assign. Every change audit-logged.' },
  { Icon: Radio,  k: 'Realtime bus',       body: 'Socket.IO pushes new incidents to dispatch within a second and streams status back to the citizen.' },
]

const SURFACES = [
  { Icon: Shield,   k: 'Role-gated access',  body: 'Citizen · Authority · Admin with JWT and refresh cookies. Routes and sockets both check your role.' },
  { Icon: MapIcon,  k: 'Geospatial first',   body: 'Mongo 2dsphere indexes. Nearby incidents, bounding-box map queries, and Nominatim reverse geocode.' },
  { Icon: BarChart3,k: 'Operational charts', body: 'Recharts over real Mongo aggregations — volume, severity split, by-category, response times.' },
  { Icon: Activity, k: 'Live indicator',     body: 'A green pulsing "Live" pill confirms the socket is connected across both citizen and command dashboards.' },
]

export default function Platform() {
  return (
    <div className="min-h-screen bg-base text-ink">
      <Nav overlay={false} />
      <main className="pt-20 pb-24">
        <section className="section py-24">
          <div className="flex items-center gap-3 label text-ink-mut mb-6">
            <span className="w-8 h-px bg-high" /> Platform · overview
          </div>
          <h1 className="font-medium tracking-display text-[44px] md:text-[72px] leading-[1.02] max-w-4xl">
            One shared picture<br />
            of <span className="font-display italic text-high">every active</span> incident.
          </h1>
          <p className="mt-6 max-w-2xl text-[15.5px] text-ink-mut leading-[1.75]">
            DisasterAid AI is a four-pillar stack: citizens report, AI classifies, authorities decide, teams respond. Built as a MERN application with a separate Python AI service, realtime over Socket.IO and a Mumbai-ready geospatial dataset for demo.
          </p>

          <div className="mt-14 grid md:grid-cols-2 gap-4">
            {PILLARS.map(({ Icon, k, body }) => (
              <div key={k} className="panel p-6">
                <div className="w-10 h-10 grid place-items-center rounded-[3px] bg-graphite border border-hair">
                  <Icon className="w-4 h-4 text-high" />
                </div>
                <div className="mt-4 text-[18px] text-ink">{k}</div>
                <div className="mt-2 text-[13.5px] text-ink-mut leading-relaxed">{body}</div>
              </div>
            ))}
          </div>
        </section>

        <HorizonRule label="FILE 02 · UNDER THE HOOD" />

        <section className="section py-24">
          <div className="grid md:grid-cols-2 gap-10 items-start">
            <div>
              <div className="flex items-center gap-3 label text-ink-mut mb-6">
                <span className="w-8 h-px bg-high" /> Under the hood
              </div>
              <h2 className="font-medium tracking-display text-[36px] md:text-[48px] leading-[1.02]">
                MERN + FastAPI + Leaflet.
              </h2>
              <p className="mt-6 max-w-lg text-[15px] text-ink-mut leading-[1.7]">
                Node + Express for the API. MongoDB with 2dsphere indexes for the data. React + Vite + Tailwind + Framer Motion for the interface. Leaflet for the geospatial map. Recharts for the analytics. Python FastAPI (optional) for the real AI inference.
              </p>
              <div className="mt-8 flex items-center gap-3">
                <Link to="/auth/login" className="btn-primary">Sign in <ArrowRight className="w-4 h-4" /></Link>
                <Link to="/auth/register" className="btn-ghost">Create a citizen account</Link>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3">
              {SURFACES.map(({ Icon, k, body }) => (
                <div key={k} className="panel-tight p-4 flex items-start gap-4">
                  <Icon className="w-4 h-4 text-high mt-0.5" />
                  <div>
                    <div className="text-[14px] text-ink">{k}</div>
                    <div className="mt-1 text-[12.5px] text-ink-mut">{body}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
