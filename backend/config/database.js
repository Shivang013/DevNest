const dns = require('node:dns')
const mongoose = require('mongoose')
const { config } = require('./env')

async function connectDatabase() {
  if (config.nodeDnsServers.length) dns.setServers(config.nodeDnsServers)
  await mongoose.connect(config.mongoUri, {
    serverSelectionTimeoutMS: 7000,
    autoIndex: config.nodeEnv !== 'production',
  })
  console.log('Connected to MongoDB.')
}

module.exports = { connectDatabase }
