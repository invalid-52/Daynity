import test from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  example,
  dateKey,
  updateDay,
  validate,
  mergeBackups,
  csvCell,
  rangeDays,
} from '../src/model.js'
import { parseEntries } from '../src/quick.js'
const now = new Date(2026, 9, 2, 12)
const day = dateKey(now)
test('Quick log ignores unchecked increments and appends in the preview', () => {
  const entries = parseEntries(
    'water 3 + water 1 + note one + note two',
    fresh(),
    now,
    [1, 3],
  )
  assert.equal(entries[1].patch.water, 1)
  assert.equal(entries[3].patch.note, 'two')
  assert.equal(entries[1].patch.waterLogs[0].ml, 250)
})
test('Restore rejects malformed nested lists and accepts the complete demo', () => {
  const sample = example(now, 'coast')
  assert.ok(validate(sample))
  for (const patch of [
    { routines: [{ id: '1', name: 'sample', steps: {} }] },
    { tasks: {} },
    { savings: [null] },
    { customTrackers: [null] },
    { experiments: [{ id: '2' }] },
  ])
    assert.equal(validate({ ...sample, ...patch }), false)
  assert.equal(validate(updateDay(sample, day, { timeline: [{}] })), false)
})
test('Merging preserves local values when incoming steps and sleep are blank', () => {
  const local = updateDay(fresh(), day, {
    steps: 130,
    sleep: 7,
    customValues: { a: 42 },
  })
  const other = updateDay(fresh(), day, { water: 4, customValues: { b: 2 } })
  const result = mergeBackups(local, other)
  assert.equal(result.days[day].steps, 130)
  assert.equal(result.days[day].sleep, 7)
  assert.deepEqual(result.days[day].customValues, { a: 42, b: 2 })
  assert.equal(result.days[day].water, 4)
  assert.ok(validate(result))
})
test('CSV escapes whitespace-prefixed formulas and quotes newlines', () => {
  assert.equal(csvCell('  =1+2'), "'  =1+2")
  assert.equal(csvCell('x\ny'), '"x\ny"')
})
test('Custom ranges reject reversed dates and include both endpoints', () => {
  assert.equal(rangeDays(fresh(), '2026-10-04', day).length, 0)
  assert.equal(rangeDays(fresh(), day, '2026-10-04').length, 3)
})
