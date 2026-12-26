import { memo } from 'react'
import { collections, defs } from './catalog'
export const Catalog = memo(function Catalog() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs
        dangerouslySetInnerHTML={{
          __html:
            defs +
            collections
              .map((set, t) =>
                set
                  .map(
                    (s, i) =>
                      '<symbol viewBox="0 0 64 64" id="pic' +
                      t +
                      '-' +
                      i +
                      '"><g stroke="#402712" stroke-opacity=".22" stroke-linejoin="round" stroke-linecap="round" stroke-width=".95">' +
                      s +
                      '</g></symbol>',
                  )
                  .join(''),
              )
              .join('')
              .replaceAll(
                '<path fill="none"',
                '<path stroke-opacity="1" fill="none"',
              ),
        }}
      />
    </svg>
  )
})
export function Art({ t, f }: { t: number; f: number }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden>
      <use href={'#pic' + t + '-' + f} />
    </svg>
  )
}
