const assert = require('node:assert/strict')
const { test } = require('node:test')
const { getCompletionPeriodRange } = require('../utils/validation')

test('daily completion ranges cover only the requested date', () => {
  assert.deepEqual(getCompletionPeriodRange('2026-03-18', 'daily'), {
    start: '2026-03-18',
    end: '2026-03-19',
  })
})

test('weekly completion ranges run from Monday up to the following Monday', () => {
  assert.deepEqual(getCompletionPeriodRange('2026-03-22', 'weekly'), {
    start: '2026-03-16',
    end: '2026-03-23',
  })
})

test('monthly completion ranges handle month and year boundaries', () => {
  assert.deepEqual(getCompletionPeriodRange('2024-02-29', 'monthly'), {
    start: '2024-02-01',
    end: '2024-03-01',
  })
})
