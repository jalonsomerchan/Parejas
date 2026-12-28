import { track, completion } from "./analytics";
import { useCallback, useEffect, useState, useSyncExternalStore, useRef, type CSSProperties } from 'react'
import {
  Trophy,
  Settings,
  Pause,
  Plus,
  Clock3,
  Layers2,
  Footprints,
  Lightbulb,
  Undo2,
  Shuffle,
  RotateCcw,
  Scan,
  Play,
  X,
  Check,
  Palette,
  ChevronRight,
  BookOpen,
} from 'lucide-react'
import confetti from 'canvas-confetti'
import { Art, Catalog } from './Art'
import { Garden } from './Garden'
import { Board } from './Board'
import {
  free,
  hint,
  left,
  levels,
  shapes,
  sizes,
  themes,
  valid,
} from './engine'
import { layout } from './generator'
import { match, mix, record, start, undo, type Stats, type Game } from './state'
import { restore, save } from './storage'
import { hasPwaUpdate, subscribePwaUpdate } from './pwa'
import './App.css'
const fmt = (n: number) =>
  String(Math.floor(n / 60)).padStart(2, '0') +
  ':' +
  String(n % 60).padStart(2, '0')
const defaultGame = { d: 1, s: 0, t: 0 }
const titles = [
  '',
  'Partida en pausa',
  'Nueva partida',
  'Temática',
  'Ajustes',
  'Estadísticas',
  '¿Reiniciar?',
  '¡Victoria!',
  'Cómo jugar',
  '¿Nueva partida?',
]
function Themes({ t, choose }: { t: number; choose: (v: number) => void }) {
  return (
    <div className="themes">
      {themes.map((name, i) => (
        <button
          key={name}
          className={i === t ? 'chosen' : ''}
          onClick={() => choose(i)}
        >
          {i === 6 ? (
            <Shuffle />
          ) : (
            <div className="samples">
              {[0, 1, 2].map((f) => (
                <span key={f}>
                  <Art t={i} f={f} />
                </span>
              ))}
            </div>
          )}
          {name}
          {i === t && <Check size={16} />}
        </button>
      ))}
    </div>
  )
}
function Mini({ s, d }: { s: number; d: number }) {
  const b = layout(d, s, sizes[d], innerHeight > innerWidth * 1.25)
  return (
    <svg viewBox="-8 -1 16 11">
      {b.map(({ x, y, z }, i) => (
        <rect
          key={i}
          x={x - z * 0.09}
          y={y - z * 0.18}
          rx=".14"
          width=".92"
          height=".95"
          fill={['#62988b', '#acc392', '#ffe8a5', '#fff'][z]}
          stroke="#133b37"
          strokeWidth=".08"
        />
      ))}
    </svg>
  )
}
function App() {
  const [saved] = useState(() => restore<Game | null>('game', null))
  const [home, setHome] = useState(true)
  const [started, setStarted] = useState(!!saved)
  const [g, set] = useState(() => saved ?? start(defaultGame))
  const [stats, update] = useState<Stats[]>(() =>
    restore(
      'stats',
      levels.map(() => ({ wins: 0, best: 0, moves: 0 })),
    ),
  )
  const [motion, animate] = useState(() =>
    restore(
      'motion',
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2,
    ),
  )
  const [menu, show] = useState(0)
  const [config, configure] = useState({ d: g.d, s: g.s, t: g.t })
  const [selected, select] = useState(-1),
    [lit, light] = useState<number[]>([]),
    [out, leave] = useState(false)
  const [center, reset] = useState(0),
    [round, redeal] = useState(0)
  const [message, tell] = useState('')
  const [failed, warn] = useState(false)
  const pwaUpdate = useSyncExternalStore(subscribePwaUpdate, hasPwaUpdate)
  const reloading = useRef(false)
  const remaining = left(g.board) / 2,
    playing = remaining > 0
  const b = g.board
  const toast = tell
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => tell(''), 1900)
    return () => clearTimeout(timer)
  }, [message])
  function clear() {
    select(-1)
    light([])
    tell('')
  }
  function open(n: number) {
    if (out) return
    if (n === 2 && !home) configure({ d: g.d, s: g.s, t: g.t })
    clear()
    show(n || (!home && !remaining ? 7 : 0))
  }
  const resume = started && playing
  function goHome() {
    configure({ d: g.d, s: g.s, t: g.t })
    clear()
    setHome(true)
    show(0)
  }
  function launch() {
    if (resume) show(9)
    else fresh(start(config))
  }
  function fresh(game: Game, countStart = true) {
    if (countStart) track("game_start", { level: game.d + 1 })
    setStarted(true)
    setHome(false)
    clear()
    set(game)
    show(0)
    reset((c) => c + 1)
    redeal((c) => c + 1)
  }
  useEffect(() => {
    if (!started) return
    const err = !save('game', g)
    queueMicrotask(() => warn(err))
  }, [g, started])
  useEffect(() => {
    save('motion', motion)
  }, [motion])
  useEffect(() => {
    // Never cut through a match animation, modal confirmation or active game.
    // The next load can resume the saved game from the home screen.
    if (!pwaUpdate || reloading.current || out || !(home ? menu === 0 : menu === 1)) return
    if (started && !save('game', g)) return
    if (!save('stats', stats) || !save('motion', motion)) return
    reloading.current = true
    window.location.reload()
  }, [pwaUpdate, home, menu, out, started, g, stats, motion])
  useEffect(() => {
    if (home || menu || !playing) return
    const pause = () => {
      if (document.hidden) show(1)
    }
    const id = setInterval(() => set((p) => ({ ...p, time: p.time + 1 })), 1000)
    document.addEventListener('visibilitychange', pause)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [menu, playing, home])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !out && (home || remaining))
        show(home || menu ? 0 : 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [menu, out, remaining, home])
  useEffect(() => {
    if (!out) return
    const id = setTimeout(() => {
      const next = match(g, lit[0], lit[1])
      set(next)
      leave(false)
      clear()
      if (!left(next.board)) {
        completion({ level: next.d + 1, duration_ms: next.time * 1000 })
        const scores = record(next, stats)
        save('stats', scores)
        update(scores)
        show(7)
        if (motion)
          void confetti({
            particleCount: motion * 75,
            spread: 105,
            origin: { y: 0.63 },
            colors: ['#ffd678', '#fff8ca', '#4bd9a3', '#fe8f89'],
          })
      }
    }, motion * 112)
    return () => clearTimeout(id)
  }, [out, lit, motion, g, stats])
  const pick = useCallback(
    (i: number) => {
      if (out || menu) return
      clear()
      if (i < 0 || selected === i) return
      if (!free(b, i)) {
        toast('Ficha bloqueada')
        return
      }
      if (selected >= 0 && valid(b, selected, i)) {
        leave(true)
        light([selected, i])
        return
      }
      select(i)
    },
    [b, selected, out, menu, toast],
  )
  const difficulty = (
    <div className="grid">
      {levels.map((n, d) => (
        <button
          key={n}
          aria-pressed={d === config.d}
          className={d === config.d ? 'chosen' : ''}
          onClick={() => configure({ ...config, d })}
        >
          {n}
          <small>{sizes[d]} fichas</small>
        </button>
      ))}
    </div>
  )
  const actions = [
    {
      Icon: Lightbulb,
      name: 'Pista',
      disabled: !g.hints,
      run: () => {
        const pair = hint(b)
        clear()
        if (!pair.length) return toast('Sin parejas libres · Mezcla las fichas')
        light(pair)
        track("hint_used", { level: g.d + 1 })
        set({ ...g, hints: g.hints - 1 })
      },
    },
    {
      Icon: Undo2,
      name: 'Deshacer',
      disabled: !g.history.length,
      run: () => {
        clear()
        if (g.history.length) track("undo_used", { level: g.d + 1 })
        set(undo(g))
      },
    },
    { Icon: Shuffle, name: 'Mezclar', run: () => fresh(mix(g), false) },
    { Icon: Scan, name: 'Centrar', run: () => reset((c) => c + 1) },
  ]
  return (
    <main
      className={'motion' + motion + (home ? '' : ' game-focus')}
      style={
        { '--hue': [0, 34, 72, -99, 107, 139][g.t] + 'deg' } as CSSProperties
      }
    >
      <Catalog />
      <Garden />
      {home ? (
        <div className="home" inert={!!menu}>
          <section>
            <div className="fan" aria-hidden>
              {[0, 1, 6].map((f) => (
                <span key={f}>
                  <Art t={0} f={f} />
                </span>
              ))}
            </div>
            <h1>Parejas</h1>
            <div className="divider">Elige tu nivel</div>
            {difficulty}
            <button className="setup" onClick={() => open(2)}>
              <Layers2 size={19} />
              {shapes[config.s]} · {themes[config.t]}
              <ChevronRight size={18} />
            </button>
            <button className="play" onClick={launch}>
              <Play size={22} fill="currentColor" />
              Jugar
            </button>
            {resume && (
              <button
                className="resume"
                aria-label="Continuar"
                onClick={() => setHome(false)}
              >
                Continuar
                <small>
                  {levels[g.d]} · {remaining} parejas · {fmt(g.time)}
                </small>
              </button>
            )}
            <nav>
              {[Trophy, BookOpen, Settings].map((Icon, i) => {
                const n = [5, 8, 4][i]
                return (
                  <button key={n} onClick={() => open(n)}>
                    <Icon />
                    {titles[n]}
                  </button>
                )
              })}
            </nav>
          </section>
        </div>
      ) : (
        <div className="game" inert={!!menu}>
          <header className="game-top">
            <section className="hud" aria-label="Estado de la partida">
              <div>
                <Clock3 aria-hidden="true" />
                <small>Tiempo</small>
                <strong>{fmt(g.time)}</strong>
              </div>
              <div>
                <Layers2 aria-hidden="true" />
                <small>Parejas</small>
                <strong>{remaining}</strong>
              </div>
              <div>
                <Footprints aria-hidden="true" />
                <small title="Movimientos">Mov.</small>
                <strong>{g.moves}</strong>
              </div>
            </section>
            <button
              className="game-pause"
              aria-label="Pausa"
              title="Pausa y menú"
              disabled={out}
              onClick={() => open(1)}
            >
              <Pause fill="currentColor" />
            </button>
          </header>
          <Board
            key={round}
            {...{ b, t: g.t, selected, lit, out, pick, center }}
          />
          <footer className="game-tools" aria-label="Acciones de juego">
            {actions.map(({ Icon, name, disabled, run }, i) => (
              <button
                key={name}
                aria-label={name}
                disabled={disabled || out}
                onClick={run}
              >
                <span>
                  <Icon />
                  {i === 0 && <b>{g.hints}</b>}
                </span>
                {name}
              </button>
            ))}
          </footer>
          {(failed || message || pwaUpdate || (!out && !hint(b).length)) && (
            <aside role="status">
              {failed
                ? 'No hay espacio para guardar'
                : message || (pwaUpdate ? 'Actualización lista · se aplicará al pausar' : 'Sin parejas libres · Mezcla o deshaz')}
            </aside>
          )}
        </div>
      )}
      {menu !== 0 && (
        <div className="shade">
          <article role="dialog" aria-modal aria-label={titles[menu]}>
            <div className="title">
              <h1>{titles[menu]}</h1>
              {menu !== 7 && (
                <button aria-label="Cerrar" onClick={() => open(0)}>
                  <X />
                </button>
              )}
            </div>
            <div className="scroll">
              {menu === 9 && (
                <>
                  <p>
                    Se sustituirá la partida de nivel {levels[g.d]} con{' '}
                    {remaining} parejas pendientes.
                  </p>
                  <button
                    className="primary"
                    onClick={() => fresh(start(config))}
                  >
                    Empezar nueva partida
                  </button>
                  <button onClick={() => open(0)}>Cancelar</button>
                </>
              )}
              {menu === 1 && (
                <>
                  <p>
                    {shapes[g.s]} · {levels[g.d]} · {themes[g.t]} · {fmt(g.time)}
                  </p>
                  <button className="primary" onClick={() => open(0)}>
                    <Play />
                    Continuar
                  </button>
                  <button onClick={() => open(2)}>
                    <Plus />
                    Nueva partida
                  </button>
                  <button onClick={() => open(3)}>
                    <Palette />
                    Cambiar temática
                  </button>
                  <button onClick={() => open(6)}>
                    <RotateCcw />
                    Reiniciar
                  </button>
                  <button onClick={() => open(5)}>
                    <Trophy />
                    Estadísticas
                  </button>
                  <button onClick={() => open(4)}>
                    <Settings />
                    Ajustes
                  </button>
                  <button onClick={() => open(8)}>
                    <BookOpen />
                    Cómo jugar
                  </button>
                  <button onClick={goHome}>Volver al inicio</button>
                </>
              )}
              {menu === 2 && (
                <>
                  <h3>Dificultad</h3>
                  {difficulty}
                  <h3>Tablero</h3>
                  <div className="grid shapes">
                    {shapes.map((name, s) => (
                      <button
                        key={s}
                        className={s === config.s ? 'chosen' : ''}
                        onClick={() => configure({ ...config, s })}
                      >
                        <Mini d={config.d} s={s} />
                        {name}
                      </button>
                    ))}
                  </div>
                  <h3>Temática</h3>
                  <Themes
                    t={config.t}
                    choose={(t) => configure({ ...config, t })}
                  />
                  {remaining > 0 && g.moves > 0 && (
                    <p>Al jugar se sustituirá la partida actual.</p>
                  )}
                </>
              )}
              {menu === 3 && (
                <>
                  {!home && (
                    <p>Conserva el progreso y cambia las ilustraciones.</p>
                  )}
                  <Themes
                    t={home ? config.t : g.t}
                    choose={(t) => {
                      if (home) {
                        configure({ ...config, t })
                        open(0)
                        return
                      }
                      set({
                        ...g,
                        t:
                          t === 6
                            ? (g.t + 1 + Math.floor(Math.random() * 5)) % 6
                            : t,
                      })
                      open(0)
                    }}
                  />
                </>
              )}
              {menu === 4 && (
                <>
                  <h3>Animaciones</h3>
                  <div className="grid three">
                    {['Sin animar', 'Suaves', 'Completas'].map((n, i) => (
                      <button
                        key={n}
                        className={motion === i ? 'chosen' : ''}
                        onClick={() => animate(i)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <button onClick={() => open(3)}>
                    <Palette />
                    Cambiar temática
                    <ChevronRight />
                  </button>
                  <button onClick={() => open(8)}>
                    <BookOpen />
                    Cómo jugar
                    <ChevronRight />
                  </button>
                </>
              )}
              {menu === 4 && <p style={{fontSize: "0.8rem", lineHeight: 1.4}}>Analítica de juego: contamos aperturas, acciones y resultados agregados, además del tipo de dispositivo y navegador. No guardamos tu IP, User-Agent completo ni identificadores en la analítica, ni usamos cookies de medición. Respetamos DNT y GPC del navegador.</p>}
{menu === 5 && (
                <div className="scores">
                  {['Nivel', 'Victorias', 'Tiempo', 'Mov.'].map((x) => (
                    <small key={x}>{x}</small>
                  ))}
                  {stats.flatMap((v, i) =>
                    [
                      levels[i],
                      v.wins,
                      v.wins ? fmt(v.best) : '—',
                      v.moves || '—',
                    ].map((n, j) => <span key={i + '-' + j}>{n}</span>),
                  )}
                  <p>
                    Mejor tiempo y menor número de movimientos por dificultad.
                  </p>
                </div>
              )}
              {menu === 6 && (
                <>
                  <p>
                    Volverás al reparto inicial y el reloj empezará de cero.
                  </p>
                  <button
                    className="primary"
                    onClick={() => { track("restart", { level: g.d + 1 }); fresh(start(g, g.seed)) }}
                  >
                    Reiniciar partida
                  </button>
                  <button onClick={() => open(0)}>Cancelar</button>
                </>
              )}
              {menu === 7 && (
                <>
                  <Trophy className="prize" />
                  <p>
                    {levels[g.d]} · {shapes[g.s]} · {sizes[g.d] / 2} parejas
                  </p>
                  <p>
                    {fmt(g.time)} · {g.moves} movimientos · {3 - g.hints} pistas
                    usadas
                  </p>
                  <p>Mejor tiempo · {fmt(stats[g.d].best)}</p>
                  <button className="primary" onClick={() => open(2)}>
                    Nueva partida
                  </button>
                  <button onClick={() => open(5)}>Estadísticas</button>
                  <button onClick={goHome}>Volver al inicio</button>
                </>
              )}
              {menu === 8 && (
                <>
                  <p>
                    Retira dos fichas con la misma imagen. Cada una debe estar
                    descubierta y tener libre el lado izquierdo o el derecho.
                    Las fichas libres se ven más luminosas.
                  </p>
                  <p>
                    Toca de nuevo para cancelar. Arrastra para mover, usa dos
                    dedos o la rueda para ampliar y pulsa Centrar para recuperar
                    la vista.
                  </p>
                  <p>
                    Dispones de tres pistas. Mezclar conserva las parejas y
                    garantiza una salida. Cada retirada, mezcla o acción de
                    deshacer cuenta como un movimiento.
                  </p>
                  <button className="primary" onClick={() => open(0)}>
                    Entendido
                  </button>
                </>
              )}
            </div>
            {menu === 2 && (
              <button className="primary" onClick={launch}>
                <Play fill="currentColor" />
                Jugar
              </button>
            )}
          </article>
        </div>
      )}
    </main>
  )
}
export default App
