import { sizes, type Board } from './engine.ts'
import { route, validate } from './solver.ts'
export function rng(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const profiles = [
  [2, 4, 5, 5, 4, 2],
  [1, 2, 3, 4, 5, 6],
  [4, 4, 3, 5, 5, 5],
  [2, 4, 6, 6, 3],
  [1, 4, 5, 4, 5, 4, 1],
  [5, 5, 4, 2, 4, 5, 4],
  [1, 3, 4, 5, 4, 3, 1],
  [5, 4, 2, 1, 2, 4, 5],
  [1, 3, 5, 5, 5, 4],
  [2, 4, 5, 3, 3, 5, 6],
  [1, 3, 1, 1, 5, 4, 2],
  [1, 2, 6, 4, 3, 4, 2],
]
export function layout(
  d: number,
  s: number,
  count = sizes[d],
  portrait = false,
) {
  if (s === 0 && d === 1 && count === 80) {
    return (
      portrait
        ? [
            [4, 6, 6, 8, 8, 8, 8, 6, 6, 4],
            [0, 0, 0, 4, 4, 4, 4],
          ]
        : [
            [6, 10, 12, 12, 10, 6],
            [0, 4, 6, 6, 4, 0],
            [0, 0, 2, 2],
          ]
    ).flatMap((rows, z) =>
      rows.flatMap((w, y) =>
        Array.from({ length: w }, (_, i) => ({ x: i - w / 2, y, z, f: 0 })),
      ),
    )
  }
  const pattern = profiles[s]
  const rows = portrait
    ? Array.from(
        { length: pattern.length + 3 },
        (_, i) =>
          pattern[
            Math.round((i * (pattern.length - 1)) / (pattern.length + 2))
          ],
      )
    : pattern
  const cells = []
  for (const [y, w] of rows.entries()) {
    const gap =
      s === 4 && (y === 1 || y === rows.length - 2)
        ? 1
        : s === 3 && y === rows.length - 1
          ? portrait
            ? 2
            : 3
          : s === 2 && y < 2
            ? 1
            : s === 8 && y === 1
              ? 1
              : 0
    const width = portrait
      ? Math.ceil(w * 0.72) + Number(d > 1)
      : w + Math.floor(d / 2)
    for (let x = gap; x < width; x++)
      for (let z = 0; z < 4; z++) {
        const height = Math.abs(y - (rows.length - 1) / 2)
        const score =
          x +
          height * (portrait ? 0.31 : 0.63) +
          z * (s === 1 ? 1.55 : portrait && d === 0 ? 1.7 : 2.55) +
          z * height * 0.22
        cells.push({ x, y, z, score })
      }
  }
  const b: Board = []
  for (const { x, y, z } of cells
    .sort((a, b) => a.score - b.score)
    .slice(0, count / 2)) {
    b.push({ x: -1 - x, y, z, f: 0 }, { x, y, z, f: 0 })
  }
  return b.sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)
}
function shuffle(a: number[], r: () => number) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export function deal(
  d: number,
  s: number,
  seed: number,
  previous?: Board,
  portrait = false,
) {
  const r = rng(seed)
  let board =
    previous?.map((t) => ({ ...t })) ?? layout(d, s, sizes[d], portrait)
  const designs = shuffle(
    Array.from({ length: 36 }, (_, i) => i),
    r,
  )
  const pool = previous
    ? previous
        .map((t) => t.f)
        .filter((f) => f >= 0)
        .sort((a, b) => a - b)
        .filter((_, i) => !(i % 2))
    : Array.from({ length: sizes[d] / 2 }, (_, i) => designs[i % 36])
  shuffle(pool, r)
  let path = route(board, r)
  for (let k = 0; !path && k < 8; k++) path = route(board, r)
  // A lone vertical stack can be impossible. Repack remaining pairs symmetrically.
  if (!path) {
    board = layout(d, s, pool.length * 2, portrait)
    path = []
    for (let end = board.length; end;) {
      let start = end - 1
      while (
        start &&
        board[start - 1].z === board[end - 1].z &&
        board[start - 1].y === board[end - 1].y
      )
        start--
      for (let i = start; i < (start + end) / 2; i++)
        path.push([i, start + end - 1 - i])
      end = start
    }
  }
  path.forEach(([a, b], k) => (board[a].f = board[b].f = pool[k]))
  if (!validate(board, path)) throw Error('Reparto inválido')
  return { board, path }
}
