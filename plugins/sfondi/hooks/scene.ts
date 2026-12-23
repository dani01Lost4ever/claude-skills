// Le scene ASCII degli sfondi: funzioni pure dal tempo (secondi) e dalla
// griglia di celle a righe di "run" colorati, che il modulo Client disegna.
// Niente stato tra un fotogramma e l'altro: tutto deriva da t e da un hash
// delle coordinate, quindi ogni scena e' deterministica e leggera.

export type Run = { t: string; c: string }
export type Rows = Run[][]
export type SceneProps = { scena: string }

export const SCENE_IDS = ['notte', 'laguna', 'koi', 'camino', 'sakura', 'pioggia', 'aurora', 'eclissi', 'terra'] as const
export type SceneId = (typeof SCENE_IDS)[number]

export const isSceneId = (v: unknown): v is SceneId => typeof v === 'string' && (SCENE_IDS as readonly string[]).includes(v)

/** Hash delle coordinate in [0, 1). */
export const hash = (x: number, y: number, s = 0): number => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)

  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export const mod = (a: number, m: number): number => ((a % m) + m) % m

export class Grid {
  readonly w: number
  readonly h: number
  readonly ch: string[]
  readonly co: string[]

  constructor(w: number, h: number) {
    this.w = w
    this.h = h
    this.ch = new Array<string>(w * h).fill(' ')
    this.co = new Array<string>(w * h).fill('')
  }

  put(x: number, y: number, ch: string, c: string): void {
    const cx = Math.round(x)
    const cy = Math.round(y)

    if (cx < 0 || cy < 0 || cx >= this.w || cy >= this.h) {
      return
    }
    this.ch[cy * this.w + cx] = ch
    this.co[cy * this.w + cx] = c
  }

  /** Uno sprite di righe: lo spazio e' trasparente. */
  sprite(x: number, y: number, lines: readonly string[], c: string): void {
    lines.forEach((line, dy) => {
      for (let dx = 0; dx < line.length; dx++) {
        const ch = line[dx]

        if (ch !== undefined && ch !== ' ') {
          this.put(x + dx, y + dy, ch, c)
        }
      }
    })
  }

  rows(): Rows {
    const out: Rows = []

    for (let y = 0; y < this.h; y++) {
      const row: Run[] = []
      let run: Run | undefined

      for (let x = 0; x < this.w; x++) {
        const ch = this.ch[y * this.w + x] ?? ' '
        const c = this.co[y * this.w + x] ?? ''

        // Gli spazi si uniscono al run in corso: meno nodi da disegnare.
        if (run !== undefined && (ch === ' ' || run.c === c)) {
          run.t += ch
        } else if (run !== undefined && run.c === '' && run.t.trim() === '') {
          run.t += ch
          run.c = c
        } else {
          run = { t: ch, c: ch === ' ' ? '' : c }
          row.push(run)
        }
      }
      out.push(row)
    }

    return out
  }
}

/** Stelle che pulsano, fino a `maxY` (frazione dell'altezza). */
const stars = (g: Grid, t: number, density: number, maxY: number, palette: readonly [string, string, string]): void => {
  const limit = Math.floor(g.h * maxY)

  for (let y = 0; y < limit; y++) {
    for (let x = 0; x < g.w; x++) {
      const r = hash(x, y, 7)

      if (r < density) {
        const b = (Math.sin(t * (0.8 + hash(x, y, 8) * 2.5) + hash(x, y, 9) * 6.28) + 1) / 2
        const ch = b > 0.85 ? '*' : b > 0.55 ? '+' : b > 0.25 ? '.' : '\u00b7'

        g.put(x, y, ch, b > 0.75 ? palette[2] : b > 0.4 ? palette[1] : palette[0])
      }
    }
  }
}

