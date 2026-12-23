import { Grid, hash } from '../scene'
import { ASP, H, W, attraversa, brilla, cielo, cometa, emetti, fbm, filtroAlone, finestre, glifo, gradienteAlone, lim, mescola, nastro, px, py, r, scintille, toni, tono } from '../ascii'
import type { Scena } from '../ascii'
import { sagoma, sfera, versore } from './comune'

// Laguna: Venezia di notte. Il campanile, la basilica con le cupole, il palazzo
// ducale e la Salute si ergono sull'acqua, che li riflette spezzati; la luna lascia
// una scia di luce e una gondola attraversa la laguna.

const ORIZZONTE = 29
const MURI = toni(['#0a0f26', '#161d44', '#262f60', '#3c4a88', '#5a6aa8'], 6)
const MATTONI = toni(['#1c1226', '#33203a', '#4e2f48', '#74475a'], 5)
const MARMO = toni(['#1a2146', '#3a4a86', '#6678b4', '#a9b6e0'], 5)
const ACQUA = toni(['#16306a', '#10264f', '#0b1c3c', '#071228'], 6)
const LUNA = toni(['#5a678f', '#9aa5d6', '#d6dcf2', '#fffbea'], 6)
const CALDO = '#f4b964'
const MX = 38

/** Un blocco di case: muro a trama, tetto chiaro, finestre accese e spente. */
const blocco = (g: Grid, x0: number, w: number, alto: number, seme: number, pal: readonly string[] = MURI): void => {
  const cima = ORIZZONTE - alto

  for (let y = cima; y < ORIZZONTE; y++) {
    for (let x = x0; x < x0 + w; x++) {
      const finestra = (x - x0) % 3 === 1 && (y - cima) % 2 === 1 && y > cima && y < ORIZZONTE - 1
      const acceso = finestra && hash(x, y, seme) < 0.28

      if (finestra) {
        g.put(x, y, acceso ? '#' : '`', acceso ? CALDO : tono(pal, 0.05))
      } else {
        g.put(x, y, y === cima ? '_' : glifo(0.5 + 0.25 * hash(x, y, seme + 1), 0.4, 0.8), tono(pal, y === cima ? 0.78 : 0.3 + 0.35 * (x === x0 ? 1 : 0)))
      }
    }
  }
}

/** Una cupola ombreggiata dalla luna (che sta a sinistra), con lanterna e croce. */
const cupola = (g: Grid, cx: number, base: number, rr: number, pal: readonly string[] = MARMO): void => {
  for (let h = 0; h < rr; h++) {
    const y = base - 1 - h
    const hn = (h + 0.5) / rr
    const mezza = ASP * rr * Math.sqrt(Math.max(0, 1 - hn * hn))

    for (let x = Math.ceil(cx - mezza); x <= Math.floor(cx + mezza); x++) {
      const nx = (x - cx) / Math.max(1, ASP * rr)
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - hn * hn))
      const lam = lim(-0.6 * nx + 0.4 * hn + 0.7 * nz)

      g.put(x, y, glifo(0.3 + 0.55 * lam + (hash(x, y, 5) - 0.5) * 0.06, 0.35, 1), tono(pal, 0.12 + 0.8 * lam))
    }
  }
  g.put(cx, base - rr - 1, '!', tono(pal, 0.95))
  g.put(cx, base - rr - 2, '+', CALDO)
}

/** Un'arcata: un'apertura scura con la volta tonda. */
const arco = (g: Grid, cx: number, base: number, alto: number): void => {
  for (let y = base - alto; y < base; y++) {
    const volta = y - (base - alto)
    const mezza = volta === 0 ? 0 : 1

    for (let x = cx - mezza; x <= cx + mezza; x++) {
      g.put(x, y, '@', '#04060f')
    }
  }
}

