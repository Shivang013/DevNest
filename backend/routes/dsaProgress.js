const express = require('express')
const DsaProgress = require('../models/DsaProgress')
const { validateDsaProgress } = require('../utils/validation')

const router = express.Router()

router.get('/', async (request, response) => {
  const record = await DsaProgress.findOne({ userId: request.user._id }).lean()
  if (!record) return response.json({ progress: null })
  return response.json({ progress: record.progress })
})

router.put('/', async (request, response) => {
  const progress = validateDsaProgress(request.body && request.body.progress)
  const record = await DsaProgress.findOneAndUpdate(
    { userId: request.user._id },
    { $set: { progress } },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  ).lean()
  response.json({ progress: record.progress })
})

module.exports = router
