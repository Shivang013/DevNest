const express = require('express')
const mongoose = require('mongoose')
const CoreSubject = require('../models/CoreSubject')
const { AppError } = require('../utils/errors')

const router = express.Router()
const resourceTypes = new Set(['article', 'video', 'course', 'documentation', 'notes', 'other'])

function requestBody(request) {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object.')
  }
  return body
}

function subjectNameKey(name) {
  return name.trim().toLocaleLowerCase().replace(/\s+/g, ' ')
}

function validateId(id, label) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, `${label} not found.`)
}

function subjectDto(subject) {
  return {
    id: String(subject._id),
    name: subject.name,
    description: subject.description,
    isDefault: subject.isDefault,
    resources: subject.resources.map((resource) => ({
      id: String(resource._id),
      title: resource.title,
      type: resource.type,
      url: resource.url,
      notes: resource.notes,
      createdAt: resource.createdAt,
    })),
    createdAt: subject.createdAt,
    updatedAt: subject.updatedAt,
  }
}

function parseResource(body) {
  const title = typeof body.title === 'string' ? body.title.trim() : ''
  const type = body.type
  const url = typeof body.url === 'string' ? body.url.trim() : ''
  const notes = typeof body.notes === 'string' ? body.notes.trim() : ''
  if (!title || title.length > 140) {
    throw new AppError(400, 'Resource title is required and must be 140 characters or fewer.')
  }
  if (!resourceTypes.has(type)) throw new AppError(400, 'Choose a valid resource type.')
  if (url.length > 500) throw new AppError(400, 'Resource links must be 500 characters or fewer.')
  if (notes.length > 2000) throw new AppError(400, 'Resource notes must be 2,000 characters or fewer.')
  if (!url && !notes) throw new AppError(400, 'Add a resource link or some resource notes.')
  if (url) {
    try {
      const parsedUrl = new URL(url)
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('Unsupported protocol')
    } catch {
      throw new AppError(400, 'Resource link must be a valid HTTP or HTTPS URL.')
    }
  }
  return { title, type, url, notes }
}

router.get('/', async (request, response) => {
  await CoreSubject.updateMany(
    { userId: request.user._id, isDefault: true },
    { $set: { isDefault: false } },
  )
  const subjects = await CoreSubject.find({ userId: request.user._id })
    .sort({ isDefault: -1, name: 1 })
  response.json(subjects.map(subjectDto))
})

router.post('/', async (request, response) => {
  const body = requestBody(request)
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const description = typeof body.description === 'string' ? body.description.trim() : ''
  if (!name || name.length > 100) {
    throw new AppError(400, 'Subject name is required and must be 100 characters or fewer.')
  }
  if (description.length > 500) throw new AppError(400, 'Subject description must be 500 characters or fewer.')

  try {
    const subject = await CoreSubject.create({
      userId: request.user._id,
      name,
      nameKey: subjectNameKey(name),
      description,
      isDefault: false,
    })
    response.status(201).json(subjectDto(subject))
  } catch (error) {
    if (error.code === 11000) throw new AppError(409, 'A subject with this name already exists.')
    throw error
  }
})

router.put('/:id', async (request, response) => {
  validateId(request.params.id, 'Subject')
  const body = requestBody(request)
  const subject = await CoreSubject.findOne({
    _id: request.params.id,
    userId: request.user._id,
  })
  if (!subject) throw new AppError(404, 'Subject not found.')

  const description = typeof body.description === 'string' ? body.description.trim() : ''
  if (description.length > 500) throw new AppError(400, 'Subject description must be 500 characters or fewer.')
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name || name.length > 100) {
    throw new AppError(400, 'Subject name is required and must be 100 characters or fewer.')
  }
  subject.name = name
  subject.nameKey = subjectNameKey(name)
  subject.description = description
  try {
    await subject.save()
  } catch (error) {
    if (error.code === 11000) throw new AppError(409, 'A subject with this name already exists.')
    throw error
  }
  response.json(subjectDto(subject))
})

router.delete('/:id', async (request, response) => {
  validateId(request.params.id, 'Subject')
  const subject = await CoreSubject.findOne({
    _id: request.params.id,
    userId: request.user._id,
  })
  if (!subject) throw new AppError(404, 'Subject not found.')
  await subject.deleteOne()
  response.json({ id: String(subject._id) })
})

router.post('/:id/resources', async (request, response) => {
  validateId(request.params.id, 'Subject')
  const values = parseResource(requestBody(request))
  const subject = await CoreSubject.findOne({
    _id: request.params.id,
    userId: request.user._id,
  })
  if (!subject) throw new AppError(404, 'Subject not found.')
  subject.resources.push(values)
  await subject.save()
  response.status(201).json(subjectDto(subject))
})

router.put('/:id/resources/:resourceId', async (request, response) => {
  validateId(request.params.id, 'Subject')
  validateId(request.params.resourceId, 'Resource')
  const values = parseResource(requestBody(request))
  const subject = await CoreSubject.findOne({
    _id: request.params.id,
    userId: request.user._id,
  })
  if (!subject) throw new AppError(404, 'Subject not found.')
  const resource = subject.resources.id(request.params.resourceId)
  if (!resource) throw new AppError(404, 'Resource not found.')
  Object.assign(resource, values)
  await subject.save()
  response.json(subjectDto(subject))
})

router.delete('/:id/resources/:resourceId', async (request, response) => {
  validateId(request.params.id, 'Subject')
  validateId(request.params.resourceId, 'Resource')
  const subject = await CoreSubject.findOne({
    _id: request.params.id,
    userId: request.user._id,
  })
  if (!subject) throw new AppError(404, 'Subject not found.')
  const resource = subject.resources.id(request.params.resourceId)
  if (!resource) throw new AppError(404, 'Resource not found.')
  subject.resources.pull(request.params.resourceId)
  await subject.save()
  response.json(subjectDto(subject))
})

module.exports = router
