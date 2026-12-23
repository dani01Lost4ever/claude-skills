import { Grid, hash } from '../scene'
import { ASP, H, W, anima, brilla, emetti, f, filtroAlone, fbm3, glifo, lim, morbido, passo, px, r, rumore, toni, tono } from '../ascii'
import type { Scena } from '../ascii'

// La Terra come nelle foto dallo spazio: una sfera blu ombreggiata da una luce che
// viene da sinistra, i continenti di un'altra grana, le nuvole, un sottile bordo
// arancione di atmosfera dal lato illuminato. Il mare e' fermo e ombreggiato con la
// rampa di luminanza; terre e nuvole sono un nastro che scorre piano dentro il
// cerchio, una riga per ogni latitudine (piu' lenta verso i poli, come in un pianeta
// vero), e l'ombra del terminatore sta sopra a tutto.

const TX = (W - 1) / 2
const TY = (H - 1) / 2
/** Raggio del pianeta, in righe. */
const R = 20
const CXP = 900
const CYP = 529
const RP = R * 23
const LUCE = (() => {
  const l = Math.hypot(-0.5, -0.3, 0.8)

  return [-0.5 / l, -0.3 / l, 0.8 / l] as const
})()
/** Un giro completo, in secondi. */
const GIRO = 150

const MARE = toni(['#02040e', '#040e2a', '#07194c', '#0b2c78', '#1347b4', '#1f62e0', '#3a84f5', '#8fc4ff'], 9)
/** I toni delle terre: foresta, prato, steppa, deserto, roccia, ghiaccio. */
const TERRE = ['#1f5a24', '#3f8a33', '#8a9a45', '#c9a860', '#8d8070', '#e8f2fa']
const NUVOLE = ['#8695b0', '#c3d0e2', '#f4f8fd']

// --- La geografia ----------------------------------------------------------

const GRADO = Math.PI / 180
/** Continenti grossolani: latitudine, longitudine, raggio (gradi) e peso. */
const BLOB: ReadonlyArray<readonly [number, number, number, number]> = [
  [4, 20, 34, 0.5],
  [52, 78, 48, 0.5],
  [46, -102, 36, 0.5],
  [-14, -60, 28, 0.5],
  [-25, 134, 21, 0.5],
  [72, -40, 11, 0.4],
  [25, 100, 20, 0.3],
]

type Suolo = { terra: number; quota: number; nuvola: number; lat: number; asp: number }

/** Che cosa c'e' a una latitudine e longitudine (radianti): terra o mare, quota, nuvole. */
export const suolo = (lat: number, lon: number): Suolo => {
  const cl = Math.cos(lat)
  const x = cl * Math.cos(lon)
  const y = Math.sin(lat)
  const z = cl * Math.sin(lon)
  let s = fbm3(x * 2.1 + 5, y * 2.1 + 5, z * 2.1 + 5, 11, 4)

  for (const [bl, bo, br, bp] of BLOB) {
    const c = Math.cos(bl * GRADO)
    const dot = lim(x * c * Math.cos(bo * GRADO) + y * Math.sin(bl * GRADO) + z * c * Math.sin(bo * GRADO), -1, 1)
    const ang = Math.acos(dot) / (br * GRADO)

    s += bp * Math.exp(-ang * ang)
  }
  const nuvola = passo(0.52, 0.74, fbm3(x * 3.3 + 17, y * 3.7 + 3, z * 3.3 + 9, 23, 4))

  return { terra: s, quota: lim((s - SOGLIA) * 2.6), nuvola, lat, asp: fbm3(x * 5 + 2, y * 5 + 9, z * 5 + 4, 31, 3) }
}
export const SOGLIA = 0.76

// --- Il mare (fermo) -------------------------------------------------------

