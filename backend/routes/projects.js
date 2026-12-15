const express = require('express')
const mongoose = require('mongoose')
const Project = require('../models/Project')
const { AppError } = require('../utils/errors')

const router = express.Router()
const stages = new Set(['planned', 'in-progress', 'completed'])

function requestBody(request) {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object.')
  }
  return body
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Project not found.')
}

function validateOptionalUrl(value, label) {
  if (!value) return ''
  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported protocol')
  } catch {
    throw new AppError(400, `${label} must be a valid HTTP or HTTPS URL.`)
  }
  return value
}

function parseProject(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const notes = typeof body.notes === 'string' ? body.notes.trim() : ''
  const stage = body.stage
  const githubUrl = typeof body.githubUrl === 'string' ? body.githubUrl.trim() : ''
  const deploymentUrl = typeof body.deploymentUrl === 'string' ? body.deploymentUrl.trim() : ''

  if (!name || name.length > 120) {
    throw new AppError(400, 'Project name is required and must be 120 characters or fewer.')
  }
  if (!stages.has(stage)) throw new AppError(400, 'Choose a valid project stage.')
  if (notes.length > 3000) throw new AppError(400, 'Project notes must be 3,000 characters or fewer.')
  if (githubUrl.length > 500 || deploymentUrl.length > 500) {
    throw new AppError(400, 'Project links must be 500 characters or fewer.')
  }

  return {
    name,
    stage,
    notes,
    githubUrl: validateOptionalUrl(githubUrl, 'GitHub link'),
    deploymentUrl: validateOptionalUrl(deploymentUrl, 'Deployment link'),
  }
}

function projectDto(project) {
  return {
    id: String(project._id),
    name: project.name,
    stage: project.stage,
    notes: project.notes,
    githubUrl: project.githubUrl,
    deploymentUrl: project.deploymentUrl,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  }
}

router.get('/', async (request, response) => {
  const projects = await Project.find({ userId: request.user._id }).sort({ updatedAt: -1 })
  response.json(projects.map(projectDto))
})

router.post('/', async (request, response) => {
  const values = parseProject(requestBody(request))
  const project = await Project.create({ ...values, userId: request.user._id })
  response.status(201).json(projectDto(project))
})

router.put('/:id', async (request, response) => {
  validateId(request.params.id)
  const values = parseProject(requestBody(request))
  const project = await Project.findOneAndUpdate(
    { _id: request.params.id, userId: request.user._id },
    values,
    { new: true, runValidators: true },
  )
  if (!project) throw new AppError(404, 'Project not found.')
  response.json(projectDto(project))
})

router.delete('/:id', async (request, response) => {
  validateId(request.params.id)
  const project = await Project.findOneAndDelete({
    _id: request.params.id,
    userId: request.user._id,
  })
  if (!project) throw new AppError(404, 'Project not found.')
  response.json({ id: String(project._id) })
})

module.exports = router
