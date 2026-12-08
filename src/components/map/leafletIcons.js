import L from 'leaflet'

export function teardropIcon(severity = 'high') {
  return L.divIcon({
    className: '',
    html: `<div class="dai-marker"><div class="teardrop ${severity}"></div><div class="dot"></div></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -22],
  })
}

export function pinIcon() {
  return teardropIcon('pin')
}

export function youIcon() {
  return L.divIcon({
    className: '',
    html: `<div class="dai-you"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  })
}
