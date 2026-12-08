export const treasuryReportStatuses = ['Draft', 'Submitted', 'Correction requested', 'Resubmitted', 'Received']
export const treasuryFigureLabels = {
  receipts: 'Receipts and giving',
  expenses: 'Expenses',
  balance: 'Net balance',
  receiptCount: 'Receipt entries',
  expenseCount: 'Expense entries',
  supportingDocuments: 'Supporting documents',
}

export function treasuryFigures(state, churchId, periodId) {
  const entries = state.treasuryEntries.filter(row => row.churchId === churchId && row.date.startsWith(periodId))
  const receipts = entries.filter(row => row.kind === 'Receipt')
  const expenses = entries.filter(row => row.kind === 'Expense')
  const documents = state.treasuryDocuments.filter(row => row.churchId === churchId && row.periodId === periodId)
  const receiptTotal = receipts.reduce((sum, row) => sum + Number(row.amount), 0)
  const expenseTotal = expenses.reduce((sum, row) => sum + Number(row.amount), 0)
  return {
    receipts: receiptTotal,
    expenses: expenseTotal,
    balance: receiptTotal - expenseTotal,
    receiptCount: receipts.length,
    expenseCount: expenses.length,
    supportingDocuments: documents.length,
  }
}

export function treasuryReportView(report) {
  if (!report) return report
  return { ...report, ...(report.submittedSnapshot || {}) }
}

export function consolidatedTreasuryReport(state, periodId) {
  const rows = state.congregations.map(church => ({
    church,
    report: treasuryReportView(state.treasuryReports.find(row => row.churchId === church.id && row.periodId === periodId)),
  }))
  const included = rows.filter(row => row.report && row.report.status !== 'Draft')
  const totals = Object.fromEntries(
    Object.keys(treasuryFigureLabels).map(key => [
      key,
      included.reduce((sum, row) => sum + row.report.figures[key], 0),
    ]),
  )
  return { rows, included, totals }
}

