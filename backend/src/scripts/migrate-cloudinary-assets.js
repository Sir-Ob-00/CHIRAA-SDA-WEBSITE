import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { fileTypeFromBuffer } from 'file-type'
import { cloudinary, cloudinaryConfigured } from '../config/cloudinary.js'
import { pool, withTransaction } from '../config/db.js'
import { getWcmAssetIds, reconcileWcmMediaReferences } from '../utils/wcm-media.js'
import { defaultContent } from '../../../frontend/src/content/defaults.js'

const backendDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const frontendDirectory = path.resolve(backendDirectory, '../frontend')
const frontendPublicDirectory = path.join(frontendDirectory, 'public')
const imagesDirectory = path.join(frontendPublicDirectory, 'images')
const staticImageMapPath = path.join(frontendDirectory, 'src/content/static-images.generated.js')
const apply = process.argv.includes('--apply')
const verify = process.argv.includes('--verify')
const confirmedDevelopment = process.argv.includes('--confirm-development')
const imageFormats = new Set(['jpg', 'png', 'webp', 'gif', 'avif'])
const maxImageBytes = 8 * 1024 * 1024

function visit(value, callback, key = '') {
  if (typeof value === 'string') callback(value, key)
  else if (Array.isArray(value)) value.forEach(item => visit(item, callback, key))
  else if (value && typeof value === 'object') {
    Object.entries(value).forEach(([name, item]) => visit(item, callback, name))
  }
}

function replaceLocalImages(value, replacements) {
  if (typeof value === 'string') return replacements.get(value) || value
  if (Array.isArray(value)) return value.map(item => replaceLocalImages(item, replacements))
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceLocalImages(item, replacements)]))
  }
  return value
}

function localImagePath(reference) {
  if (!/^\/(?:images|logos)\//.test(reference)) return null
  const relative = reference.slice(1).split(/[?#]/)[0].split('/')
  const fullPath = path.resolve(frontendPublicDirectory, ...relative)
  if (!fullPath.startsWith(`${path.resolve(frontendPublicDirectory)}${path.sep}`)) return null
  return fullPath
}

function staticSourcePath(reference) {
  return `website-static:${reference}`
}

function uploadBuffer(buffer, options) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) reject(error)
      else resolve(result)
    }).end(buffer)
  })
}

async function listFiles(directory, relativeDirectory = '') {
  const entries = await fs.readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const relative = path.join(relativeDirectory, entry.name)
    if (entry.isDirectory()) files.push(...await listFiles(path.join(directory, entry.name), relative))
    else if (/\.(jpe?g|png|webp|gif|avif)$/i.test(entry.name)) files.push(relative)
  }
  return files
}

