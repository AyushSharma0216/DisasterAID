import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import NearbyMap from '../../components/map/NearbyMap.jsx'
import SeverityMeter from '../../components/common/SeverityMeter.jsx'
import IncidentRef from '../../components/common/IncidentRef.jsx'
import { Empty } from '../../components/common/StateFrames.jsx'
import { reportsApi } from '../../services/reportsApi.js'
import { getCurrentLocation } from '../../services/locationApi.js'

const CATEGORIES = ['all','flood','fire','landslide','earthquake','collapse','road','other']

export default function Nearby() {
  const [centre, setCentre] = useState([19.0760, 72.8777])
  const [radius, setRadius] = useState(15)
  const [reports, setReports] = useState(null)
  const [cat, setCat] = useState('all')

  useEffect(() => {
    getCurrentLocation().then(({ coords }) => setCentre(coords)).catch(() => {})
  }, [])

  useEffect(() => {
    reportsApi.nearby({ lng: centre[1], lat: centre[0], radiusKm: radius })
      .then(r => setReports(r.reports || []))
      .catch(() => setReports([]))
  }, [centre, radius])

  const filtered = (reports || []).filter(r => cat === 'all' || r.category === cat)

  return (
    <div className="px-6 lg:px-10 py-10">
      <div className="flex items-center gap-3 label text-ink-mut mb-4">
        <span className="w-8 h-px bg-high" /> File · 03 — Area situation
      </div>
      <h1 className="text-[32px] md:text-[40px] tracking-display font-medium leading-[1.05]">
        Incidents around you<span className="text-high">.</span>
      </h1>
      <p className="mt-3 text-ink-mut text-[14px] leading-relaxed max-w-2xl">
        Reports within a configurable radius of your current location. Colour-coded by severity.
      </p>

      <div className="mt-6 flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <span className="label text-ink-faint">Category</span>
          <select value={cat} onChange={e => setCat(e.target.value)}
                  className="h-9 bg-graphite border border-hair rounded-[3px] px-3 text-[13px] capitalize focus:outline-none focus:border-high/60">
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="label text-ink-faint">Radius</span>
          {[5,10,15,25,50].map(k => (
            <button key={k} onClick={() => setRadius(k)}
                    className={`h-9 px-3 rounded-[2px] border text-[12px] ${
                      radius === k ? 'border-high/60 bg-high/10 text-high' : 'border-hair text-ink-mut hover:text-ink'
                    }`}>
              {k} km
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid lg:grid-cols-[1.4fr_1fr] gap-5">
        <div className="panel overflow-hidden">
          {reports === null
            ? <div className="h-[500px] grid place-items-center text-ink-mut"><Loader2 className="w-4 h-4 animate-spin" /></div>
            : <NearbyMap reports={filtered} centre={centre} className="h-[560px]" />}
        </div>
        <div className="panel overflow-hidden">
          <div className="px-5 py-3 border-b border-hair flex items-center justify-between">
            <div className="label text-ink-faint">List · {filtered.length}</div>
            <span className="coord">within {radius} km</span>
          </div>
          <div className="divide-y divide-hair max-h-[560px] overflow-y-auto">
            {filtered.length === 0 && (
              <Empty title="Nothing in this radius." body="Try a wider search radius or a different category." />
            )}
            {filtered.map(r => (
              <div key={r._id || r.ref} className="px-5 py-3">
                <div className="flex items-center gap-3">
                  <SeverityMeter level={r.aiAnalysis?.severity || 'medium'} showLabel={false} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[13.5px] text-ink capitalize truncate">{r.category}</div>
                    <IncidentRef value={r.ref.replace(/^EMR-\d{4}-/, '')} kind="EMR" />
                  </div>
                  <div className="font-mono text-[10.5px] tracking-widest uppercase text-ink-mut capitalize">{r.aiAnalysis?.severity || ''}</div>
                </div>
                <div className="mt-1 coord truncate">{r.address || '—'}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
