import { Grid, hash } from '../scene'
import { H, W, brilla, cielo, cometa, emetti, fbm, glifo, lim, nastro, passo, r, respira, rumore, scintille, toni, tono } from '../ascii'
import type { Scena } from '../ascii'
import { abete, sagoma } from './comune'
import { py } from '../ascii'

// Aurora: tende di luce con i raggi verticali e il bordo basso piu' luminoso,
// verde in basso e viola in alto, che ondeggiano piano sopra montagne innevate,
// una foresta di abeti e un lago ghiacciato che ne cattura il riflesso.

const RAGGI = toni(['#6a3ab8', '#4a6ad0', '#26c8b0', '#34f0a4', '#a4ffd0'], 6)
const NEVE = toni(['#22334e', '#46627e', '#7a9ab8', '#bcd8ec'], 5)
const ROCCIA = toni(['#050b14', '#0a1624', '#12283a', '#1c3a48'], 5)
const ABETI = toni(['#030a0c', '#08181a', '#10302c', '#1c4a3c'], 5)
const LAGO = toni(['#06141c', '#0c2a34', '#15424a', '#22605e'], 5)

/** Una tenda: per ogni colonna un centro e una lunghezza che ondeggiano, raggi a rumore periodico. */
const tenda = (seme: number, alto: number, p: number) => (g: Grid, w: number) => {
  for (let x = 0; x < w; x++) {
    const fx = (x % p) / p
    const centro = g.h * 0.55 + Math.sin(fx * Math.PI * 2 + seme) * g.h * 0.15 + Math.sin(fx * Math.PI * 6 + seme * 2) * g.h * 0.06
    const lungo = alto * (0.62 + 0.38 * Math.sin(fx * Math.PI * 4 + seme))
    const raggio = rumore(fx * 48, 0, seme, 48)
    const onda = rumore(fx * 11, 5, seme + 3, 11)
    const forza = 0.38 + 0.62 * raggio

    for (let y = Math.floor(centro - lungo); y <= Math.ceil(centro + lungo * 0.12); y++) {
      const q = (y - (centro - lungo)) / (lungo * 1.12)
      const profilo = passo(0, 0.8, q) ** 1.1 * (1 - passo(0.8, 1.02, q))
      const v = Math.min(1, (profilo * forza * (0.5 + 0.5 * onda)) ** 0.75 * 1.25)

      if (v > 0.12) {
        g.put(x, y, glifo(0.1 + 0.9 * v, 0.2, 1), q > 0.93 ? '#ff7ac8' : tono(RAGGI, 0.08 + q * 0.8))
      }
    }
  }
}

const paesaggio = (): { g: Grid; masse: string } => {
  const g = new Grid(W, H)
  const catena = (base: number, picchi: number, dolce: number, seme: number, neve: number, pal: readonly string[]): number[] => {
    const creste: number[] = []

    for (let x = 0; x < W; x++) {
      const cresta = Math.floor(base - Math.abs(Math.sin(x * 0.07 + seme)) * picchi - Math.sin(x * 0.023 + seme + 1) * dolce - fbm(x * 0.12, seme, seme, 3) * 2)

      creste.push(cresta)
      for (let y = cresta; y < H - 6; y++) {
        const prof = y - cresta

        if (prof < neve + Math.floor(hash(x, 0, 48) * 2)) {
          g.put(x, y, glifo(0.5 + 0.35 * hash(x, y, 49), 0.45, 0.88), tono(NEVE, prof === 0 ? 0.9 : 0.6 - prof * 0.12 + 0.15 * (x % 5 < 2 ? 1 : 0)))
        } else {
          g.put(x, y, glifo(0.5 + 0.4 * hash(x, y, 50), 0.5, 0.9), tono(pal, lim(0.65 - prof * 0.05 + 0.15 * fbm(x * 0.2, y * 0.5, seme, 2))))
        }
      }
    }

    return creste
  }
  const lontana = catena(34, 8, 3, 1, 3, ROCCIA)
  const vicina = catena(38, 5, 2, 4, 2, toni(['#030810', '#07101c', '#0e1c2c'], 4))
  // I pini, e il lago ghiacciato col suo riflesso.
  for (let x = 1; x < W; x += 2 + Math.floor(hash(x, 1, 52) * 4)) {
    abete(g, x, H - 6, 4 + Math.floor(hash(x, 2, 52) * 6), ABETI, hash(x, 3, 52) < 0.6, 6)
  }
  for (let y = H - 5; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const k = (y - (H - 5)) / 5
      const verde = fbm(x * 0.06, y * 0.4, 8, 2) > 0.5

      g.put(x, y, glifo(0.16 + 0.26 * hash(x, y, 50), 0.12, 0.55), tono(LAGO, verde ? 0.35 + 0.4 * (1 - k) : 0.1 + 0.2 * (1 - k)))
    }
  }

  const masse =
    sagoma(lontana, H - 6, '#08121e') +
    sagoma(vicina, H - 6, '#030a14') +
    `<rect x="0" y="${py(H - 9)}" width="1800" height="${py(4)}" fill="#030c0c"/>` +
    `<rect x="0" y="${py(H - 5)}" width="1800" height="${py(5)}" fill="#07161e"/>`

  return { g, masse }
}

export const aurora: Scena = {
  cielo: ['#050a16', '#0a1a24'],
  corpo: () => {
    const sk = new Grid(W, H)

    cielo(sk, 0.017, 32, ['#22314a', '#3d5577'], 91)
    const { g: terreno, masse } = paesaggio()
    let riflessi = ''

    for (let k = 0; k < 28; k++) {
      riflessi += brilla(Math.floor(r(k, 91) * W), H - 5 + Math.floor(r(k, 92) * 5), '-', r(k, 93) < 0.5 ? '#2fc79a' : '#5ef0a0', 4 + r(k, 94) * 5, r(k, 95) * 8, 0.05)
    }

    return (
      emetti(sk) +
      scintille(40, 28, 31, ['#e6f2ff', '#a9c6e6']) +
      respira(nastro(1, 26, 90, 170, tenda(1, 17, 90)), 11, 0, 0.5, 1) +
      respira(nastro(3, 26, 120, 120, tenda(4, 15, 120), 1), 8, 3, 0.45, 0.95) +
      respira(nastro(5, 24, 75, 230, tenda(7, 12, 75)), 14, 6, 0.35, 0.9) +
      cometa(118, 3, 31, 12, '#e6f2ff') +
      masse +
      emetti(terreno) +
      riflessi
    )
  },
}
