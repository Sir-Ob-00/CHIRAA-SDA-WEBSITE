import express from 'express'
import multer from 'multer'
import { randomUUID } from 'node:crypto'
import { cloudinary, cloudinaryConfigured } from '../config/cloudinary.js'
import { pool } from '../config/db.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { authOptional, loadAssignment, requireAuth } from '../middleware/auth.js'
import { canWriteWcm } from '../utils/wcm-media.js'
import { maxImageBytes, supportedImageTypes, validateImageBuffer } from '../utils/image-validation.js'
import { createMediaDeliveryToken, verifyMediaDeliveryToken } from '../utils/media-delivery-token.js'

export const mediaRouter = express.Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxImageBytes, files: 1 },
  fileFilter(req, file, callback) {
    if (!supportedImageTypes.has(file.mimetype)) {
      callback(new ApiError(422, 'UNSUPPORTED_IMAGE', 'Choose a JPEG, PNG, WebP, GIF or AVIF image.'))
      return
    }
    callback(null, true)
  },
})

function issueDeliveryToken(assetId) {
  const { expires, token } = createMediaDeliveryToken(assetId)
  return `/media/assets/${assetId}/delivery?expires=${expires}&token=${token}`
}

function validateAssetId(assetId) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(assetId)) {
    throw new ApiError(404, 'NOT_FOUND', 'Image not found.')
  }
}

function uploadToCloudinary(buffer, options) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) reject(error)
      else resolve(result)
    }).end(buffer)
  })
}

mediaRouter.post(
  '/assets',
  authOptional,
  requireAuth,
  loadAssignment,
  (req, res, next) => upload.single('file')(req, res, error => {
    if (!error) return next()
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return next(new ApiError(413, 'IMAGE_TOO_LARGE', 'Images must be 8 MB or smaller.'))
    }
    next(error)
  }),
  asyncHandler(async (req, res) => {
    if (!(await canWriteWcm(req.auth.officerId, req.assignment?.role))) {
      throw new ApiError(403, 'FORBIDDEN', 'The officer cannot upload website images.')
    }
    if (!req.file) throw new ApiError(422, 'IMAGE_REQUIRED', 'Choose an image to upload.')
    if (!cloudinaryConfigured) {
      throw new ApiError(503, 'MEDIA_STORAGE_NOT_CONFIGURED', 'Image storage is not configured on the server.')
    }

    const detected = await validateImageBuffer(req.file.buffer, req.file.mimetype)

    const id = randomUUID()
    const publicId = `chiraa/wcm/${id}`
    let uploaded
    try {
      uploaded = await uploadToCloudinary(req.file.buffer, {
        public_id: publicId,
        resource_type: 'image',
        type: 'authenticated',
        overwrite: false,
        use_filename: false,
        unique_filename: false,
        headers: 'X-Robots-Tag: noindex',
      })
    } catch {
      throw new ApiError(502, 'MEDIA_UPLOAD_FAILED', 'Cloudinary could not store the image. The existing image was kept.')
    }

    try {
      await pool.query(
        `INSERT INTO media_assets
         (id,cloudinary_public_id,scope,format,bytes,width,height,secure_url,uploaded_by)
         VALUES ($1,$2,'wcm',$3,$4,$5,$6,$7,$8)`,
        [id, uploaded.public_id, detected.ext, uploaded.bytes, uploaded.width || null, uploaded.height || null, uploaded.secure_url, req.auth.officerId],
      )
    } catch (error) {
      await cloudinary.uploader.destroy(uploaded.public_id, {
        resource_type: 'image',
        type: 'authenticated',
        invalidate: true,
      }).catch(() => {})
      throw error
    }

    res.status(201).json({
      data: {
        id,
        deliveryReference: `asset:${id}`,
        previewUrl: issueDeliveryToken(id),
        format: detected.ext,
        bytes: uploaded.bytes,
        width: uploaded.width,
        height: uploaded.height,
      },
    })
  }),
)

mediaRouter.get(
  '/assets/:assetId/preview',
  authOptional,
  requireAuth,
  loadAssignment,
  asyncHandler(async (req, res) => {
    validateAssetId(req.params.assetId)
    if (!(await canWriteWcm(req.auth.officerId, req.assignment?.role))) {
      throw new ApiError(403, 'FORBIDDEN', 'The officer cannot view this website image.')
    }
    const result = await pool.query("SELECT id FROM media_assets WHERE id=$1 AND scope='wcm'", [req.params.assetId])
    if (!result.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Image not found.')
    res.json({ data: { url: issueDeliveryToken(req.params.assetId) } })
  }),
)

mediaRouter.get('/assets/:assetId/delivery', asyncHandler(async (req, res) => {
  validateAssetId(req.params.assetId)
  if (!verifyMediaDeliveryToken(req.params.assetId, String(req.query.expires || ''), String(req.query.token || ''))) {
    throw new ApiError(403, 'FORBIDDEN', 'The image preview link is invalid or expired.')
  }
  if (!cloudinaryConfigured) {
    throw new ApiError(503, 'MEDIA_STORAGE_NOT_CONFIGURED', 'Image storage is not configured on the server.')
  }

  const result = await pool.query(
    "SELECT cloudinary_public_id,format FROM media_assets WHERE id=$1 AND scope='wcm' AND delivery_type='authenticated'",
    [req.params.assetId],
  )
  if (!result.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Image not found.')

  const asset = result.rows[0]
  const url = cloudinary.url(asset.cloudinary_public_id, {
    type: 'authenticated',
    sign_url: true,
    secure: true,
    format: asset.format,
  })
  const response = await fetch(url)
  if (!response.ok) throw new ApiError(502, 'MEDIA_DELIVERY_FAILED', 'Cloudinary could not deliver the image.')
  res.set({
    'Content-Type': response.headers.get('content-type') || 'application/octet-stream',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  res.send(Buffer.from(await response.arrayBuffer()))
}))
