import { chromium, webkit } from 'playwright'
import { deal } from './src/generator.ts'
import { free } from './src/engine.ts'
import assert from 'node:assert/strict'
import { preview } from 'vite'
const pages = process.argv.includes('--pages')
const server = await preview({
  mode: pages ? 'pages' : 'production',
  preview: { host: '127.0.0.1', port: 0 },
})
try {
  for (const [width, height, engine] of [
    [320, 568, chromium],
    [390, 844, webkit],
    [844, 390, chromium],
    [820, 1180, chromium],
    [1440, 900, chromium],
  ]) {
    const b = await engine.launch()
    try {
      const touch = width < 1000
      const p = await b.newPage({
        viewport: { width, height },
        hasTouch: touch,
        isMobile: touch,
      })
      p.setDefaultTimeout(4000)
      const errors = []
      p.on('pageerror', (e) => errors.push(String(e)))
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      const read = () =>
        p.evaluate(() => JSON.parse(localStorage.getItem('parejas2-game')))
      async function assertTileStates() {
        const { board } = await read()
        const flags = await p.locator('.tile').evaluateAll(nodes =>
          nodes.map(n => [Number(n.dataset.id), n.getAttribute('aria-disabled'), n.querySelectorAll('.tile-lock').length]),
        )
        for (const [i, disabled, locks] of flags) {
          assert.equal(disabled, String(!free(board, i)))
          assert.equal(locks, free(board, i) ? 0 : 1)
        }
      }
      const press = (l) => (touch ? l.tap() : l.click())
      const click = (name) =>
        press(p.getByRole('button', { name, exact: true }))
      const tile = (i) => p.locator('[data-id="' + i + '"]')
      await p.goto(server.resolvedUrls.local[0])
      if (pages) {
        const base = new URL(p.url())
        assert.equal(base.pathname, '/')
        const manifest = await p.request.get(new URL('manifest.webmanifest', base).href)
        const { start_url, scope, icons } = await manifest.json()
        assert.equal(start_url, base.pathname)
        assert.equal(scope, base.pathname)
        for (const { src } of icons) {
          const icon = new URL(src, base)
          assert(icon.href.startsWith(base.href))
          assert.equal((await p.request.get(icon.href)).headers()['content-type'], 'image/png')
        }
      }
      await p.waitForTimeout(1000)
      await p.screenshot({ path: '/tmp/p' + width + '.png' })
      assert.equal(await read(), null)
      await press(p.getByRole('button', { name: /Fácil/ }))
      await press(p.getByRole('button', { name: /Normal/ }))
      await click('Jugar')
      await p.waitForTimeout(800)
      assert.equal(await p.locator('.game-top button').count(), 1)
      assert.equal(await p.locator('.game-tools button').count(), 4)
      const area = await p.locator('.area').boundingBox()
      assert(
        area.height / height >= 0.72,
        'The board must have most of the viewport height',
      )
      const tileBounds = await p.locator('.tile').evaluateAll((nodes) =>
        nodes.map((n) => {
          const r = n.getBoundingClientRect()
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }
        }),
      )
      assert(
        tileBounds.every((r) =>
          r.left >= area.x - 1 &&
          r.right <= area.x + area.width + 1 &&
          r.top >= area.y - 1 &&
          r.bottom <= area.y + area.height + 1,
        ),
        'Initial board is clipped',
      )
      // A blocked face must look and behave differently without becoming
      // click-through to an underlying tile or entering keyboard tab order.
      const blocked = await p.locator('.tile.locked').evaluateAll((nodes) =>
        nodes.map((n) => {
          const r = n.getBoundingClientRect()
          return { id: n.dataset.id, x: r.x + r.width / 2, y: r.y + r.height / 2 }
        }).find(({ id, x, y }) =>
          document.elementFromPoint(x, y)?.closest('.tile')?.getAttribute('data-id') === id),
      )
      assert(blocked, 'Expected a visible blocked tile')
      assert.equal(await tile(blocked.id).getAttribute('aria-disabled'), 'true')
      assert.equal(await tile(blocked.id).getAttribute('tabindex'), '-1')
      assert.equal(await tile(blocked.id).locator('.tile-lock').count(), 1)
      assert.equal(await p.locator('.tile.open .tile-lock').count(), 0)
      const open = p.locator('.tile.open').first()
      assert.equal(await open.getAttribute('aria-disabled'), 'false')
      assert.notEqual(
        await open.locator('span').evaluate((n) => getComputedStyle(n).backgroundImage),
        await tile(blocked.id).locator('span').evaluate((n) => getComputedStyle(n).backgroundImage),
      )
      if (touch) await p.touchscreen.tap(blocked.x, blocked.y)
      else await p.mouse.click(blocked.x, blocked.y)
      assert.equal(await p.locator('.selected').count(), 0)
      assert.equal((await read()).moves, 0)
      await p.screenshot({ path: '/tmp/parejas-playing-' + width + '.png' })
      await press(p.getByRole('button', { name: /Pista/ }))
      assert.equal(await p.locator('.hint').count(), 2)
      const [a, c] = await p
        .locator('.hint')
        .evaluateAll((nodes) => nodes.map((n) => n.dataset.id))
      await press(tile(a))
      await press(tile(c))
      await p.waitForTimeout(500)
      assert.equal((await read()).moves, 1)
      await assertTileStates()
      await click('Deshacer')
      await assertTileStates()
      await click('Mezclar')
      const before = await read()
      await click('Pausa')
      await click('Cambiar temática')
      await click('Fantasía')
      assert.deepEqual((await read()).board, before.board)
      await click('Pausa')
      const paused = await read()
      await p.waitForTimeout(1100)
      assert.equal((await read()).time, paused.time)
      await click('Volver al inicio')
      await click('Jugar')
      await click('Cancelar')
      await click('Continuar')
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true))
      await p.context().setOffline(true)
      await p.reload()
      await p.waitForTimeout(750)
      await p.screenshot({ path: '/tmp/home' + width + '.png' })
      await click('Continuar')
      assert.equal((await read()).t, 5)
      assert.deepEqual((await read()).board, before.board)
      await click('Pausa')
      await click('Reiniciar')
      await click('Reiniciar partida')
      assert.equal((await read()).moves, 0)
      await click('Pausa')
      await click('Ajustes')
      await click('Sin animar')
      await click('Cerrar')
      await click('Pausa')
      await click('Nueva partida')
      await p.screenshot({ path: '/tmp/setup' + width + '.png' })
      await press(p.getByRole('button', { name: /Experto/ }))
      await click('Castillo')
      await click('Gemas')
      await click('Jugar')
      await click('Empezar nueva partida')
      await p.locator('.tile').first().waitFor()
      assert.equal(await p.locator('.tile').count(), 144)
      const box = await p.locator('.area').boundingBox()
      const x = width / 2,
        y = box.y + box.height / 2
      await p.mouse.move(x, y)
      await p.mouse.down()
      await p.mouse.move(x + 50, y + 30, { steps: 5 })
      await p.mouse.up()
      assert.equal(await p.locator('.selected').count(), 0)
      const transform = () =>
        p.locator('.board').evaluate((el) => el.style.transform)
      assert.match(await transform(), /50px/)
      if (width === 820) {
        const cdp = await p.context().newCDPSession(p)
        for (const [type, d] of [
          ['touchStart', 40],
          ['touchMove', 110],
          ['touchEnd', 0],
        ]) {
          await cdp.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: d
              ? [
                  { x: x - d, y, id: 1 },
                  { x: x + d, y, id: 2 },
                ]
              : [],
          })
        }
        await p.waitForTimeout(150)
        assert.doesNotMatch(await transform(), /scale\(1\)/)
      }
      await click('Centrar')
      await p.waitForTimeout(100)
      assert.match(await transform(), /scale\(1\)/)
      await click('Pausa')
      await click('Nueva partida')
      await press(p.getByRole('button', { name: /Fácil/ }))
      await click('Flor')
      await click('Animales')
      await click('Jugar')
      await click('Empezar nueva partida')
      await p.locator('.tile').first().waitFor()
      const g = await read()
      const { path } = deal(g.d, g.s, g.seed, undefined, g.portrait)
      for (const pair of path) {
        for (const i of pair) await press(tile(i))
        await tile(pair[0]).waitFor({ state: 'detached' })
      }
      await p.getByText('¡Victoria!').waitFor()
      assert.equal((await read()).moves, 24)
      await press(p.locator('article').getByText('Estadísticas'))
      assert.equal(await p.locator('.scores span').nth(1).textContent(), '1')
      assert.deepEqual(errors, [])
      console.log(width, engine.name(), 'OK')
    } finally {
      await b.close()
    }
  }
} finally {
  await server.close()
}
