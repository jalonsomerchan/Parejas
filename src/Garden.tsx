import { memo } from 'react'
import { rng } from './generator'
const r = rng(431)
const dust = Array.from({ length: 95 }, () => ({
  x: r() * 100,
  y: r() * 100,
  size: r() * 3 + 1,
}))
function Branch({ gold = false }: { gold?: boolean }) {
  return (
    <g
      stroke={gold ? '#eec36b' : '#8cb788'}
      strokeWidth={gold ? 1.4 : 2}
      strokeOpacity={gold ? 0.74 : 0.38}
      fill={gold ? 'none' : 'url(#fern)'}
    >
      <path d="M-5 390Q60 170 300 18" fill="none" strokeWidth="3" />
      {Array.from({ length: 12 }, (_, i) => {
        const t = i / 13
        return (
          <g
            key={i}
            transform={`translate(${-5 + 130 * t + 175 * t * t} ${390 - 440 * t + 68 * t * t}) rotate(${i * 2.7 + 16}) scale(${1.25 - t * 0.69})`}
          >
            <g transform={i % 2 ? 'rotate(61)' : 'scale(-1 1) rotate(24)'}>
              <path d="M0 0Q-3 -86 92 -128C62 -82 91 -49 0 0Z" />
              <path
                d="M0 0Q49 -54 84 -116M23 -29L30 -67M37 -48L64 -74M49 -67L58 -97"
                fill="none"
              />
            </g>
          </g>
        )
      })}
    </g>
  )
}
export const Garden = memo(function Garden() {
  return (
    <div className="garden">
      <svg width="0" height="0">
        <defs>
          <linearGradient id="fern" x2=".95" y2=".25">
            <stop stopColor="#03282c" />
            <stop offset=".55" stopColor="#166155" />
            <stop offset="1" stopColor="#66a974" />
          </linearGradient>
        </defs>
      </svg>
      {[0, 1, 2, 3].map((i) => (
        <svg key={i} className={'vine v' + i} viewBox="0 0 450 470">
          <g opacity=".6" transform="translate(-65 -105) rotate(12)">
            <Branch />
          </g>
          <g transform="translate(-68 -54) rotate(-17)">
            <Branch />
          </g>
          <g transform="translate(20 -23) rotate(14) scale(.74)">
            <Branch />
          </g>
          <g transform="translate(4 -4) rotate(-6) scale(.63)">
            <Branch gold />
          </g>
        </svg>
      ))}
      {dust.map(({ x, y, size }, i) => (
        <i
          key={i}
          style={{
            left: x + '%',
            top: y + '%',
            width: size,
            height: size,
            opacity: size * 0.23,
            animationDelay: -i * 0.61 + 's',
          }}
        />
      ))}
    </div>
  )
})
