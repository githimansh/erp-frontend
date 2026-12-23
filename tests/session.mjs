import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'

const browser = await chromium.launch({channel: 'chrome', headless: true})
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(12000)
  let signedRequest = false
  await page.route(process.env.ERP_API + '/**', async route => {
    const request = route.request()
    assert.ok(new URL(request.url()).pathname.startsWith('/api/v1.0/'))
    if (request.url().endsWith('/login')) {
      assert.equal(request.headers().authorization, undefined)
      const now = Date.now()/1000
      const payload = Buffer.from(JSON.stringify({iat: now, exp: now+60, sub:'sample@example.invalid'})).toString('base64url')
      return route.fulfill({json:{token:'fixture.'+payload+'.fixture',role:'ROLE_ADMIN'}})
    }
    signedRequest ||= request.headers().authorization?.startsWith('Bearer fixture.')
    await route.fulfill({status:401,json:{}})
  })
  await page.goto(process.env.ERP_WEB + '/dashboard')
  await page.fill('#email','sample@example.invalid')
  await page.fill('#password','fixture')
  await page.getByRole('button',{name:'Sign in'}).click()
  await page.waitForURL('**/login')
  await page.locator('#email').waitFor()
  assert.ok(signedRequest)
  assert.ok(await page.evaluate(() => !localStorage.token && !localStorage.role))
  console.log('Protected route and 401 logout passed')
} finally {
  await browser.close()
}