const citta = (): Grid => {
  const g = new Grid(W, H)

  // Le case dietro, a blocchi di altezze diverse.
  for (let x = 0; x < W; x += 5) {
    const alto = 4 + Math.floor(hash(x, 1, 14) * 4)

    blocco(g, x, 5 + (hash(x, 2, 14) < 0.5 ? 0 : 1), alto, 20 + x, MURI)
  }
  // La Salute: tamburo, cupola grande, due cupolette e la scalinata.
  blocco(g, 22, 30, 5, 41, MARMO)
  cupola(g, 37, ORIZZONTE - 5, 7)
  cupola(g, 26, ORIZZONTE - 5, 3)
  cupola(g, 48, ORIZZONTE - 5, 3)
  for (let x = 28; x < 47; x++) {
    g.put(x, ORIZZONTE - 6, '=', tono(MARMO, 0.6))
  }
  // Il palazzo ducale: portico in basso, loggia con i rombi in alto.
  blocco(g, 60, 36, 7, 51, MARMO)
  for (let x = 61; x < 95; x += 3) {
    for (let y = ORIZZONTE - 3; y < ORIZZONTE; y++) {
      g.put(x, y, '|', tono(MARMO, 0.9))
      arco(g, x + 1, ORIZZONTE, 3)
    }
    g.put(x + 1, ORIZZONTE - 6, '<', tono(MARMO, 0.8))
    g.put(x + 2, ORIZZONTE - 6, '>', tono(MARMO, 0.8))
  }
  // Il campanile di San Marco: fusto di mattoni, cella, guglia e angelo d'oro.
  const cm = 99
  const cima = ORIZZONTE - 19

  for (let y = cima; y < ORIZZONTE; y++) {
    for (let x = cm - 2; x <= cm + 2; x++) {
      const sinistra = x === cm - 2
      const malta = y % 2 === 0

      g.put(x, y, malta ? '=' : glifo(0.62 + 0.2 * hash(x, y, 61), 0.4, 0.85), tono(MATTONI, sinistra ? 0.85 : malta ? 0.25 : 0.5))
    }
  }
  for (let y = cima; y < cima + 3; y++) {
    g.put(cm - 1, y, '@', '#06080f')
    g.put(cm + 1, y, '@', '#06080f')
    g.put(cm, y, '|', tono(MARMO, 0.7))
  }
  for (let k = 0; k < 6; k++) {
    for (let x = cm - 2 + Math.floor(k / 2); x <= cm + 2 - Math.floor(k / 2); x++) {
      g.put(x, cima - 1 - k, x === cm - 2 + Math.floor(k / 2) ? '/' : x === cm + 2 - Math.floor(k / 2) ? '\\' : glifo(0.5, 0.4, 0.8), tono(MATTONI, 0.55 + 0.05 * k))
    }
  }
  g.put(cm, cima - 7, '*', '#ffd27a')
  // La basilica: facciata ad arcate e cinque cupole.
  blocco(g, 106, 34, 6, 71, MARMO)
  for (let x = 108; x < 139; x += 5) {
    arco(g, x + 1, ORIZZONTE, 4)
  }
  cupola(g, 123, ORIZZONTE - 6, 6)
  cupola(g, 112, ORIZZONTE - 6, 3)
  cupola(g, 134, ORIZZONTE - 6, 3)
  cupola(g, 117, ORIZZONTE - 6, 2)
  cupola(g, 129, ORIZZONTE - 6, 2)
  // Pali d'ormeggio e riva.
  for (const x of [6, 10, 56, 140, 144]) {
    for (let y = ORIZZONTE; y < ORIZZONTE + 3; y++) {
      g.put(x, y, '|', '#6b4a3a')
    }
    g.put(x, ORIZZONTE - 1, '\u2580', '#c9a35a')
  }

  return g
}

/** L'acqua: ombre di fondo, scia della luna e i riflessi spezzati della citta'. */
const acqua = (sk: Grid): Grid => {
  const g = new Grid(W, H)

  for (let y = ORIZZONTE; y < H; y++) {
    const prof = (y - ORIZZONTE) / (H - ORIZZONTE)

    for (let x = 0; x < W; x++) {
      const onda = fbm(x * 0.18, y * 0.9, 77, 3)

      g.put(x, y, glifo(0.14 + 0.22 * onda + 0.06 * (1 - prof), 0.05, 0.5), tono(ACQUA, prof * 0.95))
    }
  }
  // I riflessi: la citta' capovolta, spezzata da onde e piu' scura.
  for (let k = 0; k < 14; k++) {
    const y = ORIZZONTE + 1 + k

    for (let x = 0; x < W; x++) {
      const sx = x + Math.round(Math.sin(k * 1.7 + x * 0.05) * 1.4 + (hash(x, y, 81) - 0.5) * 1.2)
      const i = (ORIZZONTE - 1 - k) * W + sx

      if (sx < 0 || sx >= W || (g.ch[y * W + x] ?? ' ') === ' ' || (sk.ch[i] ?? ' ') === ' ' || hash(x, y, 82) < 0.28 + k * 0.03) {
        continue
      }
      g.put(x, y, sk.ch[i] ?? ' ', mescola(sk.co[i] || '#101a3c', '#0a1838', 0.5 + k * 0.03))
    }
  }
  // La scia della luna: una colonna che si allarga verso chi guarda.
  for (let y = ORIZZONTE; y < H; y++) {
    const prof = (y - ORIZZONTE) / (H - ORIZZONTE)
    const largo = 1.5 + prof * 7

    for (let x = Math.floor(MX - largo * 1.6); x <= MX + largo * 1.6; x++) {
      const d = (x - MX) / largo
      const b = Math.exp(-d * d * 1.6) * (0.3 + 0.7 * fbm(x * 0.35 + y, y * 1.4, 91, 3)) * (1 - 0.45 * prof) * 0.85

      if (b > 0.2) {
        g.put(x, y, glifo(0.2 + 0.7 * b, 0.06, 0.5), tono(LUNA, 0.15 + 0.7 * b))
      }
    }
  }

  return g
}

