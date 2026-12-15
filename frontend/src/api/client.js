const configuredBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '')
const apiBase = configuredBase || '/api/v1'

export function apiUrl(path) {
  return `${apiBase}${path.startsWith('/') ? path : `/${path}`}`
}

export class ApiError extends Error {
  constructor(message, { status, code, details, requestId } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
    this.requestId = requestId
  }
}

export async function apiRequest(path, { method = 'GET', body, headers = {}, signal } = {}) {
  const response = await fetch(apiUrl(path), {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  })

  if (response.status === 204) return null

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new ApiError(`The server returned an unreadable response (${response.status}).`, { status: response.status })
  }

  if (!response.ok) {
    const error = payload?.error || {}
    throw new ApiError(error.message || `Request failed (${response.status}).`, {
      status: response.status,
      code: error.code,
      details: error.details || error.fields,
      requestId: error.requestId,
    })
  }

  return { ...payload, etag: response.headers.get('ETag') }
}

export async function apiData(path, options) {
  const result = await apiRequest(path, options)
  return result?.data
}

export function uploadMedia(file, { onProgress, signal } = {}) {
  if (file.size > 8 * 1024 * 1024) return Promise.reject(new ApiError('Images must be 8 MB or smaller.', { status: 413, code: 'IMAGE_TOO_LARGE' }))

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    const form = new FormData()
    form.append('file', file)
    request.open('POST', apiUrl('/media/assets'))
    request.withCredentials = true
    request.setRequestHeader('Accept', 'application/json')
    request.upload.addEventListener('progress', event => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100))
    })
    request.addEventListener('load', () => {
      let payload
      try {
        payload = JSON.parse(request.responseText)
      } catch {
        reject(new ApiError(`The server returned an unreadable response (${request.status}).`, { status: request.status }))
        return
      }
      if (request.status < 200 || request.status >= 300) {
        const error = payload?.error || {}
        reject(new ApiError(error.message || `Request failed (${request.status}).`, {
          status: request.status,
          code: error.code,
          details: error.details,
          requestId: error.requestId,
        }))
        return
      }
      resolve({ ...payload.data, previewUrl: apiUrl(payload.data.previewUrl) })
    })
    request.addEventListener('error', () => reject(new ApiError('Image upload failed because the server could not be reached.')))
    request.addEventListener('abort', () => reject(new ApiError('Image upload was cancelled.')))
    if (signal) {
      if (signal.aborted) {
        request.abort()
        return
      }
      signal.addEventListener('abort', () => request.abort(), { once: true })
    }
    request.send(form)
  })
}

export function queryString(values = {}) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
  }
  const query = params.toString()
  return query ? `?${query}` : ''
}

export function newIdempotencyKey() {
  return crypto.randomUUID()
}