/** Una stella cadente ogni `every` secondi. */
const shootingStar = (g: Grid, t: number, every: number, c: string): void => {
  const n = Math.floor(t / every)
  const p = mod(t, every) / 1.4

  if (p > 1) {
    return
  }
  const x0 = g.w * (0.35 + hash(n, 1, 3) * 0.55)
  const y0 = g.h * (0.05 + hash(n, 2, 3) * 0.2)

  for (let k = 0; k < 10; k++) {
    const q = p - k * 0.025

    if (q >= 0) {
      g.put(x0 - q * g.w * 0.25, y0 + q * g.h * 0.12, k === 0 ? '*' : k < 4 ? '-' : '.', c)
    }
  }
}

/** Un disco (o una falce, con `bite`) di blocchi, celle alte il doppio che larghe. */
export const moon = (g: Grid, cx: number, cy: number, r: number, c: string, edge: string, bite = 0): void => {
  for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) {
    for (let x = Math.floor(cx - r * 2 - 2); x <= cx + r * 2 + 2; x++) {
      const d = Math.hypot((x - cx) / 2, y - cy)
      const dBite = Math.hypot((x - cx - r * 0.9) / 2, y - cy + r * 0.25)

      if (d <= r && (bite === 0 || dBite > r * bite)) {
        g.put(x, y, d > r - 0.8 ? '\u2593' : '\u2588', d > r - 0.8 ? edge : c)
      } else if (d <= r + 1.2 && (bite === 0 || dBite > r * bite) && hash(x, y, 4) < 0.5) {
        g.put(x, y, '\u00b7', edge)
      }
    }
  }
}

/** Una nuvola di ░▒▓ che scorre. */
export const cloud = (g: Grid, cx: number, cy: number, s: number, shades: readonly [string, string, string]): void => {
  const blobs: Array<[number, number, number]> = [
    [0, 0, 1],
    [-1.4, 0.4, 0.75],
    [1.5, 0.3, 0.8],
    [0.6, -0.5, 0.7],
    [-2.6, 0.8, 0.5],
    [2.8, 0.8, 0.5],
  ]

  for (let y = Math.floor(cy - s * 2); y <= cy + s * 2; y++) {
    for (let x = Math.floor(cx - s * 9); x <= cx + s * 9; x++) {
      let v = 0

      for (const [bx, by, br] of blobs) {
        const d = Math.hypot((x - cx - bx * s * 2.2) / (2 * s * br * 1.6), (y - cy - by * s) / (s * br))
        v = Math.max(v, 1 - d)
      }
      if (y > cy + s * 0.9) {
        v *= 0.4
      }
      if (v > 0.45) {
        g.put(x, y, '\u2593', shades[2])
      } else if (v > 0.22) {
        g.put(x, y, '\u2592', shades[1])
      } else if (v > 0.05 && hash(x, y, 5) < 0.6) {
        g.put(x, y, '\u2591', shades[0])
      }
    }
  }
}

const notte = (g: Grid, t: number): void => {
  stars(g, t, 0.022, 1, ['#2b3566', '#7f8fd0', '#e9ecff'])
  shootingStar(g, t, 9, '#dfe6ff')
  moon(g, g.w * 0.7, g.h * 0.26, Math.max(4, g.h * 0.13), '#efe6c4', '#a99f7d', 0.95)

  const s = Math.max(1.6, g.h * 0.045)
  const drift = (speed: number, offset: number): number => mod(offset + t * speed, g.w + s * 40) - s * 20

  cloud(g, drift(1.2, g.w * 0.1), g.h * 0.38, s, ['#1e2652', '#2c3772', '#3d4a8f'])
  cloud(g, drift(0.8, g.w * 0.65), g.h * 0.5, s * 0.8, ['#1b2149', '#273065', '#36417f'])
  cloud(g, drift(1.6, g.w * 0.4), g.h * 0.18, s * 0.6, ['#1e2652', '#2c3772', '#3d4a8f'])
}

const GONDOLA = ['      o', '     /|\\', '\\____|___/~'] as const

