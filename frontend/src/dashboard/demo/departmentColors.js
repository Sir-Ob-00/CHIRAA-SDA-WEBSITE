export const departmentColors = [
  { name: 'Blue', value: '#2563eb' },
  { name: 'Emerald', value: '#047857' },
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Rose', value: '#be185d' },
  { name: 'Amber', value: '#b45309' },
  { name: 'Teal', value: '#0f766e' },
  { name: 'Indigo', value: '#4338ca' },
  { name: 'Slate', value: '#475569' },
]

const defaultColors = { ay: '#2563eb', 'sabbath-school': '#047857', women: '#be185d', men: '#0f766e', children: '#b45309', music: '#7c3aed' }
export function departmentColor(department) {
  return departmentColors.some(color => color.value === department.color) ? department.color : defaultColors[department.id] || '#2563eb'
}
