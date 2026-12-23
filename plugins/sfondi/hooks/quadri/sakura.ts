import { Grid, hash } from '../scene'
import { ASP, H, W, brilla, cade, cielo, emetti, fbm, filtroAlone, glifo, gradienteAlone, lim, px, py, r, scintille, toni, tono } from '../ascii'
import type { Scena } from '../ascii'
import { profilo, riempi, sagoma, sfera, versore } from './comune'

// Sakura: un ciliegio in fiore di notte. La chioma e' fatta di grumi di fiori
// ombreggiati dalla luna (a destra), il tronco e i rami hanno la corteccia, e i
// petali cadono piano. Dietro, le colline nella foschia, un torii e una lanterna.

const FIORI = toni(['#2a0e26', '#5a1e48', '#a03c78', '#e0709c', '#ffb7c5', '#fff0f4'], 8)
const CORTECCIA = toni(['#1c0f12', '#3e2424', '#74483c', '#b07a62'], 5)
const LUNA = toni(['#7a5a72', '#c9a0b8', '#f7dfe8', '#fff8fa'], 6)
const COLLINE = toni(['#150d1c', '#241830', '#3a2a4a'], 5)
const COLLINE2 = toni(['#0c0710', '#170e1e', '#261a32'], 5)
const ERBA = toni(['#0b140d', '#16281a', '#244a2a', '#3a6a3c'], 5)
const PIETRA = toni(['#241e2a', '#4a4252', '#7a7084', '#a89eb4'], 5)
const LUCE = versore(0.55, -0.5, 0.67)

const TX = 30
const BASE = H - 5
const GRUMI: ReadonlyArray<readonly [number, number, number]> = [
  [34, 12, 9],
  [17, 15, 6.5],
  [51, 15, 7],
  [26, 6, 6],
  [43, 6, 6.5],
  [60, 11, 5],
  [9, 12, 4.5],
  [35, 20, 5],
  [22, 22, 4],
  [48, 22, 4],
]

const ramo = (g: Grid, x0: number, y0: number, x1: number, y1: number, w: number, seme: number): void => {
  const n = Math.ceil(Math.hypot((x1 - x0) / ASP, y1 - y0) * 2)

  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = x0 + (x1 - x0) * t
    const y = y0 + (y1 - y0) * t
    const spessore = w * (1 - 0.6 * t)

    for (let d = 0; d < spessore; d++) {
      g.put(x + d - spessore / 2 + 0.5, y, glifo(0.45 + 0.4 * hash(i, d, seme), 0.4, 0.85), tono(CORTECCIA, 0.25 + 0.55 * (d / Math.max(1, spessore)) + 0.1 * hash(i, d, seme + 1)))
    }
  }
}

const albero = (): Grid => {
  const g = new Grid(W, H)

  // Il tronco: piu' largo alla base, corteccia a righe, chiaro dal lato della luna.
  for (let y = BASE; y >= 20; y--) {
    const k = (BASE - y) / (BASE - 20)
    const w = 7 - 3.5 * k
    const cx = TX + 0.22 * (BASE - y) + 1.5 * Math.sin(y * 0.2)

    for (let x = Math.floor(cx - w / 2); x <= cx + w / 2; x++) {
      const u = (x - cx) / (w / 2)
      const lam = lim(0.62 + 0.4 * u + (fbm(x * 0.9, y * 0.35, 5, 3) - 0.5) * 0.5)

      g.put(x, y, glifo(0.35 + 0.55 * lam, 0.4, 0.95), tono(CORTECCIA, lam))
    }
  }
  ramo(g, TX + 4, 28, 48, 18, 3, 11)
  ramo(g, TX + 3, 25, 22, 14, 3, 12)
  ramo(g, TX + 4, 23, 40, 9, 2, 13)
  ramo(g, TX + 2, 26, 10, 18, 2, 14)
  ramo(g, TX + 5, 29, 62, 22, 2, 15)
  // La chioma: per ogni cella, il grumo piu' vicino da' la normale e quindi la luce.
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 78; x++) {
      let miglior = 0
      let nu = 0
      let nv = 0

      for (const [bx, by, br] of GRUMI) {
        const u = (x - bx) / (br * ASP)
        const v = (y - by) / br
        const q = 1 - (u * u + v * v)

        if (q > miglior) {
          miglior = q
          nu = u
          nv = v
        }
      }
      if (miglior <= 0 || hash(x, y, 41) > 0.95 - 0.55 * (1 - miglior) ** 2) {
        continue
      }
      const nz = Math.sqrt(Math.max(0, miglior))
      const grana = fbm(x * 0.28, y * 0.55, 43, 3)
      const lam = lim(0.3 + LUCE[0] * nu + LUCE[1] * nv + LUCE[2] * nz + (grana - 0.5) * 0.55)
      const liscio = lim(0.3 + LUCE[0] * nu + LUCE[1] * nv + LUCE[2] * nz + (grana - 0.5) * 0.3)
      const v = 0.28 + 0.72 * lam

      g.put(x, y, glifo(v + (hash(x, y, 44) - 0.5) * 0.08, 0.12, 1), tono(FIORI, liscio * 0.8 + 0.2))
    }
  }

  return g
}

