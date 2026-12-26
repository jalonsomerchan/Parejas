import { deal } from './generator'
import { left, remove, type Board } from './engine'
export type Config = { d: number; s: number; t: number; portrait?: boolean }
export function start(
  { d, s, t, portrait = innerHeight > innerWidth * 1.25 }: Config,
  seed = Math.floor(Math.random() * 2 ** 32),
) {
  const { board } = deal(d, s, seed, undefined, portrait)
  return {
    d,
    s,
    portrait,
    t: t === 6 ? Math.floor(Math.random() * 6) : t,
    seed,
    board,
    history: [] as Board[],
    time: 0,
    moves: 0,
    hints: 3,
  }
}
export type Game = ReturnType<typeof start>
export type Stats = { wins: number; best: number; moves: number }
export function match(g: Game, i: number, j: number) {
  const board = remove(g.board, i, j)
  if (board === g.board) return g
  return { ...g, board, history: [...g.history, g.board], moves: g.moves + 1 }
}
export function undo(g: Game) {
  const board = g.history.at(-1)
  return board
    ? { ...g, board, history: g.history.slice(0, -1), moves: g.moves + 1 }
    : g
}
export function mix(g: Game) {
  return {
    ...g,
    board: deal(g.d, g.s, Math.random() * 2 ** 32, g.board, g.portrait).board,
    history: [...g.history, g.board].slice(-100),
    moves: g.moves + 1,
  }
}
export function record(g: Game, stats: Stats[]) {
  if (left(g.board)) return stats
  return stats.map((v, i) =>
    i === g.d
      ? {
          wins: v.wins + 1,
          best: v.wins ? Math.min(v.best, g.time) : g.time,
          moves: v.wins ? Math.min(v.moves, g.moves) : g.moves,
        }
      : v,
  )
}
