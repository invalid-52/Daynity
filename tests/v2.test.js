import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CORE_WIDGETS,
  WIDGETS,
  csvCell,
  dateKey,
  fresh,
  mergeBackups,
  shift,
  updateDay,
  upgradeV1toV2,
  validate,
} from '../src/model.js'
import {
  applyMoodProposals,
  parseMoodPrompt,
  scheduledSceneForNow,
} from '../src/personalize.js'
import { parseEntries } from '../src/quick.js'
import {
  createFocusState,
  evaluateFocusTick,
  pauseFocus,
  resetFocus,
  startFocus,
} from '../src/focusTimer.js'
import {
  buildWeeklyReview,
  evaluateExperiment,
  weekInBloomPoints,
} from '../src/insightsEngine.js'

const now = new Date(2026, 11, 22, 10, 30)
const todayKey = dateKey(now)
const yesterdayKey = dateKey(shift(now, -1))
const tomorrowKey = dateKey(shift(now, 1))

test('V1 to V2 upgrade is idempotent and preserves existing layout', () => {
  const v1 = {
    version: 1,
    profile: {
      name: 'Asha',
      phrase: 'Breathe',
      birthday: '2000-01-15',
      scene: 'coast',
      currency: 'INR',
      stepGoal: 8000,
      waterGoal: 8,
      sleepGoal: 8,
      order: [...CORE_WIDGETS],
      hidden: ['Life stats'],
      quiet: false,
    },
    days: {
      [todayKey]: {
        habits: [{ id: '1', label: 'Walk', done: true }],
        water: 3,
        steps: 4000,
        sleep: 7,
        expenses: [],
        note: 'Good day',
        focus: 25,
      },
    },
  }
  assert.ok(validate(v1))
  const v2 = upgradeV1toV2(v1)
  assert.equal(v2.version, 2)
  assert.equal(v2.profile.scene, 'coast')
  assert.equal(v2.profile.scheduleScenes.enabled, false)
  assert.ok(v2.profile.hidden.includes('Life stats'))
  assert.equal(v2.profile.order.length, WIDGETS.length)
  assert.ok(validate(v2))
  assert.deepEqual(upgradeV1toV2(v2), v2)
})

test('CSV cell escaping prevents spreadsheet formula injection', () => {
  assert.equal(csvCell('=SUM(A1)'), "'=SUM(A1)")
  assert.equal(csvCell('+123'), "'+123")
  assert.equal(csvCell('-cmd'), "'-cmd")
  assert.equal(csvCell('@user'), "'@user")
  assert.equal(csvCell('Tea, "hot"'), '"Tea, ""hot"""')
})

test('Backup merge combines days by ID without duplicating expenses or habits', () => {
  const a = updateDay(fresh(), todayKey, {
    water: 2,
    expenses: [
      { id: 'e1', desc: 'Tea', cents: 2000, currency: 'INR', cat: 'food' },
    ],
  })
  const b = updateDay(fresh(), todayKey, {
    water: 4,
    expenses: [
      { id: 'e1', desc: 'Tea', cents: 2000, currency: 'INR', cat: 'food' },
      { id: 'e2', desc: 'Bus', cents: 1500, currency: 'INR', cat: 'transport' },
    ],
  })
  const merged = mergeBackups(a, b)
  assert.equal(merged.days[todayKey].water, 4)
  assert.equal(merged.days[todayKey].expenses.length, 2)
})

test('Mood prompt rules are deterministic, handle negations and preserve unknown phrases', () => {
  const base = fresh().profile
  const calm = parseMoodPrompt('CALM, green, slow morning', base)
  assert.ok(calm.recognized)
  const calmProf = applyMoodProposals(base, calm.proposals)
  assert.equal(calmProf.scene, 'meadow')
  assert.equal(calmProf.order[0], 'Journal')

  const coast = parseMoodPrompt('warm, energetic, move', base)
  const coastProf = applyMoodProposals(base, coast.proposals)
  assert.equal(coastProf.scene, 'coast')
  assert.deepEqual(coastProf.order.slice(0, 3), ['Steps', 'Water', 'Habits'])

  const alpine = parseMoodPrompt('quiet night, deep focus', base)
  const alpineProf = applyMoodProposals(base, alpine.proposals)
  assert.equal(alpineProf.scene, 'alpine')
  assert.equal(alpineProf.scheduleScenes.enabled, false)
  assert.equal(base.scheduleScenes.enabled, true)

  const keepCoast = parseMoodPrompt(
    'Keep the coast, turn off motion, hide spending',
    base,
  )
  const kcProf = applyMoodProposals(base, keepCoast.proposals)
  assert.equal(kcProf.scene, 'coast')
  assert.equal(kcProf.quiet, true)
  assert.ok(kcProf.hidden.includes('Spending'))

  const unknown = parseMoodPrompt('xyzzy platypus', base)
  assert.equal(unknown.recognized, false)
  assert.deepEqual(unknown.unknownWords, ['xyzzy', 'platypus'])
})

