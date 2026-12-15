const nodemailer = require('nodemailer')
const { config } = require('../config/env')
const { AppError } = require('../utils/errors')

let transporter

function getTransporter() {
  const { host, port, secure, user, password, from } = config.smtp
  if (!host || !user || !password || !from) {
    throw new AppError(503, 'Email delivery is not configured. Set SMTP_* values in backend/.env.')
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass: password },
    })
  }
  return transporter
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character])
}

async function sendEmail(options) {
  try {
    await getTransporter().sendMail({ from: config.smtp.from, ...options })
  } catch (error) {
    if (error instanceof AppError) throw error
    console.error('Email delivery failed:', error.message)
    throw new AppError(503, 'Email could not be sent. Check the SMTP configuration and try again.')
  }
}

function sendSignupOtp(email, name, code) {
  const safeName = escapeHtml(name)
  return sendEmail({
    to: email,
    subject: 'Your DevNest verification code',
    text: `Hi ${name}, your DevNest verification code is ${code}. It expires in 10 minutes.`,
    html: `<p>Hi ${safeName},</p><p>Your DevNest verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:8px">${code}</p><p>This code expires in 10 minutes. If you did not request it, you can ignore this email.</p>`,
  })
}

function sendPasswordReset(email, url) {
  return sendEmail({
    to: email,
    subject: 'Reset your DevNest password',
    text: `Use this link to reset your DevNest password. It expires in one hour: ${url}`,
    html: `<p>Use the link below to reset your DevNest password. It expires in one hour.</p><p><a href="${url}">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  })
}

module.exports = { getTransporter, sendPasswordReset, sendSignupOtp }
