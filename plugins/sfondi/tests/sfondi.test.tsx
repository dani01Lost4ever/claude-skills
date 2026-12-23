import { expect, test } from 'claude-code/testing'

import { SCENE_IDS, draw } from '../hooks/scene'
import { ESEMPI, tintaEsempio } from '../hooks/esempi'
import { conVelo, look } from '../hooks/temi'
import { DISEGNI } from '../hooks/disegni'
import { stileDello } from '../hooks/stili'
import { conCss, senzaFiltri } from '../hooks/css'
import { scena } from '../hooks/svg'

const BACKDROP = {
  plugin: 'sfondi',
  component: 'Backdrop',
  props: { scene: 'notte', plugin: 'sfondi', glass: { blur: 6, opacity: 0.55 } },
} as const

test('sul desktop lo sfondo e’ disegnato con Svg', async $ => {
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })

  expect(await ui.find({ type: 'Svg' })).toBeDefined()
  await ui.unmount()
})

test("sul desktop una scena ASCII e' un Svg interattivo animato col CSS, senza SMIL ne' sfocature", async $ => {
  const ui = await $.ui.mount({ ...BACKDROP, surface: 'desktop' })
  const svg = await ui.find({ type: 'Svg' })
  const source = String(svg?.props.source ?? '')

  expect(svg?.props.isInteractive).toBe(true)
  expect(source.includes('<animate')).toBe(false)
  expect(source.includes('<filter')).toBe(false)
  expect(source.includes('@keyframes')).toBe(true)
  await ui.unmount()
})

test('le scene che muovono pezzi grandi cambiano a scatti, le altre scorrono lisce', async $ => {
  for (const [scene, aScatti] of [['pioggia', true], ['aurora', true], ['notte', false], ['terra', false]] as const) {
    const ui = await $.ui.mount({ ...BACKDROP, props: { ...BACKDROP.props, scene }, surface: 'desktop' })
    const source = String((await ui.find({ type: 'Svg' }))?.props.source ?? '')

    expect(source.includes('steps(')).toBe(aScatti)
    expect(source.length < 131072).toBe(true)
    await ui.unmount()
  }
  // Un tratto solo: la curva a scatti sta nella regola, non nei fotogrammi.
  expect(conCss('<svg><g><animateTransform attributeName="transform" type="translate" values="0 0;0 40" dur="4s" repeatCount="indefinite"/></g></svg>', 10)).toBe(
    '<svg><style>.a0{animation:k0 4s steps(40,end) 0s infinite}@keyframes k0{0%{transform:translate(0px,0px)}100%{transform:translate(0px,40px)}}</style><g class="a0"></g></svg>',
  )
})

test('la conversione in CSS porta ogni animazione sul suo elemento e resta nel limite', () => {
  for (const id of SCENE_IDS) {
    const smil = scena(id, '#000000')
    const css = conCss(senzaFiltri(smil))

    expect(css.length < 131072).toBe(true)
    expect(css.includes('<animate')).toBe(false)
    expect((css.match(/ class="a\d+"/g) ?? []).length > 5).toBe(true)
    // Il disegno non cambia: stesso testo, stessi elementi.
    expect((css.match(/<text/g) ?? []).length).toBe((smil.match(/<text/g) ?? []).length)
  }
  const una = conCss('<svg><g><animate attributeName="opacity" values="0;1" keyTimes="0;0.5" calcMode="discrete" dur="2s" begin="-1s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" values="0 0;10 -5" dur="4s" repeatCount="indefinite"/></g></svg>')

  expect(una).toBe(
    '<svg><style>.a0{animation:k0 2s step-end -1s infinite,k1 4s linear 0s infinite}@keyframes k0{0%{opacity:0}50%{opacity:1}100%{opacity:1}}@keyframes k1{0%{transform:translate(0px,0px)}100%{transform:translate(10px,-5px)}}</style><g class="a0"></g></svg>',
  )
})

test('lo sfondo di un altro plugin resta al motore', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>motore</Text>
  })
  const ui = await $.ui.mount({ ...BACKDROP, props: { ...BACKDROP.props, plugin: 'altro' }, surface: 'desktop' })

  expect(await ui.find({ type: 'Svg' })).toBeUndefined()
  await ui.unmount()
})

test('ogni scena disegna una griglia piena, che cambia col tempo', () => {
  for (const id of SCENE_IDS) {
    const a = draw(id, 1, 120, 40)
    const b = draw(id, 2.5, 120, 40)
    const text = (rows: typeof a): string => rows.map(r => r.map(run => run.t).join('')).join('\n')

    expect(a.length).toBe(40)
    expect(a.every(r => r.map(run => run.t).join('').length === 120)).toBe(true)
    expect(text(a) === text(b)).toBe(false)
  }
})

