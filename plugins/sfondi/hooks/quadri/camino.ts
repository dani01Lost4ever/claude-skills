import { Grid, hash } from '../scene'
import { ASP, H, W, anima, brilla, cade, emetti, fbm, filtroAlone, glifo, gradienteAlone, lim, pose, px, py, r, toni, tono } from '../ascii'
import type { Scena } from '../ascii'

// Camino: un muro di mattoni illuminato dal fuoco, la mensola con l'orologio e le
// candele, un quadro, la legna a ceppi e le fiamme: ogni posa e' un campo di
// luminanza (rampa di caratteri, colore dal calore) che si alterna a scatti con
// il bagliore che respira, le scintille che salgono e le braci che pulsano.

const OX = 44
const OW = 62
const OY = 14
const PAV = 41
const FUOCO_X = 75
const FUOCO_Y = 36

const MATTONI = toni(['#120807', '#2a130e', '#4a2418', '#7a3a22', '#b0562e', '#d87a3e'], 7)
const FONDO = toni(['#070303', '#150907', '#2a120c', '#4e2214', '#7e3a1e'], 6)
const LEGNO = toni(['#150a05', '#2c170c', '#52301a', '#8a5428', '#d8903c', '#ffc65e'], 7)
const FIAMMA = toni(['#4a0a06', '#9a2008', '#d84a14', '#ff8420', '#ffb832', '#ffe070', '#fff6c8'], 8)

/** Il calore della luce del fuoco a una cella, in 0..1. */
const luce = (x: number, y: number): number => Math.max(0, 1 - Math.hypot((x - FUOCO_X) / ASP / 24, (y - FUOCO_Y) / 20))

const muro = (): Grid => {
  const g = new Grid(W, H)

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dentro = x >= OX && x < OX + OW && y >= OY && y <= PAV
      const l = luce(x, y)

      if (dentro) {
        // L'interno della bocca: mattoni anneriti dal fumo, piu' caldi vicino alle fiamme.
        const giunto = (x + (y % 2) * 4) % 8 === 0

        g.put(x, y, giunto ? '|' : glifo(0.4 + 0.3 * hash(x, y, 33), 0.35, 0.8), tono(FONDO, l * 1.1))
        continue
      }
      const giunto = (x + (y % 2) * 4) % 8 === 0
      const cornice = x >= OX - 3 && x < OX + OW + 3 && y >= OY - 2 && y <= PAV + 1

      g.put(x, y, giunto ? '|' : glifo(0.5 + 0.4 * hash(x, y, 31), 0.45, 0.92), tono(MATTONI, l * 1.25 + 0.2 + (cornice ? 0.18 : 0)))
    }
  }
  // La mensola, con il bordo chiaro, e il pavimento di assi.
  for (let x = OX - 8; x < OX + OW + 8; x++) {
    g.put(x, OY - 3, '▀', '#7a5538')
    g.put(x, OY - 2, '=', '#8a6038')
    g.put(x, OY - 1, '#', '#4a2c1a')
  }
  for (let x = 0; x < W; x++) {
    for (let y = PAV + 1; y < H; y++) {
      const l = luce(x, y + 3)

      g.put(x, y, (x + y * 7) % 13 === 0 ? '|' : glifo(0.5 + 0.2 * hash(x, y, 35), 0.45, 0.8), tono(LEGNO, 0.04 + l * 1.1))
    }
  }
  // L'orologio, due candele e un vaso, sopra la mensola.
  const m = OY - 4
  const cx = FUOCO_X

  g.sprite(cx - 4, m - 4, ['.-----.', '|  |  |', '| (O) |', '|_____|'], '#b89b6a')
  g.put(cx, m - 3, '◷', '#ffd27a')
  g.sprite(OX + 6, m - 2, ['|', '|', '|'], '#e8dcc0')
  g.sprite(OX + OW - 8, m - 2, ['|', '|', '|'], '#e8dcc0')
  g.sprite(OX + OW - 16, m - 3, [' ,', '(°)', ' |', '/_\\'], '#4a7a52')
  // Il quadro: un paesaggio di montagne al tramonto in una cornice dorata.
  const qx = FUOCO_X - 15
  const qy = 1
  const qw = 30
  const qh = 7

  for (let y = 0; y < qh; y++) {
    for (let x = 0; x < qw; x++) {
      const bordo = x === 0 || y === 0 || x === qw - 1 || y === qh - 1

      if (bordo) {
        g.put(qx + x, qy + y, '#', '#a07a38')
        continue
      }
      const cresta = 3.6 + 1.6 * Math.sin(x * 0.45) + 1.1 * Math.sin(x * 0.9 + 1)
      const cielo = y < cresta

      g.put(qx + x, qy + y, cielo ? glifo(0.2 + 0.35 * (y / qh) + (hash(x, y, 4) - 0.5) * 0.04, 0.05, 0.6) : glifo(0.55 + 0.25 * hash(x, y, 5), 0.5, 0.9), cielo ? tono(FIAMMA, 0.3 + 0.45 * (y / qh)) : '#1a1224')
    }
  }
  g.put(qx + 21, qy + 2, '@', '#fff0c4')

  return g
}

