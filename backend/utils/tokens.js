const crypto = require('node:crypto')
const { config } = require('../config/env')

function createOpaqueToken() {
  return crypto.randomBytes(32).toString('hex')
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

function createOtp(email) {
  const value = crypto.randomInt(0, 1_000_000).toString().padStart(6, '0')
  const hash = crypto.createHmac('sha256', config.otpSecret)
    .update(`${email}:${value}`)
    .digest('hex')
  return { value, hash }
}

function verifyOtp(email, value, storedHash) {
  const candidate = crypto.createHmac('sha256', config.otpSecret)
    .update(`${email}:${value}`)
    .digest()
  const expected = Buffer.from(storedHash, 'hex')
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected)
}

module.exports = { createOpaqueToken, createOtp, hashToken, verifyOtp }
