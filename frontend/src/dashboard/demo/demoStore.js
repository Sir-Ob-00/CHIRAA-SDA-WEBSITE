import { useWorkspace, dispatchWorkspaceAction } from '../workspace/WorkspaceContext'

export function useDemo() {
  return useWorkspace().state
}

export function dispatchDemo(action) {
  return dispatchWorkspaceAction(action)
}