export function createTreasuryFixtures(congregations) {
  const treasuryEntries = [
    { id: 'te-cedar-1', churchId: 'cedar', kind: 'Receipt', category: 'Tithe', amount: 450, date: '2026-12-05', reference: 'RCPT-CED-1205-01', giver: 'Sample Member 001', note: 'Fictional giving entry.' },
    { id: 'te-cedar-2', churchId: 'cedar', kind: 'Receipt', category: 'Sabbath offering', amount: 320, date: '2026-12-05', reference: 'RCPT-CED-1205-02', giver: 'Sample Member 002', note: 'Fictional giving entry.' },
    { id: 'te-cedar-3', churchId: 'cedar', kind: 'Receipt', category: 'Special giving', amount: 325, date: '2026-12-12', reference: 'RCPT-CED-1212-01', giver: 'Sample Member 003', note: 'Fictional giving entry.' },
    { id: 'te-cedar-4', churchId: 'cedar', kind: 'Expense', category: 'Programme supplies', amount: 180, date: '2026-12-05', reference: 'PAY-CED-1205-01', giver: '', note: 'Fictional expense.' },
    { id: 'te-cedar-5', churchId: 'cedar', kind: 'Expense', category: 'Printing', amount: 95, date: '2026-12-12', reference: 'PAY-CED-1212-01', giver: '', note: 'Fictional expense.' },
    { id: 'te-cedar-6', churchId: 'cedar', kind: 'Receipt', category: 'Sample offering', amount: 500, date: '2026-11-14', reference: 'RCPT-CED-1114-01', giver: 'Sample Member 004', note: 'Fictional prior-period giving.' },
    { id: 'te-cedar-7', churchId: 'cedar', kind: 'Expense', category: 'Sample utilities', amount: 100, date: '2026-11-20', reference: 'PAY-CED-1120-01', giver: '', note: 'Fictional prior-period expense.' },
    { id: 'te-river-1', churchId: 'river', kind: 'Receipt', category: 'Tithe and offering', amount: 860, date: '2026-12-05', reference: 'RCPT-RIV-1205-01', giver: 'Sample Member 005', note: 'Fictional giving entry.' },
    { id: 'te-river-2', churchId: 'river', kind: 'Expense', category: 'Meeting materials', amount: 210, date: '2026-12-08', reference: 'PAY-RIV-1208-01', giver: '', note: 'Fictional expense.' },
    { id: 'te-river-3', churchId: 'river', kind: 'Receipt', category: 'Sample offering', amount: 380, date: '2026-11-07', reference: 'RCPT-RIV-1107-01', giver: 'Sample Member 006', note: 'Fictional prior-period giving.' },
    { id: 'te-hill-1', churchId: 'hill', kind: 'Receipt', category: 'Sabbath offering', amount: 640, date: '2026-12-06', reference: 'RCPT-HIL-1206-01', giver: 'Sample Member 009', note: 'Fictional giving entry.' },
    { id: 'te-hill-2', churchId: 'hill', kind: 'Expense', category: 'Children’s programme supplies', amount: 120, date: '2026-12-06', reference: 'PAY-HIL-1206-01', giver: '', note: 'Fictional expense.' },
  ].filter(row => congregations.some(church => church.id === row.churchId))
  const treasuryDocuments = [
    { id: 'doc-cedar-1', churchId: 'cedar', periodId: '2026-12', date: '2026-12-05', title: 'Offering count sheet', category: 'Receipt support', reference: 'DOC-CED-1205-01', status: 'Attached', amount: 770, note: 'Fictional sample document entry.' },
    { id: 'doc-cedar-2', churchId: 'cedar', periodId: '2026-12', date: '2026-12-12', title: 'Programme supplies receipt', category: 'Expense support', reference: 'DOC-CED-1212-01', status: 'Attached', amount: 180, note: 'Fictional sample document entry.' },
    { id: 'doc-cedar-3', churchId: 'cedar', periodId: '2026-11', date: '2026-11-20', title: 'Utilities payment note', category: 'Expense support', reference: 'DOC-CED-1120-01', status: 'Attached', amount: 100, note: 'Fictional prior-period document entry.' },
    { id: 'doc-river-1', churchId: 'river', periodId: '2026-12', date: '2026-12-08', title: 'Meeting materials receipt', category: 'Expense support', reference: 'DOC-RIV-1208-01', status: 'Attached', amount: 210, note: 'Fictional sample document entry.' },
    { id: 'doc-river-2', churchId: 'river', periodId: '2026-12', date: '2026-12-05', title: 'Offering summary sheet', category: 'Receipt support', reference: 'DOC-RIV-1205-01', status: 'Pending', amount: 860, note: 'Fictional document awaiting filing.' },
    { id: 'doc-hill-1', churchId: 'hill', periodId: '2026-12', date: '2026-12-06', title: 'Children’s supplies receipt', category: 'Expense support', reference: 'DOC-HIL-1206-01', status: 'Attached', amount: 120, note: 'Fictional sample document entry.' },
  ].filter(row => congregations.some(church => church.id === row.churchId))
  const fixtureState = { congregations, treasuryEntries, treasuryDocuments }
  const treasuryReports = congregations.flatMap(church => {
    const currentStatus = church.id === 'river' ? 'Submitted' : church.id === 'hill' ? 'Received' : 'Draft'
    return ['2026-11', '2026-12'].flatMap(periodId => {
      const hasEntries = treasuryEntries.some(row => row.churchId === church.id && row.date.startsWith(periodId))
      if (!hasEntries) return []
      const status = periodId === '2026-12' ? currentStatus : church.id === 'cedar' ? 'Received' : 'Submitted'
      const figures = treasuryFigures(fixtureState, church.id, periodId)
      const report = {
        id: `treasury-${church.id}-${periodId}`,
        churchId: church.id,
        periodId,
        status,
        figures,
        summary: `Fictional treasury summary for ${church.name} for ${periodId}.`,
        correctionNote: '',
        responseNote: '',
        submissionCount: status === 'Draft' ? 0 : 1,
        history: [{
          action: status === 'Draft' ? 'Draft prepared' : 'Treasury report submitted',
          actor: 'Sample Local Church Treasurer',
          at: periodId === '2026-11' ? '2026-11-30T10:00:00Z' : '2026-12-06T10:00:00Z',
          note: '',
        }],
      }
      if (status === 'Received') report.history.push({
        action: 'Report received',
        actor: 'Sample District Treasury Officer',
        at: periodId === '2026-11' ? '2026-12-01T09:00:00Z' : '2026-12-07T09:00:00Z',
        note: 'Sample report included in the consolidated preview.',
      })
      if (status !== 'Draft') report.submittedSnapshot = {
        figures: { ...figures },
        summary: report.summary,
        responseNote: report.responseNote,
      }
      return [report]
    })
  })
  return { treasuryEntries, treasuryDocuments, treasuryReports }
}

export const treasuryActions = ['treasury.report.save', 'treasury.report.review', 'treasury.entry.save']

