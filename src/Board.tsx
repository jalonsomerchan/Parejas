import {
  memo,
  useLayoutEffect,
  useRef,
  useMemo,
  useState,
  type PointerEvent,
  type CSSProperties,
} from 'react'
import { free, type Board as Tiles } from './engine'
import { Art } from './Art'
import { LockKeyhole } from 'lucide-react'
type Props = {
  b: Tiles
  t: number
  selected: number
  lit: number[]
  out: boolean
  pick: (i: number) => void
  center: number
}
const origin = { x: 0, y: 0, k: 1 }
type Point = { x: number; y: number }
function measure(points: Map<number, Point>) {
  const [a, b = a] = points.values()
  return {
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    d: Math.hypot(a.x - b.x, a.y - b.y),
  }
}
const Tile = memo(function Tile({
  x,
  y,
  z,
  f,
  t,
  i,
  open,
  active,
}: {
  x: number
  y: number
  z: number
  f: number
  t: number
  i: number
  open: boolean
  active: string
}) {
  return (
    <button
      data-id={i}
      data-face={f}
      aria-label={'Ficha ' + (i + 1) + (open ? ' libre' : ' bloqueada')}
      aria-pressed={active === 'selected'}
      aria-disabled={!open}
      tabIndex={open ? 0 : -1}
      className={'tile ' + (open ? 'open ' : 'locked ') + active}
      style={
        {
          left: x + 'em',
          top: y + 'em',
          zIndex: z * 100 + i + 1,
          '--delay': (i % 18) * 13 + 'ms',
        } as CSSProperties
      }
    >
      <span>
        <Art t={t} f={f} />
        {!open && <LockKeyhole className="tile-lock" aria-hidden />}
      </span>
    </button>
  )
})
export const Board = memo(function Board({
  b,
  t,
  selected,
  lit,
  out,
  pick,
  center,
}: Props) {
  const available = useMemo(() => b.map((_, i) => free(b, i)), [b])
  const ref = useRef<HTMLDivElement>(null)
  const [size, resize] = useState([0, 0])
  const [view, set] = useState(origin)
  const [points] = useState(() => new Map<number, Point>())
  const gesture = useRef({
    moved: false,
    start: { x: 0, y: 0, d: 0 },
    view,
    id: -1,
  })
  useLayoutEffect(() => {
    const obs = new ResizeObserver(([e]) =>
      resize([e.contentRect.width, e.contentRect.height]),
    )
    obs.observe(ref.current!)
    return () => obs.disconnect()
  }, [])
  useLayoutEffect(() => {
    points.clear()
    const frame = requestAnimationFrame(() => set(origin))
    return () => cancelAnimationFrame(frame)
  }, [center, size, points])
  const [w, h] = size
  const ratio = w < h ? 1.24 : 1.16
  // Fit the actual projected board, including tile relief and a small selection margin.
  // Use the entire layout (including matched tiles) to keep it stable during play.
  const leftEdge = Math.min(...b.map((a) => a.x - a.z * 0.12)) - 0.12
  const rightEdge =
    Math.max(...b.map((a) => a.x - a.z * 0.12 + 0.982)) + 0.12
  const topEdge = Math.min(...b.map((a) => a.y * ratio - a.z * 0.2)) - 0.17
  const bottomEdge =
    Math.max(...b.map((a) => (a.y + 1) * ratio - a.z * 0.2)) + 0.14
  const cols = rightEdge - leftEdge
  const rows = bottomEdge - topEdge
  const unit = Math.min((w - 4) / cols, (h - 4) / rows, 160)
  function change(k: number, x: number, y: number) {
    const limit = (v: number, n: number) => Math.min(n, Math.max(-n, v))
    set({ k, x: limit(x, w * k * 0.48), y: limit(y, h * k * 0.48) })
  }
  function down(e: PointerEvent) {
    if (e.button !== 0) return
    const id = (e.target as Element).closest('button')?.dataset.id
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = {
      moved: points.size > 1,
      start: measure(points),
      view,
      id: Number(id ?? -1),
    }
  }
  function move(e: PointerEvent) {
    if (!points.has(e.pointerId)) return
    points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const g = gesture.current,
      a = g.start,
      p = measure(points),
      v = g.view
    const dx = p.x - a.x,
      dy = p.y - a.y
    if (!g.moved && Math.hypot(dx, dy) < 7) return
    g.moved = true
    const k = Math.min(4, Math.max(1, a.d ? (v.k * p.d) / a.d : v.k))
    const box = e.currentTarget.getBoundingClientRect()
    change(
      k,
      v.x + dx + (a.x - box.left - w / 2 - v.x) * (1 - k / v.k),
      v.y + dy + (a.y - box.top - h / 2 - v.y) * (1 - k / v.k),
    )
  }
  function up(e: PointerEvent) {
    if (!points.has(e.pointerId)) return
    move(e)
    points.delete(e.pointerId)
    const g = gesture.current
    if (points.size)
      gesture.current = { ...g, moved: true, start: measure(points), view }
    else if (!g.moved && e.type === 'pointerup') pick(g.id)
  }
  return (
    <div
      ref={ref}
      className="area"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onWheel={(e) =>
        change(
          Math.min(4, Math.max(1, view.k * Math.exp(-e.deltaY * 0.002))),
          view.x,
          view.y,
        )
      }
      onClick={(e) => {
        if (!e.detail)
          pick(
            Number(
              (e.target as HTMLElement).closest('button')?.dataset.id ?? -1,
            ),
          )
      }}
    >
      {unit > 0 && (
        <div
          className="board"
          style={
            {
              fontSize: unit,
              width: cols + 'em',
              height: rows + 'em',
              transform: `translate(-50%,-50%) translate(${view.x}px,${view.y}px) scale(${view.k})`,
              '--th': ratio - 0.04 + 'em',
            } as CSSProperties
          }
        >
          {b.map(({ x, y, z, f }, i) =>
            f < 0 ? null : (
              <Tile
                key={i}
                {...{ i, z, f, t }}
                x={x - z * 0.12 - leftEdge}
                y={y * ratio - z * 0.2 - topEdge}
                open={available[i]}
                active={
                  lit.includes(i)
                    ? out
                      ? 'out'
                      : 'hint'
                    : i === selected
                      ? 'selected'
                      : ''
                }
              />
            ),
          )}
        </div>
      )}
    </div>
  )
})
