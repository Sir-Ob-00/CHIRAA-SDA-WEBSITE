import { wcmSectionIds, validateWcmContent } from '../utils/wcm-content.js'
import { wcmSections } from '../../../frontend/src/content/defaults.js'
import express from 'express'
import { z } from 'zod'
import { pool, withTransaction } from '../config/db.js'
import { authOptional, loadAssignment, requireAuth } from '../middleware/auth.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { setRevision, requireIfMatch } from '../utils/etag.js'
import {
  canWriteWcm,
  queueAndCleanUnreferencedAssets,
  reconcileWcmMediaReferences,
} from '../utils/wcm-media.js'

export const wcmRouter = express.Router()
wcmRouter.use(authOptional, requireAuth, loadAssignment)
wcmRouter.use(asyncHandler(async (req, res, next) => {
  if (req.assignment?.role === 'system-admin') return next();
  const grant = await pool.query("SELECT 1 FROM content_assignments WHERE officer_id=$1 AND status='Active' AND permission IN ('district-editor','local-contributor')", [req.auth.officerId]);
  if (!grant.rowCount) throw new ApiError(403, 'FORBIDDEN', 'Website content access has not been granted.');
  next();
}));

const sectionIds = wcmSectionIds

wcmRouter.get('/sections', asyncHandler(async (req, res) => {
  res.json({ data: wcmSections.map(section => ({ id: section.id, publicPath: ['navbar', 'footer'].includes(section.id) ? null : section.path })) })
}))

wcmRouter.get('/sections/:sectionId', asyncHandler(async (req, res) => {
  if (!sectionIds.includes(req.params.sectionId)) throw new ApiError(404, 'NOT_FOUND', 'Unknown WCM section.')
  const result = await pool.query('SELECT value,revision FROM wcm_sections WHERE section_id=$1', [req.params.sectionId])
  const revision = result.rows[0]?.revision || 0
  setRevision(res, revision)
  res.json({ data: result.rows[0]?.value || {}, revision })
}))

wcmRouter.put('/sections/:sectionId', asyncHandler(async (req, res) => {
  if (!sectionIds.includes(req.params.sectionId)) throw new ApiError(404, 'NOT_FOUND', 'Unknown WCM section.')
  if (!(await canWriteWcm(req.auth.officerId, req.assignment?.role))) throw new ApiError(403, 'FORBIDDEN', 'The officer cannot edit WCM content.')
  const value = z.record(z.string(), z.unknown()).parse(req.body)
  validateWcmContent(value)
  const result = await withTransaction(async client => {
    const current = await client.query('SELECT revision FROM wcm_sections WHERE section_id=$1 FOR UPDATE', [req.params.sectionId])
    if (current.rowCount) requireIfMatch(req, current.rows[0].revision)
    else requireIfMatch(req, 0)
    const revision = (current.rows[0]?.revision || 0) + 1
    const updated = await client.query(
      `INSERT INTO wcm_sections (section_id,value,revision,updated_at)
       VALUES ($1,$2::jsonb,$3,NOW())
       ON CONFLICT (section_id) DO UPDATE
       SET value=EXCLUDED.value,revision=EXCLUDED.revision,updated_at=NOW()
       RETURNING value,revision`,
      [req.params.sectionId, JSON.stringify(value), revision],
    )
    const removed = await reconcileWcmMediaReferences(client, 'wcm_section', req.params.sectionId, value)
    return { updated: updated.rows[0], removed }
  })
  await queueAndCleanUnreferencedAssets(result.removed)
  setRevision(res, result.updated.revision)
  res.json({ data: result.updated.value, revision: result.updated.revision })
}))

wcmRouter.get('/pages', asyncHandler(async (req, res) => {
  const result = await pool.query(`SELECT p.*,wp.navbar,wp.footer,wp.footer_column,wp.label FROM wcm_pages p LEFT JOIN wcm_page_placements wp ON wp.page_id=p.id ORDER BY p.title`)
  res.json({ data: result.rows })
}))

const pageSchema = z.object({
  page: z.object({ title:z.string().min(1), path:z.string().regex(/^\/[a-z0-9-/]+$/), intro:z.string().optional(), image:z.string().optional(), imageAlt:z.string().optional(), sections:z.array(z.object({ title:z.string(), description:z.string(), image:z.string().optional(), imageAlt:z.string().optional(), linkLabel:z.string().optional(), linkUrl:z.string().optional() })) }),
  placements: z.object({ navbar:z.boolean().default(false), footer:z.boolean().default(false), footerColumn:z.number().int().min(0).default(0), label:z.string().optional() }).default({ navbar:false,footer:false,footerColumn:0 }),
})

