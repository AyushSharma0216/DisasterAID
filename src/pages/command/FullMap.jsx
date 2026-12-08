import { useEffect, useState } from 'react'
import OpsMap from '../../components/command/OpsMap.jsx'
import SeverityMeter from '../../components/common/SeverityMeter.jsx'
import IncidentRef from '../../components/common/IncidentRef.jsx'
import { incidentsApi } from '../../services/incidentsApi.js'
import { Link } from 'react-router-dom'

const CATS = ['all','flood','fire','landslide','earthquake','collapse','road','other']
const SEVS = ['all','critical','high','medium','low']

export default function FullMap() {
  const [incidents, setIncidents] = useState([])
  const [filters, setFilters] = useState({ category: 'all', severity: 'all', status: 'all' })
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    incidentsApi.list({ ...filters, limit: 500 }).then(d => setIncidents(d.incidents || [])).catch(() => {})
  }, [filters])

  return (
    <div className="flex flex-col h-[calc(100vh-56px)]">
      {/* Filter bar */}
      <div className="px-5 md:px-6 py-3 border-b border-hair flex items-center gap-3 flex-wrap">
        <span className="label text-ink-faint">Layers · {incidents.length} shown</span>
        <Pills label="Category" value={filters.category} options={CATS} onChange={v => setFilters(f => ({ ...f, category: v }))} />
        <Pills label="Severity" value={filters.severity} options={SEVS} onChange={v => setFilters(f => ({ ...f, severity: v }))} />
      </div>

      <div className="flex-1 grid lg:grid-cols-[1fr_340px] min-h-0">
        <div className="min-h-[400px]">
          <OpsMap incidents={incidents} selectedRef={selected?.ref}
                  onSelect={setSelected}
                  follow={selected?.location?.coordinates ? [selected.location.coordinates[1], selected.location.coordinates[0]] : null}
                  className="h-full border-0 rounded-none" />
        </div>
        <aside className="border-l border-hair bg-base/60 overflow-y-auto">
          {!selected && (
            <div className="p-6 text-[13px] text-ink-mut">
              Click a marker to inspect an incident, or open the <Link to="/command/incidents" className="text-high hover:underline">full list</Link>.
            </div>
          )}
          {selected && (
            <div className="p-5 space-y-4">
              <div>
                <IncidentRef value={selected.ref.replace(/^EMR-\d{4}-/, '')} kind="EMR" />
                <div className="mt-1 text-[16px] capitalize">{selected.category}</div>
                <div className="mt-1 text-[12.5px] text-ink-mut">{selected.address}</div>
              </div>
              <div className="flex items-center gap-4">
                <SeverityMeter level={selected.aiAnalysis?.severity || 'medium'} />
                <div className="font-display italic text-high text-[26px] leading-none">
                  {selected.aiAnalysis?.priorityScore ?? '—'}
                </div>
              </div>
              <div className="text-[13px] text-ink leading-relaxed">{selected.aiAnalysis?.summary || selected.description}</div>
              <div className="pt-3 border-t border-hair">
                <Link to={`/command/incidents/${selected.ref}`} className="btn-primary !h-9 w-full">Open inspector</Link>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

function Pills({ label, value, options, onChange }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="label text-ink-faint mr-1">{label}</span>
      {options.map(o => (
        <button key={o} type="button" onClick={() => onChange(o)}
          className={`h-7 px-2.5 rounded-[2px] border text-[11.5px] capitalize ${
            value === o ? 'border-high/60 bg-high/10 text-high' : 'border-hair text-ink-mut hover:text-ink'
          }`}>
          {o}
        </button>
      ))}
    </div>
  )
}
