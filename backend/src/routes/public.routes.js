import { wcmSectionIds } from '../utils/wcm-content.js'
import express from 'express'
import { z } from 'zod'
import { pool } from '../config/db.js'
import { ApiError, asyncHandler } from '../middleware/errors.js'
import { renderPublicWcmValue } from '../utils/wcm-media.js'

export const publicRouter = express.Router()

publicRouter.get('/site', asyncHandler(async (req, res) => {
  const settings = await pool.query('SELECT district_label,support_email FROM settings WHERE id=1')
  res.json({ data: { churchName: 'Chiraa District SDA', districtLabel: settings.rows[0]?.district_label, contactEmail: settings.rows[0]?.support_email, worshipInformation: null } })
}))

publicRouter.get('/navigation', asyncHandler(async (req, res) => {
  res.json({ data: { navbar: [], footer: [] } })
}))

publicRouter.get('/website-content', asyncHandler(async (req, res) => {
  const [sections, pages] = await Promise.all([
    pool.query('SELECT section_id,value FROM wcm_sections'),
    pool.query(`SELECT p.id,p.path,p.page,wp.navbar,wp.footer,wp.footer_column,wp.label
                FROM wcm_pages p LEFT JOIN wcm_page_placements wp ON wp.page_id=p.id
                ORDER BY p.title`),
  ])
  const content = {}
  await Promise.all(sections.rows.map(async row => {
    content[row.section_id] = await renderPublicWcmValue(row.value, 'wcm_section', row.section_id)
  }))
  const customPages = await Promise.all(pages.rows.map(async row => ({
    ...await renderPublicWcmValue(row.page, 'wcm_page', row.id),
    id: row.id,
    path: row.path,
    placements: {
      navbar: row.navbar || false,
      footer: row.footer || false,
      footerColumn: row.footer_column || 0,
      label: row.label || row.page.title,
    },
  })))
  res.json({ data: { sections: content, customPages } })
}))

publicRouter.get('/pages', asyncHandler(async (req, res) => {
  const result = await pool.query(`SELECT p.id,p.path,p.page,wp.navbar,wp.footer,wp.footer_column,wp.label
                                   FROM wcm_pages p LEFT JOIN wcm_page_placements wp ON wp.page_id=p.id
                                   ORDER BY p.title`)
  const data = await Promise.all(result.rows.map(async row => ({
    ...await renderPublicWcmValue(row.page, 'wcm_page', row.id),
    id: row.id,
    path: row.path,
    placements: {
      navbar: row.navbar || false,
      footer: row.footer || false,
      footerColumn: row.footer_column || 0,
      label: row.label || row.page.title,
    },
  })))
  res.json({ data })
}))

publicRouter.get('/content/:sectionId', asyncHandler(async (req, res) => {
  const allowed = new Set(wcmSectionIds)
  if (!allowed.has(req.params.sectionId)) throw new ApiError(404, 'NOT_FOUND', 'Unknown public content section.')
  const result = await pool.query('SELECT value,revision FROM wcm_sections WHERE section_id=$1', [req.params.sectionId])
  if (!result.rowCount) throw new ApiError(404, 'CONTENT_UNAVAILABLE', 'Content Unavailable')
  const value = result.rows[0].value
  res.json({ data: await renderPublicWcmValue(value, 'wcm_section', req.params.sectionId) })
}))

publicRouter.get('/pages/resolve', asyncHandler(async (req, res) => {
  z.object({ path: z.string().startsWith('/') }).parse(req.query)
  const result = await pool.query('SELECT id,path,page,revision FROM wcm_pages WHERE path=$1', [req.query.path])
  if (!result.rowCount) throw new ApiError(404, 'NOT_FOUND', 'Custom page was not found.')
  const placement = await pool.query('SELECT * FROM wcm_page_placements WHERE page_id=$1', [result.rows[0].id])
  const page = await renderPublicWcmValue(result.rows[0].page, 'wcm_page', result.rows[0].id)
  res.json({ data: { ...result.rows[0], page, placements: placement.rows[0] || null } })
}))

publicRouter.get('/verse-of-the-day', asyncHandler(async (req, res) => {
  res.json({ data: { text: 'Trust in the Lord with all thine heart.', reference: 'Proverbs 3:5', source: 'configured fallback', date: new Date().toISOString().slice(0, 10) } })
}))
