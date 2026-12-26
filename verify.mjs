import { collections } from './src/catalog.ts'
import { deal, layout } from './src/generator.ts'
import { remove, free, valid, left, sizes } from './src/engine.ts'
import assert from 'node:assert/strict'
assert.equal(collections.length, 6)
for (const group of collections) {
  assert.equal(group.length, 36)
  assert.equal(new Set(group).size, 36)
}
const row = [0, 1, 2].map((x) => ({ x, y: 0, z: 0, f: 1 }))
assert(
  !free(row, 1) &&
    valid(row, 0, 2) &&
    !valid(row, 0, 0) &&
    !free([...row, { ...row[0], z: 1 }], 0),
)
for (const portrait of [false, true])
  for (let d = 0; d < 4; d++) {
    const forms = Array.from({ length: 12 }, (_, s) =>
      JSON.stringify(layout(d, s, sizes[d], portrait)),
    )
    assert.equal(
      new Set(forms).size,
      12,
      forms.map((x) => forms.indexOf(x)).join(','),
    )
    for (let i = 0; i < 1000; i++) {
      const { board, path } = deal(d, i % 12, i, undefined, portrait)
      assert.equal(board.length, sizes[d])
      if (d === 3)
        for (let f = 0; f < 36; f++)
          assert.equal(board.filter((t) => t.f === f).length, 4)
      let b = board
      for (const [a, c] of path.slice(0, i % path.length)) b = remove(b, a, c)
      const mix = deal(d, i % 12, i + 1, b, portrait)
      const faces = (b) =>
        b
          .map((t) => t.f)
          .filter((f) => f >= 0)
          .sort()
      assert.deepEqual(faces(b), faces(mix.board))
      b = mix.board
      for (const [a, c] of mix.path) b = remove(b, a, c)
      assert.equal(left(b), 0)
    }
    console.log(sizes[d], 1000)
  }