/** La luminosita' (0..1) di una cella del disco e la sua profondita' z. */
const luce = (x: number, y: number): { lam: number; d2: number; z: number } => {
  const u = (x - TX) / ASP / R
  const v = (y - TY) / R
  const d2 = u * u + v * v
  const z = Math.sqrt(Math.max(0, 1 - d2))

  return { lam: LUCE[0] * u + LUCE[1] * v + LUCE[2] * z, d2, z }
}

const mare = (): Grid => {
  const g = new Grid(W, H)

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const { lam, d2, z } = luce(x, y)

      if (d2 > 1) {
        continue
      }
      // Il riflesso del sole sul mare, e i bordi piu' chiari dove l'atmosfera e' piu' spessa.
      const mezzo = Math.hypot(LUCE[0], LUCE[1], LUCE[2] + 1)
      const hx = LUCE[0] / mezzo
      const hy = LUCE[1] / mezzo
      const hz = (LUCE[2] + 1) / mezzo
      const nx = (x - TX) / ASP / R
      const ny = (y - TY) / R
      const lucido = Math.max(0, nx * hx + ny * hy + z * hz) ** 28
      const onde = (fbm3(x * 0.3, y * 0.6, 3, 41, 3) - 0.5) * 0.08
      const orlo = passo(0.82, 1, d2) * Math.max(0.15, lam + 0.2) * 0.35
      const b = lim(Math.max(0, lam) ** 0.85 * 0.88 + 0.045 + onde + orlo + lucido * 0.6, 0, 1)

      g.put(x, y, glifo(b + (hash(x, y, 4) - 0.5) * 0.02, 0, 0.86), tono(MARE, lam <= 0 ? 0.03 : lim(Math.max(0, lam) ** 0.8 * 0.82 + 0.1 + orlo + lucido * 0.9)))
    }
  }

  return g
}

// --- L'atmosfera (ferma) ---------------------------------------------------

const ARANCIO = toni(['#7a2a0b', '#d86210', '#ff9a2e', '#ffc65e', '#fff0c4'], 7)
const AZZURRO = toni(['#04103a', '#0b2c78', '#2468ee', '#4f9bff', '#a6d4ff'], 7)

const atmosfera = (): Grid => {
  const g = new Grid(W, H)

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = (x - TX) / ASP
      const v = y - TY
      const rr = Math.hypot(u, v)

      if (rr < R - 0.9 || rr > R + 2.6) {
        continue
      }
      const bx = u / rr
      const by = v / rr
      // Quanto quel punto del bordo e' illuminato.
      const sole = LUCE[0] * bx + LUCE[1] * by
      const fuori = rr - R
      const spessore = Math.exp(-(((fuori - 0.15) / 0.75) ** 2))
      const dentro = fuori < 0 ? passo(R - 0.9, R, rr) * 0.55 : 1

      const arancio = lim(spessore * passo(-0.05, 0.62, sole) * 1.25 * dentro)
      const azzurro = lim(Math.exp(-((fuori / 1.5) ** 2)) * (0.3 + 0.6 * passo(-0.5, 0.5, sole)) * 0.75 * dentro)
      const b = Math.max(arancio, azzurro * 0.7)

      if (b < 0.07 || (fuori < -0.2 && arancio < 0.1)) {
        continue
      }
      const calda = arancio > azzurro * 0.8
      const t = lim(calda ? 0.35 + 0.65 * Math.min(1, arancio * (0.7 + 0.5 * passo(0.2, 0.9, sole))) : 0.25 + 0.65 * azzurro)

      g.put(x, y, glifo(b + (hash(x, y, 5) - 0.5) * 0.04, 0, 0.36), calda ? tono(ARANCIO, t) : tono(AZZURRO, t))
    }
  }

  return g
}

// --- Terre e nuvole (il nastro che scorre) ---------------------------------

