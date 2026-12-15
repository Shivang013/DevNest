import { apiRequest } from './api'

export function getSkills() {
  return apiRequest('/api/skills')
}

export function createSkill(skill) {
  return apiRequest('/api/skills', {
    method: 'POST',
    body: JSON.stringify(skill),
  })
}

export function updateSkill(id, skill) {
  return apiRequest(`/api/skills/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(skill),
  })
}

export function deleteSkill(id) {
  return apiRequest(`/api/skills/${encodeURIComponent(id)}`, { method: 'DELETE' })
}
