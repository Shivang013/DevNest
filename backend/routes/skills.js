const express = require('express')
const mongoose = require('mongoose')
const Skill = require('../models/Skill')
const { AppError } = require('../utils/errors')

const router = express.Router()
const levels = new Set(['beginner', 'intermediate', 'advanced'])
const statuses = new Set(['planned', 'learning', 'practicing', 'mastered'])

function requestBody(request) {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object.')
  }
  return body
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Skill not found.')
}

function validateOptionalUrl(value) {
  if (!value) return ''
  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported protocol')
  } catch {
    throw new AppError(400, 'Resource link must be a valid HTTP or HTTPS URL.')
  }
  return value
}

function parseSkill(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const category = typeof body.category === 'string' ? body.category.trim() : ''
  const notes = typeof body.notes === 'string' ? body.notes.trim() : ''
  const resourceUrl = typeof body.resourceUrl === 'string' ? body.resourceUrl.trim() : ''
  const level = body.level
  const status = body.status
  const progress = body.progress

  if (!name || name.length > 120) {
    throw new AppError(400, 'Skill name is required and must be 120 characters or fewer.')
  }
  if (category.length > 80) throw new AppError(400, 'Category must be 80 characters or fewer.')
  if (!levels.has(level)) throw new AppError(400, 'Choose a valid proficiency level.')
  if (!statuses.has(status)) throw new AppError(400, 'Choose a valid skill status.')
  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    throw new AppError(400, 'Progress must be a whole number from 0 to 100.')
  }
  if (notes.length > 2000) throw new AppError(400, 'Notes must be 2,000 characters or fewer.')
  if (resourceUrl.length > 500) throw new AppError(400, 'Resource link must be 500 characters or fewer.')

  return {
    name,
    category,
    level,
    status,
    progress,
    notes,
    resourceUrl: validateOptionalUrl(resourceUrl),
  }
}

function skillDto(skill) {
  return {
    id: String(skill._id),
    name: skill.name,
    category: skill.category,
    level: skill.level,
    status: skill.status,
    progress: skill.progress,
    notes: skill.notes,
    resourceUrl: skill.resourceUrl,
    createdAt: skill.createdAt,
    updatedAt: skill.updatedAt,
  }
}

router.get('/', async (request, response) => {
  const skills = await Skill.find({ userId: request.user._id }).sort({ updatedAt: -1 })
  response.json(skills.map(skillDto))
})

router.post('/', async (request, response) => {
  const values = parseSkill(requestBody(request))
  const skill = await Skill.create({ ...values, userId: request.user._id })
  response.status(201).json(skillDto(skill))
})

router.put('/:id', async (request, response) => {
  validateId(request.params.id)
  const values = parseSkill(requestBody(request))
  const skill = await Skill.findOneAndUpdate(
    { _id: request.params.id, userId: request.user._id },
    values,
    { new: true, runValidators: true },
  )
  if (!skill) throw new AppError(404, 'Skill not found.')
  response.json(skillDto(skill))
})

router.delete('/:id', async (request, response) => {
  validateId(request.params.id)
  const skill = await Skill.findOneAndDelete({
    _id: request.params.id,
    userId: request.user._id,
  })
  if (!skill) throw new AppError(404, 'Skill not found.')
  response.json({ id: String(skill._id) })
})

module.exports = router