const laguna = (g: Grid, t: number): void => {
  const horizon = Math.floor(g.h * 0.6)

  stars(g, t, 0.014, 0.55, ['#27305c', '#6f7fc0', '#e6ebff'])
  const mx = g.w * 0.28
  moon(g, mx, g.h * 0.2, Math.max(3, g.h * 0.08), '#f1ead6', '#9aa5d6')

  // Il profilo della citta': case, un campanile e due cupole.
  const top = new Array<number>(g.w).fill(horizon)

  for (let x = 0; x < g.w; x++) {
    top[x] = horizon - 1 - Math.floor(hash(Math.floor(x / 6), 1, 11) * 3)
  }
  const tower = Math.floor(g.w * 0.66)
  const towerH = Math.floor(g.h * 0.28)

  for (let x = tower - 1; x <= tower + 1; x++) {
    top[x] = horizon - towerH
  }
  g.put(tower, horizon - towerH - 1, '^', '#2c355f')
  const domes: Array<[number, number]> = [
    [Math.floor(g.w * 0.74), Math.max(4, g.h * 0.07)],
    [Math.floor(g.w * 0.16), Math.max(5, g.h * 0.09)],
  ]

  for (const [dx, dr] of domes) {
    for (let x = Math.floor(dx - dr * 2); x <= dx + dr * 2; x++) {
      const k = (x - dx) / (dr * 2)

      if (x >= 0 && x < g.w) {
        top[x] = Math.min(top[x] ?? horizon, Math.floor(horizon - 2 - Math.sqrt(Math.max(0, 1 - k * k)) * dr))
      }
    }
    g.put(dx, horizon - 3 - dr, '+', '#2c355f')
  }
  for (let x = 0; x < g.w; x++) {
    for (let y = top[x] ?? horizon; y < horizon; y++) {
      const lit = hash(x, y, 12) < 0.07 && (Math.sin(t * 0.7 + hash(x, y, 13) * 40) > -0.6)

      g.put(x, y, lit ? '.' : '\u2588', lit ? '#f4b964' : '#161c38')
    }
  }

  // L'acqua: onde che scorrono e la scia della luna che brilla.
  for (let y = horizon; y < g.h; y++) {
    const depth = (y - horizon) / (g.h - horizon)

    for (let x = 0; x < g.w; x++) {
      const near = Math.abs(x - mx) < 2 + depth * 10 + Math.sin(y * 1.7 + t * 2) * 1.5

      if (near && hash(x, y, Math.floor(t * 6)) < 0.55) {
        g.put(x, y, hash(x, y, 14) < 0.5 ? '=' : '-', hash(x, y, Math.floor(t * 4) + 1) < 0.5 ? '#f1ead6' : '#9fb3e6')
        continue
      }
      const v = Math.sin(x * 0.22 + y * 1.4 - t * 2.1) + Math.sin(x * 0.06 - t * 0.7 + y * 0.3)

      if (v > 1.3) {
        g.put(x, y, '~', '#3b5aa3')
      } else if (v > 0.7) {
        g.put(x, y, '-', '#283f7a')
      } else if (v > 0.2 && hash(x, y, 15) < 0.35) {
        g.put(x, y, '.', '#1f3163')
      }
    }
  }

  // Una gondola che attraversa la laguna.
  const gx = mod(t * 4, g.w + 30) - 15
  g.sprite(gx, horizon + Math.floor((g.h - horizon) * 0.35) + Math.round(Math.sin(t * 1.6)), GONDOLA, '#0a0d1c')
  g.sprite(gx + 10, horizon + Math.floor((g.h - horizon) * 0.35) + 1, ['*'], '#f4b964')
}

const KOI = [
  { right: '><(((\u00b0>', left: '<\u00b0)))><', c: '#ff8c42' },
  { right: '><((\u00b0>', left: '<\u00b0))><', c: '#f3efe4' },
  { right: '><(((\u00b0>', left: '<\u00b0)))><', c: '#ffc14d' },
  { right: '>((\u00b0>', left: '<\u00b0))<', c: '#ff5a4a' },
  { right: '><((((\u00b0>', left: '<\u00b0))))><', c: '#ff9f6b' },
] as const

