import { fileTypeFromBuffer } from 'file-type'
import { ApiError } from '../middleware/errors.js'

export const maxImageBytes = 8 * 1024 * 1024
export const supportedImageTypes = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
  ['image/avif', 'avif'],
])

export async function validateImageBuffer(buffer, declaredMime) {
  if (buffer.byteLength > maxImageBytes) {
    throw new ApiError(413, 'IMAGE_TOO_LARGE', 'Images must be 8 MB or smaller.')
  }
  if (!supportedImageTypes.has(declaredMime)) {
    throw new ApiError(422, 'UNSUPPORTED_IMAGE', 'Choose a JPEG, PNG, WebP, GIF or AVIF image.')
  }
  const detected = await fileTypeFromBuffer(buffer)
  if (!detected || detected.mime !== declaredMime || supportedImageTypes.get(detected.mime) !== detected.ext) {
    throw new ApiError(422, 'UNSUPPORTED_IMAGE', 'The uploaded file is not a supported image.')
  }
  return detected
}
