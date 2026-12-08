export function notFound(req, res) {
  res.status(404).json({ error: 'not_found' })
}

export function errorHandler(err, req, res, _next) {
  console.error('[error]', err.message)
  if (res.headersSent) return
  res.status(err.status || 500).json({ error: err.message || 'server_error' })
}