const koi = (g: Grid, t: number): void => {
  // Il fondo: increspature che scorrono piano.
  const shift = Math.floor(t * 1.5)

  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      if (hash(x - shift, y, 21) < 0.035) {
        g.put(x, y, '~', '#1f4d57')
      } else if (hash(x + shift, y, 22) < 0.02) {
        g.put(x, y, '.', '#2a6470')
      }
    }
  }

  // Cerchi che si allargano dove cade una goccia.
  for (let k = 0; k < 3; k++) {
    const period = 3.2
    const n = Math.floor((t + k * 1.1) / period)
    const p = mod(t + k * 1.1, period) / period
    const cx = g.w * (0.1 + hash(n, k, 23) * 0.8)
    const cy = g.h * (0.1 + hash(n, k, 24) * 0.8)
    const r = 1 + p * 9
    const c = p < 0.4 ? '#9fd3d8' : p < 0.7 ? '#4f9aa3' : '#2a6470'

    for (let a = 0; a < 6.28; a += 0.12) {
      g.put(cx + Math.cos(a) * r * 2, cy + Math.sin(a) * r, p < 0.5 ? 'o' : '.', c)
    }
  }

  // Foglie di ninfea, alcune in fiore.
  for (let k = 0; k < 7; k++) {
    const cx = g.w * (0.06 + hash(k, 1, 25) * 0.88)
    const cy = g.h * (0.08 + hash(k, 2, 25) * 0.84)
    const r = 1.6 + hash(k, 3, 25) * 1.6

    for (let y = Math.floor(cy - r); y <= cy + r; y++) {
      for (let x = Math.floor(cx - r * 2); x <= cx + r * 2; x++) {
        if (Math.hypot((x - cx) / 2, y - cy) <= r && !(x > cx && Math.abs(y - cy) < 0.6)) {
          g.put(x, y, '@', '#2f7a43')
        }
      }
    }
    if (hash(k, 4, 25) < 0.6) {
      g.put(cx, cy, '*', '#ff9ec7')
    }
  }

  // Le carpe: nuotano lungo onde, alcune verso destra e altre verso sinistra.
  for (let k = 0; k < 9; k++) {
    const fish = KOI[k % KOI.length]

    if (fish === undefined) {
      continue
    }
    const speed = 3 + hash(k, 5, 26) * 4
    const toRight = hash(k, 6, 26) < 0.5
    const span = g.w + 20
    const run = mod(t * speed + hash(k, 7, 26) * span, span) - 10
    const x = toRight ? run : g.w - run
    const y = g.h * (0.1 + hash(k, 8, 26) * 0.8) + Math.sin(t * 0.6 + k) * 2.5

    g.sprite(x, y, [toRight ? fish.right : fish.left], fish.c)
  }
}

