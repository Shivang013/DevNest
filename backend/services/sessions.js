
const AuthSession = require('../models/AuthSession')
const { createOpaqueToken, hashToken } = require('../utils/tokens')

const COOKIE_NAME = 'DevNest_session'
const SESSION_COOKIE_DAYS = 30

const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/',
}

async function createSession(response, user, rememberMe) {
  const token = createOpaqueToken()
  const durationMs = (rememberMe ? SESSION_COOKIE_DAYS : 1) * 24 * 60 * 60 * 1000
  const expiresAt = new Date(Date.now() + durationMs)

  await AuthSession.create({
    userId: user._id,
    tokenHash: hashToken(token),
    expiresAt,
  })

  const options = { ...SESSION_COOKIE_OPTIONS }
  if (rememberMe) options.maxAge = durationMs

  response.cookie(COOKIE_NAME, token, options)
}

function clearSessionCookie(response) {
  response.clearCookie(COOKIE_NAME, SESSION_COOKIE_OPTIONS)
}

module.exports = {
  COOKIE_NAME,
  SESSION_COOKIE_OPTIONS,
  clearSessionCookie,
  createSession,
}
