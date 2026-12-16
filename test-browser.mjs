// Suíte opcional. Requer Playwright e servidor local ativo. Veja README.md.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const base = 'http://localhost:' + (process.env.PORT || 4174)
const offline = new URL('Offline.html', import.meta.url).href
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
const violations = []
const errors = []
async function audit(page, step) {
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    'Rolagem horizontal em ' + step
  )
  if (!process.env.AXE) return
  const scan = await page.evaluate(async () => {
    const result = await window.axe.run()
    return result.violations.map((v) => [v.id, v.nodes.map((n) => n.target + ' ' + n.failureSummary)])
  })
  if (scan.length) violations.push({ step, scan })
}
async function visit(url, width, options = {}) {
  const page = await browser.newPage({
    viewport: { width, height: width < 500 ? 844 : 768 },
    reducedMotion: 'reduce',
    bypassCSP: Boolean(process.env.AXE),
    ...options
  })
  page.setDefaultTimeout(5000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().includes('Failed to load resource')) errors.push(msg.text())
  })
  page.on('request', (req) => {
    if (req.url() !== new URL(url).href && (url === offline || req.url() !== base + '/ghost'))
      errors.push('Requisição inesperada em ' + url)
  })
  await page.goto(url)
  if (process.env.AXE)
    await page.addScriptTag({ content: readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8') })
  await page.locator('#screen.ready').waitFor()
  return page
}
async function motion() {
  const p = await visit(offline, 390, { reducedMotion: 'no-preference', hasTouch: true })
  const figure = p.locator('#screen canvas.figure')
  const box = await figure.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  const coverage = async () =>
    figure.evaluate((c) => {
      const region = Math.round(c.width * 0.12)
      const pos = (c.width - region) / 2
      const rgba = c.getContext('2d').getImageData(pos, pos, region, region).data
      let solid = 0
      for (let i = 3; i < rgba.length; i += 4) if (rgba[i] >= 128) solid++
      return solid / (region * region)
    })
  async function until(check, message) {
    const limit = Date.now() + 4000
    while (Date.now() < limit) {
      if (await check()) return
      await p.evaluate(() => new Promise(requestAnimationFrame))
    }
    assert.fail(message)
  }
  const snapshot = () => figure.evaluate((c) => c.toDataURL())
  const touchAction = () =>
    p.locator('#screen img:first-child').evaluate((el) => getComputedStyle(el).touchAction)
  assert.equal(await touchAction(), 'none')
  assert((await coverage()) > 0.98)
  await p.mouse.move(x, y)
  await until(async () => (await coverage()) < 0.93, 'Sem reação ao mouse')
  await p.mouse.move(5, 5)
  await until(async () => (await coverage()) > 0.98, 'Sem recomposição após o mouse')
  await p.touchscreen.tap(x, y)
  await until(async () => (await coverage()) < 0.93, 'Sem reação ao toque')
  await p.click('#motion')
  const paused = await snapshot()
  await p.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  )
  assert((await snapshot()) === paused)
  await p.click('#motion')
  await until(async () => (await snapshot()) !== paused, 'Sem retomada do movimento')
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.locator('#motion').waitFor({ state: 'hidden' })
  assert.equal(await touchAction(), 'auto')
  assert((await coverage()) > 0.98)
  const reduced = await snapshot()
  const current = await figure.boundingBox()
  await p.touchscreen.tap(current.x + current.width / 2, current.y + current.height / 2)
  assert((await snapshot()) === reduced)
  await p.close()
  console.log('OK • animação offline, gesto, retorno, pausa e movimento reduzido')
}
async function routes(url, width) {
  const p = await visit(url, width)
  const click = (sel) => p.locator(sel).click()
  const act = (a) => click('[data-act="' + a + '"]')
  const expect = (title) => p.getByRole('heading', { name: title, exact: true }).waitFor()
  await audit(p, 'Início ' + width)
  await act('guide')
  await audit(p, 'Ajuda')
  await p.keyboard.press('Escape')
  assert.equal(await p.evaluate(() => document.activeElement.dataset.act), 'guide')
  await act('compare')
  await click('[data-act=select][data-val=dial]')
  assert.equal(await p.locator('#caption').innerText(), 'Ghost Dial')
  await p.selectOption('#svc', 'Projetos')
  await click('#panel [data-val=Discord]')
  for (const method of ['key', 'dial', 'sub', 'fixed'])
    for (const alternative of [false, true]) {
      await click('#panel [data-val="' + method + '"]')
      await act('issue')
      await act('auth')
      if (!alternative) await audit(p, method + ' ' + width)
      if (method === 'key' || method === 'dial') {
        if (!alternative) {
          await act('invalid')
          await expect('Acesso recusado')
          await act('auth')
        }
        if (method === 'dial') {
          const numbers = (await p.locator('.sequence').innerText()).match(/[1-8]/g)
          assert.equal(new Set(numbers).size, 3)
          await p.keyboard.press('8')
          await act('resetDial')
          if (alternative) numbers.reverse()
          for (const number of numbers) {
            if (alternative) await click('#digits [data-val="' + number + '"]')
            else await p.keyboard.press(number)
          }
        } else if (alternative) await click('[data-act=route][data-val="1"]')
        await act('sign')
      } else if (method === 'sub') {
        await p
          .locator('.rules button')
          .nth(alternative ? 1 : 0)
          .click()
        for (const value of ['J', 'A', 'D', 'S']) await click('[data-act=swap][data-val="' + value + '"]')
        await act('verify')
      } else {
        await p.fill('#pwd', alternative ? 'ninja' : 'garagem')
        await p.press('#pwd', 'Enter')
      }
      await expect('Acesso autorizado')
      assert.match(await p.locator('#panel').innerText(), alternative ? /Ninja/ : /Carro/)
      await act('replay')
      if (method === 'sub') await act('verify')
      await expect('Acesso recusado')
      await act('start')
    }
  await click('#panel [data-val=key]')
  await act('issue')
  await act('technical')
  assert.match(await p.locator('dialog').innerText(), url === offline ? /Nesta aba/ : /Servidor/)
  await act('close')
  await act('cancel')
  await expect('Solicitar acesso')
  await act('history')
  await p.locator('dialog').getByText('Pedido cancelado').waitFor()
  await act('clear')
  assert.match(await p.locator('dialog').innerText(), /Nenhuma solicitação/)
  await act('close')
  await p.clock.install()
  await act('issue')
  await act('auth')
  await p.clock.fastForward(61000)
  await expect('Código expirado')
  await p.close()
  console.log(
    'OK • ' +
      (url === offline ? 'offline' : 'HTTP') +
      ' • 4 métodos, 2 rotas, recusa, reuso, cancelamento, histórico e expiração'
  )
}
async function passkey() {
  const p = await visit(base, 1280)
  const cdp = await p.context().newCDPSession(p)
  await cdp.send('WebAuthn.enable')
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true
    }
  })
  for (const a of ['options', 'enroll']) await p.click('[data-act=' + a + ']')
  await p.locator('#signoption').filter({ hasText: 'Passkey de teste' }).waitFor()
  await p.click('[data-act=issue]')
  await p.click('[data-act=auth]')
  await p.click('[data-act=sign]')
  await p.getByRole('heading', { name: 'Acesso autorizado' }).waitFor()
  await p.close()
  console.log('OK • cadastro e assinatura com autenticador virtual ES256')
}
async function networkFailure() {
  const p = await visit(base, 390)
  const act = (a) => p.click('[data-act=' + a + ']')
  await act('issue')
  await act('auth')
  await p.route('**/ghost', (route) => route.abort('internetdisconnected'))
  await act('sign')
  await p.getByRole('heading', { name: 'Acesso recusado' }).waitFor()
  await act('cancel')
  await p.getByRole('heading', { name: 'Cancelamento local' }).waitFor()
  await act('close')
  await act('issue')
  await p.getByRole('heading', { name: 'Pedido indisponível' }).waitFor()
  await act('close')
  await p.unroute('**/ghost')
  await act('issue')
  await act('cancel')
  await p.getByRole('heading', { name: 'Solicitar acesso' }).waitFor()
  await p.close()
  console.log('OK • falha de rede, cancelamento local e recuperação')
}
try {
  await motion()
  await passkey()
  await networkFailure()
  await routes(base, 1280)
  await routes(offline, 390)
  assert.deepEqual(errors, [])
  assert.deepEqual(violations, [])
} finally {
  await browser.close()
}
