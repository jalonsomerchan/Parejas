import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch()
const p = await b.newPage()
p.on('pageerror', console.log)
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 200))
})
for (const n of [192, 512]) {
  await p.setViewportSize({ width: n, height: n })
  await p.setContent(
    '<style>body{margin:0}</style>' +
      fs.readFileSync('public/icon.svg', 'utf8'),
  )
  await p.screenshot({ path: 'public/' + n + '.png', omitBackground: true })
}
await b.close()
