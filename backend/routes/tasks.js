const express = require('express')
const mongoose = require('mongoose')
const Task = require('../models/Task')
const { AppError } = require('../utils/errors')
const { validateDateKey } = require('../utils/validation')

const router = express.Router()
const priorities = new Set(['low', 'medium', 'high'])

function requestBody(request) {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object.')
  }
  return body
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Task not found.')
}

function parseTask(body) {
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const dueDate = typeof body.dueDate === 'string' ? body.dueDate : ''
  const priority = body.priority
  const notes = typeof body.notes === 'string' ? body.notes.trim() : ''
  const completed = body.completed === undefined ? false : body.completed

  if (!title || title.length > 200) {
    throw new AppError(400, 'Task title is required and must be 200 characters or fewer.')
  }
  if (dueDate && !validateDateKey(dueDate)) throw new AppError(400, 'Enter a valid task due date.')
  if (!priorities.has(priority)) throw new AppError(400, 'Choose a valid task priority.')
  if (notes.length > 1000) throw new AppError(400, 'Task notes must be 1,000 characters or fewer.')
  if (typeof completed !== 'boolean') throw new AppError(400, 'Task completion must be true or false.')

  return { title, dueDate, priority, notes, completed }
}

function taskDto(task) {
  return {
    id: String(task._id),
    title: task.title,
    dueDate: task.dueDate,
    priority: task.priority,
    notes: task.notes,
    completed: task.completed,
    createdAt: task.createdAt,
  }
}

router.get('/', async (request, response) => {
  const tasks = await Task.find({ userId: request.user._id })
    .sort({ completed: 1, dueDate: 1, createdAt: -1 })
  response.json(tasks.map(taskDto))
})

router.post('/', async (request, response) => {
  const values = parseTask(requestBody(request))
  const task = await Task.create({ ...values, userId: request.user._id })
  response.status(201).json(taskDto(task))
})

router.put('/:id', async (request, response) => {
  validateId(request.params.id)
  const values = parseTask(requestBody(request))
  const task = await Task.findOneAndUpdate(
    { _id: request.params.id, userId: request.user._id },
    values,
    { new: true, runValidators: true },
  )
  if (!task) throw new AppError(404, 'Task not found.')
  response.json(taskDto(task))
})

router.delete('/:id', async (request, response) => {
  validateId(request.params.id)
  const task = await Task.findOneAndDelete({
    _id: request.params.id,
    userId: request.user._id,
  })
  if (!task) throw new AppError(404, 'Task not found.')
  response.json({ id: String(task._id) })
})

module.exports = router
