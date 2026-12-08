// Browser GPS + OpenStreetMap Nominatim for forward/reverse geocoding.
// Public Nominatim: light use, cache + debounce from the caller.

const NOMINATIM = 'https://nominatim.openstreetmap.org'
const cache = new Map()

async function get(url) {
  if (cache.has(url)) return cache.get(url)
  const res = await fetch(url, { headers: { 'Accept': 'application/json', 'Accept-Language': 'en' } })
  if (!res.ok) throw new Error(`geocode_failed_${res.status}`)
  const data = await res.json()
  cache.set(url, data)
  return data
}

function shortName(d) {
  const a = d.address || {}
  const line1 = d.name || a.road || a.suburb || a.neighbourhood || a.hamlet || a.village || a.town || a.city_district || a.city
  const line2 = a.city || a.town || a.village || a.state_district || a.state || a.country
  return [line1, line2].filter(Boolean).join(', ') || d.display_name
}

export async function searchPlaces(query) {
  const q = (query || '').trim()
  if (q.length < 3) return []
  const data = await get(`${NOMINATIM}/search?format=jsonv2&limit=6&addressdetails=1&q=${encodeURIComponent(q)}`)
  return data.map(d => ({
    name: d.display_name,
    short: shortName(d),
    coords: [parseFloat(d.lat), parseFloat(d.lon)], // [lat, lng]
    kind: d.type || d.class || 'place',
  }))
}

export async function reverseGeocode(lat, lon) {
  try {
    const d = await get(`${NOMINATIM}/reverse?format=jsonv2&lat=${lat}&lon=${lon}&zoom=16&addressdetails=1`)
    if (!d || d.error) return null
    return { name: d.display_name, short: shortName(d), coords: [parseFloat(d.lat), parseFloat(d.lon)] }
  } catch { return null }
}

export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error('Geolocation not supported'))
    navigator.geolocation.getCurrentPosition(
      p => resolve({ coords: [p.coords.latitude, p.coords.longitude], accuracy: p.coords.accuracy }),
      err => reject(err),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 15000 }
    )
  })
}
