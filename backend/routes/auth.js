const bcrypt = require('bcryptjs')
const express = require('express')
const rateLimit = require('express-rate-limit')
const AuthSession = require('../models/AuthSession')
const PasswordResetToken = require('../models/PasswordResetToken')
const PendingSignup = require('../models/PendingSignup')
const User = require('../models/User')
const { config } = require('../config/env')
const { requireAuth } = require('../middleware/requireAuth')
const { clearSessionCookie, createSession, COOKIE_NAME } = require('../services/sessions')
const { getTransporter, sendPasswordReset, sendSignupOtp } = require('../services/mailer')
const { createOpaqueToken, createOtp, hashToken, verifyOtp } = require('../utils/tokens')
const { AppError } = require('../utils/errors')
const { publicUser } = require('../utils/users')
const { validateEmail, validateName, validatePassword } = require('../utils/validation')

const router = express.Router()
const signupStartLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, message: { error: 'Too many signup attempts. Try again later.' } })
const otpLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { error: 'Too many verification attempts. Try again later.' } })
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: { error: 'Too many login attempts. Try again later.' } })
const forgotLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, message: { error: 'Too many reset requests. Try again later.' } })

function requestBody(request) {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object.')
  }
  return body
}

router.post('/signup/start', signupStartLimit, async (request, response) => {
  const body = requestBody(request)
  const name = validateName(body.name)
  const email = validateEmail(body.email)
  const password = validatePassword(body.password)
  getTransporter()

  if (await User.exists({ email })) {
    throw new AppError(409, 'An account with this email already exists. Please log in instead.')
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const code = createOtp(email)
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000)
  await PendingSignup.findOneAndUpdate(
    { email },
    { name, email, passwordHash, otpHash: code.hash, attempts: 0, expiresAt },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
  )

  try {
    await sendSignupOtp(email, name, code.value)
  } catch (error) {
    await PendingSignup.deleteOne({ email })
    throw error
  }

  response.status(202).json({ message: 'We sent a six-digit verification code to your email.' })
})

router.post('/signup/resend', otpLimit, async (request, response) => {
  const body = requestBody(request)
  const email = validateEmail(body.email)
  getTransporter()
  const pending = await PendingSignup.findOne({ email })
  if (!pending || pending.expiresAt <= new Date()) {
    if (pending) await PendingSignup.deleteOne({ _id: pending._id })
    throw new AppError(404, 'Signup request expired. Please start again.')
  }

  const code = createOtp(email)
  pending.otpHash = code.hash
  pending.attempts = 0
  pending.expiresAt = new Date(Date.now() + 10 * 60 * 1000)
  await pending.save()
  await sendSignupOtp(email, pending.name, code.value)
  response.status(202).json({ message: 'A new verification code was sent.' })
})

router.post('/signup/verify', otpLimit, async (request, response) => {
  const body = requestBody(request)
  const email = validateEmail(body.email)
  const code = typeof body.code === 'string' ? body.code.trim() : ''
  if (!/^\d{6}$/.test(code)) throw new AppError(400, 'Enter the six-digit verification code.')

  const pending = await PendingSignup.findOne({ email })
  if (!pending || pending.expiresAt <= new Date()) {
    if (pending) await PendingSignup.deleteOne({ _id: pending._id })
    throw new AppError(400, 'Verification code expired. Start signup again.')
  }
  if (pending.attempts >= 5) {
    await PendingSignup.deleteOne({ _id: pending._id })
    throw new AppError(429, 'Too many incorrect codes. Start signup again.')
  }
  if (!verifyOtp(email, code, pending.otpHash)) {
    pending.attempts += 1
    if (pending.attempts >= 5) {
      await PendingSignup.deleteOne({ _id: pending._id })
      throw new AppError(429, 'Too many incorrect codes. Start signup again.')
    }
    await pending.save()
    throw new AppError(400, 'That verification code is incorrect.')
  }

  const user = await User.create({
    name: pending.name,
    email: pending.email,
    passwordHash: pending.passwordHash,
    emailVerifiedAt: new Date(),
  })
  await PendingSignup.deleteOne({ _id: pending._id })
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
  if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
    throw new AppError(401, 'Email or password is incorrect.')
  }
  if (!user.emailVerifiedAt) throw new AppError(403, 'Verify your email before logging in.')

  await createSession(response, user, body.rememberMe === true)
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

router.post('/password/forgot', forgotLimit, async (request, response) => {
  const body = requestBody(request)
  const email = validateEmail(body.email)
  getTransporter()
  const user = await User.findOne({ email })

  if (user) {
    const token = createOpaqueToken()
    await PasswordResetToken.deleteMany({ userId: user._id })
    await PasswordResetToken.create({
      userId: user._id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
    })
    const resetUrl = new URL('/', config.frontendUrl)
    resetUrl.searchParams.set('resetToken', token)
    try {
      await sendPasswordReset(email, resetUrl.toString())
    } catch (error) {
      await PasswordResetToken.deleteMany({ userId: user._id })
      throw error
    }
  }

  response.json({ message: 'If an account exists for that email, reset instructions have been sent.' })
})

router.post('/password/reset', forgotLimit, async (request, response) => {
  const body = requestBody(request)
  const token = typeof body.token === 'string' ? body.token.trim() : ''
  if (!/^[a-f0-9]{64}$/.test(token)) throw new AppError(400, 'This password reset link is invalid or expired.')
  const password = validatePassword(body.password)
  const tokenHashValue = hashToken(token)
  const reset = await PasswordResetToken.findOne({
    tokenHash: tokenHashValue,
    expiresAt: { $gt: new Date() },
  })
  if (!reset) throw new AppError(400, 'This password reset link is invalid or expired.')

  const user = await User.findById(reset.userId).select('+passwordHash')
  if (!user) {
    await PasswordResetToken.deleteOne({ _id: reset._id })
    throw new AppError(400, 'This password reset link is invalid or expired.')
  }
  user.passwordHash = await bcrypt.hash(password, 12)
  await user.save()
  await Promise.all([
    PasswordResetToken.deleteMany({ userId: user._id }),
    AuthSession.deleteMany({ userId: user._id }),
  ])
  clearSessionCookie(response)
  response.json({ message: 'Your password has been reset. Log in with your new password.' })
})

module.exports = router
