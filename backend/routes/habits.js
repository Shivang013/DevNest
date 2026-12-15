const express = require('express')
const mongoose = require('mongoose')
const Habit = require('../models/Habit')
const { AppError } = require('../utils/errors')
const { getCompletionPeriodRange, validateDateKey } = require('../utils/validation')

const router = express.Router()
const frequencies = new Set(['daily', 'weekly', 'monthly'])

function habitDto(habit) {
  return {
    id: String(habit._id),
    name: habit.name,
    description: habit.description,
    frequency: habit.frequency,
    completions: habit.completions,
    createdAt: habit.createdAt,
  }
}

function requestBody(request) {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object.')
  }
  return body
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Habit not found.')
}

router.get('/', async (request, response) => {
  const habits = await Habit.find({ userId: request.user._id }).sort({ createdAt: 1 })
  response.json(habits.map(habitDto))
})

router.post('/', async (request, response) => {
  const body = requestBody(request)
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  if (!name || name.length > 100) {
    throw new AppError(400, 'Habit name is required and must be 100 characters or fewer.')
  }
  if (description.length > 500) throw new AppError(400, 'Description must be 500 characters or fewer.')
  if (!frequencies.has(body.frequency)) {
    throw new AppError(400, 'Frequency must be daily, weekly, or monthly.')
  }

  const habit = await Habit.create({
    userId: request.user._id,
    name,
    description,
    frequency: body.frequency,
  })
  response.status(201).json(habitDto(habit))
})

router.post('/:id/completions', async (request, response) => {
  validateId(request.params.id)
  const body = requestBody(request)
  if (!validateDateKey(body.date)) throw new AppError(400, 'Completion date must use YYYY-MM-DD format.')

  const habit = await Habit.findOne({ _id: request.params.id, userId: request.user._id })
  if (!habit) throw new AppError(404, 'Habit not found.')
  const period = getCompletionPeriodRange(body.date, habit.frequency)
  const updatedHabit = await Habit.findOneAndUpdate(
    {
      _id: request.params.id,
      userId: request.user._id,
      completions: {
        $not: {
          $elemMatch: {
            $gte: period.start,
            $lt: period.end,
          },
        },
      },
    },
    { $push: { completions: body.date } },
    { new: true, runValidators: true },
  )
  if (!updatedHabit) {
    const stillExists = await Habit.exists({ _id: request.params.id, userId: request.user._id })
    if (!stillExists) throw new AppError(404, 'Habit not found.')
    throw new AppError(409, 'This habit is already complete for the current period.')
  }
  response.json(habitDto(updatedHabit))
})

router.delete('/:id/completions/:date', async (request, response) => {
  validateId(request.params.id)
  if (!validateDateKey(request.params.date)) throw new AppError(404, 'Completion not found.')

  const habit = await Habit.findOne({ _id: request.params.id, userId: request.user._id })
  if (!habit || !habit.completions.includes(request.params.date)) {
    throw new AppError(404, 'Completion not found.')
  }
  habit.completions = habit.completions.filter((date) => date !== request.params.date)
  await habit.save()
  response.json(habitDto(habit))
})

router.delete('/:id', async (request, response) => {
  validateId(request.params.id)
  const habit = await Habit.findOneAndDelete({ _id: request.params.id, userId: request.user._id })
  if (!habit) throw new AppError(404, 'Habit not found.')
  response.json({ id: String(habit._id) })
})

module.exports = router
