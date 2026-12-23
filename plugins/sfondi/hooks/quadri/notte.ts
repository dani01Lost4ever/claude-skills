import { Grid, hash } from '../scene'
import { H, W, brilla, cade, cielo, cometa, emetti, f, fbm, filtroAlone, glifo, gradienteAlone, lim, passo, px, py, r, scintille, toni, tono } from '../ascii'
import type { Scena } from '../ascii'
import { abete, nuvolaViaggio, profilo, riempi, sagoma, sfera, versore } from './comune'

// Notte: una luna grande e ombreggiata coi suoi crateri, la Via Lattea di polvere di
// stelle, nuvole fitte che passano davanti alla luna, tre file di colline con gli abeti
// e una casa con la finestra accesa.

const LUNA = toni(['#0a0e22', '#242840', '#4a4c62', '#7d7a80', '#b9b096', '#e6dcb8', '#fff7de'], 8)
const POLVERE = toni(['#141a38', '#1d2650', '#2b386c', '#3c4d88'], 5)
const NUVOLE = toni(['#10163a', '#1c2552', '#2f3b78', '#5c6cb0'], 5)
const LONTANE = toni(['#0b1030', '#1a2250', '#2c3a74'], 5)
const MEDIE = toni(['#090d25', '#141a3c', '#222c5a'], 5)
const VICINE = toni(['#050813', '#0b1027', '#161e40'], 5)
const ABETI = toni(['#040711', '#0a1022', '#18214a', '#2c3a72'], 5)

const LUCE = versore(-0.55, -0.35, 0.76)
const LX = 108
const LY = 12.5
const LR = 9.5

/** Una luna di crateri: i bordi chiari sul lato della luce, il fondo scuro, i mari piu' scuri. */
const luna = (): Grid => {
  const g = new Grid(W, H)
  const crateri = Array.from({ length: 40 }, (_, k) => {
    const a = r(k, 1) * 6.283
    const d = Math.sqrt(r(k, 2)) * 0.92

    return { u: Math.cos(a) * d, v: Math.sin(a) * d, rc: 0.04 + r(k, 3) ** 2 * 0.2 }
  })
  const lx = LUCE[0] / Math.hypot(LUCE[0], LUCE[1])
  const ly = LUCE[1] / Math.hypot(LUCE[0], LUCE[1])

  sfera(g, LX, LY, LR, LUCE, (u, v, z, lam, x, y) => {
    if (lam <= 0.03) {
      return lam > -0.18 ? ['.', tono(LUNA, 0.04)] : undefined
    }
    const mari = passo(0.5, 0.64, fbm(u * 2.4 + 3, v * 2.4 + 1, 5, 4))
    let b = (0.3 + 0.7 * lam ** 0.7) * (1 - 0.34 * mari)

    for (const c of crateri) {
      const du = u - c.u
      const dv = v - c.v
      const len = Math.hypot(du, dv) + 1e-6
      const d = len / c.rc

      if (d < 1) {
        b += -0.05 * (1 - d * d) - ((du * lx + dv * ly) / len) * 0.17 * d * d
      } else if (d < 1.7) {
        b += 0.12 * Math.exp(-(((d - 1) / 0.16) ** 2)) + 0.04 * Math.exp(-(((d - 1.3) / 0.3) ** 2))
      }
    }
    const liscio = lim((0.3 + 0.7 * lam ** 0.7) * (1 - 0.34 * mari) * (0.74 + 0.26 * z ** 0.4), 0.08, 1)

    b = lim(b * (0.74 + 0.26 * z ** 0.4) + (hash(x, y, 2) - 0.5) * 0.02, 0.08, 1)

    return [glifo(b), tono(LUNA, liscio)]
  })

  return g
}

/** Polvere di stelle in una fascia obliqua, e le stelle ferme. */
const fondoCielo = (): Grid => {
  const g = new Grid(W, H)

  for (let y = 0; y < H - 11; y++) {
    for (let x = 0; x < W; x++) {
      const d = Math.abs(y - (36 - 0.36 * x)) / 7.5
      const q = Math.exp(-d * d) * (0.35 + 0.9 * fbm(x * 0.07, y * 0.2, 4, 4))
      const vicinoLuna = Math.hypot((x - LX) / 2.2, y - LY) < LR * 1.5

      if (q > 0.24 && !vicinoLuna) {
        g.put(x, y, glifo(0.1 + q * 0.32 + (hash(x, y, 3) - 0.5) * 0.03, 0.02, 0.4), tono(POLVERE, q))
      }
    }
  }
  cielo(g, 0.014, H - 11, ['#2b3566', '#4a5796'], 71)
  for (let k = 0; k < 24; k++) {
    g.put(Math.floor(r(k, 21) * W), Math.floor(r(k, 22) * (H - 14)), r(k, 23) < 0.5 ? '+' : '*', '#aab6ee')
  }

  return g
}

const lontana = profilo(31, 2.2, 0.045, 3)
const media = profilo(35, 2, 0.06, 8)
const vicina = profilo(39, 1.4, 0.05, 15)

for (let x = 18; x <= 46; x++) {
  vicina[x] = 39
}

/** Le sagome piene delle colline e della casa, sotto il testo. */
const masse = (): string =>
  sagoma(lontana, H, '#101842') +
  sagoma(media, H, '#0a1032') +
  sagoma(vicina, H, '#05081c') +
  `<rect x="${px(22)}" y="${py(34)}" width="${px(17)}" height="${py(5)}" fill="#0d1536"/>` +
  `<polygon points="${px(20)},${py(34)} ${px(30.5)},${py(29)} ${px(41)},${py(34)}" fill="#0f1a40"/>`

