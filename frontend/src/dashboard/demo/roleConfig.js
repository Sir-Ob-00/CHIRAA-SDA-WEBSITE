const common = ['dashboard', 'profile', 'notifications']
export const demoRoles = [
  { id: 'system-admin', name: 'System Administrator', scope: 'system', sections: [...common, 'officers', 'users', 'assignments', 'audit', 'settings', 'periods', 'churches', 'members', 'programmes', 'ministries', 'reports', 'finance'], programmeWrite: true, memberWrite: true, financeWrite: true, review: true, wcm: true },
  { id: 'district-pastor', name: 'District Pastor', scope: 'district', sections: [...common, 'churches', 'programmes', 'reports'], review: true },
  { id: 'district-clerk', name: 'District Clerk', scope: 'district', sections: [...common, 'membership-statistics', 'clerk-inbox', 'district-reports', 'transfer-tracker', 'churches', 'programmes', 'ministries', 'reports'], programmeWrite: true, review: true },
  { id: 'local-church-clerk', name: 'Local Church Clerk', scope: 'church', sections: [...common, 'members', 'baptisms', 'transfers', 'attendance', 'clerk-reports', 'programmes', 'ministries', 'reports'], programmeWrite: true, memberWrite: true, submit: true },
  { id: 'district-treasury', name: 'District Treasury Officer', scope: 'district', sections: [...common, 'treasury-summaries', 'treasury-inbox', 'consolidated-reports'] },
  { id: 'local-treasurer', name: 'Local Church Treasurer', scope: 'church', sections: [...common, 'treasury-receipts', 'treasury-expenses', 'treasury-documents', 'treasury-reports'] },
  { id: 'district-department-leader', name: 'District Department Leader', scope: 'district-department', sections: [...common, 'programmes', 'ministries', 'reports', 'department-attendance', 'department-district-reports'], programmeWrite: true, review: true },
  { id: 'local-department-leader', name: 'Local Department Leader', scope: 'local-department', sections: [...common, 'programmes', 'ministries', 'reports', 'department-attendance'], programmeWrite: true, submit: true },
]
export const roleFor = role => demoRoles.find(item => item.id === role) || demoRoles[0]
export const isLocalRole = role => ['church', 'local-department'].includes(roleFor(role).scope)
export const roleScopeLabel = role => roleFor(role).scope === 'system' ? 'System Wide' : isLocalRole(role) ? 'Local Church' : 'District'
export const isDepartmentRole = role => ['district-department', 'local-department'].includes(roleFor(role).scope)
export const isDistrictScope = role => ['system', 'district', 'district-department'].includes(roleFor(role).scope)
export const legacyRoles = { district: 'system-admin', church: 'local-church-clerk', department: 'local-department-leader' }
