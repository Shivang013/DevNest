const bcrypt = require('bcryptjs')
const express = require('express')
const rateLimit = require('express-rate-limit')
const { OAuth2Client } = require('google-auth-library')
const AuthSession = require('../models/AuthSession')
const User = require('../models/User')
const { config } = require('../config/env')
const { requireAuth } = require('../middleware/requireAuth')
const { clearSessionCookie, createSession, COOKIE_NAME } = require('../services/sessions')
const { hashToken } = require('../utils/tokens')
const { AppError } = require('../utils/errors')
const { publicUser } = require('../utils/users')
const { validateEmail, validateName, validatePassword } = require('../utils/validation')

const router = express.Router()
const googleClient = new OAuth2Client(config.googleClientId)
const signupLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, message: { error: 'Too many signup attempts. Try again later.' } })
const googleLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { error: 'Too many Google sign-in attempts. Try again later.' } })
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { error: 'Too many login attempts. Try again later.' } })

function requestBody(request) {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object.')
  }
  return body
}

router.post('/signup', signupLimit, async (request, response) => {
  const body = requestBody(request)
  const name = validateName(body.name)
  const email = validateEmail(body.email)
  const password = validatePassword(body.password)

  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists. Please log in instead.')
  }

  const passwordHash = await bcrypt.hash(password, 12)
  let user
  try {
    user = await User.create({ name, email, passwordHash, authProvider: 'local' })
  } catch (error) {
    if (error.code === 11000) throw new AppError(409, 'An account with this email already exists. Please log in instead.')
    throw error
  }

  await createSession(response, user, true)
  response.status(201).json({ user: publicUser(user) })
})

router.post('/login', loginLimit, async (request, response) => {
  const body = requestBody(request)
  const email = validateEmail(body.email)
  if (typeof body.password !== 'string' || !body.password || body.password.length > 128) {
    throw new AppError(400, 'Enter your email and password.')
  }

  const user = await User.findOne({ email }).select('+passwordHash')
  if (!user || !user.passwordHash || !(await bcrypt.compare(body.password, user.passwordHash))) {
    throw new AppError(401, 'Email or password is incorrect. If you registered with Google, use Google sign-in.')
  }

  await createSession(response, user, body.rememberMe === true)
  response.json({ user: publicUser(user) })
})

router.post('/google', googleLimit, async (request, response) => {
  const body = requestBody(request)
  const credential = typeof body.credential === 'string' ? body.credential : ''
  if (!credential) throw new AppError(400, 'Google credential is missing.')
  if (!config.googleClientId) throw new AppError(503, 'Google sign-in is not configured yet.')

  let payload
  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: config.googleClientId })
    payload = ticket.getPayload()
  } catch {
    throw new AppError(401, 'Google sign-in could not be verified. Please try again.')
  }

  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new AppError(401, 'Google must provide a verified email address.')
  }

  const email = validateEmail(payload.email)
  const name = validateName(payload.name || email.split('@')[0])
  let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email }] }).select('+passwordHash')

  if (user) {
    // A verified Google email can be linked to an existing local account.
    if (user.googleId && user.googleId !== payload.sub) {
      throw new AppError(409, 'This email is already linked to a different Google account.')
    }
    user.googleId = payload.sub
    user.emailVerifiedAt = user.emailVerifiedAt || new Date()
    user.authProvider = user.passwordHash ? 'both' : 'google'
    if (!user.name) user.name = name
    await user.save()
  } else {
    try {
      user = await User.create({
        name,
        email,
        googleId: payload.sub,
        authProvider: 'google',
        emailVerifiedAt: new Date(),
      })
    } catch (error) {
      if (error.code === 11000) throw new AppError(409, 'An account with this email already exists. Please try signing in again.')
      throw error
    }
  }

  await createSession(response, user, true)
  response.json({ user: publicUser(user) })
})

router.get('/me', requireAuth, (request, response) => {
  response.json({ user: publicUser(request.user) })
})

router.post('/logout', async (request, response) => {
  const token = request.cookies[COOKIE_NAME]
  if (typeof token === 'string' && /^[a-f0-9]{64}$/.test(token)) {
    await AuthSession.deleteOne({ tokenHash: hashToken(token) })
  }
  clearSessionCookie(response)
  response.status(204).end()
})

module.exports = router