/** Colline, abeti e la casa. */
const paesaggio = (): Grid => {
  const g = new Grid(W, H)
  riempi(g, lontana, H, LONTANE, [0.62, 0.9], 11)
  for (let x = 0; x < W; x += 2 + Math.floor(hash(x, 1, 5) * 3)) {
    if (hash(x, 2, 5) < 0.5) {
      abete(g, x, Math.floor(lontana[x] ?? 31) + 1, 2 + Math.floor(hash(x, 3, 5) * 2), LONTANE, true, 1)
    }
  }
  riempi(g, media, H, MEDIE, [0.62, 0.92], 21)
  for (let x = 1; x < W; x += 3 + Math.floor(hash(x, 1, 6) * 4)) {
    abete(g, x, Math.floor(media[x] ?? 35) + 1, 4 + Math.floor(hash(x, 2, 6) * 3), ABETI, true, 2)
  }
  riempi(g, vicina, H, VICINE, [0.64, 0.94], 31)
  for (const x of [4, 9, 52, 57, 63, 70, 118, 124, 131, 138, 144]) {
    abete(g, x, Math.floor(vicina[x] ?? 39) + 1, 7 + Math.floor(hash(x, 4, 7) * 5), ABETI, true, 3)
  }
  // La casa: i muri, il tetto con la neve, il camino, la finestra accesa e la porta.
  const x0 = 22
  const base = 39
  const muro = toni(['#0b1128', '#1a2248', '#2b3668'], 4)

  for (let y = base - 5; y < base; y++) {
    for (let x = x0; x < x0 + 17; x++) {
      g.put(x, y, glifo(0.45 + 0.22 * hash(x, y, 8), 0.3, 0.7), tono(muro, x > x0 + 13 ? 0.7 : 0.3))
    }
  }
  for (let k = 0; k < 5; k++) {
    for (let x = x0 - 2 + k * 2 - 1; x <= x0 + 18 - k * 2 + 1; x++) {
      const bordo = x <= x0 - 2 + k * 2 || x >= x0 + 18 - k * 2
      const neve = k < 2 || bordo

      g.put(x, base - 10 + k, bordo ? (x < x0 + 8 ? '/' : '\\') : glifo(0.62 + 0.2 * hash(x, k, 9), 0.5, 0.95), tono(neve ? toni(['#2a3568', '#6d7cb6', '#c9d3f0'], 4) : muro, neve ? (bordo ? 0.5 : 0.75 + 0.2 * hash(x, k, 10)) : 0.3))
    }
  }
  for (let y = base - 14; y < base - 8; y++) {
    g.put(x0 + 12, y, '█', '#1a2248')
    g.put(x0 + 13, y, '█', '#232d5c')
  }
  g.put(x0 + 12, base - 15, '_', '#6d7cb6')
  g.put(x0 + 13, base - 15, '_', '#6d7cb6')
  for (const [wx, wy] of [[x0 + 3, base - 4], [x0 + 4, base - 4], [x0 + 3, base - 3], [x0 + 4, base - 3]] as const) {
    g.put(wx, wy, '@', '#ffcf7a')
  }
  for (const wy of [base - 3, base - 2, base - 1]) {
    g.put(x0 + 10, wy, '█', '#05070f')
    g.put(x0 + 11, wy, '█', '#05070f')
  }
  // Staccionata e prato davanti.
  for (let x = 0; x < W; x++) {
    g.put(x, H - 2, hash(x, 1, 12) < 0.6 ? ',' : '"', tono(VICINE, 0.95))
    g.put(x, H - 1, hash(x, 2, 12) < 0.55 ? '.' : ',', tono(VICINE, 0.85))
  }

  return g
}

export const notte: Scena = {
  cielo: ['#060a1e', '#101a3e'],
  defs: gradienteAlone('alonLuna', '#d4dcff', 0.5) + filtroAlone('lunaBagliore', px(LX) - 340, py(LY) - 340, 680, 680, 6, 22, 1.1),
  corpo: () => {
    const cx = px(LX) + 6
    const cy = py(LY) + 11.5

    return (
      `<ellipse cx="${cx}" cy="${cy}" rx="${f(LR * 23 * 2.2)}" ry="${f(LR * 23 * 2.2)}" fill="url(#alonLuna)" opacity=".8"/>` +
      emetti(fondoCielo()) +
      scintille(55, H - 12, 11, ['#e9ecff', '#a9b6ee', '#ffe9b0']) +
      `<g filter="url(#lunaBagliore)">${emetti(luna())}</g>` +
      nuvolaViaggio(54, 8, 15, 1, NUVOLE, 250, 40) +
      nuvolaViaggio(70, 9, 21, 2, NUVOLE, 330, 160) +
      nuvolaViaggio(46, 7, 8, 3, NUVOLE, 290, 250) +
      nuvolaViaggio(62, 8, 26, 4, NUVOLE, 380, 20) +
      nuvolaViaggio(38, 6, 4, 5, NUVOLE, 210, 100) +
      cometa(124, 3, 17, 6, '#dfe6ff') +
      cometa(72, 7, 29, 20, '#cfd8ff') +
      masse() +
      emetti(paesaggio()) +
      brilla(25, 35, '@', '#ffe2a0', 7, 2, 0.45) +
      [0, 1, 2, 3, 4, 5].map(k => cade(k % 2 === 0 ? 'o' : '°', '#46528a', 35, 23, 40 + (k % 3), 11, 11, k * 1.9, 1.6, 4, true)).join('')
    )
  },
}