/** Un ceppo orizzontale: tondo, chiaro sopra e scuro sotto, con la corteccia e il bagliore delle braci. */
const ceppo = (g: Grid, x0: number, x1: number, y0: number, spessore: number, seme: number): void => {
  for (let x = x0; x <= x1; x++) {
    for (let k = 0; k < spessore; k++) {
      const n = (k + 0.5) / spessore
      const lam = Math.sin(Math.PI * (0.2 + 0.7 * (1 - n))) * (0.5 + 0.5 * luce(x, y0 + k))
      const corteccia = fbm(x * 0.5, k * 1.4, seme, 2)

      g.put(x, y0 + k, glifo(0.38 + 0.5 * lam + (corteccia - 0.5) * 0.3, 0.4, 1), tono(LEGNO, 0.1 + 0.8 * lam + 0.15 * (luce(x, y0) > 0.5 ? 1 : 0)))
    }
  }
  for (let k = 0; k < spessore; k++) {
    g.put(x0, y0 + k, 'O', tono(LEGNO, 0.7))
    g.put(x1, y0 + k, 'O', tono(LEGNO, 0.5))
  }
}

const base = (): Grid => {
  const g = new Grid(W, H)

  ceppo(g, 50, 100, 38, 3, 41)
  ceppo(g, 56, 94, 35, 3, 42)
  ceppo(g, 62, 86, 32, 3, 43)
  // Qualche ramo sottile appoggiato di traverso.
  for (let k = 0; k < 14; k++) {
    g.put(60 + k, 30 - k * 0.6, '/', tono(LEGNO, 0.25))
    g.put(90 - k, 30 - k * 0.5, '\\', tono(LEGNO, 0.3))
  }
  // Gli alari di ferro ai lati.
  g.sprite(OX + 1, PAV - 4, ['_/\\_', ' || ', ' || ', '_||_'], '#4a4048')
  g.sprite(OX + OW - 5, PAV - 4, ['_/\\_', ' || ', ' || ', '_||_'], '#4a4048')

  return g
}

/** Una posa della fiamma al tempo `t`: cresta alta al centro, lingue che salgono e si staccano. */
const fiamma = (k: number): string => {
  const g = new Grid(W, H)
  const t = k * 0.5
  const x0 = OX + 4
  const x1 = OX + OW - 4
  const centro = FUOCO_X

  for (let x = x0; x < x1; x++) {
    const env = Math.max(0, 1 - ((x - centro) / ((x1 - x0) / 2)) ** 2) ** 0.55
    const alto = 25 * env * (0.6 + 0.4 * Math.sin(x * 0.31 + t * 2.3) * Math.cos(x * 0.13 - t * 1.7))

    for (let y = PAV - 3; y > PAV - 3 - alto - 2; y--) {
      const h = (PAV - 3 - y) / Math.max(1, alto)
      const liscio = lim((1 - h) * env * 1.15 + 0.1)
      const n = (fbm(x * 0.2, y * 0.3 - t * 2.4, 77 + k, 3) - 0.5) * 0.85
      const v = lim(liscio + n * (0.4 + h))

      if (v < 0.14 || h > 1.05) {
        continue
      }
      g.put(x, y, glifo(0.12 + 0.88 * v, 0.02, 1), tono(FIAMMA, liscio * 0.92 + 0.08))
    }
  }

  return emetti(g)
}

export const camino: Scena = {
  cielo: ['#150907', '#0d0504'],
  defs: gradienteAlone('bagliore', '#ff7a2e', 0.5) + filtroAlone('fiamma', px(OX), py(OY), px(OW), py(PAV - OY + 2), 5, 18, 1.1),
  corpo: () => {
    const fiamme = Array.from({ length: 6 }, (_, k) => fiamma(k))
    let faville = ''

    for (let k = 0; k < 22; k++) {
      const x = FUOCO_X + (r(k, 91) - 0.5) * OW * 0.5
      const dur = 3.5 + r(k, 92) * 4

      faville += cade(r(k, 93) < 0.5 ? '.' : "'", '#ffb347', x, PAV - 8, x + (r(k, 94) - 0.5) * 10, 3, dur, r(k, 95) * dur, 1.5, 1.6 + r(k, 96), true)
    }
    let braci = ''

    for (let x = 52; x < 100; x += 2) {
      braci += brilla(x + Math.floor(r(x, 97) * 2), PAV - 1 + Math.floor(r(x, 98) * 2) - 2, '*', r(x, 99) < 0.5 ? '#ff7a2e' : '#ffb347', 1.2 + r(x, 100) * 2, r(x, 101) * 3, 0.2)
    }
    const cx = px(FUOCO_X) + 6
    const cy = py(FUOCO_Y)

    return (
      emetti(muro()) +
      emetti(base()) +
      `<ellipse cx="${cx}" cy="${cy}" rx="820" ry="560" fill="url(#bagliore)">${anima('opacity', '.55;.85;.6;.95;.55', 2.3, 0)}</ellipse>` +
      `<g filter="url(#fiamma)">${pose(fiamme, 2.4)}</g>` +
      braci +
      faville +
      brilla(OX + 6, OY - 7, '`', '#ffd27a', 0.9, 0, 0.5) +
      brilla(OX + OW - 8, OY - 7, '`', '#ffd27a', 1.1, 0.4, 0.5)
    )
  },
}