const camino = (g: Grid, t: number): void => {
  const ow = Math.min(g.w - 6, Math.max(24, Math.floor(g.w * 0.42)))
  const oh = Math.min(g.h - 6, Math.max(10, Math.floor(g.h * 0.5)))
  const ox = Math.floor((g.w - ow) / 2)
  const floor = g.h - 3
  const oy = floor - oh

  // Il muro di mattoni intorno all'apertura.
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const inside = x >= ox && x < ox + ow && y >= oy && y <= floor

      if (!inside) {
        const brick = mod(x + (y % 2) * 3, 6) !== 0
        const glow = Math.max(0, 1 - Math.hypot((x - g.w / 2) / (ow * 0.9), (y - floor) / (oh * 1.2)))
        const flicker = 0.85 + 0.15 * Math.sin(t * 7 + hash(x, y, 31) * 3)

        if (brick) {
          const v = glow * flicker
          g.put(x, y, v > 0.45 ? '\u2593' : v > 0.2 ? '\u2592' : '\u2591', v > 0.45 ? '#7a3324' : v > 0.2 ? '#4f2219' : '#2b1410')
        }
      }
    }
  }

  // Le fiamme: altezza per colonna che ondeggia, intensita' che sfuma verso l'alto.
  const cx = ox + ow / 2

  for (let x = ox + 1; x < ox + ow - 1; x++) {
    const centre = 1 - Math.pow((x - cx) / (ow / 2), 2)
    const height =
      oh * 0.85 * centre * (0.6 + 0.22 * Math.sin(x * 0.35 + t * 3.1) + 0.18 * Math.sin(x * 0.9 - t * 5.3) + 0.1 * Math.sin(t * 9 + x))

    for (let y = floor - 2; y > floor - 2 - height; y--) {
      const v = 1 - (floor - 2 - y) / Math.max(1, height) + (hash(x, y, Math.floor(t * 12)) - 0.5) * 0.35
      const ch = v > 0.85 ? '@' : v > 0.7 ? '#' : v > 0.55 ? '*' : v > 0.4 ? '+' : v > 0.25 ? ':' : v > 0.1 ? '.' : ' '
      const c = v > 0.8 ? '#fff3c4' : v > 0.6 ? '#ffd35a' : v > 0.4 ? '#ff9a2e' : v > 0.2 ? '#e8541e' : '#8a2a14'

      if (ch !== ' ') {
        g.put(x, y, ch, c)
      }
    }
  }

  // La legna e le braci.
  for (let x = ox + 2; x < ox + ow - 2; x++) {
    g.put(x, floor - 1, x % 7 === 0 ? 'o' : '=', '#6b3b22')
    g.put(x, floor, hash(x, 0, Math.floor(t * 3)) < 0.3 ? '*' : '_', hash(x, 1, Math.floor(t * 3)) < 0.3 ? '#ff7a2e' : '#4a2a1a')
  }

  // Le scintille che salgono.
  for (let k = 0; k < 14; k++) {
    const life = oh + 8
    const y = floor - 3 - mod(t * (5 + hash(k, 1, 32) * 6) + hash(k, 2, 32) * life, life)
    const x = cx + (hash(k, 3, 32) - 0.5) * ow * 0.6 + Math.sin(t * 2 + k) * 2

    g.put(x, y, hash(k, 4, 32) < 0.5 ? '.' : "'", '#ffb347')
  }
}

const sakura = (g: Grid, t: number): void => {
  stars(g, t, 0.008, 0.5, ['#3a2a4a', '#8a6a9a', '#f3e6f3'])
  moon(g, g.w * 0.82, g.h * 0.2, Math.max(3, g.h * 0.07), '#fbeef2', '#b896aa')

  // Tronco e rami.
  const tx = Math.floor(g.w * 0.2)
  const base = g.h - 2

  for (let y = base; y > g.h * 0.42; y--) {
    const lean = Math.floor((base - y) * 0.15)
    g.sprite(tx + lean - 1, y, ['\u2588\u2588\u2588'], '#4a2c2a')
  }
  const branches: Array<[number, number, number, number]> = [
    [0, 0.45, 1, -0.5],
    [0, 0.5, -1, -0.45],
    [0, 0.6, 1, -0.3],
  ]

  for (const [, fy, dir, slope] of branches) {
    for (let k = 0; k < g.w * 0.12; k++) {
      g.put(tx + 3 + dir * k + Math.floor((base - g.h * fy) * 0.15), g.h * fy + k * slope * 0.5, dir > 0 ? '/' : '\\', '#4a2c2a')
    }
  }

  // La chioma: nuvole di fiori che ondeggiano.
  const blobs: Array<[number, number, number]> = [
    [0.2, 0.3, 1],
    [0.1, 0.36, 0.7],
    [0.31, 0.36, 0.8],
    [0.15, 0.22, 0.6],
    [0.27, 0.24, 0.6],
  ]
  const r0 = Math.max(4, g.h * 0.13)

  for (const [bx, by, br] of blobs) {
    const cx = g.w * bx + Math.sin(t * 0.8 + bx * 10) * 0.8
    const cy = g.h * by

    for (let y = Math.floor(cy - r0 * br); y <= cy + r0 * br; y++) {
      for (let x = Math.floor(cx - r0 * br * 2); x <= cx + r0 * br * 2; x++) {
        if (Math.hypot((x - cx) / 2, y - cy) <= r0 * br && hash(x, y, 41) < 0.6) {
          const r = hash(x, y, 42)
          g.put(x, y, r < 0.3 ? '*' : r < 0.6 ? 'o' : r < 0.8 ? '@' : '\u00b0', r < 0.4 ? '#ffb7c5' : r < 0.75 ? '#ff8fab' : '#f7d6e2')
        }
      }
    }
  }

  // I petali che cadono col vento.
  for (let k = 0; k < Math.floor(g.w * 0.5); k++) {
    const x = mod(hash(k, 1, 43) * g.w + t * (3 + hash(k, 2, 43) * 5) + Math.sin(t * 1.3 + k) * 3, g.w)
    const y = mod(hash(k, 3, 43) * g.h + t * (2 + hash(k, 4, 43) * 3), g.h)

    g.put(x, y, hash(k, 5, 43) < 0.5 ? "'" : hash(k, 6, 43) < 0.5 ? '*' : ',', hash(k, 7, 43) < 0.5 ? '#ffb7c5' : '#ff8fab')
  }

  // Petali a terra.
  for (let x = 0; x < g.w; x++) {
    if (hash(x, 0, 44) < 0.4) {
      g.put(x, g.h - 1, hash(x, 1, 44) < 0.5 ? '.' : ',', '#c97a92')
    }
  }
}

