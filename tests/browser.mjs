// Runs against a preview or deployed site using an isolated, disposable profile.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { chromium } from 'playwright-core'
import { validate } from '../src/model.js'
import { checkLocalTime } from './timezones.mjs'

const base = process.argv[2] || 'http://127.0.0.1:4379/'
const browser = await chromium.launch({ channel: process.argv[3] || 'msedge' })
const errors = []
const p = await browser.newPage({
  viewport: { width: 1440, height: 950 },
  timezoneId: 'Asia/Kolkata',
  reducedMotion: 'reduce',
})
p.setDefaultTimeout(6000)
p.on('pageerror', (e) => {
  console.error(e)
  errors.push(e.message)
})
p.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
p.on('response', (r) => {
  if (r.status() >= 400) errors.push([r.url(), r.status()])
})
const btn = (name) => p.getByRole('button', { name, exact: true })
const click = async (name) => {
  await btn(name).click()
}
const link = (name) => p.getByRole('link', { name, exact: true }).click()
const field = (name) => p.locator('dialog [name="' + name + '"]')
const data = () =>
  p.evaluate(() => JSON.parse(localStorage.getItem('daynity-v1')))
const download = async (name) => {
  const [file] = await Promise.all([p.waitForEvent('download'), click(name)])
  return fs.readFileSync(await file.path(), 'utf8')
}
const route = async (hash, selector) => {
  await p.goto(base + '#' + hash)
  await p.waitForSelector(selector)
}
try {
  await checkLocalTime(browser, base)
  await p.goto(base)
  await p.waitForSelector('.marketing')
  assert.equal(await p.locator('dialog[open]').count(), 0)
  await p.evaluate(() => document.fonts.ready)
  assert.equal(await p.title(), 'Daynity — Life, One Day at a Time')
  const initialScene = await p.locator('.app').getAttribute('data-scene')
  const nextScene = { meadow: 'coast', coast: 'alpine', alpine: 'meadow' }[
    initialScene
  ]
  await click('Next scene')
  await p.waitForSelector(`.view[src*="${nextScene}"]`)
  await click('Previous scene')
  await p.waitForSelector(`.app[data-scene="${initialScene}"]`)
  await click('Pause decorative motion')
  await click('Resume decorative motion')
  await click('Add glass')
  await click('Guided tour')
  await click('Next')
  await click('Next')
  await click('Finish')
  await p.waitForSelector('.today')
  assert.equal(await p.locator('dialog[open]').count(), 0)
  await click('Quick log')
  await p.locator('dialog textarea').fill('water 2 + note demo')
  await click('Save selected entries')
  await link('Start my day')
  await p.waitForFunction(() => !document.querySelector('.notice'))
  assert.equal((await data()).profile.name, '')
  assert.deepEqual((await data()).days, {})
  const welcome = p.getByRole('dialog', { name: 'Welcome to Daynity' })
  await welcome.waitFor()
  const firstName = welcome.getByLabel('What should we call you?')
  await p.waitForSelector('input[name="firstName"]:focus')
  await firstName.fill('    ')
  assert.equal(await btn('Continue').isDisabled(), true)
  await firstName.fill('  Sam  ')
  await firstName.press('Enter')
  await welcome.waitFor({ state: 'hidden' })
  assert.equal(await p.locator('.banner h1 em').innerText(), 'Sam')
  await p.reload()
  await p.waitForSelector('.today')
  assert.equal(await welcome.count(), 0)
  assert.equal((await data()).profile.name, 'Sam')
  assert.deepEqual((await data()).days, {})

  const guest = await browser.newPage({ viewport: { width: 320, height: 640 } })
  try {
    await guest.goto(base)
    await guest.getByRole('link', { name: 'Open dashboard' }).click()
    const prompt = guest.getByRole('dialog', { name: 'Welcome to Daynity' })
    await prompt.waitFor()
    assert.ok(await prompt.evaluate((el) => el.scrollWidth <= el.clientWidth))
    await prompt.getByRole('button', { name: 'Skip' }).click()
    await prompt.waitFor({ state: 'hidden' })
    await guest.reload()
    await guest.waitForSelector('.today')
    assert.equal(await prompt.count(), 0)
    assert.equal(await guest.locator('.banner h1 em').count(), 0)
  } finally {
    await guest.close()
  }
  console.log(
    'First visit, name validation, greeting, mobile skip and reload passed',
  )
  console.log(
    'Landing, scene controls, sandbox, tour and demo isolation passed',
  )
  await click('Add habit')
  await field('label').fill('Water plants')
  await click('Save habit')
  await p.getByRole('checkbox', { name: 'Water plants' }).click()
  await click('Add glass')
  await click('Bedtime')
  await click('Save sleep (7.5h)')
  await click('Log steps')
  await field('steps').fill('4500')
  await click('Save steps')
  await click('Add expense')
  await field('desc').fill('=Tea')
  await field('amount').fill('42.50')
  await click('Save expense')
  await p.getByLabel('Journal entry').fill('Test note')
  await click('Sections')
  await p.getByLabel('Tags (comma separated)').fill('test, walk')
  await click('Write a future letter')
  await field('deliverOn').fill('2099-01-02')
  await field('title').fill('Remember')
  await field('body').fill('A sample letter')
  await click('Seal letter locally')
  await p.keyboard.press('Control+k')
  await p
    .locator('dialog textarea')
    .fill('steps +500 + water 2 + task Test 10m + note Walk')
  await click('Save selected entries')
  await p.reload()
  await p.waitForSelector('.today')
  const snapshot = await data()
  assert.ok(validate(snapshot))
  const d = Object.values(snapshot.days)[0]
  assert.deepEqual(
    [
      d.habits.at(-1).done,
      d.water,
      d.sleep,
      d.steps,
      d.expenses[0].cents,
      d.note,
      d.journalMeta.tags,
    ],
    [true, 3, 7.5, 5000, 4250, 'Test note\nWalk', ['test', 'walk']],
  )
  await click('Customize')
  await click('Personal')
  assert.equal(await p.getByPlaceholder('Your name').inputValue(), 'Sam')
  await p.getByPlaceholder('Your name').fill('Sample')
  await p.getByLabel('Birthday (optional)').fill('2001-05-14')
  await click('Golden Coast')
  await click('Widgets')
  for (const name of [
    'Tasks & Timeline',
    'Savings & Budgets',
    'Week in bloom',
    'Routines',
    '20-minute fit',
    'Check-in',
  ])
    await p.getByRole('checkbox', { name: new RegExp('^' + name) }).check()
  await p.getByLabel('Tracker name').fill('Tea')
  await click('Add tracker')
  await click('Move Water up')
  await click('Save changes')
  assert.equal(await p.locator('.banner h1 em').innerText(), 'Sample')
  await click('Increase Tea')
  await click('Budget')
  await click('Save budget')
  await click('+ Goal')
  await field('name').fill('Books')
  await field('target').fill('2500')
  await click('Create goal')
  await click(/Add .*500/)
  await click('Undo last')
  await click('Student template')
  await p.locator('.routines-card [role=checkbox]').first().click()
  await p.getByLabel('Quick add task').fill('Write notes')
  await click('Add task')
  await click('Timeline')
  for (const title of ['Read', 'Study']) {
    await click('Add timeline block')
    await field('title').fill(title)
    await click('Add to timeline')
  }
  await click('Move Study up')
  await p.locator('.banner').getByText('Morning check-in').click()
  await p.getByLabel('Today’s intention').fill('Learn')
  await click('Save morning plan')
  await p.locator('.banner').getByText('Evening review').click()
  await p.getByLabel(/Note to tomorrow/).fill('Rest')
  await click('Close today')
  await p.locator('.banner').getByText('Take it easy').click()
  await click('Confirm lighter day')
  await click('Postcard')
  const card = await download('Download postcard')
  assert.ok(card.includes('RHLIVERSE') && !card.includes('Test note'))
  if (await p.locator('dialog[open]').count()) await click('Close')
  console.log(
    'Widgets, expenses, journal, planning, routines, check-ins, postcard and settings passed',
  )
  await click('Customize')
  await click('Data')
  const json = await download('Download JSON backup')
  assert.ok(validate(JSON.parse(json)))
  await click('Export Expenses CSV')
  const csv = await download('Confirm CSV download')
  assert.ok(csv.includes("'=Tea"))
  const restore = (content) =>
    p.locator('input[type=file]').setInputFiles({
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(content),
    })
  await restore('{}')
  await p.getByRole('alert').waitFor()
  await restore(json)
  await click('Merge into current')
  await click('Add glass')
  await click('Customize')
  await click('Data')
  await restore(json)
  p.once('dialog', (d) => d.accept())
  await click('Replace all')
  await p.waitForSelector('dialog', { state: 'hidden' })
  assert.deepEqual(await data(), JSON.parse(json))
  await p.reload()
  await p.waitForSelector('.app[data-scene="coast"] .today')
  assert.deepEqual(await data(), JSON.parse(json))
  console.log(
    'JSON validation, merge, confirmed replace, CSV and persistence passed',
  )
  await link('Insights')
  await click('1y')
  assert.equal(await p.locator('.chart .column').count(), 365)
  await click('Show accessible table')
  assert.equal(await p.locator('tbody tr').count(), 365)
  await click('Show chart view')
  for (const span of ['90d', '30d', 'Custom', '7d']) await click(span)
  await p.getByLabel('Chart metric').selectOption('sleep')
  await click('Previous day')
  await click('Next day')
  await click('Edit this day’s record')
  await field('steps').fill('3000')
  await click('Save correction')
  await click('Undo last day edit')
  await click('Previous day')
  await click('Edit this day’s record')
  await field('steps').fill('2000')
  await click('Save correction')
  await click('Undo last day edit')
  assert.deepEqual((await data()).days, JSON.parse(json).days)
  await click('This week')
  await click('This month')
  await click('+ New')
  await field('title').fill('Test')
  await click('Create experiment')
  await link('Focus')
  await p.getByLabel('Focus task').fill('Read')
  await click('Start focus')
  await p.reload()
  await click('Pause')
  await click('Reset timer')
  await click('Stopwatch')
  await click('Start stopwatch')
  await click('Pause')
  await click('Timer')
  await p.getByLabel('Park a distraction').fill('Walk')
  await click('Park thought')
  await click('Send to Tasks')
  await click('Ambient sound')
  await p.getByLabel('Ambient volume').press('ArrowRight')
  await click('Ambient sound')
  await link('Dashboard')
  assert.equal((await data()).tasks.at(-1).title, 'Walk')
  console.log(
    'Insights ranges, edits, experiment, timer reload, stopwatch, parking and sound controls passed',
  )
  await route('demo/today', '.today')
  await click('Quick log')
  await click('Search')
  await p.getByPlaceholder('Type to search...').fill('journal')
  await click(/Widget.*Journal/)
  await p.waitForFunction(() =>
    document.activeElement.classList.contains('journal'),
  )
  await click('Quick log')
  await click('Search')
  await click(/Open Insights/)
  await p.waitForURL('**/#demo/insights')
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    await p.setViewportSize({ width, height: width < 600 ? 844 : 960 })
    for (const [hash, selector] of [
      ['home', '.marketing'],
      ['demo/today', '.today'],
      ['demo/insights', '.insights'],
      ['demo/focus', '.focus'],
    ]) {
      await route(hash, selector)
      if (width === 320 && hash === 'home') {
        await click('Menu')
        await link('FAQ')
        await p.waitForURL('**/#faq')
      }
      const issues = await p.evaluate(() =>
        [
          ...document.querySelectorAll(
            'html,.scenery,.card,.pills,.dashboard,.navtools,.dashnav,.hero-copy',
          ),
        ]
          .filter((e) => e.scrollWidth > e.clientWidth + 2)
          .map((e) => e.className || e.tagName),
      )
      assert.deepEqual(issues, [], hash + ' @ ' + width + ': ' + issues)
      assert.match(await p.locator('footer').innerText(), /Made by RHLIVERSE/i)
      if (hash === 'demo/today') {
        await click('Customize')
        await click('Personal')
        await click('Close')
      }
    }
    console.log(width + 'px passed')
  }
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await p.context().setOffline(true)
  await p.reload()
  await p.waitForSelector('.focus')
  await link('Dashboard')
  await p.waitForSelector('.today')
  assert.deepEqual(errors, [])
  console.log(
    'Cached offline reload passed. No console errors, page exceptions or failing HTTP responses.',
  )
} finally {
  await browser.close()
}