export function reduceTreasury(state, action) {
  const next = structuredClone(state)
  const requireValue = (condition, message) => { if (!condition) throw new Error(message) }
  const local = state.session.role === 'local-treasurer'
  const district = state.session.role === 'district-treasury'
  const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date
  const id = () => action.id || crypto.randomUUID()
  const stamp = action.at || new Date().toISOString()
  const localChurch = churchId => requireValue(local && churchId === state.session.churchId, 'This record is outside the selected local congregation.')

  if (action.type === 'treasury.entry.save') {
    requireValue(local, 'Only the Local Church Treasurer can add sample treasury entries.')
    const value = action.value
    localChurch(value.churchId)
    requireValue(['Receipt', 'Expense'].includes(value.kind) && value.category?.trim(), 'Choose an entry type and category.')
    requireValue(Number.isFinite(Number(value.amount)) && Number(value.amount) > 0, 'Enter a positive fictional amount in Ghana cedis.')
    requireValue(validDate(value.date) && value.date.startsWith(state.session.periodId), 'Choose a valid date within the selected reporting period.')
    requireValue(value.kind !== 'Receipt' || value.giver?.trim(), 'Enter a fictional giver or an anonymous sample label.')
    const row = {
      ...value,
      id: id(),
      amount: Math.round(Number(value.amount) * 100) / 100,
      reference: value.reference?.trim() || `SAMPLE-${id().slice(0, 8).toUpperCase()}`,
      giver: value.kind === 'Receipt' ? value.giver.trim() : '',
      note: value.note?.trim() || 'Fictional treasury entry.',
    }
    next.treasuryEntries.push(row)
  } else if (action.type === 'treasury.report.save') {
    requireValue(local, 'Switch to Local Church Treasurer to prepare a treasury report.')
    const value = action.value
    localChurch(value.churchId)
    requireValue(/^\d{4}-\d{2}$/.test(value.periodId), 'Choose a valid reporting period.')
    const existing = state.treasuryReports.find(row => row.id === value.id)
    if (value.id) {
      requireValue(existing, 'This treasury report no longer exists.')
      localChurch(existing.churchId)
      requireValue(existing.periodId === value.periodId, 'Keep the original reporting period.')
      requireValue(['Draft', 'Correction requested'].includes(existing.status), 'Only drafts and reports needing corrections can be edited.')
    }
    requireValue(!state.treasuryReports.some(row => row.id !== value.id && row.churchId === value.churchId && row.periodId === value.periodId), 'This congregation already has a report for that period.')
    requireValue(value.summary?.trim(), 'Add a treasury summary before saving.')
    if (action.submit) {
      requireValue(existing?.status !== 'Correction requested' || value.responseNote?.trim(), 'Explain the correction before resubmitting.')
    }
    const figures = treasuryFigures(state, value.churchId, value.periodId)
    const status = action.submit ? (existing?.submissionCount ? 'Resubmitted' : 'Submitted') : existing?.status || 'Draft'
    const row = {
      id: existing?.id || id(),
      churchId: value.churchId,
      periodId: value.periodId,
      status,
      figures,
      summary: value.summary.trim(),
      correctionNote: existing?.correctionNote || '',
      responseNote: value.responseNote?.trim() || '',
      submissionCount: (existing?.submissionCount || 0) + (action.submit ? 1 : 0),
      history: [
        ...(existing?.history || []),
        {
          action: action.submit ? status === 'Resubmitted' ? 'Treasury report resubmitted' : 'Treasury report submitted' : 'Draft saved',
          actor: 'Sample Local Church Treasurer',
          at: stamp,
          note: value.responseNote?.trim() || '',
        },
      ],
      submittedSnapshot: action.submit
        ? { figures: { ...figures }, summary: value.summary.trim(), responseNote: value.responseNote?.trim() || '' }
        : existing?.submittedSnapshot || null,
    }
    if (existing) next.treasuryReports = next.treasuryReports.map(report => report.id === row.id ? row : report)
    else next.treasuryReports.push(row)
  } else if (action.type === 'treasury.report.review') {
    requireValue(district, 'Switch Demo role to District Treasury Officer to review treasury reports.')
    const row = next.treasuryReports.find(report => report.id === action.reportId)
    requireValue(row && ['Submitted', 'Resubmitted'].includes(row.status), 'Only submitted or resubmitted treasury reports can be reviewed.')
    requireValue(['correction', 'received'].includes(action.outcome), 'Choose a valid treasury report action.')
    if (action.outcome === 'correction') requireValue(action.note?.trim(), 'Write the correction needed by the local treasurer.')
    row.status = action.outcome === 'correction' ? 'Correction requested' : 'Received'
    if (action.outcome === 'correction') {
      row.correctionNote = action.note.trim()
      row.responseNote = ''
    }
    row.history.push({
      action: row.status === 'Received' ? 'Report received' : 'Correction requested',
      actor: 'Sample District Treasury Officer',
      at: stamp,
      note: action.note?.trim() || '',
    })
  } else throw new Error('Unknown treasury demo action.')
  return next
}
