export function setRevision(res, revision) {
  const etag = `"rev-${revision}"`
  res.set('ETag', etag)
  return etag
}

export function requireIfMatch(req, revision) {
  const ifMatch = req.get('If-Match')
  if (!ifMatch) return
  if (ifMatch !== '*' && ifMatch !== `"rev-${revision}"`) {
    const error = new Error('The resource changed. Refresh and retry.')
    error.status = 412
    error.code = 'STALE_REVISION'
    throw error
  }
}
