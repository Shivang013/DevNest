import sheet from '../data/dsaProblems.json'

const excludedLessonTitles = new Set(['Traversal Techniques'])
const validStatuses = new Set(['not-started', 'attempted', 'solved'])
const platformLabels = {
  leetcode: 'LeetCode',
  gfg: 'GFG',
  geeksforgeeks: 'GFG',
  takeuforward: 'TakeUForward',
}
const platformOrder = ['LeetCode', 'GFG', 'TakeUForward']

export const dsaProblems = sheet.problems
  .filter((problem) => !excludedLessonTitles.has(problem.title))
  .sort((left, right) => left.order - right.order)

export function getProblemProgress(progress, problemId) {
  const saved = progress[problemId] || {}
  return {
    status: validStatuses.has(saved.status) ? saved.status : 'not-started',
    bookmarked: saved.bookmarked === true,
    notes: typeof saved.notes === 'string' ? saved.notes : '',
  }
}

export function updateProblemProgress(progress, problemId, changes) {
  const current = getProblemProgress(progress, problemId)
  return {
    ...progress,
    [problemId]: {
      ...current,
      ...changes,
    },
  }
}

export function getOverallProgress(problems, progress) {
  const solved = problems.filter(
    (problem) => getProblemProgress(progress, problem.id).status === 'solved',
  ).length
  const attempted = problems.filter(
    (problem) => getProblemProgress(progress, problem.id).status === 'attempted',
  ).length
  const total = problems.length

  return {
    total,
    solved,
    attempted,
    remaining: total - solved - attempted,
    percentage: total === 0 ? 0 : Math.round((solved / total) * 100),
  }
}

export function getTopicGroups(problems, progress) {
  const groups = new Map()

  for (const problem of problems) {
    if (!groups.has(problem.stepTitle)) {
      groups.set(problem.stepTitle, {
        title: problem.stepTitle,
        step: problem.step,
        problems: [],
        subtopics: new Map(),
      })
    }

    const group = groups.get(problem.stepTitle)
    group.problems.push(problem)
    if (!group.subtopics.has(problem.topic)) group.subtopics.set(problem.topic, [])
    group.subtopics.get(problem.topic).push(problem)
  }

  return [...groups.values()].map((group) => {
    const subtopics = [...group.subtopics.entries()].map(([title, items]) => ({
      title,
      problems: items,
      solved: items.filter((problem) =>
        getProblemProgress(progress, problem.id).status === 'solved',
      ).length,
    }))

    return {
      ...group,
      subtopics,
      solved: group.problems.filter((problem) =>
        getProblemProgress(progress, problem.id).status === 'solved',
      ).length,
    }
  })
}

export function getDifficultyProgress(problems, progress) {
  return ['Easy', 'Medium', 'Hard', 'Unrated'].map((difficulty) => {
    const matching = problems.filter(
      (problem) => (problem.difficulty || 'Unrated') === difficulty,
    )
    return {
      difficulty,
      total: matching.length,
      solved: matching.filter(
        (problem) => getProblemProgress(progress, problem.id).status === 'solved',
      ).length,
    }
  })
}

export function getPlatformLinks(problem) {
  const records = [
    { platform: problem.platform, url: problem.url },
    ...(Array.isArray(problem.altUrls) ? problem.altUrls : []),
  ]
  const links = new Map()

  for (const record of records) {
    const label = platformLabels[String(record.platform || '').toLowerCase()]
    if (label && typeof record.url === 'string' && record.url && !links.has(label)) {
      links.set(label, record.url)
    }
  }

  return platformOrder
    .filter((label) => links.has(label))
    .map((label) => ({ label, url: links.get(label) }))
}
