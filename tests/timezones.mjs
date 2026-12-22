import assert from 'node:assert/strict'

const instant = new Date('2026-06-15T03:15:00Z')
const normalize = (text) => text.replace(/\s+/g, ' ').trim().toLowerCase()

export async function checkLocalTime(browser, base) {
  for (const [timezoneId, locale, day, time, greeting, scene] of [
    [
      'America/Los_Angeles',
      'en-US',
      '2026-06-14',
      '08:15 pm',
      'Good evening',
      'alpine',
    ],
    [
      'America/New_York',
      'en-US',
      '2026-06-14',
      '11:15 pm',
      'Good night',
      'alpine',
    ],
    ['Asia/Kolkata', 'en-GB', '2026-06-15', '08:45', 'Good morning', 'meadow'],
    [
      'Asia/Kathmandu',
      'en-GB',
      '2026-06-15',
      '09:00',
      'Good morning',
      'meadow',
    ],
    ['Asia/Tokyo', 'en-GB', '2026-06-15', '12:15', 'Good afternoon', 'coast'],
  ]) {
    const page = await browser.newPage({
      timezoneId,
      locale,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    })
    page.setDefaultTimeout(8000)
    const button = (name) => page.getByRole('button', { name, exact: true })
    const clock = page.locator('.banner time')
    const header = page.locator('.banner h1')
    const date = page.locator('.banner .date')
    const backdrop = page.locator('.app')
    const readDays = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('daynity-v1')).days)
    const addGlass = async (key) => {
      await button('Add glass').click()
      await page.waitForFunction(
        (day) =>
          JSON.parse(localStorage.getItem('daynity-v1')).days[day]?.water === 1,
        key,
      )
    }
    try {
      await page.clock.setFixedTime(instant)
      await page.goto(base + '#today')
      await page.locator('input[name="firstName"]').fill('Mia')
      await button('Continue').click()
      await header.locator('em').waitFor()
      assert.equal(normalize(await clock.innerText()), time, timezoneId)
      assert.ok((await date.innerText()).includes(day.slice(-2)), timezoneId)
      assert.equal(await header.textContent(), greeting + ', Mia.')
      assert.equal(await backdrop.getAttribute('data-scene'), scene)
      await addGlass(day)
      assert.equal(normalize((await readDays())[day].waterLogs[0].ts), time)
      if (timezoneId === 'Asia/Kolkata') {
        await page.clock.setFixedTime(new Date('2026-06-15T18:29:59Z'))
        await clock.getByText('23:59').waitFor()
        await page.clock.setFixedTime(new Date('2026-06-15T18:30:01Z'))
        await clock.getByText('00:00').waitFor()
        assert.match(await date.innerText(), /16 June/i)
        assert.equal(await header.textContent(), 'Good night, Mia.')
        assert.equal(await backdrop.getAttribute('data-scene'), 'alpine')
        assert.ok(await button('Remove glass').isDisabled())
        await addGlass('2026-06-16')
        assert.equal((await readDays())[day].water, 1)
        await button('Customize').click()
        await button('Personal').click()
        await page.getByLabel('Clock format').selectOption('12')
        await button('Golden Coast').click()
        await button('Save changes').click()
        await page.reload()
        assert.equal(normalize(await clock.innerText()), '12:00 am')
        assert.equal(await backdrop.getAttribute('data-scene'), 'coast')
        await button('Customize').click()
        await page.getByLabel('Auto-switch scene by local time').check()
        await button('Personal').click()
        await page.getByLabel('Clock format').selectOption('24')
        await button('Save changes').click()
        await clock.getByText('00:00').waitFor()
        assert.equal(await backdrop.getAttribute('data-scene'), 'alpine')
        await page.clock.setFixedTime(new Date('2026-06-16T00:30:00Z'))
        await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
        await clock.getByText('06:00').waitFor()
        assert.equal(await backdrop.getAttribute('data-scene'), 'meadow')
      }
      console.log(timezoneId + ' local clock, greeting, scene and day passed')
    } finally {
      await page.close()
    }
  }
}
