export class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export function asyncHandler(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error?.name === 'ZodError') {
    return res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Field validation failed.',
        fields: Object.fromEntries(error.issues.map(issue => [issue.path.join('.') || 'body', issue.message])),
        requestId: req.requestId,
      },
    })
  }
  const status = error.status || (error.code === '23505' ? 409 : 500)
  const code = error.code === '23505' ? 'CONFLICT' : error.code || (status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR')
  res.status(status).json({
    error: {
      code,
      message: status === 500 && process.env.NODE_ENV === 'production' ? 'Unexpected server error.' : error.message,
      fields: error.fields,
      requestId: req.requestId,
    },
  })
}
