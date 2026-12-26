import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

// Emulate two consecutive Pages deployments, including its ten-minute
// HTTP cache. The second version really changes the precached HTML revision.
const root = resolve('dist-pages')
const original = await readFile(resolve(root, 'index.html'), 'utf8')
const worker = await readFile(resolve(root, 'sw.js'), 'utf8')
const hash = (value) => createHash('md5').update(value).digest('hex')
const second = original.replace('</head>', '<meta name="test-release" content="2"></head>')
const secondWorker = worker.replace(
  /url:"index.html",revision:"[^"]+"/,
  'url:"index.html",revision:"' + hash(second) + '"',
)
assert.notEqual(secondWorker, worker)
let version = 1
let workerFetches = 0
const server = createServer(async (req, res) => {
  const name = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html'
  const path = resolve(root, name)
  if (!path.startsWith(root + '/')) { res.writeHead(404).end(); return }
  try {
    let body
    if (name === 'index.html') body = version === 1 ? original : second
    else if (name === 'sw.js') {
      workerFetches++
      body = version === 1 ? worker : secondWorker
    } else body = await readFile(path)
    const type = {
      '.html': 'text/html',
      '.js': 'application/javascript',
      '.css': 'text/css',
      '.png': 'image/png',
      '.svg': 'image/svg+xml',
      '.webmanifest': 'application/manifest+json',
    }[extname(name)] || 'application/octet-stream'
    res.writeHead(200, {
      'Content-Type': type,
      'Cache-Control': 'max-age=600',
      ETag: '"' + hash(body) + '"',
    }).end(body)
  } catch { res.writeHead(404).end() }
})
await new Promise(r => server.listen(0, '127.0.0.1', r))
let browser
try {
  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
  browser = await chromium.launch(executablePath ? {
    executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'],
  } : {})
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(String(e)))
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('parejas2-game')))
  const savedStats = Array.from({ length: 4 }, (_, i) =>
    ({ wins: i + 1, best: 60 + i, moves: 25 + i }))
  await page.addInitScript(stats => {
    if (!sessionStorage.getItem('test-initialized')) {
      localStorage.setItem('parejas2-stats', JSON.stringify(stats))
      sessionStorage.setItem('test-initialized', '1')
    }
  }, savedStats)
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.ready).updateViaCache), 'none')
  await page.getByRole('button', { name: 'Jugar', exact: true }).tap()
  await page.getByRole('button', { name: /Pista/ }).tap()
  const ids = await page.locator('.hint').evaluateAll(nodes => nodes.map(n => n.dataset.id))
  for (const id of ids) await page.locator('[data-id="' + id + '"]').tap()
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('parejas2-game')).moves === 1)
  const before = await read()
  // Keep the game open while the server changes. A focus event is the same
  // check used when returning to the installed PWA.
  const fetchesBefore = workerFetches
  version = 2
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await page.getByRole('status').filter({ hasText: 'Actualización lista' }).waitFor({ timeout: 20000 })
  assert(workerFetches > fetchesBefore, 'The HTTP-cached worker was not revalidated')
  assert.equal(await page.locator('meta[name="test-release"]').count(), 0)
  assert.equal((await read()).moves, 1)
  await page.getByRole('button', { name: 'Pausa', exact: true }).tap()
  await page.locator('meta[name="test-release"]').waitFor({ state: 'attached' })
  await page.getByRole('button', { name: 'Continuar', exact: true }).tap()
  assert.deepEqual((await read()).board, before.board)
  assert.equal((await read()).hints, before.hints)
  assert.equal((await read()).moves, before.moves)
  assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('parejas2-stats'))), savedStats)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Continuar', exact: true }).tap()
  assert.deepEqual((await read()).board, before.board)
  assert.equal(await page.locator('meta[name="test-release"]').getAttribute('content'), '2')
  assert.deepEqual(errors, [])
  console.log('PWA: cache revalidation, deferred update, saved game and offline reload OK')
} finally {
  await browser?.close()
  server.close()
}
