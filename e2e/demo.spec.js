import { test, expect } from '@playwright/test'

// Every test starts from a clean device, in English. `user` seeds a signed-in console session
// (boot.js clears saved state when the stored version is missing, so the version is set too).
async function setup(page, user = 'admin') {
  await page.addInitScript((u) => {
    try {
      localStorage.setItem('mpc-demo-lang', 'en')
      localStorage.setItem('mpc-demo-ver', '3')
      if (u) localStorage.setItem('mpc-demo-user', JSON.stringify({ u, at: Date.now() }))
    } catch { /* ignore */ }
  }, user)
}
const ready = (page) => page.waitForFunction(() => !!document.querySelector('#app')?.__vue_app__?.config.globalProperties.$pinia._s.get('chain'))
const pin = async (page, digits = '1234') => { for (const d of digits) await page.locator('.keypad button', { hasText: new RegExp('^' + d + '$') }).click() }
const tab = (page, name) => page.locator('.tabbar button', { hasText: name })

test.describe('public pages and the phone', () => {
  test.beforeEach(({ page }) => setup(page, null))

  test('portal shows the three apps and starts the guided tour', async ({ page }) => {
    await page.goto('/#/')
    await expect(page.locator('.appcard')).toHaveCount(3)
    await page.getByRole('button', { name: /Guided tour/ }).click()
    await expect(page.getByRole('dialog', { name: /Guided tour/ })).toBeVisible()
    await expect(page.getByRole('dialog')).toContainText('signed you in')
    await page.getByRole('button', { name: 'Next' }).click()
    await expect(page).toHaveURL(/#\/story/)
  })

  test('console needs a sign-in; wrong password is refused, right one opens it, sign-out returns', async ({ page }) => {
    await page.goto('/#/overview')
    await expect(page).toHaveURL(/#\/login/)
    await page.getByLabel('Username').fill('auditor')
    await page.getByLabel('Password').fill('nope')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.getByRole('alert')).toContainText('Wrong username or password')
    await page.getByLabel('Password').fill('demo123')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(/#\/overview/)
    await expect(page.locator('.userchip')).toContainText('Dedi')
    await expect(page.locator('.vnav')).not.toContainText('Node apps')
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page).toHaveURL(/#\/login/)
  })

  test('phone home screen shows the six stakeholder apps and opens one', async ({ page }) => {
    await page.goto('/#/phone')
    await expect(page.locator('.appicon')).toHaveCount(6)
    await page.locator('.appicon[data-app="mutu"]').click()
    await expect(page).toHaveURL(/#\/phone\/mutu/)
    await expect(page.locator('.persona')).toContainText('Extension officer')
    await page.getByRole('button', { name: 'Home' }).click()
    await expect(page.locator('.appicon')).toHaveCount(6)
  })

  test('Tani: persona sign-in, PIN, Today next step, register a plot, plain status', async ({ page }) => {
    await page.goto('/#/phone/tani?reset=1')
    await expect(page.locator('.persona')).toContainText('Registers members')
    await page.locator('.person', { hasText: 'Tani Maju' }).click()
    await pin(page, '1111')
    await expect(page.getByRole('alert')).toContainText('Wrong PIN')
    await expect(page.getByRole('alert')).toHaveCount(0)
    await pin(page)
    await page.getByRole('button', { name: 'Skip' }).click() // first-run guide
    await expect(page.locator('.todaycard')).toContainText('Register the first plot')
    await tab(page, 'Lots').click()
    await page.getByRole('button', { name: /Register/i }).first().click()
    await expect(page.locator('.lotcard .mono').first()).toContainText('MPC-')
    await expect(page.locator('.lotcard .badge').first()).toContainText(/Saved on this phone|village node|chain/)
    await expect(page.locator('.jsteps').first()).toBeVisible()
  })

  test('airplane mode shows the offline banner and the way back', async ({ page }) => {
    await page.goto('/#/phone/tani?reset=1')
    await page.locator('.person', { hasText: 'Pak Budi' }).click()
    await page.locator('.keypad .ghost').first().click()
    await page.getByRole('button', { name: 'Skip' }).click()
    await page.getByRole('button', { name: 'Toggle network' }).click()
    await expect(page.locator('.netbar')).toBeVisible()
    await page.locator('.netbar button').click()
    await expect(page.locator('.netbar')).toHaveCount(0)
  })

  test('Tani tools: sample tree scan detects palms', async ({ page }) => {
    await page.goto('/#/phone/tani?reset=1')
    await page.locator('.person', { hasText: 'Pak Budi' }).click()
    await page.locator('.keypad .ghost').first().click()
    await page.getByRole('button', { name: 'Skip' }).click()
    await page.locator('.toolgrid button', { hasText: 'Scan trees' }).click()
    await page.getByRole('button', { name: 'Use a sample' }).click()
    await page.getByRole('button', { name: /Analyze/ }).click()
    await expect(page.locator('.kvt')).toContainText('Palms detected')
  })

  test('two phones side by side and the missions panel', async ({ page }) => {
    await page.goto('/#/phone')
    await page.getByLabel('Two phones').check()
    await expect(page.locator('.phoneframe')).toHaveCount(2)
    await page.getByRole('button', { name: /Demo missions/ }).first().click()
    await expect(page.locator('.mlist li')).toHaveCount(7)
  })

  test('Angkut: the driver pairs with the IoT gateway', async ({ page }) => {
    await page.goto('/#/phone/angkut?reset=1')
    await page.locator('.person', { hasText: 'Indragiri river barge' }).click()
    await page.locator('.keypad .ghost').first().click()
    await page.getByRole('button', { name: 'Skip' }).click()
    await expect(page.locator('.todaycard')).toContainText('No load yet')
    await tab(page, 'Device').click()
    await page.getByRole('button', { name: /Pair the device/ }).click()
    await expect(page.locator('.badge', { hasText: 'Paired' })).toBeVisible({ timeout: 8000 })
    await expect(page.locator('.lotcard')).toContainText('Firmware')
  })

  test('Pindai: public scan shows a verdict and a map without any account', async ({ page }) => {
    await page.goto('/#/phone/pindai')
    await ready(page)
    await page.waitForFunction(() => document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('chain').lotIds.length > 0, null, { timeout: 30000 })
    await page.getByRole('button', { name: 'Skip' }).click()
    await page.getByRole('button', { name: 'Simulate scan' }).click()
    await expect(page.locator('.verdictcard')).toBeVisible()
    await expect(page.locator('.leaflet-container')).toBeVisible()
  })

  test('airplane: Riau flow, the lot is tracked on its river route', async ({ page }) => {
    await page.goto('/#/scan')
    await ready(page)
    const lot = await page.evaluate(() => {
      const c = document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('chain')
      c.rt.autopilot = false
      const id = c.registerPlot('COOP-21')
      c.harvest(id, 900)
      return id
    })
    await page.locator('#sl').selectOption(lot)
    await page.getByRole('button', { name: 'Open the lot passport' }).click()
    await expect(page).toHaveURL(new RegExp('#/v/' + lot))
    await expect(page.getByRole('heading', { name: 'Position and trail' })).toBeVisible()
    await page.getByRole('button', { name: 'Track the full trip' }).click()
    await expect(page.locator('.badge', { hasText: 'River barge' })).toBeVisible()
    await page.getByRole('button', { name: /Play/ }).click()
    await expect(page.locator('.timeline li.ok').first()).toBeVisible()
  })

  test('?reset=1 clears the saved phone sign-in', async ({ page }) => {
    await page.goto('/#/phone/tani')
    await page.evaluate(() => localStorage.setItem('mpc-demo-me-A-tani', 'COOP-05'))
    await page.goto('/#/phone/tani?reset=1')
    await page.reload()
    await expect(page.locator('.persona')).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('mpc-demo-me-A-tani'))).toBeFalsy()
  })
})

test.describe('console and organisation consoles', () => {
  test('organisation accounts land on their own console', async ({ page }) => {
    await setup(page, null)
    await page.goto('/#/login')
    await page.getByLabel('Username').fill('gov')
    await page.getByLabel('Password').fill('demo123')
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page).toHaveURL(/#\/org\/government/)
    await expect(page.locator('.orgbanner')).toContainText('Government')
    await expect(page.locator('.stat').first()).toBeVisible()
  })

  test.describe('as admin', () => {
    test.beforeEach(({ page }) => setup(page, 'admin'))

    test('role switcher hides pages, search finds a page, API explorer answers', async ({ page }) => {
      await page.goto('/#/overview')
      await page.getByLabel('View as').selectOption('buyer')
      await expect(page.locator('.vnav')).not.toContainText('Blockchain')
      await expect(page.locator('.vnav')).toContainText('Verifier')
      await page.getByLabel('View as').selectOption('admin')
      await page.getByPlaceholder(/Search/).fill('privacy')
      await page.locator('.sitem').first().click()
      await expect(page).toHaveURL(/#\/privacy/)
      await page.goto('/#/api')
      await page.getByRole('button', { name: 'Send' }).click()
      await expect(page.locator('.code')).toContainText('[')
    })

    test('map has layers and both regions', async ({ page }) => {
      await page.goto('/#/map')
      await expect(page.locator('.leaflet-container')).toBeVisible()
      await page.locator('#mreg').selectOption('riau')
      await expect(page.locator('.leaflet-control-layers')).toBeVisible()
    })

    test('organisation hub lists six consoles; validators, Cartenz, SOE and village open', async ({ page }) => {
      await page.goto('/#/org')
      await expect(page.locator('.appcard')).toHaveCount(6)
      await page.goto('/#/org/validators')
      await expect(page.locator('.card', { hasText: 'Cartenz Technology' }).first()).toBeVisible()
      await expect(page.locator('table').first()).toBeVisible()
      await page.goto('/#/org/cartenz')
      await expect(page.locator('.orgbanner')).toContainText('Cartenz')
      await expect(page.getByRole('heading', { name: 'Participant registry' })).toBeVisible()
      await page.goto('/#/org/soe')
      await expect(page.locator('.orgbanner')).toContainText('State-owned')
      await page.goto('/#/org/village')
      await page.locator('#vreg').selectOption('riau')
      await expect(page.locator('.devbar')).toContainText('Tanah Merah')
    })

    test('node apps: gateway console, lab and port open for both regions', async ({ page }) => {
      await page.goto('/#/nodes')
      await expect(page.locator('.appcard')).toHaveCount(5)
      await page.goto('/#/nodes/transport')
      await page.locator('#nreg').selectOption('riau')
      await expect(page.locator('.devcard').first()).toContainText('Vehicle gateway')
      await expect(page.locator('.devcard').first()).toContainText('Data path')
      await page.goto('/#/nodes/lab')
      await page.locator('#nreg').selectOption('riau')
      await expect(page.locator('.devbar')).toContainText('Pekanbaru')
      await page.goto('/#/nodes/port')
      await expect(page.locator('.devcard')).toContainText('Arrivals')
    })

    test('data requests: approval, SQL, a tampered copy is caught, then Mongo and chain', async ({ page }) => {
      await page.goto('/#/data-request')
      await ready(page)
      await page.waitForFunction(() => document.querySelector('#app').__vue_app__.config.globalProperties.$pinia._s.get('chain').summary.anchored > 3, null, { timeout: 60000 })
      await page.getByLabel('Purpose of the request').fill('audit of lots by region')
      await page.getByRole('button', { name: 'Submit request' }).click()
      await expect(page.locator('.badge', { hasText: 'Waiting for approval' })).toBeVisible()
      await page.getByRole('button', { name: 'Approve' }).click()
      await page.getByRole('button', { name: /Run/ }).click()
      await expect(page.locator('.tablewrap table')).toBeVisible({ timeout: 30000 })
      await expect(page.locator('.integrity')).toContainText('matches')
      await page.getByRole('button', { name: /Alter the database copy/ }).click()
      await expect(page.locator('.integrity')).toContainText('does NOT match')
      await page.getByRole('button', { name: /Re-sync/ }).click()
      await expect(page.locator('.integrity')).toContainText('matches')
      await page.locator('#dsrc').selectOption('mongo')
      await page.getByLabel('Purpose of the request').fill('lots over 500 kg in Riau')
      await page.getByRole('button', { name: 'Submit request' }).click()
      await page.getByRole('button', { name: 'Approve' }).first().click()
      await page.getByRole('button', { name: /Run/ }).first().click()
      await expect(page.locator('.integrity')).toContainText('matches')
      await page.locator('#dsrc').selectOption('chain')
      await page.getByLabel('Purpose of the request').fill('verified events')
      await page.getByRole('button', { name: 'Submit request' }).click()
      await page.getByRole('button', { name: 'Approve' }).first().click()
      await page.getByRole('button', { name: /Run/ }).first().click()
      await expect(page.locator('.tablewrap')).toContainText('verified on chain')
    })
  })
})
