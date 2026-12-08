export function decimalToMinor(value) {
  const decimal = String(value).trim()
  if (!/^\d+(?:\.\d{1,2})?$/.test(decimal)) throw new Error('Invalid GHS amount.')
  const [whole, fraction = ''] = decimal.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
}

export function minorToDecimal(value) {
  const minor = Number(value || 0)
  return `${Math.trunc(minor / 100)}.${String(minor % 100).padStart(2, '0')}`
}
