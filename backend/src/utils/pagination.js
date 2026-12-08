export function listMeta(req, total, extra = {}) {
  const page = Number(req.query.page || 1)
  const pageSize = Number(req.query.pageSize || 25)
  return { page, pageSize, total, ...extra }
}

export function pagination(req) {
  const page = Math.max(1, Number(req.query.page || 1))
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize || 25)))
  return { page, pageSize, offset: (page - 1) * pageSize }
}
