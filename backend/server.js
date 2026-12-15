const { config, validateConfig } = require('./config/env')
const { connectDatabase } = require('./config/database')

async function start() {
  validateConfig()
  await connectDatabase()

  const app = require('./app')
  const server = app.listen(config.port, () => {
    console.log(`DevNest API listening on http://localhost:${config.port}`)
  })

  function shutdown(signal) {
    console.log(`${signal} received. Closing API server.`)
    server.close(async () => {
      const mongoose = require('mongoose')
      await mongoose.disconnect()
      process.exit(0)
    })
  }

  process.once('SIGINT', () => shutdown('SIGINT'))
  process.once('SIGTERM', () => shutdown('SIGTERM'))
}

start().catch((error) => {
  console.error(`DevNest API failed to start: ${error.message}`)
  process.exitCode = 1
})
