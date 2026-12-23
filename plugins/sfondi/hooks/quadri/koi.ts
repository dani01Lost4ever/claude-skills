import { Grid, hash } from '../scene'
import { ASP, H, W, attraversa, emetti, fbm, glifo, lim, mescola, nastroRighe, pose, pezzo, px, py, r, rumore, scintille, toni, tono } from '../ascii'
import type { Scena } from '../ascii'

// Stagno koi: l'acqua come campo di luminanza con i riflessi della luce che
// scorrono, i sassi del bordo e le foglie di ninfea ombreggiati, e le carpe: ogni
// pesce e' un corpo pieno, ombreggiato dall'alto, con le macchie, le pinne e la sua
// ombra sul fondo. Cerchi nell'acqua dove cade una goccia.

const ACQUA = toni(['#04161a', '#072229', '#0b3139', '#124650', '#1c616b'], 5)
const SASSI = toni(['#10201e', '#2a3a34', '#52645a', '#7e8c80'], 4)
const FOGLIE = toni(['#0e3a1e', '#1b5a2c', '#2c7a3c', '#4c9a50'], 5)
const PETALI = toni(['#8a2a58', '#d85a94', '#ff9ec7', '#ffe0ee'], 5)

const KOI: ReadonlyArray<{ base: string; macchia: string; scura: string }> = [
  { base: '#f3efe4', macchia: '#ff7a2e', scura: '#2a2220' },
  { base: '#ff8c42', macchia: '#f3efe4', scura: '#c23a1c' },
  { base: '#ffc14d', macchia: '#ff8c42', scura: '#a0621c' },
  { base: '#ff5a4a', macchia: '#f3efe4', scura: '#8a1e18' },
  { base: '#f3efe4', macchia: '#2a2220', scura: '#ff7a2e' },
]

const stagno = (): Grid => {
  const g = new Grid(W, H)

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const luce = rumore(x * 0.035, y * 0.09, 3)
      const dettaglio = fbm(x * 0.22, y * 0.55, 9, 3)

      g.put(x, y, glifo(0.1 + 0.34 * dettaglio * (0.5 + luce), 0.04, 0.55), tono(ACQUA, 0.1 + luce * 0.95))
    }
  }
  // I sassi del bordo: ciottoli ombreggiati dall'alto a sinistra, con un po' di muschio.
  const sasso = (cx: number, cy: number, rr: number, seme: number): void => {
    for (let y = Math.floor(cy - rr); y <= cy + rr; y++) {
      for (let x = Math.floor(cx - rr * ASP); x <= cx + rr * ASP; x++) {
        const u = (x - cx) / (rr * ASP)
        const v = (y - cy) / rr
        const d2 = u * u + v * v

        if (d2 > 1) {
          continue
        }
        const lam = lim(-0.55 * u - 0.5 * v + 0.7 * Math.sqrt(1 - d2))
        const muschio = fbm(x * 0.4, y * 0.8, seme, 3) > 0.62

        g.put(x, y, glifo(0.3 + 0.62 * lam + (hash(x, y, seme) - 0.5) * 0.1, 0.3, 1), muschio ? tono(FOGLIE, 0.15 + 0.5 * lam) : tono(SASSI, 0.1 + 0.85 * lam))
      }
    }
  }

  for (let x = -2; x < W + 2; x += 8 + Math.floor(hash(x, 1, 20) * 5)) {
    sasso(x, 1 + hash(x, 2, 20) * 1.2, 1.5 + hash(x, 3, 20) * 1, 21)
    sasso(x + 4, H - 2 - hash(x, 4, 20) * 1.2, 1.5 + hash(x, 5, 20) * 1, 22)
  }
  for (let y = 4; y < H - 4; y += 5 + Math.floor(hash(y, 1, 23) * 2)) {
    sasso(1 + hash(y, 2, 23) * 3, y, 1.4 + hash(y, 3, 23) * 0.9, 24)
    sasso(W - 2 - hash(y, 4, 23) * 3, y, 1.4 + hash(y, 5, 23) * 0.9, 25)
  }
  // Le foglie di ninfea, una con la tacca, e qualche fiore.
  for (let k = 0; k < 10; k++) {
    const cx = 14 + r(k, 1) * (W - 28)
    const cy = 6 + r(k, 2) * (H - 12)
    const rr = 1.8 + r(k, 3) * 1.8
    const giro = r(k, 6) * 6.28

    for (let y = Math.floor(cy - rr); y <= cy + rr; y++) {
      for (let x = Math.floor(cx - rr * ASP); x <= cx + rr * ASP; x++) {
        const u = (x - cx) / (rr * ASP)
        const v = (y - cy) / rr
        const d = Math.hypot(u, v)
        const a = Math.atan2(v, u) - giro

        if (d > 1 || (Math.abs(((a + 3.14 * 3) % 6.28) - 3.14) < 0.18 && d > 0.15)) {
          continue
        }
        const lam = lim(0.55 - 0.35 * u - 0.35 * v)
        const vena = Math.abs(Math.sin(a * 6)) < 0.12 && d > 0.2

        g.put(x, y, vena ? '-' : glifo(0.38 + 0.4 * lam + (hash(x, y, 7) - 0.5) * 0.1, 0.4, 0.9), tono(FOGLIE, d > 0.86 ? 0.9 : lam))
      }
    }
    if (r(k, 4) < 0.6) {
      for (let a = 0; a < 6; a++) {
        g.put(cx + Math.cos((a * Math.PI) / 3) * 1.6, cy + Math.sin((a * Math.PI) / 3) * 0.8, a % 2 === 0 ? '@' : '*', tono(PETALI, 0.55 + 0.35 * (a % 2)))
      }
      g.put(cx, cy, 'o', '#ffd27a')
    }
  }

  return g
}

