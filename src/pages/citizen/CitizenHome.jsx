import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Siren, Map, FilePlus2, Info, Hash } from 'lucide-react'
import SeverityMeter from '../../components/common/SeverityMeter.jsx'
import IncidentRef from '../../components/common/IncidentRef.jsx'
import NearbyMap from '../../components/map/NearbyMap.jsx'
import { reportsApi } from '../../services/reportsApi.js'
import { getCurrentLocation } from '../../services/locationApi.js'
import { useAuth } from '../../store/auth.js'

const FALLBACK_CENTRE = { lat: 19.0760, lng: 72.8777 }

export default function CitizenHome() {
  const user = useAuth(s => s.user)
  const [mine, setMine] = useState([])
  const [nearby, setNearby] = useState([])
  const [centre, setCentre] = useState(FALLBACK_CENTRE)
  useEffect(() => {
    reportsApi.mine().then(r => setMine(r.reports || [])).catch(() => {})
    ;(async () => {
      let c = FALLBACK_CENTRE
      try {
        const g = await getCurrentLocation()
        c = { lat: g.coords[0], lng: g.coords[1] }
        setCentre(c)
      } catch { /* permission denied → Mumbai */ }
      reportsApi.nearby({ lng: c.lng, lat: c.lat, radiusKm: 15 })
        .then(r => setNearby(r.reports || [])).catch(() => {})
    })()
  }, [])

  const active = mine.filter(r => r.status !== 'resolved')

  return (
    <div className="px-6 lg:px-10 py-10">
      {/* Greeting */}
      <div className="max-w-3xl">
        <div className="flex items-center gap-3 label text-ink-mut mb-4">
          <span className="w-8 h-px bg-high" />
          Citizen · Operational
        </div>
        <h1 className="text-[36px] md:text-[48px] tracking-display font-medium leading-[1.05]">
          Hello, {user?.name?.split(' ')[0] || 'Citizen'}.
        </h1>
        <p className="mt-3 text-ink-mut text-[14.5px] leading-relaxed">
          File a report, track its progress through the response pipeline, or see what's unfolding in your area.
        </p>
      </div>

      {/* Primary actions */}
      <div className="mt-10 grid md:grid-cols-[1.4fr_1fr] gap-4">
        <Link to="/app/report" className="group relative panel p-6 md:p-8 overflow-hidden hover:border-high/50 transition-colors">
          <div className="absolute inset-0 bg-topo opacity-40 group-hover:opacity-60 transition-opacity pointer-events-none" />
          <div className="relative flex items-start justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 label text-high">
                <span className="w-6 h-px bg-high" /> File · 01
              </div>
              <div className="mt-4 text-[26px] md:text-[32px] font-medium tracking-display leading-[1.05]">
                Report an <span className="font-display italic text-high">emergency</span>
              </div>
              <p className="mt-2 text-[13.5px] text-ink-mut max-w-md">
                Add a photo, pin the location and describe what you see. AI classifies it before it hits dispatch.
              </p>
              <div className="mt-6 inline-flex items-center gap-2 text-[13px] text-high">
                Start a report <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
            <FilePlus2 className="w-10 h-10 text-high/60 shrink-0" strokeWidth={1.4} />
          </div>
        </Link>

        <Link to="/app/sos" className="group relative bg-critical/10 border border-critical/40 rounded-[4px] p-6 overflow-hidden hover:bg-critical/15 transition-colors">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 label text-critical">
                <span className="w-6 h-px bg-critical" /> Emergency · SOS
              </div>
              <div className="mt-4 text-[22px] md:text-[26px] font-medium tracking-display leading-[1.1] text-ink">
                One-tap SOS
              </div>
              <p className="mt-2 text-[13px] text-ink-mut max-w-xs">
                Hold the button. GPS, severity and an optional note go to dispatch — AI classifies the rest. No form.
              </p>
              <div className="mt-6 inline-flex items-center gap-2 text-[13px] text-critical">
                Trigger SOS <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </div>
            </div>
            <Siren className="w-9 h-9 text-critical animate-pulse" strokeWidth={1.4} />
          </div>
        </Link>
      </div>

      {/* Active reports + Nearby map */}
      <div className="mt-10 grid lg:grid-cols-[1fr_1fr] gap-4">
        <section className="panel p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="label text-ink-faint">My active reports · {active.length}</div>
            <Link to="/app/reports" className="text-[12.5px] text-high hover:underline">View all</Link>
          </div>
          {active.length === 0 ? (
            <EmptyMyReports />
          ) : (
            <div className="space-y-2">
              {active.slice(0, 4).map(r => <MyReportRow key={r._id || r.ref} r={r} />)}
            </div>
          )}
        </section>

        <section className="panel overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-4">
            <div className="label text-ink-faint">Nearby incidents · {nearby.length}</div>
            <Link to="/app/nearby" className="text-[12.5px] text-high hover:underline inline-flex items-center gap-1.5">
              Open full map <Map className="w-3.5 h-3.5" />
            </Link>
          </div>
          <NearbyMap reports={nearby} centre={[centre.lat, centre.lng]} className="h-[260px] mx-5 mb-5" />
        </section>
      </div>

      {/* Safety tip */}
      <section className="mt-10 panel p-5 flex items-start gap-4">
        <Info className="w-4 h-4 text-high mt-1 shrink-0" />
        <div>
          <div className="label text-ink-faint">Safety tip of the day</div>
          <div className="mt-1 text-[13.5px] text-ink">
            During flooding, never walk through moving water. Six inches of fast-flowing water can knock you off your feet.
          </div>
          <Link to="/app/safety" className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] text-high hover:underline">
            More guides <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  )
}

function MyReportRow({ r }) {
  return (
    <Link to={`/app/reports/${r.ref}`} className="block panel-tight p-3 hover:bg-elev transition-colors">
      <div className="flex items-center gap-3">
        <SeverityMeter level={r.aiAnalysis?.severity || 'medium'} showLabel={false} />
        <div className="min-w-0 flex-1">
          <div className="text-[13.5px] text-ink capitalize truncate">{r.category} · {r.address || '—'}</div>
          <div className="mt-0.5 flex items-center gap-3">
            <IncidentRef value={r.ref.replace(/^EMR-\d{4}-/, '')} kind="EMR" />
            <span className="coord">{new Date(r.createdAt).toLocaleString('en-IN', { hour12: false })}</span>
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="font-mono text-[10.5px] tracking-widest uppercase text-ink-mut">{r.status}</div>
        </div>
      </div>
    </Link>
  )
}

function EmptyMyReports() {
  return (
    <div className="py-8 text-center text-[13px] text-ink-mut">
      <Hash className="w-6 h-6 mx-auto mb-3 text-ink-faint" />
      No active reports from you yet.
      <div className="mt-4"><Link to="/app/report" className="btn-outline !h-8 !px-3 !text-[12px]">File your first report</Link></div>
    </div>
  )
}
