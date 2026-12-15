const { AppError } = require('../utils/errors')

function notFound(request, response, next) {
  next(new AppError(404, 'Route not found.'))
}

function errorHandler(error, request, response, next) {
  if (response.headersSent) return next(error)

  if (error instanceof AppError) {
    return response.status(error.status).json({ error: error.message })
  }
  if (error && error.code === 11000) {
    return response.status(409).json({ error: 'An account with this email already exists.' })
  }
  if (error && (error.name === 'ValidationError' || error.name === 'CastError')) {
    return response.status(400).json({ error: 'Some submitted information is invalid.' })
  }
  if (error && error.type === 'entity.too.large') {
    return response.status(413).json({ error: 'Request body is too large.' })
  }
  if (error && error.type === 'entity.parse.failed') {
    return response.status(400).json({ error: 'Request body must be valid JSON.' })
  }

  console.error('Unhandled API error:', error)
  return response.status(500).json({ error: 'Unexpected server error. Please try again.' })
}

module.exports = { errorHandler, notFound }
