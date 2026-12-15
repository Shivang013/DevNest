import { apiRequest } from './api'

export function getHabits() {
  return apiRequest('/api/habits')
}

export function createHabit(habit) {
  return apiRequest('/api/habits', {
    method: 'POST',
    body: JSON.stringify(habit),
  })
}

export function addHabitCompletion(id, date) {
  return apiRequest(`/api/habits/${encodeURIComponent(id)}/completions`, {
    method: 'POST',
    body: JSON.stringify({ date }),
  })
}

export function removeHabitCompletion(id, date) {
  return apiRequest(`/api/habits/${encodeURIComponent(id)}/completions/${encodeURIComponent(date)}`, {
    method: 'DELETE',
  })
}

export function deleteHabit(id) {
  return apiRequest(`/api/habits/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}