const specchia = (g: Grid): Grid => {
  const out = new Grid(g.w, g.h)
  const gira: Record<string, string> = { '/': '\\', '\\': '/', '(': ')', ')': '(', '<': '>', '>': '<', '{': '}', '}': '{', '[': ']', ']': '[' }

  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const c = g.ch[y * g.w + x] ?? ' '

      if (c !== ' ') {
        out.put(g.w - 1 - x, y, gira[c] ?? c, g.co[y * g.w + x] ?? '')
      }
    }
  }

  return out
}

/** Una carpa rivolta a destra: corpo pieno ombreggiato dall'alto, macchie, occhio, pinne e coda. */
const carpa = (k: number): { fronte: Grid; ombra: Grid } => {
  const lung = 11 + (k % 3) * 2
  const tipo = KOI[k % KOI.length] ?? KOI[0]!
  const fronte = new Grid(lung + 2, 7)
  const ombra = new Grid(lung + 2, 7)
  const centro = 3

  for (let i = 3; i < lung; i++) {
    const t = (i - 3) / (lung - 4)
    const mezzo = 0.45 + 1.4 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.95) ** 0.85)
    const c = centro + 0.45 * Math.sin(t * 4 + k)

    for (let row = 0; row < 7; row++) {
      const n = (row - c) / mezzo

      if (Math.abs(n) > 1) {
        continue
      }
      const lam = lim(0.62 - 0.45 * n)
      const p = fbm(i * 0.3 + k * 7, row * 0.45, k + 3, 2)
      const colore = p > 0.6 ? tipo.macchia : p < 0.26 ? tipo.scura : tipo.base
      const ombraTono = mescola('#02080a', colore, lam > 0.7 ? 1 : lam > 0.4 ? 0.7 : 0.45)

      fronte.put(i, row, glifo(0.5 + 0.45 * lam + (hash(i, row, 4) - 0.5) * 0.08, 0.5, 1), ombraTono)
      ombra.put(i + 1, row + 1, '#', '#02090c')
    }
    if (t > 0.55 && t < 0.78) {
      fronte.put(i, Math.round(c - mezzo - 0.4), '/', mescola(tipo.base, '#ffffff', 0.2))
      fronte.put(i, Math.round(c + mezzo + 0.4), '\\', mescola(tipo.base, '#ffffff', 0.2))
    }
  }
  fronte.put(lung - 2, centro - 1, 'o', '#0a0a0a')
  fronte.put(lung - 2, centro + 1, 'o', '#0a0a0a')
  const pinna = mescola(tipo.base, '#ffffff', 0.15)

  for (const [x, a] of [[2, 1], [1, 2], [0, 2]] as const) {
    for (let d = -a; d <= a; d++) {
      fronte.put(x, centro + d, x === 2 ? ')' : x === 1 ? '(' : "'", mescola(pinna, '#02080a', 0.15 * x))
    }
  }

  return { fronte, ombra }
}

