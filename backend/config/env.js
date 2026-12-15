const path = require('node:path')
require('dotenv').config({ path: path.join(__dirname, '..', '.env') })

const config = {
  port: Number(process.env.PORT) || 3001,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/DevNest',
  nodeDnsServers: (process.env.NODE_DNS_SERVERS || '')
    .split(',')
    .map((server) => server.trim())
    .filter(Boolean),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  otpSecret: process.env.OTP_SECRET || '',
  nodeEnv: process.env.NODE_ENV || 'development',
  trustProxy: process.env.TRUST_PROXY === '1',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    password: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  },
}

function validateConfig() {
  if (!config.otpSecret || config.otpSecret.length < 32) {
    throw new Error('Set OTP_SECRET to a random value at least 32 characters long in backend/.env.')
  }
}

module.exports = { config, validateConfig }
