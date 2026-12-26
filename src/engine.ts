export const sizes = [48, 80, 120, 144],
  levels = ['Fácil', 'Normal', 'Difícil', 'Experto']
export const shapes = [
  'Tortuga',
  'Pirámide',
  'Castillo',
  'Puente',
  'Flor',
  'Mariposa',
  'Rombo',
  'Reloj de arena',
  'Corona',
  'Templo',
  'Ancla',
  'Estrella',
]
export const themes = [
  'Naturaleza',
  'Animales',
  'Objetos',
  'Gastronomía',
  'Gemas',
  'Fantasía',
  'Aleatoria',
]
export type Tile = { x: number; y: number; z: number; f: number }
export type Board = Tile[]
export const left = (b: Board) => b.filter((t) => t.f >= 0).length
export function free(b: Board, i: number) {
  const a = b[i]
  if (!a || a.f < 0) return false
  let l = false,
    r = false
  for (const t of b) {
    if (t.y !== a.y || t.f < 0) continue
    if (t.z > a.z && t.x === a.x) return false
    if (t.z === a.z) {
      if (t.x === a.x - 1) l = true
      if (t.x === a.x + 1) r = true
      if (l && r) return false
    }
  }
  return true
}
export function valid(b: Board, i: number, j: number) {
  return i !== j && free(b, i) && free(b, j) && b[i].f === b[j].f
}
export function remove(b: Board, i: number, j: number) {
  if (!valid(b, i, j)) return b
  return b.map((t, k) => (k === i || k === j ? { ...t, f: -1 } : t))
}
export function hint(b: Board) {
  const seen = new Map<number, number>()
  for (const [i, t] of b.entries())
    if (free(b, i)) {
      if (seen.has(t.f)) return [seen.get(t.f)!, i]
      seen.set(t.f, i)
    }
  return []
}
