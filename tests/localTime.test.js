import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  dateKey,
  fresh,
  greetingFor,
  localTime,
  migrate,
  sleepHours,
  timeStats,
} from '../src/model.js'
import { fixedScene, sceneForNow } from '../src/personalize.js'
import { parseEntries } from '../src/quick.js'
import {
  createFocusState,
  startFocus,
  evaluateFocusTick,
} from '../src/focusTimer.js'

test('New dashboards follow local hours and respect a fixed background', () => {
  const { profile } = fresh()
  assert.equal(profile.clock24, null)
  const manual = { ...profile, ...fixedScene(profile, 'coast') }
  for (const [hour, greeting, scene] of [
    [0, 'Good night', 'alpine'],
    [5, 'Good night', 'alpine'],
    [6, 'Good morning', 'meadow'],
    [12, 'Good afternoon', 'coast'],
    [17, 'Good evening', 'coast'],
    [20, 'Good evening', 'alpine'],
    [22, 'Good night', 'alpine'],
  ]) {
    const now = new Date(2026, 5, 15, hour)
    assert.equal(greetingFor(now), greeting)
    assert.equal(sceneForNow(profile, now), scene)
    assert.equal(sceneForNow(manual, now), 'coast')
  }
})

test('Logs, focus completion and imported calendar dates use the local day', (t) => {
  setZone(t, 'America/Los_Angeles')
  const now = new Date('2026-06-15T06:55:00Z')
  const db = fresh()
  db.profile.clock24 = true
  const [entry] = parseEntries('water 1', db, now)
  assert.equal(entry.dateKey, '2026-06-14')
  assert.equal(entry.patch.waterLogs[0].ts, localTime(now, true))
  const running = startFocus(createFocusState(10, ''), now.getTime())
  const result = evaluateFocusTick(running, now.getTime() + 600000)
  assert.equal(result.justCompleted.dateKey, '2026-06-15')
  const old = migrate({ lastDay: '2026-06-14', habits: [], expenses: [] })
  assert.deepEqual(Object.keys(old.days), ['2026-06-14'])
})

test('Overnight sleep and daily progress account for short and long local days', (t) => {
  setZone(t, 'America/New_York')
  const spring = new Date(2026, 2, 8, 12)
  const autumn = new Date(2026, 10, 1, 12)
  assert.equal(sleepHours(spring, '23:00', '06:30'), 6.5)
  assert.equal(sleepHours(autumn, '23:00', '06:30'), 8.5)
  assert.equal(sleepHours(spring, '02:30', '06:30'), null)
  assert.equal(sleepHours(spring, '', '06:30'), null)
  assert.equal(sleepHours(spring, '04:00', '06:30'), 2.5)
  assert.equal(timeStats(spring).day, 1100 / 23)
  assert.equal(timeStats(autumn).day, 1300 / 25)
  assert.equal(dateKey(new Date('2026-03-08T04:59:59Z')), '2026-03-07')
})

function setZone(t, zone) {
  const previous = process.env.TZ
  process.env.TZ = zone
  t.after(() => {
    if (previous === undefined) delete process.env.TZ
    else process.env.TZ = previous
  })
}
