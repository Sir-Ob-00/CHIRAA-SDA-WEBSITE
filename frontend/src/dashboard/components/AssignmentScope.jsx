import { assignmentScope, assignmentScopeDetails } from '../demo/adminModel'

export default function AssignmentScope({ assignment, state }) {
  const details = assignmentScopeDetails(assignment, state)
  return <span className="block"><span>{assignmentScope(assignment, state)}</span>{details && <span className="mt-1 block text-xs font-normal text-slate-500">{details}</span>}</span>
}
