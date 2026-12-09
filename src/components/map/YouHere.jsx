// Live "you are here" marker. Watches geolocation and drops a pulsing blue dot.
// Silently renders nothing if permission is denied or geolocation isn't available.
import { useEffect, useState } from 'react'
import { Marker, Popup } from 'react-leaflet'
import { youIcon } from './leafletIcons.js'

export default function YouHere() {
  const [pos, setPos] = useState(null)

  useEffect(() => {
    if (!('geolocation' in navigator)) return
    const id = navigator.geolocation.watchPosition(
      p => setPos([p.coords.latitude, p.coords.longitude]),
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [])

  if (!pos) return null
  return (
    <Marker position={pos} icon={youIcon()} zIndexOffset={1000} interactive>
      <Popup>
        <div className="text-[12px]">You are here</div>
        <div className="font-mono text-[10.5px] opacity-70 mt-0.5">
          {pos[0].toFixed(4)}° · {pos[1].toFixed(4)}°
        </div>
      </Popup>
    </Marker>
  )
}
