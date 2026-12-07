import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { churchName, scopedDemo } from '../demo/demoData'
import { isDistrictScope, roleFor } from '../demo/roleConfig'
import { dispatchDemo, useDemo } from '../demo/demoStore'
import { DemoDialog, DemoEmpty, DemoField, DemoFilters, DemoNotice, DemoPage, DemoScopeFields, DemoStats, DemoTable } from '../components/DemoUi'
import { demoButton, demoControl, demoSecondary, filterDemo, initialFilters, money } from '../demo/demoUiUtils'

function FinanceForm({ onClose }) {
  const { session } = useDemo()
  const [value, setValue] = useState({ churchId: session.churchId, kind: 'Income', category: '', amount: '', date: `${session.periodId}-07`, note: '' })
  const [error, setError] = useState('')
  return <DemoDialog title="Record fictional entry" onClose={onClose}><form className="space-y-5" onSubmit={event => { event.preventDefault(); try { dispatchDemo({ type: 'finance', value }); onClose(true) } catch (cause) { setError(cause.message) } }}><DemoNotice message={error} error /><p className="text-sm text-slate-500">This is a sample ledger entry. No money is collected or transferred.</p><DemoScopeFields value={value} onChange={setValue} department={false} /><div className="grid gap-4 sm:grid-cols-2"><DemoField label="Entry type"><select className={demoControl} value={value.kind} onChange={event => setValue({ ...value, kind: event.target.value })}><option>Income</option><option>Expense</option></select></DemoField><DemoField label="Fictional amount (GHS)"><input required type="number" min="0.01" step="0.01" className={demoControl} value={value.amount} onChange={event => setValue({ ...value, amount: event.target.value })} /></DemoField></div><DemoField label="Category"><input required className={demoControl} value={value.category} onChange={event => setValue({ ...value, category: event.target.value })} placeholder="Sample programme supplies" /></DemoField><DemoField label="Date"><input required type="date" className={demoControl} value={value.date} onChange={event => setValue({ ...value, date: event.target.value })} /></DemoField><DemoField label="Demo note"><textarea className={demoControl} value={value.note} onChange={event => setValue({ ...value, note: event.target.value })} /></DemoField><div className="flex justify-end gap-3"><button type="button" className={demoSecondary} onClick={() => onClose()}>Cancel</button><button className={demoButton}>Save fictional entry</button></div></form></DemoDialog>
}
export default function Finance() {
  const state = useDemo()
  const finance = scopedDemo(state).finance
  const [params] = useSearchParams()
  const [filters, setFilters] = useState({ ...initialFilters, church: isDistrictScope(state.session.role) ? params.get('church') || '' : '' })
  const [adding, setAdding] = useState(false)
  const [status, setStatus] = useState('')
  const rows = filterDemo(finance, filters, row => row.kind + ' ' + row.category + ' ' + row.note)
  const income = finance.filter(row => row.kind === 'Income').reduce((sum, row) => sum + row.amount, 0)
  const expense = finance.filter(row => row.kind === 'Expense').reduce((sum, row) => sum + row.amount, 0)
  return <DemoPage title="Fictional finance" description="A sample church ledger for role previews. All amounts are fictional." actions={roleFor(state.session.role).financeWrite && <button className={demoButton} onClick={() => setAdding(true)}><Plus size={16} /> Record demo entry</button>}><DemoNotice message={status} /><DemoStats items={[["Sample income", money(income)], ['Sample expenses', money(expense)], ['Sample balance', money(income - expense)]]} /><DemoFilters filters={filters} setFilters={setFilters} department={false} />{rows.length ? <DemoTable headings={['Date', 'Church', 'Category', 'Type', 'Fictional amount']}>{rows.map(row => <tr key={row.id}><td className="px-5 py-4">{row.date}</td><td className="px-5 py-4">{churchName(row.churchId, state)}</td><td className="max-w-xs whitespace-normal px-5 py-4"><p className="font-medium">{row.category}</p><p className="mt-1 text-xs text-slate-500">{row.note}</p></td><td className="px-5 py-4">{row.kind}</td><td className="px-5 py-4 font-semibold">{money(row.amount)}</td></tr>)}</DemoTable> : <DemoEmpty text="No fictional ledger entries match these filters." />}{adding && <FinanceForm onClose={saved => { setAdding(false); if (saved) setStatus('Fictional ledger entry saved. No payment was made.') }} />}</DemoPage>
}