test('Scheduled scene respects morning, afternoon and night boundaries', () => {
  const p = {
    scheduleScenes: {
      enabled: true,
      morning: '06:00',
      afternoon: '12:00',
      night: '20:00',
    },
  }
  assert.equal(scheduledSceneForNow(p, new Date(2026, 11, 22, 8, 0)), 'meadow')
  assert.equal(scheduledSceneForNow(p, new Date(2026, 11, 22, 15, 0)), 'coast')
  assert.equal(scheduledSceneForNow(p, new Date(2026, 11, 22, 22, 0)), 'alpine')
})

test('Quick log V2 parses increments, sleep hm, tagged expenses, tasks, focus, habits and + chains', () => {
  let db = updateDay(fresh(), todayKey, {
    steps: 6200,
    water: 3,
    habits: [
      { id: '1', label: 'Morning walk', done: false },
      { id: '2', label: 'Evening walk', done: false },
    ],
  })

  const inc = parseEntries('steps +500', db, now)
  assert.equal(inc[0].valid, true)
  assert.equal(inc[0].patch.steps, 6700)

  const slp = parseEntries('slept 7h 30m', db, now)
  assert.equal(slp[0].patch.sleep, 7.5)

  const exp = parseEntries('spent ₹150 on lunch #food yesterday', db, now)
  assert.equal(exp[0].valid, true)
  assert.equal(exp[0].dateKey, yesterdayKey)
  assert.equal(exp[0].expense.currency, 'INR')
  assert.equal(exp[0].expense.cat, 'food')
  assert.equal(exp[0].expense.cents, 15000)

  const tsk = parseEntries('task revise arrays 25m tomorrow', db, now)
  assert.equal(tsk[0].kind, 'task')
  assert.equal(tsk[0].task.estimate, 25)
  assert.equal(tsk[0].task.due, tomorrowKey)

  const foc = parseEntries('focus 25m on database revision', db, now)
  assert.equal(foc[0].kind, 'focus')
  assert.equal(foc[0].minutes, 25)
  assert.equal(foc[0].task, 'database revision')

  const ambig = parseEntries('done walk', db, now)
  assert.equal(ambig[0].kind, 'habit-ambiguous')
  assert.equal(ambig[0].candidates.length, 2)

  const chain = parseEntries('water 1 + note Finished chapter 3 + 4', db, now)
  assert.equal(chain.length, 2)
  assert.equal(chain[0].patch.water, 4)
  assert.equal(chain[1].patch.note, 'Finished chapter 3 + 4')

  const multi = parseEntries('water 2\nbad command', db, now)
  assert.equal(multi[0].valid, true)
  assert.equal(multi[1].valid, false)
})

test('Focus timer survives pause, reload, background sleep and midnight finish rule', () => {
  const startMs = new Date(2026, 11, 22, 23, 50, 0).getTime()
  let s = createFocusState(25, 'Late reading')
  s = startFocus(s, startMs)
  assert.equal(s.status, 'running')

  // Pause after 5 minutes
  s = pauseFocus(s, startMs + 5 * 60 * 1000)
  assert.equal(s.status, 'paused')
  assert.equal(s.remaining, 20 * 60)

  // Resume and let it span midnight (23:55 + 20m = 00:15 next day)
  const resumeMs = new Date(2026, 11, 22, 23, 55, 0).getTime()
  s = startFocus(s, resumeMs)
  const finishMs = new Date(2026, 11, 23, 0, 20, 0).getTime()
  const { next, justCompleted } = evaluateFocusTick(s, finishMs)
  assert.equal(next.status, 'completed')
  assert.equal(justCompleted.minutes, 25)
  assert.equal(justCompleted.dateKey, '2026-12-23')

  const reset = resetFocus(next, 25, 'work')
  assert.equal(reset.status, 'idle')
  assert.equal(reset.remaining, 1500)
})

test('Insights review, experiments and Week in bloom compute accurately without inventing data', () => {
  let db = fresh()
  db = updateDay(db, todayKey, { sleep: 9, focus: 25 })
  db = updateDay(db, dateKey(shift(now, -2)), { sleep: 7 })
  // Middle day is missing

  const rev = buildWeeklyReview(db, now, 'rolling')
  assert.equal(rev.current.avgSleep, 8)
  assert.equal(rev.current.sleepDays, 2)
  assert.equal(rev.canCompare, false) // prior 7 days have 0 logged days

  const expRes = evaluateExperiment(db, {
    outcome: 'sleep',
    baselineStart: dateKey(shift(now, -14)),
    baselineEnd: dateKey(shift(now, -8)),
    trialStart: dateKey(shift(now, -7)),
    trialEnd: todayKey,
    minDays: 3,
  })
  assert.equal(expRes.sufficient, false)

  const bloom = weekInBloomPoints(db, now)
  assert.equal(bloom.length, 7)
  assert.equal(bloom[6].hasFocus, true)
  assert.equal(bloom[5].recorded, false)
})
