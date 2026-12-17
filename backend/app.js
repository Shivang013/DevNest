
const express = require('express')
const cookieParser = require('cookie-parser')
const helmet = require('helmet')
const { config } = require('./config/env')
const { requireAuth } = require('./middleware/requireAuth')
const { errorHandler, notFound } = require('./middleware/errorHandler')
const authRoutes = require('./routes/auth')
const workspaceRoutes = require('./routes/workspace')
const dsaProgressRoutes = require('./routes/dsaProgress')
const taskRoutes = require('./routes/tasks')
const hackathonRoutes = require('./routes/hackathons')
const habitRoutes = require('./routes/habits')
const applicationRoutes = require('./routes/applications')
const projectRoutes = require('./routes/projects')
const subjectRoutes = require('./routes/subjects')
const skillRoutes = require('./routes/skills')
const { AppError } = require('./utils/errors')

const app = express()
app.disable('x-powered-by')

if (config.trustProxy) app.set('trust proxy', 1)

const frontendOrigin = new URL(config.frontendUrl).origin

// CORS: allow the deployed frontend and local development frontend.
app.use((request, response, next) => {
  const origin = request.get('origin')

  if (origin) {
    let requestOrigin

    try {
      requestOrigin = new URL(origin).origin
    } catch {
      return next(new AppError(403, 'Request origin is not allowed.'))
    }

    const allowedOrigins = new Set([
      frontendOrigin,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ])

    if (!allowedOrigins.has(requestOrigin)) {
      return next(new AppError(403, 'Request origin is not allowed.'))
    }

    response.setHeader('Access-Control-Allow-Origin', requestOrigin)
    response.setHeader('Access-Control-Allow-Credentials', 'true')
    response.setHeader('Vary', 'Origin')
  }

  response.setHeader(
    'Access-Control-Allow-Methods',
    'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  )
  response.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization',
  )

  if (request.method === 'OPTIONS') {
    return response.sendStatus(204)
  }

  return next()
})

app.use(helmet({
  contentSecurityPolicy: config.nodeEnv === 'production'
    ? {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          connectSrc: ["'self'"],
          fontSrc: ["'self'", 'data:'],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          frameSrc: ["'self'"],
          imgSrc: ["'self'", 'data:'],
          objectSrc: ["'none'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
        },
      }
    : false,
}))

app.use(express.json({ limit: '2mb' }))
app.use(cookieParser())

// Validate origins for state-changing requests.
app.use((request, response, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method) && request.get('origin')) {
    let requestOrigin

    try {
      requestOrigin = new URL(request.get('origin')).origin
    } catch {
      return next(new AppError(403, 'Request origin is not allowed.'))
    }

    const allowedOrigins = new Set([
      frontendOrigin,
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ])

    if (!allowedOrigins.has(requestOrigin)) {
      return next(new AppError(403, 'Request origin is not allowed.'))
    }
  }

  return next()
})

app.get('/api/health', (request, response) => {
  response.json({ status: 'ok' })
})

app.use('/api/auth', authRoutes)
app.use('/api/workspace', requireAuth, workspaceRoutes)
app.use('/api/habits', requireAuth, habitRoutes)
app.use('/api/dsa-progress', requireAuth, dsaProgressRoutes)
app.use('/api/tasks', requireAuth, taskRoutes)
app.use('/api/hackathons', requireAuth, hackathonRoutes)
app.use('/api/applications', requireAuth, applicationRoutes)
app.use('/api/projects', requireAuth, projectRoutes)
app.use('/api/subjects', requireAuth, subjectRoutes)
app.use('/api/skills', requireAuth, skillRoutes)

app.use(notFound)
app.use(errorHandler)

module.exports = app