const pesce = (k: number): string => {
  const { fronte, ombra } = carpa(k)
  const destra = r(k, 61) < 0.5
  const dur = 50 + r(k, 63) * 45
  const sagoma = (a: Grid, b: Grid): string => `<g opacity=".55">${emetti(b)}</g>${emetti(a)}`
  const corpo = destra ? sagoma(fronte, ombra) : sagoma(specchia(fronte), specchia(ombra))
  const y = 4 + r(k, 62) * (H - 13)

  return attraversa(corpo, y, destra ? -16 : W + 2, destra ? W + 2 : -16, dur, r(k, 64) * dur, { dy: 1.5 + r(k, 65) * 2, dur: 7 + r(k, 66) * 6 })
}

export const koi: Scena = {
  cielo: ['#04161a', '#031014'],
  corpo: () => {
    const luccichii = (seme: number) => (g: Grid, w: number) => {
      for (let y = 0; y < g.h; y++) {
        for (let x = 0; x < w; x++) {
          const v = fbm((x % 60) * 0.25, y * 0.5, seme, 3, 15)

          if (v > 0.62 && hash(x % 60, y, seme) < 0.7) {
            g.put(x, y, v > 0.72 ? "'" : v > 0.67 ? '.' : ',', '')
          }
        }
      }
    }
    let cerchi = ''

    for (let k = 0; k < 4; k++) {
      const cx = 14 + r(k, 71) * (W - 28)
      const cy = 7 + r(k, 72) * (H - 14)
      const raggi = [1.5, 3.5, 5.5, 8]
      const anelli = raggi.map((raggio, i) =>
        pezzo(Math.ceil(raggio * 4) + 3, Math.ceil(raggio * 2) + 3, g => {
          for (let a = 0; a < 6.28; a += 0.16) {
            g.put(g.w / 2 + Math.cos(a) * raggio * 2, g.h / 2 + Math.sin(a) * raggio, i < 2 ? 'o' : '.', ['#bfe6ea', '#8cc4cb', '#5a9aa4', '#2e6670'][i] ?? '#2e6670')
          }
        }),
      )
      const posti = anelli.map((a, i) => {
        const raggio = raggi[i] ?? 1

        return `<g transform="translate(${px(cx - raggio * 2 - 1.5)} ${py(cy - raggio - 1.5)})">${a}</g>`
      })

      cerchi += pose([...posti, '', '', ''], 6 + r(k, 73) * 3, r(k, 74) * 8)
    }
    let pesci = ''

    for (let k = 0; k < 9; k++) {
      pesci += pesce(k)
    }

    return emetti(stagno()) + nastroRighe(0, H, 60, 140, luccichii(31), '#6fb8bf') + nastroRighe(0, H, 60, 190, luccichii(32), '#3a8a94', 1) + cerchi + scintille(20, H, 81, ['#2a6470', '#4f9aa3']) + pesci
  },
}