const gondola = (): string => {
  const g = new Grid(20, 9)

  // Scafo ricurvo, il gondoliere con il remo e la lanterna di prua.
  const scafo = ['\\______________/', ' \\____________/ ']

  g.sprite(1, 4, scafo[0] ? [scafo[0]] : [], '#04060e')
  g.sprite(2, 5, scafo[1] ? [scafo[1]] : [], '#04060e')
  for (let x = 2; x < 16; x++) {
    g.put(x, 4, '@', '#04060e')
  }
  g.sprite(12, 0, ['(o)', ' | ', '/|\\', ' | ', '/ \\'], '#05070f')
  g.put(1, 3, '*', CALDO)
  g.put(0, 2, '\\', '#05070f')
  g.put(0, 3, '|', '#05070f')
  // Il riflesso: lo scafo capovolto, piu' tenue.
  for (let x = 2; x < 16; x++) {
    g.put(x, 6, '=', '#0a1630')
    g.put(x, 7, hash(x, 1, 5) < 0.5 ? '-' : '~', '#0d1d40')
  }

  return emetti(g)
}

export const laguna: Scena = {
  cielo: ['#080d26', '#1a2a58'],
  defs: gradienteAlone('alonLaguna', '#cfd8ff', 0.5) + filtroAlone('lunaLaguna', px(MX) - 160, py(9) - 160, 320, 320, 5, 18, 1.2),
  corpo: () => {
    const cieloG = new Grid(W, H)

    cielo(cieloG, 0.016, ORIZZONTE - 4, ['#27305c', '#3e4a80'], 17)
    for (let k = 0; k < 20; k++) {
      cieloG.put(Math.floor(r(k, 31) * W), Math.floor(r(k, 32) * (ORIZZONTE - 6)), r(k, 33) < 0.5 ? '+' : '*', '#a9b6ee')
    }
    const luna = new Grid(W, H)

    sfera(luna, MX, 9, 4.6, versore(-0.3, -0.25, 0.92), (u, v, z, lam, x, y) => {
      const b = lim(0.55 + 0.45 * lam ** 0.7 + (fbm(u * 3, v * 3, 5, 3) - 0.5) * 0.2 + (hash(x, y, 2) - 0.5) * 0.02)

      return [glifo(b), tono(LUNA, b)]
    })
    const skyline = citta()
    const profiloCitta = Array.from({ length: W }, (_, x) => {
      for (let y = 0; y < ORIZZONTE; y++) {
        if ((skyline.ch[y * W + x] ?? ' ') !== ' ') {
          return y
        }
      }

      return ORIZZONTE
    })
    const onde = (seme: number, densita: number, tonalita: [string, string]) => (g: Grid, w: number) => {
      for (let y = 0; y < g.h; y++) {
        for (let x = 0; x < w; x++) {
          const v = hash(x % 40, y, seme)

          if (v < densita) {
            g.put(x, y, v < densita * 0.4 ? '~' : '-', v < densita * 0.5 ? tonalita[0] : tonalita[1])
          }
        }
      }
    }
    let scintilli = ''

    for (let k = 0; k < 40; k++) {
      const y = ORIZZONTE + 1 + Math.floor(r(k, 35) * (H - ORIZZONTE - 2))
      const largo = 2 + (y - ORIZZONTE) * 0.55

      scintilli += brilla(MX + (r(k, 36) - 0.5) * 2 * largo * 1.4, y, r(k, 37) < 0.5 ? '=' : '-', r(k, 38) < 0.5 ? '#f1ead6' : '#9fb3e6', 2.5 + r(k, 39) * 3, r(k, 34) * 5, 0.05)
    }

    return (
      `<ellipse cx="${px(MX) + 6}" cy="${py(9) + 11}" rx="260" ry="260" fill="url(#alonLaguna)" opacity=".7"/>` +
      emetti(cieloG) +
      scintille(30, ORIZZONTE - 8, 21, ['#e6ebff', '#9fb0e8']) +
      `<g filter="url(#lunaLaguna)">${emetti(luna)}</g>` +
      sagoma(profiloCitta, ORIZZONTE, '#0b1128', 1) +
      emetti(skyline) +
      finestre(Array.from({ length: 26 }, (_, k) => [Math.floor(r(k, 41) * W), ORIZZONTE - 2 - Math.floor(r(k, 42) * 3), CALDO] as [number, number, string]), 43) +
      emetti(acqua(skyline)) +
      scintilli +
      nastro(ORIZZONTE + 1, 5, 40, 70, onde(51, 0.2, ['#2a4180', '#1f3163'])) +
      nastro(ORIZZONTE + 7, 6, 40, 48, onde(52, 0.24, ['#3b5aa3', '#283f7a']), 1) +
      nastro(ORIZZONTE + 13, H - ORIZZONTE - 13, 40, 32, onde(53, 0.3, ['#4a6cb8', '#30498a'])) +
      attraversa(gondola(), ORIZZONTE + 6, -22, W + 2, 150, 40, { dy: 0.35, dur: 4 }) +
      cometa(120, 4, 23, 9, '#dfe6ff')
    )
  },
}
