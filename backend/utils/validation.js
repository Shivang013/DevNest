const { AppError } = require('./errors')

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const datePattern = /^\d{4}-\d{2}-\d{2}$/
const progressStatuses = new Set(['not-started', 'attempted', 'solved'])

function validateEmail(value) {
  if (typeof value !== 'string') throw new AppError(400, 'Enter a valid email address.')
  const email = value.trim().toLowerCase()
  if (email.length > 254 || !emailPattern.test(email)) {
    throw new AppError(400, 'Enter a valid email address.')
  }
  return email
}

function validateName(value) {
  if (typeof value !== 'string') throw new AppError(400, 'Enter your full name.')
  const name = value.trim().replace(/\s+/g, ' ')
  if (name.length < 2 || name.length > 80) {
    throw new AppError(400, 'Name must be between 2 and 80 characters.')
  }
  return name
}

function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) {
    throw new AppError(400, 'Password must be 8 to 128 characters.')
  }
  if (!/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/\d/.test(value)) {
    throw new AppError(400, 'Password must include an uppercase letter, a lowercase letter, and a number.')
  }
  return value
}

function validateDateKey(value) {
  if (typeof value !== 'string' || !datePattern.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function getCompletionPeriod(date, frequency) {
  if (frequency === 'weekly') {
    const value = new Date(`${date}T00:00:00.000Z`)
    value.setUTCDate(value.getUTCDate() - ((value.getUTCDay() + 6) % 7))
    return value.toISOString().slice(0, 10)
  }
  if (frequency === 'monthly') return date.slice(0, 7)
  return date
}

function getCompletionPeriodRange(date, frequency) {
  const period = getCompletionPeriod(date, frequency)
  const start = frequency === 'monthly' ? `${period}-01` : period
  const end = new Date(`${start}T00:00:00.000Z`)
  if (frequency === 'monthly') {
    end.setUTCMonth(end.getUTCMonth() + 1)
  } else {
    end.setUTCDate(end.getUTCDate() + (frequency === 'weekly' ? 7 : 1))
  }

  return {
    start,
    end: end.toISOString().slice(0, 10),
  }
}

function validateDsaProgress(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new AppError(400, 'Progress must be a JSON object.')
  }
  const entries = Object.entries(value)
  if (entries.length > 500) throw new AppError(400, 'Progress contains too many problems.')

  const sanitized = {}
  for (const [problemId, item] of entries) {
    if (!/^a2z-\d+$/.test(problemId) || !item || typeof item !== 'object' || Array.isArray(item)) {
      throw new AppError(400, 'Progress contains an invalid problem record.')
    }
    if (!progressStatuses.has(item.status)) {
      throw new AppError(400, 'Progress contains an invalid problem status.')
    }
    if (typeof item.bookmarked !== 'boolean') {
      throw new AppError(400, 'Progress contains an invalid bookmark value.')
    }
    if (typeof item.notes !== 'string' || item.notes.length > 2000) {
      throw new AppError(400, 'Problem notes must be 2,000 characters or fewer.')
    }
    sanitized[problemId] = {
      status: item.status,
      bookmarked: item.bookmarked,
      notes: item.notes,
    }
  }
  return sanitized
}

module.exports = {
  getCompletionPeriod,
  getCompletionPeriodRange,
  validateDateKey,
  validateDsaProgress,
  validateEmail,
  validateName,
  validatePassword,
}