wcmRouter.post('/pages', asyncHandler(async (req, res) => {
  if (!(await canWriteWcm(req.auth.officerId, req.assignment?.role))) throw new ApiError(403, 'FORBIDDEN', 'The officer cannot create WCM pages.')
  const body = pageSchema.parse(req.body)
  validateWcmContent(body.page)
  if (body.page.path === '/dashboard' || body.page.path.startsWith('/cdsdac') || body.page.path.startsWith('/api')) throw new ApiError(422,'VALIDATION_ERROR','Reserved frontend path.')
  const created = await withTransaction(async client => {
    const page = await client.query('INSERT INTO wcm_pages (title,path,page) VALUES ($1,$2,$3::jsonb) RETURNING *', [body.page.title,body.page.path,JSON.stringify(body.page)])
    await client.query('INSERT INTO wcm_page_placements (page_id,navbar,footer,footer_column,label) VALUES ($1,$2,$3,$4,$5)', [page.rows[0].id,body.placements.navbar,body.placements.footer,body.placements.footerColumn,body.placements.label||body.page.title])
    await reconcileWcmMediaReferences(client, 'wcm_page', page.rows[0].id, body.page)
    return page.rows[0]
  })
  res.status(201).set('Location', `/api/v1/wcm/pages/${created.id}`).json({ data: created })
}))

wcmRouter.get('/pages/:pageId', asyncHandler(async (req, res) => {
  const result = await pool.query(`SELECT p.*,wp.navbar,wp.footer,wp.footer_column,wp.label FROM wcm_pages p LEFT JOIN wcm_page_placements wp ON wp.page_id=p.id WHERE p.id=$1`, [req.params.pageId])
  if (!result.rowCount) throw new ApiError(404,'NOT_FOUND','WCM page not found.')
  setRevision(res,result.rows[0].revision)
  res.json({ data: result.rows[0] })
}))

wcmRouter.put('/pages/:pageId', asyncHandler(async (req, res) => {
  if (!(await canWriteWcm(req.auth.officerId, req.assignment?.role))) throw new ApiError(403,'FORBIDDEN','The officer cannot edit WCM pages.')
  const body = pageSchema.parse(req.body)
  validateWcmContent(body.page)
  if (body.page.path === '/dashboard' || body.page.path.startsWith('/cdsdac') || body.page.path.startsWith('/api')) throw new ApiError(422,'VALIDATION_ERROR','Reserved frontend path.')
  const result = await withTransaction(async client => {
    const current = await client.query('SELECT * FROM wcm_pages WHERE id=$1 FOR UPDATE',[req.params.pageId])
    if (!current.rowCount) throw new ApiError(404,'NOT_FOUND','WCM page not found.')
    requireIfMatch(req,current.rows[0].revision)
    await client.query('UPDATE wcm_pages SET title=$1,path=$2,page=$3::jsonb,revision=revision+1,updated_at=NOW() WHERE id=$4',[body.page.title,body.page.path,JSON.stringify(body.page),req.params.pageId])
    await client.query('UPDATE wcm_page_placements SET navbar=$1,footer=$2,footer_column=$3,label=$4 WHERE page_id=$5',[body.placements.navbar,body.placements.footer,body.placements.footerColumn,body.placements.label||body.page.title,req.params.pageId])
    const removed = await reconcileWcmMediaReferences(client, 'wcm_page', req.params.pageId, body.page)
    return { removed }
  })
  await queueAndCleanUnreferencedAssets(result.removed)
  const updated = await pool.query(`SELECT p.*,wp.navbar,wp.footer,wp.footer_column,wp.label FROM wcm_pages p LEFT JOIN wcm_page_placements wp ON wp.page_id=p.id WHERE p.id=$1`,[req.params.pageId])
  setRevision(res,updated.rows[0].revision)
  res.json({ data: updated.rows[0] })
}))

wcmRouter.delete('/pages/:pageId', asyncHandler(async (req, res) => {
  if (!(await canWriteWcm(req.auth.officerId, req.assignment?.role))) throw new ApiError(403,'FORBIDDEN','The officer cannot delete WCM pages.')
  const removed = await withTransaction(async client => {
    const current = await client.query('SELECT revision FROM wcm_pages WHERE id=$1 FOR UPDATE',[req.params.pageId])
    if (!current.rowCount) throw new ApiError(404,'NOT_FOUND','WCM page not found.')
    requireIfMatch(req,current.rows[0].revision)
    const refs = await client.query('SELECT asset_id FROM media_asset_references WHERE resource_type=$1 AND resource_id=$2', ['wcm_page', req.params.pageId])
    await client.query('DELETE FROM media_asset_references WHERE resource_type=$1 AND resource_id=$2', ['wcm_page', req.params.pageId])
    await client.query('DELETE FROM wcm_pages WHERE id=$1',[req.params.pageId])
    return refs.rows.map(row => row.asset_id)
  })
  await queueAndCleanUnreferencedAssets(removed)
  res.status(204).send()
}))

wcmRouter.get('/media', (req, res) => res.json({ data: [
  '/images/1.jpg','/images/anniversary_2.jpg','/images/anniversary_3.jpg','/images/district_games.jpg','/images/play_grounds.jpg','/images/women_minitries_2.jpg'
] }))