const pioggia = (g: Grid, t: number): void => {
  // La citta' lontana con le finestre accese.
  for (let x = 0; x < g.w; x++) {
    const block = Math.floor(x / 7)
    const height = Math.floor(g.h * (0.12 + hash(block, 1, 51) * 0.22))

    for (let y = g.h - height; y < g.h; y++) {
      const lit = hash(x, y, 52) < 0.12 && Math.sin(t * 0.3 + hash(x, y, 53) * 30) > -0.7
      g.put(x, y, lit ? '.' : '\u2591', lit ? (hash(x, y, 54) < 0.5 ? '#f0c674' : '#7fb8ff') : '#1a2236')
    }
  }

  // La pioggia: gocce che cadono a velocita' diverse, in diagonale leggera.
  for (let x = 0; x < g.w; x++) {
    for (let k = 0; k < 2; k++) {
      if (hash(x, k, 55) < 0.45) {
        continue
      }
      const speed = 18 + hash(x, k, 56) * 14
      const span = g.h + 8
      const y = mod(t * speed + hash(x, k, 57) * span, span) - 4
      const xd = x + y * 0.08

      g.put(xd, y, '|', '#8fa6d6')
      g.put(xd - 0.08, y - 1, '|', '#4d5f8a')
      g.put(xd - 0.16, y - 2, '.', '#33405f')
    }
  }

  // Gli schizzi a terra.
  for (let x = 0; x < g.w; x++) {
    if (hash(x, Math.floor(t * 5), 58) < 0.06) {
      g.put(x, g.h - 1, hash(x, 1, 58) < 0.5 ? '.' : "'", '#9fb4e0')
    }
  }
}

const aurora = (g: Grid, t: number): void => {
  stars(g, t, 0.016, 0.85, ['#22314a', '#6d8aaa', '#e6f2ff'])

  // Le tende dell'aurora: per colonna un centro e una lunghezza che ondeggiano.
  for (let x = 0; x < g.w; x++) {
    const centre = g.h * 0.32 + Math.sin(x * 0.05 + t * 0.35) * g.h * 0.08 + Math.sin(x * 0.13 - t * 0.55) * g.h * 0.04
    const length = g.h * 0.24 * (0.55 + 0.45 * Math.sin(x * 0.08 + t * 0.7))
    const bright = 0.6 + 0.4 * Math.sin(x * 0.31 + t * 2.2)

    for (let y = Math.floor(centre - length * 0.6); y < centre + length * 0.4; y++) {
      const p = (y - (centre - length * 0.6)) / length
      const v = Math.sin(p * Math.PI) * bright

      if (v > 0.15 && hash(x, y, Math.floor(t * 4)) < 0.4 + v * 0.6) {
        const c = p < 0.3 ? '#9b6bd6' : p < 0.55 ? '#5ef0a0' : p < 0.8 ? '#2fc79a' : '#1d7f78'
        g.put(x, y, v > 0.7 ? '|' : v > 0.4 ? ':' : '.', c)
      }
    }
  }

  // Le montagne innevate.
  for (let x = 0; x < g.w; x++) {
    const ridge = Math.floor(g.h * 0.82 - Math.abs(Math.sin(x * 0.07)) * g.h * 0.12 - Math.sin(x * 0.023 + 1) * g.h * 0.07)

    for (let y = ridge; y < g.h; y++) {
      g.put(x, y, y === ridge ? '^' : y < ridge + 2 ? '\u2592' : '\u2588', y === ridge ? '#e8f1ff' : y < ridge + 2 ? '#8aa0c0' : '#0e1626')
    }
  }
}

