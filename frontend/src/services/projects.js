import { apiRequest } from './api'

export function getProjects() {
  return apiRequest('/api/projects')
}

export function createProject(project) {
  return apiRequest('/api/projects', {
    method: 'POST',
    body: JSON.stringify(project),
  })
}

export function updateProject(id, project) {
  return apiRequest(`/api/projects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(project),
  })
}

export function deleteProject(id) {
  return apiRequest(`/api/projects/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
