import { apiRequest } from './api'

export function exportWorkspaceData() {
  return apiRequest('/api/workspace/export')
}