/** Una riga del nastro: terre e nuvole, lunga un giro piu' la finestra visibile. */
const rigaTerre = (y: number): { riga: Grid; p: number; meta: number } | undefined => {
  const v = y - TY
  const sinfi = v / R

  if (Math.abs(sinfi) >= 0.995) {
    return undefined
  }
  const lat = Math.asin(sinfi)
  const cosfi = Math.cos(lat)
  const mezza = R * ASP * cosfi
  // La finestra mostra 180 gradi, e la mappa si ripete ogni 180: un giro del nastro e' mezzo giro del pianeta.
  const p = Math.max(8, Math.round(2 * mezza))
  const meta = Math.ceil(mezza) + 1
  const lung = p + 2 * meta + 2
  const g = new Grid(lung, 1)
  const alat = Math.abs(lat)

  for (let j = 0; j < lung; j++) {
    const jj = j % p
    const s = suolo(lat, (2 * Math.PI * jj) / p)
    const fine = rumore(jj * 0.8 + 3, y * 1.1, 5, p)

    if (alat > 1.27 && s.terra + (hash(jj, y, 6) - 0.5) * 0.1 > 0.5) {
      // Il ghiaccio dei poli.
      g.put(j, 0, glifo(0.55 + 0.4 * fine, 0.55, 1), tono(TERRE, 0.99))
    } else if (s.nuvola > 0.45) {
      g.put(j, 0, glifo(0.3 + 0.7 * s.nuvola * (0.7 + 0.3 * fine), 0.26, 0.62), tono(NUVOLE, s.nuvola > 0.8 ? 0.99 : s.nuvola > 0.6 ? 0.5 : 0.1))
    } else if (s.terra > SOGLIA) {
      const deserto = alat > 0.17 && alat < 0.6 && s.asp > 0.5
      const monti = s.quota > 0.7
      const classe = monti ? 4 : deserto ? 3 : alat > 0.85 ? 2 : s.asp > 0.55 && alat < 0.42 ? 0 : s.asp > 0.4 ? 1 : 2

      g.put(j, 0, glifo(0.2 + 0.8 * fine * (0.65 + 0.35 * s.quota + 0.2 * (s.asp - 0.5)), 0.55, 1), tono(TERRE, (classe + 0.5) / TERRE.length))
    }
  }

  return { riga: g, p, meta }
}

const terre = (): string => {
  let out = ''

  for (let y = Math.ceil(TY - R + 0.5); y <= Math.floor(TY + R - 0.5); y++) {
    const e = rigaTerre(y)

    if (e === undefined) {
      continue
    }
    const x0 = px(TX - e.meta + 0.5)
    // Verso destra: la superficie corre da ovest a est, come la Terra vista dal nord.
    out += `<g transform="translate(${x0 - e.p * 12} ${y * 23})"><animateTransform attributeName="transform" type="translate" values="${x0 - e.p * 12} ${y * 23};${x0} ${y * 23}" dur="${GIRO}s" begin="0s" repeatCount="indefinite"/>${emetti(e.riga)}</g>`
  }

  // Un contorno scuro (dietro al riempimento) cancella il mare sotto ai caratteri della terra.
  return `<g clip-path="url(#discoTerra)"><g stroke="#02050c" stroke-width="8" stroke-linejoin="round" paint-order="stroke">${out}</g></g>`
}

// --- L'ombra del terminatore ----------------------------------------------

