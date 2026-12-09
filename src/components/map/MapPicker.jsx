// Click-to-pin Leaflet map with GPS + Nominatim search autocomplete.
// Props:
//   coords     [lat, lng] | null
//   onChange   ({ coords, address }) => void

import { useEffect, useRef, useState } from 'react'
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet'
import { Crosshair, Loader2, MapPin, Search, X } from 'lucide-react'
import { pinIcon, youIcon } from './leafletIcons.js'
import { getCurrentLocation, reverseGeocode, searchPlaces } from '../../services/locationApi.js'

function ClickCapture({ onPick }) {
  useMapEvents({ click(e) { onPick([e.latlng.lat, e.latlng.lng]) } })
  return null
}

function Recenter({ coords, zoom = 15 }) {
  const map = useMap()
  useEffect(() => {
    if (!coords) return
    const [lat, lon] = coords
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return
    let cancelled = false
    const run = (n = 0) => {
      if (cancelled) return
      const s = map.getSize()
      if (s.x === 0 || s.y === 0) {
        if (n > 20) return
        setTimeout(() => { try { map.invalidateSize() } catch {}; run(n+1) }, 80)
        return
      }
      try { map.setView([lat, lon], Math.max(map.getZoom(), zoom), { animate: false }) } catch {}
    }
    run()
    return () => { cancelled = true }
  }, [coords, zoom, map])
  useEffect(() => {
    const t = setTimeout(() => { try { map.invalidateSize() } catch {} }, 80)
    return () => clearTimeout(t)
  }, [map])
  return null
}

export default function MapPicker({ coords, onChange, defaultCentre = [19.0760, 72.8777] }) {
  const [address, setAddress] = useState('')
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [gps, setGps] = useState(false)
  const [myCoords, setMyCoords] = useState(null)
  const [reverseBusy, setReverseBusy] = useState(false)
  const [sug, setSug] = useState([])
  const autoTried = useRef(false)

  // Try GPS once on mount
  useEffect(() => {
    if (autoTried.current || coords) return
    autoTried.current = true
    setGps(true)
    getCurrentLocation()
      .then(async ({ coords: c }) => {
        setMyCoords(c)
        onChange({ coords: c, address: '' })
        const r = await reverseGeocode(c[0], c[1])
        if (r) { setAddress(r.short || r.name); onChange({ coords: c, address: r.short || r.name }) }
      })
      .catch(() => {})
      .finally(() => setGps(false))
  }, []) // eslint-disable-line

  // Search debounce
  useEffect(() => {
    if (!open) return
    const q = (search || '').trim()
    if (q.length < 3) { setSug([]); return }
    setLoading(true)
    const t = setTimeout(async () => {
      const r = await searchPlaces(q)
      setSug(r); setLoading(false)
    }, 320)
    return () => clearTimeout(t)
  }, [search, open])

  async function pickFromMap(c) {
    onChange({ coords: c, address })
    setReverseBusy(true)
    const r = await reverseGeocode(c[0], c[1])
    setReverseBusy(false)
    if (r) { setAddress(r.short || r.name); onChange({ coords: c, address: r.short || r.name }) }
  }

  async function useGps() {
    setGps(true)
    try {
      const { coords: c } = await getCurrentLocation()
      setMyCoords(c)
      onChange({ coords: c, address })
      const r = await reverseGeocode(c[0], c[1])
      if (r) { setAddress(r.short || r.name); onChange({ coords: c, address: r.short || r.name }) }
    } catch {}
    setGps(false)
  }

  function pickSug(s) {
    onChange({ coords: s.coords, address: s.short || s.name })
    setAddress(s.short || s.name)
    setSearch('')
    setOpen(false)
  }

  return (
    <div className="space-y-3">
      {/* Search + GPS */}
      <div className="flex items-stretch gap-2">
        <div className="relative flex-1">
          <div className="field">
            <Search className="w-4 h-4 text-ink-faint" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setOpen(true) }}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 160)}
              placeholder="Search a city, road, landmark…"
              className="input"
            />
            {loading && <Loader2 className="w-3.5 h-3.5 text-ink-faint animate-spin" />}
            {search && (
              <button type="button" onClick={() => setSearch('')} className="text-ink-faint hover:text-ink">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {open && sug.length > 0 && (
            <div className="absolute z-20 mt-1 w-full panel py-1 max-h-72 overflow-auto">
              {sug.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  onMouseDown={e => e.preventDefault()}
                  onClick={() => pickSug(s)}
                  className="w-full text-left px-3 py-2 hover:bg-elev text-[13px] flex items-start gap-2"
                >
                  <MapPin className="w-3.5 h-3.5 text-ink-faint mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-ink">{s.short}</div>
                    <div className="truncate coord">{s.name}</div>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-ink-faint">
                    {s.coords[0].toFixed(3)}, {s.coords[1].toFixed(3)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button type="button" onClick={useGps} disabled={gps} className="btn-ghost !h-11 shrink-0">
          {gps ? <Loader2 className="w-4 h-4 animate-spin" /> : <Crosshair className="w-4 h-4 text-high" />}
          <span className="hidden sm:inline">Use GPS</span>
        </button>
      </div>

      {/* Map */}
      <div className="relative h-[320px] md:h-[380px] rounded-[3px] border border-hair overflow-hidden">
        <MapContainer
          center={coords || myCoords || defaultCentre}
          zoom={coords || myCoords ? 14 : 11}
          scrollWheelZoom
          className="w-full h-full"
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; OpenStreetMap'
          />
          <ClickCapture onPick={pickFromMap} />
          <Recenter coords={coords || myCoords} />
          {myCoords && <Marker position={myCoords} icon={youIcon()} />}
          {coords && <Marker position={coords} icon={pinIcon()} />}
        </MapContainer>

        <div className="absolute top-3 left-3 z-[500] inline-flex items-center gap-2 px-3 py-1.5 bg-base/75 backdrop-blur rounded-[2px] border border-hair label text-ink-mut">
          <Crosshair className="w-3 h-3 text-high" /> Tap the map to drop a pin
          {reverseBusy && <Loader2 className="w-3 h-3 animate-spin ml-1" />}
        </div>

        {coords && (
          <div className="absolute bottom-3 left-3 z-[500] inline-flex items-center gap-3 px-3 py-1.5 bg-base/80 backdrop-blur rounded-[2px] border border-hair font-mono text-[10.5px] tracking-[0.1em] text-ink">
            <span className="text-ink-faint">PIN</span>
            {coords[0].toFixed(5)}, {coords[1].toFixed(5)}
          </div>
        )}
        {myCoords && (
          <div className="absolute bottom-3 right-3 z-[500] inline-flex items-center gap-2 px-3 py-1.5 bg-base/80 backdrop-blur rounded-[2px] border border-hair text-[10.5px] text-ink">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: '#4285F4' }} /> You are here
          </div>
        )}
      </div>

      {address && (
        <div className="text-[12.5px] text-ink-mut">
          <span className="label text-ink-faint mr-2">Address</span>
          {address}
        </div>
      )}
    </div>
  )
}
