// Full ops map with severity-coloured markers + optional hazard overlay.
import { useEffect } from 'react'
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { teardropIcon } from '../map/leafletIcons.js'
import YouHere from '../map/YouHere.jsx'

function Fit({ incidents, centre, follow }) {
  const map = useMap()
  useEffect(() => { const t = setTimeout(() => { try { map.invalidateSize() } catch {} }, 80); return () => clearTimeout(t) }, [map])
  useEffect(() => {
    if (follow && Array.isArray(follow) && Number.isFinite(follow[0]) && Number.isFinite(follow[1])) {
      try { map.setView(follow, Math.max(map.getZoom(), 14), { animate: true }) } catch {}
      return
    }
    if (incidents?.length) {
      const pts = incidents
        .map(r => r.location?.coordinates)
        .filter(c => Array.isArray(c) && c.length === 2)
        .map(([lng, lat]) => [lat, lng])
      if (pts.length > 1) { try { map.fitBounds(pts, { padding: [40, 40], maxZoom: 13 }) } catch {} }
      else if (pts.length === 1) { try { map.setView(pts[0], 13) } catch {} }
    } else if (centre) { try { map.setView(centre, 11) } catch {} }
  }, [incidents, centre, follow, map])
  return null
}

// Only verified / assigned / in_progress reports appear as map pins.
// submitted & analyzed = pre-triage noise, rejected = not an emergency,
// resolved = closed. Pass showAll to bypass (single-pin inspector view).
const MAP_VISIBLE = new Set(['verified', 'assigned', 'in_progress'])

export default function OpsMap({
  incidents = [], centre = [19.0760, 72.8777], follow,
  selectedRef, onSelect, className = '', showHazard = true,
  showAll = false,
}) {
  const visible = showAll ? incidents : incidents.filter(r => MAP_VISIBLE.has(r.status))
  return (
    <div className={`relative rounded-[3px] border border-hair overflow-hidden ${className}`}>
      <MapContainer center={centre} zoom={11} scrollWheelZoom className="w-full h-full">
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap' />
        <Fit incidents={visible} centre={centre} follow={follow} />
        <YouHere />

        {/* Ambient hazard zone pulse at Mumbai city centre */}
        {showHazard && (
          <Circle center={[19.0760, 72.8777]} radius={6000}
            pathOptions={{ color: '#D94B45', fillColor: '#D94B45', fillOpacity: 0.04, weight: 1, dashArray: '2,4' }}
          />
        )}

        {visible.map(r => {
          const c = r.location?.coordinates; if (!c) return null
          const [lng, lat] = c
          const sev = r.aiAnalysis?.severity || 'medium'
          const isSel = r.ref === selectedRef
          return (
            <Marker
              key={r._id || r.ref} position={[lat, lng]} icon={teardropIcon(sev)}
              eventHandlers={{ click: () => onSelect?.(r) }}
              opacity={isSel ? 1 : 0.95}
            >
              <Popup>
                <div className="min-w-[200px]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="label !text-ink-faint">{r.ref}</div>
                    {r.submittedVia === 'sos' && (
                      <span className="font-mono text-[9.5px] px-1.5 py-0.5 bg-critical/15 border border-critical/50 text-critical rounded-[2px]">SOS</span>
                    )}
                    {r.aiAnalysis?.trust && r.aiAnalysis.trust.verdict !== 'genuine' && (
                      <span className={`font-mono text-[9.5px] px-1.5 py-0.5 rounded-[2px] border ${
                        r.aiAnalysis.trust.verdict === 'likely_fake'
                          ? 'bg-critical/15 border-critical/50 text-critical'
                          : 'bg-medium/15 border-medium/50 text-medium'}`}>
                        {r.aiAnalysis.trust.verdict === 'likely_fake' ? 'FAKE' : 'SUSPECT'}
                      </span>
                    )}
                  </div>
                  <div className="text-[13px] mt-0.5 capitalize">{r.category} · {sev}</div>
                  <div className="text-[11px] opacity-80 mt-1">{r.address || '—'}</div>
                  <div className="mt-2 text-[11px]"><b>Priority {r.aiAnalysis?.priorityScore ?? '—'}</b> · {r.status}</div>
                  {r.aiAnalysis?.trust?.reasons?.[0] && (
                    <div className={`mt-2 pt-2 border-t text-[11px] leading-snug ${
                      r.aiAnalysis.trust.verdict === 'likely_fake' ? 'border-critical/30 text-critical' : 'border-medium/30 text-medium'}`}>
                      Why: <span className="text-ink opacity-90">{r.aiAnalysis.trust.reasons[0]}</span>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      {/* Legend */}
      <div className="absolute bottom-3 right-3 z-[500] inline-flex items-center gap-3 px-3 py-1.5 bg-base/80 border border-hair rounded-[2px] text-[10.5px] text-ink-mut">
        <span className="label text-ink-faint">Severity</span>
        {['critical','high','medium','low'].map(s => (
          <span key={s} className="inline-flex items-center gap-1.5 capitalize">
            <span className={`w-2 h-2 rounded-full`} style={{ background: { critical:'#D94B45', high:'#E77B45', medium:'#D8A54A', low:'#8A9B8F' }[s] }} />
            {s}
          </span>
        ))}
      </div>
    </div>
  )
}
