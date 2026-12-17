const path = require('node:path')
require('dotenv').config({ path: path.join(__dirname, '..', '.env') })

const config = {
  port: Number(process.env.PORT) || 3001,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/DevNest',
  nodeDnsServers: (process.env.NODE_DNS_SERVERS || '')
    .split(',').map((server) => server.trim()).filter(Boolean),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  nodeEnv: process.env.NODE_ENV || 'development',
  trustProxy: process.env.TRUST_PROXY === '1',
}

function validateConfig() {
  if (!config.googleClientId) {
    console.warn('GOOGLE_CLIENT_ID is not set. Google sign-in will be unavailable.')
  }
}

module.exports = { config, validateConfig }
