import { free, left, remove, type Board } from './engine.ts'
export function validate(b: Board, path: number[][]) {
  for (const [i, j] of path) {
    const next = remove(b, i, j)
    if (next === b) return false
    b = next
  }
  return !left(b)
}
// Only exposed neighbours of removed tiles can become newly playable.
export function route(board: Board, random: () => number) {
  const b = board.map((t) => ({ ...t })),
    path: number[][] = []
  let open = b.flatMap((_, i) => (free(b, i) ? [i] : []))
  while (open.length >= 2) {
    const pair = [
      open.splice(Math.floor(random() * open.length), 1)[0],
      open.splice(Math.floor(random() * open.length), 1)[0],
    ]
    path.push(pair)
    for (const i of pair) b[i].f = -1
    b.forEach((t, k) => {
      if (
        t.f >= 0 &&
        pair.some((i) => b[i].y === t.y && Math.abs(t.x - b[i].x) <= 1) &&
        !open.includes(k) &&
        free(b, k)
      )
        open.push(k)
    })
  }
  return left(b) ? null : path
}
