const express = require('express')
const mongoose = require('mongoose')
const Hackathon = require('../models/Hackathon')
const { AppError } = require('../utils/errors')
const { validateDateKey } = require('../utils/validation')

const router = express.Router()

function requestBody(request) {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object.')
  }
  return body
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Hackathon not found.')
}

function parseHackathon(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const startDate = typeof body.startDate === 'string' ? body.startDate : ''
  const endDate = typeof body.endDate === 'string' ? body.endDate : ''
  const registrationUrl = typeof body.registrationUrl === 'string'
    ? body.registrationUrl.trim()
    : ''
  const award = typeof body.award === 'string' ? body.award.trim() : ''
  const notes = typeof body.notes === 'string' ? body.notes.trim() : ''

  if (!name || name.length > 120) {
    throw new AppError(400, 'Hackathon name is required and must be 120 characters or fewer.')
  }
  if (award.length > 120) {
    throw new AppError(400, 'Award names must be 120 characters or fewer.')
  }
  if (!validateDateKey(startDate) || !validateDateKey(endDate) || endDate < startDate) {
    throw new AppError(400, 'Enter valid hackathon dates; the end date cannot be before the start date.')
  }
  if (registrationUrl) {
    try {
      const url = new URL(registrationUrl)
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported protocol')
    } catch {
      throw new AppError(400, 'Registration link must be a valid HTTP or HTTPS URL.')
    }
  }
  if (notes.length > 2000) throw new AppError(400, 'Notes must be 2,000 characters or fewer.')
  if (typeof body.prizeWon !== 'boolean') throw new AppError(400, 'Prize status must be selected.')
  if (!body.prizeWon && award) {
    throw new AppError(400, 'An award can only be recorded when a prize was won.')
  }

  return {
    name,
    startDate,
    endDate,
    registrationUrl,
    prizeWon: body.prizeWon,
    award,
    notes,
  }
}

function hackathonDto(hackathon) {
  return {
    id: String(hackathon._id),
    name: hackathon.name,
    startDate: hackathon.startDate,
    endDate: hackathon.endDate,
    registrationUrl: hackathon.registrationUrl,
    prizeWon: hackathon.prizeWon,
    award: hackathon.award,
    notes: hackathon.notes,
    createdAt: hackathon.createdAt,
  }
}

router.get('/', async (request, response) => {
  const hackathons = await Hackathon.find({ userId: request.user._id }).sort({ startDate: 1 })
  response.json(hackathons.map(hackathonDto))
})

router.post('/', async (request, response) => {
  const values = parseHackathon(requestBody(request))
  const hackathon = await Hackathon.create({ ...values, userId: request.user._id })
  response.status(201).json(hackathonDto(hackathon))
})

router.put('/:id', async (request, response) => {
  validateId(request.params.id)
  const values = parseHackathon(requestBody(request))
  const hackathon = await Hackathon.findOneAndUpdate(
    { _id: request.params.id, userId: request.user._id },
    values,
    { new: true, runValidators: true },
  )
  if (!hackathon) throw new AppError(404, 'Hackathon not found.')
  response.json(hackathonDto(hackathon))
})

router.delete('/:id', async (request, response) => {
  validateId(request.params.id)
  const hackathon = await Hackathon.findOneAndDelete({
    _id: request.params.id,
    userId: request.user._id,
  })
  if (!hackathon) throw new AppError(404, 'Hackathon not found.')
  response.json({ id: String(hackathon._id) })
})

module.exports = router
