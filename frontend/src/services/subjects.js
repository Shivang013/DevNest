import { apiRequest } from './api'

export function getSubjects() {
  return apiRequest('/api/subjects')
}

export function createSubject(subject) {
  return apiRequest('/api/subjects', {
    method: 'POST',
    body: JSON.stringify(subject),
  })
}

export function updateSubject(id, subject) {
  return apiRequest(`/api/subjects/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(subject),
  })
}

export function deleteSubject(id) {
  return apiRequest(`/api/subjects/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function createSubjectResource(subjectId, resource) {
  return apiRequest(`/api/subjects/${encodeURIComponent(subjectId)}/resources`, {
    method: 'POST',
    body: JSON.stringify(resource),
  })
}

export function updateSubjectResource(subjectId, resourceId, resource) {
  return apiRequest(`/api/subjects/${encodeURIComponent(subjectId)}/resources/${encodeURIComponent(resourceId)}`, {
    method: 'PUT',
    body: JSON.stringify(resource),
  })
}

export function deleteSubjectResource(subjectId, resourceId) {
  return apiRequest(`/api/subjects/${encodeURIComponent(subjectId)}/resources/${encodeURIComponent(resourceId)}`, {
    method: 'DELETE',
  })
}