async function verifyMigration() {
  if (!cloudinaryConfigured) throw new Error('Cloudinary is not configured; verification was not run.')
  const assets = await pool.query('SELECT id,cloudinary_public_id,delivery_type FROM media_assets ORDER BY id')
  for (const asset of assets.rows) {
    await cloudinary.api.resource(asset.cloudinary_public_id, {
      resource_type: 'image',
      type: asset.delivery_type,
    })
  }

  const targets = [
    ...(await pool.query('SELECT section_id,value FROM wcm_sections')).rows.map(row => ({ type: 'wcm_section', id: row.section_id, value: row.value })),
    ...(await pool.query('SELECT id,page FROM wcm_pages')).rows.map(row => ({ type: 'wcm_page', id: row.id, value: row.page })),
  ]
  const remainingLocal = new Set()
  for (const target of targets) {
    visit(target.value, item => {
      if (/^\/(?:images|logos)\//.test(item)) remainingLocal.add(item)
    })
    const referencedIds = getWcmAssetIds(target.value).sort()
    const linked = await pool.query(
      'SELECT asset_id FROM media_asset_references WHERE resource_type=$1 AND resource_id=$2',
      [target.type, target.id],
    )
    const linkedIds = linked.rows.map(row => row.asset_id).sort()
    if (JSON.stringify(referencedIds) !== JSON.stringify(linkedIds)) {
      throw new Error(`Verification found mismatched media references in ${target.type} ${target.id}.`)
    }
  }
  if (remainingLocal.size) throw new Error(`Verification found ${remainingLocal.size} local image reference(s) still in WCM content.`)

  const localImageFiles = await listFiles(imagesDirectory)
  const mappedImages = (await import(pathToFileURL(staticImageMapPath))).default
  const expectedPaths = new Set([...Object.keys(mappedImages), ...localImageFiles.map(file => `/${path.join('images', file).split(path.sep).join('/')}`)])
  const staticAssets = await pool.query(
    `SELECT source_path,secure_url,delivery_type
     FROM media_assets
     WHERE scope='website_static'`,
  )
  const staticUrls = new Map(staticAssets.rows.map(asset => [asset.source_path.slice('website-static:'.length), asset.secure_url]))
  if (staticUrls.size !== expectedPaths.size || [...expectedPaths].some(reference => !staticUrls.has(reference))) {
    throw new Error('Verification found missing or unexpected website-static image records.')
  }
  if (staticAssets.rows.some(asset => asset.delivery_type !== 'upload')) {
    throw new Error('Verification found a website-static image that is not publicly deliverable.')
  }
  const sourceMap = (await import(pathToFileURL(staticImageMapPath))).default
  if (Object.keys(sourceMap).length !== staticUrls.size
    || [...staticUrls].some(([reference, url]) => sourceMap[reference] !== url)) {
    throw new Error('Verification found a mismatch between the frontend image map and PostgreSQL.')
  }
  console.log(`Verified ${assets.rowCount} Cloudinary asset(s), WCM references and ${staticUrls.size} website image mappings. Local files were retained.`)
}

try {
const [sections, pages, localImageFiles, localLogoFiles] = await Promise.all([
  pool.query('SELECT section_id,value,revision FROM wcm_sections ORDER BY section_id'),
  pool.query('SELECT id,page,revision FROM wcm_pages ORDER BY id'),
  listFiles(imagesDirectory),
  listFiles(path.join(frontendPublicDirectory, 'logos')),
])

if (verify) {
  await verifyMigration()
} else {
  const targets = [
    ...sections.rows.map(row => ({ type: 'wcm_section', id: row.section_id, revision: row.revision, value: row.value })),
    ...pages.rows.map(row => ({ type: 'wcm_page', id: row.id, revision: row.revision, value: row.page })),
  ]
  const references = new Map()
  const external = new Set()
  const defaultReferences = new Set()
  visit(defaultContent, (value, key) => {
    if (/^\/(?:images|logos)\//.test(value)) {
      defaultReferences.add(value.split(/[?#]/)[0])
    } else if (/^(image|src|logo|cover|photo)$/i.test(key) && /^https?:\/\//i.test(value)) {
      try {
        const url = new URL(value)
        external.add(`${url.origin}${url.pathname}`)
      } catch {
        external.add('unparseable external URL')
      }
    }
  })
  for (const target of targets) {
    visit(target.value, (value, key) => {
      if (/^\/(?:images|logos)\//.test(value)) {
        const pathName = value.split(/[?#]/)[0]
        if (!references.has(pathName)) references.set(pathName, [])
        if (!references.get(pathName).includes(target)) references.get(pathName).push(target)
      } else if (/^(image|src|logo|cover|photo)$/i.test(key) && /^https?:\/\//i.test(value)) {
        try {
          const url = new URL(value)
          external.add(`${url.origin}${url.pathname}`)
        } catch {
          external.add('unparseable external URL')
        }
      }
    })
  }

  const localFiles = [
    ...localImageFiles.map(file => `images${path.sep}${file}`),
    ...localLogoFiles.map(file => `logos${path.sep}${file}`),
  ]
  const inventory = localFiles.map(file => {
    const reference = `/${file.split(path.sep).join('/')}`
    return {
      reference,
      count: references.get(reference)?.length || 0,
      inFrontendDefaults: defaultReferences.has(reference),
    }
  })
  for (const [reference, uses] of references) {
    if (!inventory.some(item => item.reference === reference)) inventory.push({
      reference,
      count: uses.length,
      inFrontendDefaults: defaultReferences.has(reference),
      missing: true,
    })
  }
  console.log(`Local image files: ${localFiles.length}; WCM references: ${[...references.values()].reduce((sum, items) => sum + items.length, 0)}; external image links: ${external.size}.`)
  for (const item of inventory) {
    const status = item.missing ? 'missing local file'
      : item.count ? `${item.count} saved WCM reference(s)`
        : item.inFrontendDefaults ? 'referenced in frontend WCM defaults, not saved in database'
          : 'not referenced by WCM defaults or saved content'
    console.log(`${item.reference}: ${status}`)
  }
  for (const externalUrl of external) console.log(`External image link: ${externalUrl}`)
  if (!apply) {
    console.log('Dry run only. Re-run with --apply --confirm-development to upload saved WCM references and all images under frontend/public/images.')
    } else {
    if (!confirmedDevelopment) throw new Error('Refusing to update content until the target development database is explicitly confirmed.')
    if (!cloudinaryConfigured) throw new Error('Cloudinary is not configured; no image migration was applied.')
    for (const [reference] of references) {
      if (!localImagePath(reference)) throw new Error(`Image path is outside the public images or logos directory: ${reference}`)
    }

    const replacements = new Map()
    for (const [reference] of references) {
      const localPath = localImagePath(reference)
      const existing = await pool.query(
        "SELECT id,scope,delivery_type FROM media_assets WHERE source_path=$1",
        [reference],
      )
      if (existing.rowCount) {
        if (existing.rows[0].scope !== 'wcm' || existing.rows[0].delivery_type !== 'authenticated') {
          throw new Error(`Existing media metadata has an unexpected scope or delivery type: ${reference}`)
        }
        replacements.set(reference, `asset:${existing.rows[0].id}`)
        continue
      }
      const buffer = await fs.readFile(localPath)
      const detected = await fileTypeFromBuffer(buffer)
      if (!detected || !imageFormats.has(detected.ext) || buffer.byteLength > maxImageBytes) {
        throw new Error(`Unsupported or oversized local image: ${reference}`)
      }
      const id = randomUUID()
      const uploaded = await uploadBuffer(buffer, {
        public_id: `chiraa/wcm/${id}`,
        resource_type: 'image',
        type: 'authenticated',
        overwrite: false,
        use_filename: false,
        unique_filename: false,
        headers: 'X-Robots-Tag: noindex',
      })
      await pool.query(
        `INSERT INTO media_assets
         (id,cloudinary_public_id,scope,format,bytes,width,height,secure_url,source_path)
         VALUES ($1,$2,'wcm',$3,$4,$5,$6,$7,$8)`,
        [id, uploaded.public_id, detected.ext, uploaded.bytes, uploaded.width || null, uploaded.height || null, uploaded.secure_url, reference],
      )
      replacements.set(reference, `asset:${id}`)
    }

    const targetsToUpdate = targets.filter(target => [...references.values()].some(uses => uses.includes(target)))
    for (const target of targetsToUpdate) {
      const targetReplacements = new Map([...replacements].filter(([reference]) => references.get(reference)?.includes(target)))
      const updated = replaceLocalImages(target.value, targetReplacements)
      await withTransaction(async client => {
        if (target.type === 'wcm_section') {
          const current = await client.query('SELECT revision FROM wcm_sections WHERE section_id=$1 FOR UPDATE', [target.id])
          const currentRevision = current.rows[0]?.revision || 0
          if (currentRevision !== target.revision) throw new Error(`WCM content changed during migration: ${target.id}`)
          await client.query(
            `INSERT INTO wcm_sections (section_id,value,revision,updated_at)
             VALUES ($1,$2::jsonb,$3,NOW())
             ON CONFLICT (section_id) DO UPDATE
             SET value=EXCLUDED.value,revision=EXCLUDED.revision,updated_at=NOW()`,
            [target.id, JSON.stringify(updated), currentRevision + 1],
          )
        } else {
          const current = await client.query('SELECT revision FROM wcm_pages WHERE id=$1 FOR UPDATE', [target.id])
          if (!current.rowCount || current.rows[0].revision !== target.revision) throw new Error(`WCM content changed during migration: ${target.id}`)
          await client.query('UPDATE wcm_pages SET page=$1::jsonb,revision=revision+1,updated_at=NOW() WHERE id=$2', [JSON.stringify(updated), target.id])
        }
        await reconcileWcmMediaReferences(client, target.type, target.id, updated)
      })
    }

    const staticImageUrls = {}
    for (const file of localImageFiles) {
      const reference = `/${path.join('images', file).split(path.sep).join('/')}`
      const sourcePath = staticSourcePath(reference)
      const existing = await pool.query(
        "SELECT id,scope,delivery_type,secure_url FROM media_assets WHERE source_path=$1",
        [sourcePath],
      )
      if (existing.rowCount) {
        const asset = existing.rows[0]
        if (asset.scope !== 'website_static' || asset.delivery_type !== 'upload') {
          throw new Error(`Existing static image metadata has an unexpected scope or delivery type: ${reference}`)
        }
        staticImageUrls[reference] = asset.secure_url
        continue
      }

      const localPath = path.resolve(imagesDirectory, file)
      const buffer = await fs.readFile(localPath)
      const detected = await fileTypeFromBuffer(buffer)
      if (!detected || !imageFormats.has(detected.ext) || buffer.byteLength > maxImageBytes) {
        throw new Error(`Unsupported or oversized local website image: ${reference}`)
      }
      const id = randomUUID()
      const uploaded = await uploadBuffer(buffer, {
        public_id: `chiraa/website-static/${id}`,
        resource_type: 'image',
        type: 'upload',
        overwrite: false,
        use_filename: false,
        unique_filename: false,
        headers: 'X-Robots-Tag: noindex',
      })
      try {
        await pool.query(
          `INSERT INTO media_assets
           (id,cloudinary_public_id,delivery_type,scope,format,bytes,width,height,secure_url,source_path)
           VALUES ($1,$2,'upload','website_static',$3,$4,$5,$6,$7,$8)`,
          [id, uploaded.public_id, detected.ext, uploaded.bytes, uploaded.width || null, uploaded.height || null, uploaded.secure_url, sourcePath],
        )
      } catch (error) {
        const cleanup = await cloudinary.uploader.destroy(uploaded.public_id, {
          resource_type: 'image',
          type: 'upload',
          invalidate: true,
        }).catch(() => null)
        if (!['ok', 'not found'].includes(cleanup?.result)) {
          throw new Error(`Could not record ${reference}; Cloudinary cleanup also failed.`, { cause: error })
        }
        throw error
      }
      staticImageUrls[reference] = uploaded.secure_url
    }

    await fs.writeFile(staticImageMapPath, `export default ${JSON.stringify(staticImageUrls, null, 2)}\n`, 'utf8')
    await pool.query(
      `INSERT INTO media_migration_state (name,completed_at)
       VALUES ('local-wcm-assets-v1',NOW()),('website-static-images-v1',NOW())
       ON CONFLICT (name) DO UPDATE SET completed_at=EXCLUDED.completed_at`,
    )
    console.log(`Migrated ${replacements.size} saved WCM image(s) and ${Object.keys(staticImageUrls).length} website image(s). Local files were not removed.`)
    }
}

} catch (error) {
  const connectionFailure = /connection|timeout|ECONN|ENOTFOUND|EHOST|ENET/i.test(`${error.message} ${error.code || ''}`);
  console.error(connectionFailure
    ? 'Database connection failed. Check that the database service is running, DATABASE_URL and DB_CA_PATH are correct, and your network can reach the database. You can increase DB_CONNECT_TIMEOUT_MS (default: 30000).'
    : `Media migration failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
