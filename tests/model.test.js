import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  example,
  dateKey,
  dayFor,
  migrate,
  validate,
  updateDay,
  lifeStats,
  timeStats,
  measure,
  streak,
  lastDays,
  total,
} from '../src/model.js'
import { parseEntry } from '../src/quick.js'
const date = new Date(2026, 11, 22, 9, 41)
const key = dateKey(date)
const old = {
  lastDay: date.toDateString(),
  birthday: '2003-12-22',
  habits: [{ id: 7, label: 'Read', done: true }],
  water: 4,
  sleep: '7.5',
  steps: '4200',
  expenses: [{ id: 1, desc: 'tea', amount: 12.34, cat: 'food' }],
}
test('Legacy expenses keep their currency, decimals and day', () => {
  const db = migrate(old)
  assert.equal(db.profile.currency, 'TRY')
  assert.equal(total(db.days[key], 'TRY'), 1234)
  assert.equal(total(db.days[key], 'INR'), 0)
  assert.equal(db.days[key].steps, 4200)
  assert.equal(db.days[key].sleep, 7.5)
  assert.equal(old.expenses[0].amount, 12.34)
})
test('Tomorrow inherits the habit list but no checks, totals or notes', () => {
  const db = migrate(old)
  const next = dayFor(db, '2026-12-23')
  assert.equal(next.habits[0].label, 'Read')
  assert.equal(next.habits[0].done, false)
  assert.equal(next.expenses.length, 0)
  assert.equal(next.water, 0)
  assert.equal(next.steps, null)
  assert.equal(db.days[key].habits[0].done, true)
})
test('New and sample dashboards pass backup validation', () => {
  assert.ok(validate(fresh()))
  assert.ok(validate(JSON.parse(JSON.stringify(example(date, 'alpine')))))
  assert.ok(validate(migrate(old)))
})

test('Profiles can remember a skipped name prompt and still open older backups', () => {
  const db = fresh()
  assert.equal(db.profile.namePromptDone, false)
  db.profile.namePromptDone = true
  assert.ok(validate(db))
  db.profile.namePromptDone = 'false'
  assert.equal(validate(db), false)
  delete db.profile.namePromptDone
  assert.ok(validate(db))
})
test('Backup validation rejects malformed content and impossible days', () => {
  const db = example(date, 'coast')
  db.days[key].water = -2
  assert.equal(validate(db), false)
  assert.equal(
    validate({ ...fresh(), days: { '2026-02-30': dayFor(fresh(), key) } }),
    false,
  )
  assert.equal(validate({ version: 1 }), false)
  assert.throws(() => migrate({ ...old, lastDay: 'not a date' }))
})
test('Day and year follow calendar boundaries', () => {
  assert.equal(timeStats(new Date(2024, 1, 29)).index, 60)
  assert.equal(timeStats(new Date(2100, 0, 1)).length, 365)
  assert.equal(timeStats(new Date(2026, 0, 1)).day, 0)
  assert.equal(dateKey(new Date(2027, 0, 1, 0, 1)), '2027-01-01')
})
test('Birthday today, leap day and future date', () => {
  assert.equal(lifeStats(old.birthday, date).age, 23)
  assert.equal(lifeStats(old.birthday, date).next, 0)
  assert.equal(lifeStats('2004-02-29', new Date(2025, 1, 28)).next, 0)
  assert.equal(lifeStats('2004-02-29', new Date(2024, 1, 28)).next, 1)
  assert.equal(lifeStats('2026-12-23', date), null)
})
test('Streaks carry through an unfinished morning and stop at a gap', () => {
  const db = migrate(old)
  assert.equal(streak(db, new Date(2026, 11, 23), '7'), 1)
  assert.equal(streak(db, new Date(2026, 11, 24), '7'), 0)
  assert.equal(streak(db, date, '7'), 1)
})
test('History distinguishes zero steps from an unlogged day', () => {
  const db = updateDay(fresh(), key, { steps: 0 })
  const series = lastDays(db, date, 30)
  assert.equal(series.length, 30)
  assert.equal(measure(series.at(-1).day, 'steps'), 0)
  assert.equal(measure(series.at(-2).day, 'steps'), null)
})
test('Quick log previews an increment, an absolute total and an append', () => {
  const db = migrate(old)
  const parse = (x) => parseEntry(x, db.days[key], db.profile)
  assert.equal(parse('Water 2').patch.water, 6)
  assert.equal(db.days[key].water, 4)
  assert.equal(parse('steps 101').patch.steps, 101)
  assert.equal(parse('sleep 8.5').patch.sleep, 8.5)
  assert.equal(parse('spent 12.34 on tea').patch.expenses[1].cents, 1234)
  assert.equal(parse('note New day').patch.note, 'New day')
})
test('Quick log ignores negative, out-of-range and unknown input', () => {
  const db = fresh()
  for (const raw of [
    'water -100',
    'sleep 25',
    'spent 0 on coffee',
    'spent 12.234 on cake',
    'steps 1.1',
    'hi',
  ])
    assert.equal(parseEntry(raw, dayFor(db, key), db.profile), null)
})
