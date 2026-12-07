export const demoControl = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100'
export const demoButton = 'inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40'
export const demoSecondary = 'inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50'
export const money = amount => new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS' }).format(amount)

export const initialFilters = { search: '', church: '', department: '', status: '' }
export function filterDemo(rows, filters, label) { return rows.filter(row => (!filters.church || row.churchId === filters.church) && (!filters.department || row.departmentId === filters.department) && (!filters.status || row.status === filters.status) && label(row).toLowerCase().includes(filters.search.toLowerCase())) }
