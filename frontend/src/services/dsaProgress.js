import { ApiError, apiRequest } from './api'

const PROGRESS_KEY_PREFIX = 'DevNest:dsa-progress:v1:'

function getStorageKey(userId) {
  return `${PROGRESS_KEY_PREFIX}${encodeURIComponent(userId)}`
}

function readLocalProgress(userId) {
  const serialized = localStorage.getItem(getStorageKey(userId))
  if (!serialized) return {}

  const progress = JSON.parse(serialized)
  if (!progress || typeof progress !== 'object' || Array.isArray(progress)) {
    throw new Error('Saved DSA progress is not in the expected format.')
  }
  return progress
}

function writeLocalProgress(progress, userId) {
  localStorage.setItem(getStorageKey(userId), JSON.stringify(progress))
}

function isProgressRecord(progress) {
  return progress !== null
    && typeof progress === 'object'
    && !Array.isArray(progress)
}

function localFallback(progress, userId, error) {
  return {
    progress,
    storage: 'local',
    warning: `Backend unavailable; using this browser's saved progress. ${error.message}`,
    userId,
  }
}

export async function loadDsaProgress(userId) {
  const localProgress = readLocalProgress(userId)
  let result
  try {
    result = await apiRequest(
      '/api/dsa-progress',
      {},
      { preserveNetworkErrors: true },
    )
  } catch (error) {
    if (error instanceof TypeError) return localFallback(localProgress, userId, error)
    if (error instanceof ApiError && error.status >= 500) {
      return localFallback(
        localProgress,
        userId,
        new Error(`API returned ${error.status}.`),
      )
    }
    throw error
  }

  if (result.progress === null) {
    if (Object.keys(localProgress).length > 0) {
      return saveDsaProgress(localProgress, userId)
    }
    return { progress: {}, storage: 'backend', warning: '', userId }
  }
  if (!isProgressRecord(result.progress)) {
    throw new Error('The backend returned DSA progress in an unexpected format.')
  }

  writeLocalProgress(result.progress, userId)
  return { progress: result.progress, storage: 'backend', warning: '', userId }
}

export async function saveDsaProgress(progress, userId) {
  let result
  try {
    result = await apiRequest(
      '/api/dsa-progress',
      {
        method: 'PUT',
        body: JSON.stringify({ progress }),
      },
      { preserveNetworkErrors: true },
    )
  } catch (error) {
    if (error instanceof TypeError) {
      writeLocalProgress(progress, userId)
      return localFallback(progress, userId, error)
    }
    if (error instanceof ApiError && error.status >= 500) {
      writeLocalProgress(progress, userId)
      return localFallback(progress, userId, new Error(`API returned ${error.status}.`))
    }
    throw error
  }
  if (!isProgressRecord(result.progress)) {
    throw new Error('The backend returned DSA progress in an unexpected format.')
  }

  writeLocalProgress(result.progress, userId)
  return { progress: result.progress, storage: 'backend', warning: '', userId }
}
