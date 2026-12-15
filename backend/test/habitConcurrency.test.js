const assert = require('node:assert/strict')
const express = require('express')
const { after, before, test } = require('node:test')
const mongoose = require('mongoose')
const Habit = require('../models/Habit')
const { errorHandler, notFound } = require('../middleware/errorHandler')
const habitRoutes = require('../routes/habits')

const habitId = new mongoose.Types.ObjectId()
const userId = new mongoose.Types.ObjectId()
const storedCompletions = []
const habit = {
  _id: habitId,
  userId,
  name: 'Weekly practice',
  description: '',
  frequency: 'weekly',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
}

const app = express()
app.use(express.json())
app.use((request, response, next) => {
  request.user = { _id: userId }
  next()
})
app.use('/api/habits', habitRoutes)
app.use(notFound)
app.use(errorHandler)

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

test('only one concurrent completion can be added in a weekly period', async (context) => {
  const originalFindOne = Habit.findOne
  const originalFindOneAndUpdate = Habit.findOneAndUpdate
  const originalExists = Habit.exists
  storedCompletions.length = 0

  context.after(() => {
    Habit.findOne = originalFindOne
    Habit.findOneAndUpdate = originalFindOneAndUpdate
    Habit.exists = originalExists
  })

  Habit.findOne = async () => ({ ...habit, completions: [...storedCompletions] })
  Habit.exists = async () => true
  Habit.findOneAndUpdate = async (filter, update) => {
    const { $gte: start, $lt: end } = filter.completions.$not.$elemMatch
    if (storedCompletions.some((date) => date >= start && date < end)) return null
    storedCompletions.push(update.$push.completions)
    return { ...habit, completions: [...storedCompletions] }
  }

  const requests = ['2026-03-16', '2026-03-20'].map((date) => fetch(
    `${baseUrl}/api/habits/${habitId}/completions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date }),
    },
  ))
  const responses = await Promise.all(requests)

  assert.deepEqual(responses.map((response) => response.status).sort(), [200, 409])
  assert.equal(storedCompletions.length, 1)
})