/** La rampa corta dei fotogrammi di prova: dal vuoto al pieno. */
const RAMPA_CORTA = ' .:-=+*#%@'
const sfumatura = (v: number): string => RAMPA_CORTA[Math.max(0, Math.min(RAMPA_CORTA.length - 1, Math.floor(v * RAMPA_CORTA.length)))] ?? ' '

/** Un buco nero: il disco scuro, l'anello e la fascia di materia che gira. */
const eclissi = (g: Grid, t: number): void => {
  stars(g, t, 0.014, 1, ['#2a2540', '#6a5f80', '#f0e6ff'])
  const cx = (g.w - 1) / 2
  const cy = (g.h - 1) / 2
  const rs = Math.max(3, g.h * 0.18)

  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const u = (x - cx) / 2
      const v = y - cy
      const d = Math.hypot(u, v)

      if (d < rs) {
        g.put(x, y, ' ', '')
        continue
      }
      const anello = Math.exp(-(((d - rs * 1.05) / (rs * 0.12)) ** 2))
      const fascia = Math.exp(-((v / 0.7) ** 2)) * Math.min(1, (rs * 1.1) / Math.max(Math.abs(u), 1)) ** 1.3 * (0.65 + 0.35 * Math.sin(u * 0.4 - t * 0.8))
      const lensing = Math.exp(-(((d - rs * 1.3) / (rs * 0.2)) ** 2)) * (v < 0 ? 0.8 : 0.3)
      const val = anello * 1.2 + fascia + lensing * 0.7

      if (val > 0.08) {
        g.put(x, y, sfumatura(val), val > 0.8 ? '#fff1c8' : val > 0.5 ? '#ffc15a' : val > 0.25 ? '#ff8c1a' : '#7a2a0b')
      }
    }
  }
}

/** La Terra: una sfera illuminata da un lato, con i continenti che girano. */
const terra = (g: Grid, t: number): void => {
  stars(g, t, 0.012, 1, ['#202840', '#5a6a90', '#e6f0ff'])
  const cx = (g.w - 1) / 2
  const cy = (g.h - 1) / 2
  const rr = Math.max(4, g.h * 0.4)
  const giro = t * 0.12

  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const u = (x - cx) / 2 / rr
      const v = (y - cy) / rr
      const d2 = u * u + v * v

      if (d2 > 1) {
        continue
      }
      const z = Math.sqrt(1 - d2)
      const luce = Math.max(0, -0.6 * u - 0.35 * v + 0.72 * z)
      const lon = Math.atan2(u, z) + giro
      const terraferma = Math.sin(lon * 2 + v * 3) + Math.sin(lon * 3.1 - v * 2) * 0.7 + Math.sin(lon * 5 + v * 7) * 0.3 > 0.7

      g.put(x, y, terraferma ? '#' : sfumatura(luce * 0.5), terraferma ? (luce > 0.4 ? '#4f9a4a' : '#1f4a2a') : luce > 0.5 ? '#3f86ff' : '#12306a')
    }
  }
}

const DRAW: Record<SceneId, (g: Grid, t: number) => void> = { notte, laguna, koi, camino, sakura, pioggia, aurora, eclissi, terra }

/** Le righe di una scena al tempo `t`, per una griglia di `w`×`h` celle. */
export const draw = (id: string, t: number, w: number, h: number): Rows => {
  if (w <= 0 || h <= 0 || !isSceneId(id)) {
    return []
  }
  const g = new Grid(Math.floor(w), Math.floor(h))
  DRAW[id](g, t)

  return g.rows()
}
