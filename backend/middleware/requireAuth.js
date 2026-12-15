const AuthSession = require('../models/AuthSession')
const User = require('../models/User')
const { COOKIE_NAME, clearSessionCookie } = require('../services/sessions')
const { hashToken } = require('../utils/tokens')

async function requireAuth(request, response, next) {
  const token = request.cookies[COOKIE_NAME]
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
    return response.status(401).json({ error: 'Please log in to continue.' })
  }

  const session = await AuthSession.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  })
  if (!session) {
    clearSessionCookie(response)
    return response.status(401).json({ error: 'Your session has expired. Please log in again.' })
  }

  const user = await User.findById(session.userId)
  if (!user) {
    await AuthSession.deleteOne({ _id: session._id })
    clearSessionCookie(response)
    return response.status(401).json({ error: 'Please log in to continue.' })
  }

  request.user = user
  request.authSession = session
  return next()
}

module.exports = { requireAuth }
