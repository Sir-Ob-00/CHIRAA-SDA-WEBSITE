import { assertMembershipScope } from './access.js'

export const normalizedName = value => String(value || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(/\s+/).sort().join(' ')
const phone = value => String(value || '').replace(/\D/g, '').slice(-9)
export function nameSimilarity(first, second) {
  const a = normalizedName(first), b = normalizedName(second)
  if (!a || !b) return 0
  if (a === b) return 1
  const grams = value => { const result = new Map(); for (let i = 0; i < value.length - 1; i++) result.set(value.slice(i, i + 2), (result.get(value.slice(i, i + 2)) || 0) + 1); return result }
  const left = grams(a), right = grams(b)
  let overlap = 0
  for (const [key, count] of left) overlap += Math.min(count, right.get(key) || 0)
  return 2 * overlap / Math.max(1, a.length + b.length - 2)
}

export async function findDuplicates(client, req, value, excludeId = null) {
  const churchId = value.churchId || req.assignment.church_id
  if (churchId) assertMembershipScope(req, churchId)
  const name = [value.surname, value.givenNames].filter(Boolean).join(' ') || value.name || ''
  const surname = String(value.surname || name.split(/\s+/).at(-1) || '').slice(0, 3)
  if (!name && !value.email && !value.phone && !value.membershipId) return []
  const result = await client.query(`SELECT m.id,m.membership_id,m.name,m.surname,m.given_names,m.maiden_name,m.date_of_birth,m.email,m.phone,m.date_of_baptism,m.church_id,m.status,c.name church_name
    FROM members m JOIN congregations c ON c.id=m.church_id
    WHERE ($1::text IS NULL OR m.church_id=$1) AND ($2::text IS NULL OR m.id<>$2)
      AND (m.name ILIKE $3 OR ($4::text IS NOT NULL AND lower(m.email)=lower($4)) OR ($5::text IS NOT NULL AND right(regexp_replace(coalesce(m.phone,''),'[^0-9]','','g'),9)=$5) OR ($6::text IS NOT NULL AND lower(m.membership_id)=lower($6)) OR ($7::date IS NOT NULL AND m.date_of_birth=$7))
    ORDER BY m.name LIMIT 300`, [req.assignment.role === 'local-church-clerk' ? req.assignment.church_id : churchId || null, excludeId, surname ? `%${surname}%` : '\u0001', value.email || null, phone(value.phone) || null, value.membershipId || null, value.dateOfBirth || null])
  return result.rows.flatMap(row => {
    const matched = []
    if (value.membershipId && value.membershipId.toLowerCase() === row.membership_id?.toLowerCase()) matched.push('Membership ID')
    if (value.email && value.email.toLowerCase() === row.email?.toLowerCase()) matched.push('Email')
    if (phone(value.phone) && phone(value.phone) === phone(row.phone)) matched.push('Phone')
    const similarity = nameSimilarity(name, row.name)
    if (similarity >= 0.72) matched.push(similarity === 1 ? 'Name' : 'Similar name')
    if (value.dateOfBirth && value.dateOfBirth === (row.date_of_birth instanceof Date ? row.date_of_birth.toISOString().slice(0, 10) : row.date_of_birth)) matched.push('Date of birth')
    if (!matched.length || (matched.length === 1 && matched[0] === 'Date of birth')) return []
    return [{ id: row.id, membershipId: row.membership_id, name: row.name, churchId: row.church_id, churchName: row.church_name, dateOfBirth: row.date_of_birth, email: row.email, phone: row.phone, status: row.status, matchingFields: matched, differences: { name: { existing: row.name, entered: name }, congregation: { existing: row.church_id, entered: churchId || null }, email: { existing: row.email, entered: value.email || null } } }]
  })
}