/** Il poligono (in pixel) della parte del disco dove la luce e' sotto `c`: una fetta d'ombra. */
const ombra = (c: number): string => {
  const [lx, ly, lz] = LUCE
  const m = Math.hypot(lx, ly)
  const e1 = [ly / m, -lx / m, 0] as const
  const e2 = [(lz * lx) / m, (lz * ly) / m, -m] as const
  const k = (c * lz) / (m * Math.sqrt(1 - c * c))
  const da = Math.PI - Math.asin(k)
  const a = 2 * Math.PI + Math.asin(k)
  const punti: Array<[number, number]> = []
  const N = 40

  for (let i = 0; i <= N; i++) {
    const al = da + ((a - da) * i) / N
    const s = Math.sqrt(1 - c * c)
    const nx = c * lx + s * (Math.cos(al) * e1[0] + Math.sin(al) * e2[0])
    const ny = c * ly + s * (Math.cos(al) * e1[1] + Math.sin(al) * e2[1])

    punti.push([CXP + RP * nx, CYP + RP * ny])
  }
  // Il bordo del disco dalla parte buia: da un capo del terminatore all'altro.
  const b0 = Math.atan2(ly, lx)
  const ap = Math.acos(lim(c / m, -1, 1))
  const limbo: Array<[number, number]> = []

  for (let i = 0; i <= N; i++) {
    const be = b0 + ap + ((2 * Math.PI - 2 * ap) * i) / N

    limbo.push([CXP + RP * Math.cos(be), CYP + RP * Math.sin(be)])
  }
  // Il terminatore va girato se il suo primo punto non coincide con la fine del bordo.
  const fine = limbo[limbo.length - 1] ?? [0, 0]
  const primo = punti[0] ?? [0, 0]
  const ultimo = punti[punti.length - 1] ?? [0, 0]
  const giusto = Math.hypot(primo[0] - fine[0], primo[1] - fine[1]) <= Math.hypot(ultimo[0] - fine[0], ultimo[1] - fine[1])
  const tutti = [...limbo, ...(giusto ? punti : punti.reverse())]

  return `<polygon points="${tutti.map(([x, y]) => `${Math.round(x)},${Math.round(y)}`).join(' ')}" fill="#02050f" opacity=".18"/>`
}

export const terra: Scena = {
  cielo: ['#03060f', '#02040a'],
  defs:
    `<clipPath id="discoTerra"><circle cx="${CXP}" cy="${CYP}" r="${RP}"/></clipPath>` +
    `<radialGradient id="aloneTerra"><stop offset=".6" stop-color="#3d86ff" stop-opacity="0"/><stop offset=".67" stop-color="#3d86ff" stop-opacity=".42"/><stop offset=".8" stop-color="#3d86ff" stop-opacity=".12"/><stop offset="1" stop-color="#3d86ff" stop-opacity="0"/></radialGradient>` +
    filtroAlone('bordo', 0, 0, px(W), 1058, 3, 12, 2.4),
  corpo: () => {
    const polvere = new Grid(W, H)

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (hash(x, y, 7) < 0.012 && Math.hypot((x - TX) / ASP, y - TY) > R + 3) {
          polvere.put(x, y, hash(x, y, 8) < 0.7 ? '.' : '·', hash(x, y, 9) < 0.6 ? '#2a3555' : '#4a5a82')
        }
      }
    }
    let stelle = ''

    for (let k = 0; k < 40; k++) {
      const x = Math.floor(r(k, 11) * W)
      const y = Math.floor(r(k, 12) * H)

      if (Math.hypot((x - TX) / ASP, y - TY) > R + 3) {
        stelle += brilla(x, y, r(k, 13) < 0.3 ? '*' : r(k, 13) < 0.6 ? '+' : '·', r(k, 14) < 0.6 ? '#e6f0ff' : '#ffe6c4', 3 + r(k, 15) * 6, r(k, 16) * 9)
      }
    }
    const rim = emetti(atmosfera())

    return (
      `<ellipse cx="${CXP}" cy="${CYP}" rx="${f(RP * 1.5)}" ry="${f(RP * 1.5)}" fill="url(#aloneTerra)">${anima('opacity', '.8;1;.8', 13, 0, morbido(3))}</ellipse>` +
      emetti(polvere) +
      stelle +
      emetti(mare()) +
      terre() +
      [0.58, 0.46, 0.35, 0.25, 0.15, 0.06].map(ombra).join('') +
      `<g id="bordoTerra">${rim}</g>` +
      `<g opacity=".8">${anima('opacity', '.55;.9;.55', 10, 0, morbido(3))}<g filter="url(#bordo)"><use href="#bordoTerra"/></g></g>`
    )
  },
}