const LONTANA = profilo(33, 2.4, 0.04, 5)
const VICINA = profilo(37, 1.8, 0.05, 9)

const paesaggio = (): Grid => {
  const g = new Grid(W, H)

  riempi(g, LONTANA, H, COLLINE, [0.6, 0.9], 51)
  riempi(g, VICINA, H, COLLINE2, [0.62, 0.92], 52)
  // Il torii in lontananza, nella foschia.
  const rosso = toni(['#3a1218', '#7a2a2a', '#c8402a'], 4)

  for (const px0 of [92, 103]) {
    for (let y = 31; y < 39; y++) {
      g.put(px0, y, '|', tono(rosso, 0.5))
      g.put(px0 + 1, y, '|', tono(rosso, 0.8))
    }
  }
  for (let x = 89; x <= 107; x++) {
    g.put(x, 31, '=', tono(rosso, 0.95))
    g.put(x, 33, '-', tono(rosso, 0.7))
  }
  // L'erba del prato con i petali caduti.
  for (let y = H - 5; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const petalo = hash(x, y, 55) < 0.14

      g.put(x, y, petalo ? (hash(x, y, 56) < 0.5 ? '.' : ',') : glifo(0.45 + 0.4 * hash(x, y, 57), 0.5, 0.88), petalo ? tono(FIORI, 0.55 + 0.3 * hash(x, y, 58)) : tono(ERBA, 0.15 + 0.2 * (y - (H - 5)) / 5 + 0.3 * fbm(x * 0.1, y, 59, 2)))
    }
  }
  // La lanterna di pietra con la finestra accesa.
  const lx = 112
  const ly = H - 14

  g.sprite(lx + 2, ly, ['  __  ', ' /__\\ ', '  ||  '], tono(PIETRA, 0.8))
  g.sprite(lx + 1, ly + 3, ['|[]|', '|__|'], tono(PIETRA, 0.55))
  g.sprite(lx + 2, ly + 5, ['||'], tono(PIETRA, 0.4))
  g.sprite(lx, ly + 6, ['_|__|_'], tono(PIETRA, 0.5))
  g.put(lx + 2, ly + 3, '@', '#ffc46b')
  g.put(lx + 3, ly + 3, '@', '#ffc46b')

  return g
}

export const sakura: Scena = {
  cielo: ['#1a0f28', '#2a1630'],
  defs: gradienteAlone('alonSakura', '#ffd6e6', 0.45) + filtroAlone('lunaSakura', px(122) - 200, py(9) - 200, 400, 400, 5, 18, 1.1),
  corpo: () => {
    const sk = new Grid(W, H)

    cielo(sk, 0.012, 26, ['#3a2a4a', '#6a4a7a'], 61)
    const luna = new Grid(W, H)

    sfera(luna, 122, 9, 6, versore(-0.3, -0.3, 0.9), (u, v, z, lam, x, y) => {
      const b = lim(0.5 + 0.5 * lam ** 0.7 + (fbm(u * 3, v * 3, 7, 3) - 0.5) * 0.25 + (hash(x, y, 2) - 0.5) * 0.02)

      return [glifo(b), tono(LUNA, b)]
    })
    let petali = ''

    for (let k = 0; k < 46; k++) {
      const x0 = -6 + r(k, 51) * (W + 6)
      const dur = 16 + r(k, 52) * 18
      const ch = r(k, 53) < 0.4 ? "'" : r(k, 53) < 0.7 ? '*' : r(k, 53) < 0.85 ? ',' : '°'

      petali += cade(ch, r(k, 54) < 0.5 ? '#ffb7c5' : '#ff8fab', x0, -2, x0 + 14 + r(k, 55) * 26, H + 1, dur, r(k, 56) * dur, 2 + r(k, 57) * 2, 3 + r(k, 58) * 3)
    }
    let fiori = ''

    for (let k = 0; k < 30; k++) {
      const [bx, by, br] = GRUMI[k % GRUMI.length] ?? GRUMI[0]!
      const a = r(k, 81) * 6.28
      const d = Math.sqrt(r(k, 82)) * 0.8

      fiori += brilla(bx + Math.cos(a) * d * br * ASP, by + Math.sin(a) * d * br, r(k, 83) < 0.5 ? '*' : '@', '#fff0f4', 3 + r(k, 84) * 4, r(k, 85) * 6, 0.3)
    }

    return (
      `<ellipse cx="${px(122) + 6}" cy="${py(9) + 11}" rx="300" ry="300" fill="url(#alonSakura)"/>` +
      emetti(sk) +
      scintille(20, 22, 61, ['#f3e6f3', '#c9a6d9']) +
      `<g filter="url(#lunaSakura)">${emetti(luna)}</g>` +
      sagoma(LONTANA, H, '#241a36') +
      sagoma(VICINA, H, '#120b1c') +
      emetti(paesaggio()) +
      emetti(albero()) +
      fiori +
      brilla(115, H - 11, '@', '#ffd27a', 5, 1, 0.45) +
      petali
    )
  },
}
