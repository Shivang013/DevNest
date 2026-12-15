const express = require('express')
const CoreSubject = require('../models/CoreSubject')
const DsaProgress = require('../models/DsaProgress')
const Habit = require('../models/Habit')
const Hackathon = require('../models/Hackathon')
const JobApplication = require('../models/JobApplication')
const Project = require('../models/Project')
const Skill = require('../models/Skill')
const Task = require('../models/Task')
const { publicUser } = require('../utils/users')

const router = express.Router()

router.get('/export', async (request, response) => {
  const userId = request.user._id
  const [tasks, habits, dsaProgress, subjects, projects, skills, hackathons, applications] = await Promise.all([
    Task.find({ userId }).lean(),
    Habit.find({ userId }).lean(),
    DsaProgress.findOne({ userId }).lean(),
    CoreSubject.find({ userId }).lean(),
    Project.find({ userId }).lean(),
    Skill.find({ userId }).lean(),
    Hackathon.find({ userId }).lean(),
    JobApplication.find({ userId }).lean(),
  ])

  response.json({
    exportedAt: new Date().toISOString(),
    account: publicUser(request.user),
    data: {
      tasks,
      habits,
      dsaProgress: dsaProgress ? dsaProgress.progress : {},
      subjects,
      projects,
      skills,
      hackathons,
      applications,
    },
  })
})

module.exports = router
