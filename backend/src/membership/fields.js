export const textFields = ['membershipId','surname','givenNames','maidenName','placeOfBirth','occupation','education','priorChurchAffiliation','baptizedBy','phone','alternativePhone','residentialAddress','postalAddress','gpsAddress','nationality','hometown','membershipCategory','household']
export const dateFields = ['dateOfBirth','dateOfBaptism','dateOfAcceptance','dateAcceptedInLocalChurch','dateLeftLocalChurch','joinedOn']
export const selections = { gender: ['Male','Female'], maritalStatus: ['Single','Married','Widowed','Divorced'], reasonForLeaving: ['Transfer','Disfellowship','Resignation','Death'] }
export const ff03Fields = ['surname','givenNames','maidenName','placeOfBirth','dateOfBirth','gender','maritalStatus','occupation','education','priorChurchAffiliation','dateOfBaptism','baptizedBy','dateOfAcceptance','dateAcceptedInLocalChurch','dateLeftLocalChurch','reasonForLeaving','commentsObservations']
export const snake = value => value.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)
export const camel = value => value.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
export function toCamel(row) {
  if (!row) return row
  if (Array.isArray(row)) return row.map(toCamel)
  if (row instanceof Date) return row.toISOString()
  if (typeof row !== 'object') return row
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [camel(key), toCamel(value)]))
}
export function emptyExtraction() {
  return { ...Object.fromEntries(ff03Fields.map(key => [key, null])), churchOfficesHeld: [] }
}
