// Keyword-driven AI stub. Deterministic, explainable. Replaced by a real
// classifier via FastAPI in Stage 5 — the output shape is the contract.

const KEYWORDS = {
  flood:      ['flood', 'water', 'submerg', 'inundat', 'drain', 'river', 'rain', 'overflow'],
  fire:       ['fire', 'smoke', 'burn', 'flame', 'blaze', 'explod'],
  landslide:  ['landslide', 'mudslide', 'slope', 'rock fall', 'rockfall', 'erosion'],
  earthquake: ['earthquake', 'tremor', 'shaking', 'seismic', 'quake'],
  collapse:   ['collapse', 'building fell', 'structure', 'crack', 'wall fell'],
  road:       ['road block', 'blocked road', 'tree down', 'pothole', 'accident', 'traffic'],
}

const SEVERITY_WORDS = {
  critical: ['trapped', 'dying', 'dead', 'unconscious', 'bleeding', 'casualties', 'evacuation', 'critical', 'fatal'],
  high:     ['severe', 'major', 'large', 'spread', 'rapid', 'serious', 'multiple', 'urgent', 'widespread'],
  low:      ['small', 'minor', 'slight', 'localized', 'contained', 'under control'],
}

export function classify({ description = '', hintedCategory = null, hintedSeverity = '' }) {
  const text = description.toLowerCase()

  // Category
  let category = hintedCategory
  let categoryConfidence = hintedCategory ? 0.9 : 0.6
  if (!category) {
    let bestHits = 0
    for (const [cat, words] of Object.entries(KEYWORDS)) {
      const hits = words.reduce((n, w) => n + (text.includes(w) ? 1 : 0), 0)
      if (hits > bestHits) { bestHits = hits; category = cat; categoryConfidence = Math.min(0.95, 0.5 + hits * 0.12) }
    }
    if (!category) { category = 'other'; categoryConfidence = 0.4 }
  }

  // Severity
  let severity
  if (SEVERITY_WORDS.critical.some(w => text.includes(w)))      severity = 'critical'
  else if (SEVERITY_WORDS.high.some(w => text.includes(w)))     severity = 'high'
  else if (SEVERITY_WORDS.low.some(w => text.includes(w)))      severity = 'low'
  else                                                          severity = 'medium'

  // Reporter's hint pulls severity up but not down
  const order = ['low','medium','high','critical']
  if (hintedSeverity && order.indexOf(hintedSeverity) > order.indexOf(severity)) {
    severity = hintedSeverity
  }
  const severityConfidence = 0.55 + 0.1 * order.indexOf(severity)

  // Keywords for the UI
  const keywords = []
  for (const [, words] of Object.entries(KEYWORDS)) {
    for (const w of words) if (text.includes(w)) keywords.push(w)
  }
  for (const list of Object.values(SEVERITY_WORDS)) {
    for (const w of list) if (text.includes(w)) keywords.push(w)
  }

  // Priority score
  const sevBump = { low: 1, medium: 2, high: 3, critical: 4 }[severity]
  const priorityScore = Math.min(100, Math.round(40 + sevBump * 14 + Math.min(10, keywords.length) * 2))

  // Summary
  const sum = buildSummary({ category, severity, description })

  return {
    category,
    categoryConfidence: Number(categoryConfidence.toFixed(2)),
    severity,
    severityConfidence: Number(severityConfidence.toFixed(2)),
    summary: sum,
    keywords: Array.from(new Set(keywords)).slice(0, 8),
    priorityScore,
    modelVersion: 'stub-keyword-v1',
    processedAt: new Date(),
  }
}

function buildSummary({ category, severity, description }) {
  const label = category.charAt(0).toUpperCase() + category.slice(1)
  const sev = severity === 'critical' ? 'Critical' : severity === 'high' ? 'High' : severity === 'medium' ? 'Medium' : 'Low'
  const first = description.split(/[.!?]/)[0]?.trim() || 'Citizen-reported emergency'
  const trimmed = first.length > 120 ? first.slice(0, 118) + '…' : first
  return `${label} · ${sev} severity. ${trimmed}.`
}
