const assert = require('node:assert/strict')
const { after, before, test } = require('node:test')
const app = require('../app')
const { config } = require('../config/env')

let server
let baseUrl

before(async () => {
  server = app.listen(0, '127.0.0.1')
  await new Promise((resolve, reject) => {
    server.once('listening', resolve)
    server.once('error', reject)
  })
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()))
  })
})

test('health endpoint reports the API as available', async () => {
  const response = await fetch(`${baseUrl}/api/health`)

  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { status: 'ok' })
})

test('tracker endpoints reject requests without a session', async () => {
  const response = await fetch(`${baseUrl}/api/habits`)

  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), { error: 'Please log in to continue.' })
})

test('workspace export requires an authenticated session', async () => {
  const response = await fetch(`${baseUrl}/api/workspace/export`)

  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), { error: 'Please log in to continue.' })
})

test('payment endpoints are no longer mounted', async () => {
  const response = await fetch(`${baseUrl}/api/payments/status`)

  assert.equal(response.status, 404)
})

test('unknown API routes return a not-found response', async () => {
  const response = await fetch(`${baseUrl}/api/does-not-exist`)

  assert.equal(response.status, 404)
  assert.deepEqual(await response.json(), { error: 'Route not found.' })
})

test('development Origin validation accepts the localhost loopback alias', async (context) => {
  const frontend = new URL(config.frontendUrl)
  if (
    config.nodeEnv === 'production'
    || !['localhost', '127.0.0.1'].includes(frontend.hostname)
  ) {
    context.skip('The configured frontend is not a local development origin.')
    return
  }

  frontend.hostname = frontend.hostname === 'localhost' ? '127.0.0.1' : 'localhost'
  const response = await fetch(`${baseUrl}/api/habits`, {
    method: 'POST',
    headers: {
      Origin: frontend.origin,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  })

  assert.equal(response.status, 401)
})

test('mutating API requests reject unrelated Origins', async () => {
  const response = await fetch(`${baseUrl}/api/habits`, {
    method: 'POST',
    headers: {
      Origin: 'https://attacker.example',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  })

  assert.equal(response.status, 403)
})