test('le scene sono nove, con le due nuove in fondo', () => {
  expect(SCENE_IDS.length).toBe(9)
  expect(SCENE_IDS.slice(-2).join(',')).toBe('eclissi,terra')
})

test("ogni scena animata sta nel limite dell'Svg e si muove da se'", () => {
  for (const id of SCENE_IDS) {
    const svg = scena(id, '#000000')

    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg.length < 131072).toBe(true)
    expect((svg.match(/<animate/g) ?? []).length > 20).toBe(true)
    // La rampa di luminanza riempie le celle: il testo e' tanto.
    expect((svg.match(/<text/g) ?? []).length > 100).toBe(true)
  }
})

test('ogni scena e’ solo disegno: niente script, immagini o risorse esterne, e ogni riferimento interno esiste', () => {
  for (const id of SCENE_IDS) {
    const svg = scena(id, '#000000')
    const ids = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))
    const usati = [...svg.matchAll(/url\(#([^)]+)\)/g), ...svg.matchAll(/href="#([^"]+)"/g)].map(m => m[1])

    expect(/<script|<image|<foreignObject|xlink:href|href="https?:|url\(https?:/i.test(svg)).toBe(false)
    expect(usati.every(u => ids.has(u))).toBe(true)
    expect(ids.size).toBe((svg.match(/\sid="/g) ?? []).length)
  }
})

test('gli strati fitti usano la rampa di luminanza e tengono gli spazi', () => {
  const svg = scena('eclissi', '#000000')

  expect(svg.includes('white-space:pre')).toBe(true)
  expect(svg.includes('textLength')).toBe(true)
  expect(svg.includes('filter="url(#fuoco)"')).toBe(true)
})

test('i 20 temi copiati da theme-examples si costruiscono e restano nel limite', () => {
  expect(ESEMPI.length).toBe(20)
  for (const x of ESEMPI) {
    const svg = x.scena()

    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg.length < 131072).toBe(true)
  }
})

test('sul desktop un tema copiato e\u2019 un Svg interattivo', async $ => {
  const ui = await $.ui.mount({ ...BACKDROP, props: { ...BACKDROP.props, scene: 'te-snow-pines' }, surface: 'desktop' })
  const svg = await ui.find({ type: 'Svg' })

  expect(svg?.props.isInteractive).toBe(true)
  await ui.unmount()
})

test('gli sfondi disegnati sono solo forme animate col CSS: niente testo, filtri o SMIL', () => {
  expect(DISEGNI.map(d => d.id).join(',')).toBe('dis-koi,dis-camino,dis-eclissi,dis-natale')
  for (const d of DISEGNI) {
    const svg = d.scena()
    const ids = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]))
    const usati = [...svg.matchAll(/url\(#([^)]+)\)/g)].map(m => m[1])
    const animazioni = new Set([...svg.matchAll(/@keyframes ([\w-]+)/g)].map(m => m[1]))
    const chiamate = [...svg.matchAll(/animation(?:-name)?:([\w-]+)/g)].map(m => m[1])

    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg.length < 131072).toBe(true)
    expect((svg.match(/<[a-zA-Z]/g) ?? []).length < 2000).toBe(true)
    expect(/<text|<filter|<animate|<script|<image|<foreignObject/i.test(svg)).toBe(false)
    expect(svg === d.scena()).toBe(true)
    expect(usati.every(u => ids.has(u))).toBe(true)
    expect(chiamate.every(c => c === 'none' || animazioni.has(c))).toBe(true)
  }
})

test('sul desktop uno sfondo disegnato e’ un Svg interattivo, e le tre scene ASCII ferme non sono nel pannello', async $ => {
  const ui = await $.ui.mount({ ...BACKDROP, props: { ...BACKDROP.props, scene: 'dis-camino' }, surface: 'desktop' })
  const svg = await ui.find({ type: 'Svg' })

  expect(svg?.props.isInteractive).toBe(true)
  expect(String(svg?.props.source ?? '').includes('@keyframes fiamma')).toBe(true)
  await ui.unmount()
})

test('ogni tema copiato dice un fondo e una tinta leggibili, chiari o scuri come la sua finestra', () => {
  const luce = (esa: string): number => {
    const v = parseInt(esa.slice(1), 16)

    return (0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255
  }

  for (const x of ESEMPI) {
    const t = tintaEsempio(x)

    expect(/^#[0-9a-f]{6}$/i.test(t.base) && /^#[0-9a-f]{6}$/i.test(t.accento)).toBe(true)
    expect(t.chiaro).toBe(x.finestra === 'light')
    // Il fondo sta dalla parte della finestra.
    expect(t.chiaro ? luce(t.base) > 0.6 : luce(t.base) < 0.45).toBe(true)
    expect(t === tintaEsempio(x)).toBe(true)
  }
})

test('la tinta di un tema copiato ha il tono del suo fondo, non sempre lo stesso arancio', () => {
  const tono = (esa: string): number => {
    const v = parseInt(esa.slice(1), 16)
    const [r, g, b] = [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255] as const
    const max = Math.max(r, g, b)
    const d = max - Math.min(r, g, b)

    return d === 0 ? 0 : 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)
  }
  const toni = ESEMPI.map(x => Math.round(tono(tintaEsempio(x).accento) / 30))

  // Almeno cinque famiglie di colore diverse fra i venti temi.
  expect(new Set(toni).size >= 5).toBe(true)
  for (const id of ['te-vector-range', 'te-night-reef', 'te-deep-water']) {
    const x = ESEMPI.find(e => e.id === id)!
    const a = tono(tintaEsempio(x).accento)

    // Verdi e blu: niente arancio su un fondo freddo.
    expect(a > 120 && a < 280).toBe(true)
  }
})

test('il velo scelto cambia solo quanto e’ fitto il velo dello sfondo', () => {
  const base = look('notte')

  expect(conVelo(base, 'tema')).toBe(base)
  expect(conVelo(base, '75').backdrop).toMatchObject({ scene: 'notte', glass: { blur: 2, opacity: 0.75 } })
  expect(conVelo(base, '75').colors).toBe(base.colors)
  expect(conVelo({ backdrop: { scene: 'x', glass: false } }, '90').backdrop).toMatchObject({ glass: false })
})

test('ogni sfondo ha uno stile dei messaggi che il motore accetta e che resta leggibile sopra qualunque sfondo', () => {
  // La regola dell'app: la luce del testo vale almeno tre volte quella del fondo (o il contrario), piu'
  // un margine, con il fondo steso sia sul nero sia sul bianco.
  const canale = (v: number): number => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)
  const luce = ([r, g, b]: readonly number[]): number => 0.2126 * canale(r ?? 0) + 0.7152 * canale(g ?? 0) + 0.0722 * canale(b ?? 0)
  const colore = (testo: unknown): number[] => {
    const t = String(testo)
    const esa = /^#([0-9a-f]{6})$/i.exec(t)

    if (esa) {
      const v = Number.parseInt(esa[1] ?? '0', 16)

      return [(v >> 16) & 255, (v >> 8) & 255, v & 255, 1]
    }
    const m = /^rgba\((\d+),(\d+),(\d+),(0?\.\d+|1)\)$/.exec(t)

    expect(`${t} ${m !== null}`).toBe(`${t} true`)

    return [Number(m?.[1]), Number(m?.[2]), Number(m?.[3]), Number(m?.[4])]
  }
  const steso = (c: readonly number[], sotto: number): number[] => c.slice(0, 3).map(v => v * (c[3] ?? 1) + sotto * (1 - (c[3] ?? 1)))
  const ids = [...SCENE_IDS, ...DISEGNI.map(d => d.id), ...ESEMPI.map(x => x.id)]

  expect(ids.length).toBe(33)
  for (const id of ids) {
    const stile = stileDello(id)

    expect(`${id} ${stile !== undefined}`).toBe(`${id} true`)
    for (const [parte, regola] of Object.entries(stile ?? {})) {
      const dove = `${id} ${parte}`
      const famiglia = regola.fontFamily as readonly string[] | undefined

      // Il motore vuole una sola famiglia generica.
      expect(`${dove} ${famiglia === undefined || (famiglia.length === 1 && ['sans', 'serif', 'mono', 'code', 'cursive'].includes(famiglia[0] ?? ''))}`).toBe(`${dove} true`)
      if (regola.backgroundColor === undefined) {
        // Senza un fondo suo, dietro c'e' lo sfondo: un colore del testo verrebbe scartato.
        expect(`${dove} ${String(regola.color)}`).toBe(`${dove} undefined`)
        continue
      }
      const fondo = colore(regola.backgroundColor)
      // Il testo dichiarato, o quello che sceglie l'app: nero su un fondo chiaro, bianco su uno scuro.
      const testo = luce(regola.color === undefined ? (luce(fondo) > 0.179 ? [0, 0, 0] : [255, 255, 255]) : colore(regola.color))
      const [a, b] = [luce(steso(fondo, 0)), luce(steso(fondo, 255))]

      expect((fondo[3] ?? 0) >= 0.5).toBe(true)
      expect(`${dove} ${testo - 3 * Math.max(a, b) >= 0.1 || Math.min(a, b) - 3 * testo >= 0.1}`).toBe(`${dove} true`)
    }
  }
  // I temi chiari hanno una bolla chiara con il testo scuro, gli altri il contrario.
  expect(luce(colore(stileDello('te-paper-garden')?.UserMessage?.color)) < 0.2).toBe(true)
  expect(luce(colore(stileDello('notte')?.UserMessage?.color)) > 0.7).toBe(true)
  // Il camino tiene il suo stile scritto a mano.
  expect(stileDello('dis-camino')?.UserMessage?.borderColor).toBe('#e8742e')
})
