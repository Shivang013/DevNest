import { apiRequest } from './api'

function create(path, value) {
  return apiRequest(path, { method: 'POST', body: JSON.stringify(value) })
}

function update(path, id, value) {
  return apiRequest(`${path}/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(value),
  })
}

function remove(path, id) {
  return apiRequest(`${path}/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function getHackathons() {
  return apiRequest('/api/hackathons')
}

export function createHackathon(hackathon) {
  return create('/api/hackathons', hackathon)
}

export function updateHackathon(id, hackathon) {
  return update('/api/hackathons', id, hackathon)
}

export function deleteHackathon(id) {
  return remove('/api/hackathons', id)
}

export function getApplications() {
  return apiRequest('/api/applications')
}

export function createApplication(application) {
  return create('/api/applications', application)
}

export function updateApplication(id, application) {
  return update('/api/applications', id, application)
}

export function deleteApplication(id) {
  return remove('/api/applications', id)
}
