// Read-only map that renders a list of reports as severity-coloured teardrops.
import { useEffect } from 'react'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { teardropIcon } from './leafletIcons.js'
import YouHere from './YouHere.jsx'

function Fit({ reports, centre }) {
  const map = useMap()
  useEffect(() => {
    const t = setTimeout(() => { try { map.invalidateSize() } catch {} }, 80)
    return () => clearTimeout(t)
  }, [map])
  useEffect(() => {
    if (reports?.length) {
      const bounds = reports
        .map(r => r.location?.coordinates)
        .filter(c => Array.isArray(c) && c.length === 2)
        .map(([lng, lat]) => [lat, lng])
      if (bounds.length > 1) {
        try { map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 }) } catch {}
      } else if (bounds.length === 1) {
        try { map.setView(bounds[0], 14) } catch {}
      }
    } else if (centre) {
      try { map.setView(centre, 11) } catch {}
    }
  }, [reports, centre, map])
  return null
}

export default function NearbyMap({ reports = [], centre = [19.0760, 72.8777], className = '' }) {
  return (
    <div className={`relative rounded-[3px] border border-hair overflow-hidden ${className}`}>
      <MapContainer center={centre} zoom={11} scrollWheelZoom className="w-full h-full">
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; OpenStreetMap'
        />
        <Fit reports={reports} centre={centre} />
        <YouHere />
        {reports.map(r => {
          const c = r.location?.coordinates
          if (!c) return null
          const [lng, lat] = c
          const sev = r.aiAnalysis?.severity || 'medium'
          return (
            <Marker key={r._id || r.ref} position={[lat, lng]} icon={teardropIcon(sev)}>
              <Popup>
                <div className="min-w-[200px]">
                  <div className="label !text-ink-faint">{r.ref}</div>
                  <div className="text-[13px] mt-0.5 capitalize">{r.category} · {sev}</div>
                  <div className="text-[11px] opacity-80 mt-1">{r.address || '—'}</div>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>
    </div>
  )
}
