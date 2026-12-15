const express = require('express')
const mongoose = require('mongoose')
const JobApplication = require('../models/JobApplication')
const { AppError } = require('../utils/errors')
const { validateDateKey } = require('../utils/validation')

const router = express.Router()
const applicationStatuses = new Set(['applied', 'interviewing', 'offer', 'rejected'])

function requestBody(request) {
  const body = request.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new AppError(400, 'Request body must be a JSON object.')
  }
  return body
}

function validateId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Application not found.')
}

function parseApplication(body) {
  const company = typeof body.company === 'string' ? body.company.trim() : ''
  const role = typeof body.role === 'string' ? body.role.trim() : ''
  const status = body.status
  const deadline = typeof body.deadline === 'string' ? body.deadline : ''
  const interviewDate = typeof body.interviewDate === 'string' ? body.interviewDate : ''
  const notes = typeof body.notes === 'string' ? body.notes.trim() : ''

  if (!company || company.length > 120) {
    throw new AppError(400, 'Company is required and must be 120 characters or fewer.')
  }
  if (!role || role.length > 120) {
    throw new AppError(400, 'Role is required and must be 120 characters or fewer.')
  }
  if (!applicationStatuses.has(status)) throw new AppError(400, 'Choose a valid application status.')
  if ((deadline && !validateDateKey(deadline)) || (interviewDate && !validateDateKey(interviewDate))) {
    throw new AppError(400, 'Enter valid application and interview dates.')
  }
  if (notes.length > 2000) throw new AppError(400, 'Notes must be 2,000 characters or fewer.')

  return { company, role, status, deadline, interviewDate, notes }
}

function applicationDto(application) {
  return {
    id: String(application._id),
    company: application.company,
    role: application.role,
    status: application.status,
    deadline: application.deadline,
    interviewDate: application.interviewDate,
    notes: application.notes,
    createdAt: application.createdAt,
  }
}

router.get('/', async (request, response) => {
  const applications = await JobApplication.find({ userId: request.user._id }).sort({ createdAt: -1 })
  response.json(applications.map(applicationDto))
})

router.post('/', async (request, response) => {
  const values = parseApplication(requestBody(request))
  const application = await JobApplication.create({ ...values, userId: request.user._id })
  response.status(201).json(applicationDto(application))
})

router.put('/:id', async (request, response) => {
  validateId(request.params.id)
  const values = parseApplication(requestBody(request))
  const application = await JobApplication.findOneAndUpdate(
    { _id: request.params.id, userId: request.user._id },
    values,
    { new: true, runValidators: true },
  )
  if (!application) throw new AppError(404, 'Application not found.')
  response.json(applicationDto(application))
})

router.delete('/:id', async (request, response) => {
  validateId(request.params.id)
  const application = await JobApplication.findOneAndDelete({
    _id: request.params.id,
    userId: request.user._id,
  })
  if (!application) throw new AppError(404, 'Application not found.')
  response.json({ id: String(application._id) })
})

module.exports = router
