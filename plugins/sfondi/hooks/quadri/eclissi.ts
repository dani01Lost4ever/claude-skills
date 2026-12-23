import { Grid, hash } from '../scene'
import { ASP, H, W, anima, attraversa, brilla, emetti, f, filtroAlone, gradienteAlone, glifo, lim, morbido, passo, py, px, r, fbm, toni, tono } from '../ascii'
import type { Scena } from '../ascii'

// Un buco nero come nelle foto: un disco nero, l'anello di fotoni quasi bianco, la
// fascia di materia che lo attraversa piegata dalla gravita' (l'arco sopra e quello
// sotto) e striature che corrono per tutto lo schermo. Il lato che viene verso di
// noi e' piu' luminoso (effetto Doppler). Ogni cella e' un carattere della rampa di
// luminanza, col colore dato da un gradiente di fuoco ridotto a pochi toni.

const MX = (W - 1) / 2
const MY = (H - 1) / 2
/** Raggio dell'ombra, in righe. */
const RS = 8.6
const FUOCO = toni(['#08040a', '#2a0b0b', '#5e1a0a', '#9c3a0c', '#d86210', '#ff9a22', '#ffc65e', '#fff0c4', '#ffffff'], 9)

/** Comprime le luci forti senza tagliarle. */
const luci = (b: number): number => 1 - Math.exp(-1.15 * b)

type Punto = { nucleo: number; liscio: number; pieno: number }

/** La luminosita' di una cella: anello, disco, archi e alone, con o senza la grana delle striature. */
const campo = (x: number, y: number, fase: number): Punto => {
  const u = (x - MX) / ASP
  const v = y - MY
  const rr = Math.hypot(u, v)
  // Il lato di sinistra viene verso di noi: piu' luminoso, piu' caldo.
  const dop = 0.5 + 1.1 * (0.5 - 0.5 * lim(u / (RS * 1.9), -1, 1))
  const anello = 1.9 * Math.exp(-(((rr - RS * 1.03) / 0.5) ** 2)) * (0.7 + 0.3 * dop)
  // La fascia davanti al buco, che si piega appena sotto il centro.
  const curva = 0.95 * Math.exp(-((u / (RS * 1.15)) ** 2))
  const vd = v - curva - u * 0.045
  const spessore = 0.42 + 0.034 * Math.abs(u) * (0.6 + 0.4 * dop)
  const raggio = Math.max(Math.abs(u), RS * 1.08)
  const interno = rr < RS * 0.98 ? 0.7 : 1
  const disco = Math.exp(-((vd / spessore) ** 2)) * (RS * 1.08 / raggio) ** 1.35 * dop * 1.45 * interno
  // Il velo di luce sopra e sotto la fascia, piu' largo dove la materia si alza.
  const velo = Math.exp(-((vd / (spessore * 3.6)) ** 2)) * (RS * 1.08 / raggio) ** 1.1 * dop * 0.42 * interno
  // Gli archi: l'immagine del retro del disco, deviata sopra (forte) e sotto (debole).
  const sopra = 0.22 + 0.78 * passo(1.5, -3.5, v)
  const arco = Math.exp(-(((rr - RS * 1.27) / (RS * 0.19)) ** 2)) * sopra * dop * 0.8 + 0.3 * Math.exp(-(((rr - RS * 1.52) / (RS * 0.1)) ** 2)) * sopra * dop
  const alone = rr < RS * 0.98 ? 0 : 0.5 * Math.exp(-(((rr - RS * 1.05) / (RS * 1.15)) ** 2)) * (0.55 + 0.45 * dop)
  // La grana: striature lunghe lungo la fascia, raggi lungo gli archi.
  const grana = 0.4 + 1.2 * fbm(u * 0.06 + fase, v * 0.9, 3, 3)
  const granaArco = 0.45 + 1.1 * fbm(Math.atan2(v, u) * 5 + fase, rr * 0.5, 8, 3)
  const nebbia = 0.6 + 0.8 * fbm(u * 0.2 + fase, v * 0.5, 9, 3)

  return {
    nucleo: anello,
    liscio: luci(anello + disco + velo + arco + alone),
    pieno: luci(anello + (disco + velo * 0.8) * grana + arco * granaArco + alone * nebbia),
  }
}

/** Disegna le celle del campo in tre griglie: il nucleo fermo e le due varianti che si sfumano. */
const strati = (): { nucleo: Grid; a: Grid; b: Grid } => {
  const nucleo = new Grid(W, H)
  const a = new Grid(W, H)
  const b = new Grid(W, H)

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = campo(x, y, 0)

      if (p.nucleo > 0.5 && p.nucleo > p.pieno * 0.85) {
        nucleo.put(x, y, glifo(p.pieno + (hash(x, y, 5) - 0.5) * 0.03), tono(FUOCO, p.liscio * 1.02))
        continue
      }
      for (const [g, fase] of [[a, 0], [b, 1.7]] as const) {
        const q = campo(x, y, fase)

        if (q.pieno > 0.05) {
          g.put(x, y, glifo(q.pieno + (hash(x, y, 6) - 0.5) * 0.03), tono(FUOCO, q.liscio))
        }
      }
    }
  }

  return { nucleo, a, b }
}

/** Una striscia di materia che scivola lungo lo schermo: lunga, sottile e sfumata alle punte. */
const striscia = (k: number, y: number, verso: 1 | -1): string => {
  const lungo = 16 + Math.floor(r(k, 1) * 34)
  const g = new Grid(lungo, 1)

  for (let i = 0; i < lungo; i++) {
    const p = Math.sin((Math.PI * (i + 0.5)) / lungo) ** 0.9
    const v = 0.1 + 0.9 * p * (0.45 + 0.55 * hash(i, k, 5))

    g.put(i, 0, v > 0.62 ? '=' : v > 0.42 ? '~' : v > 0.24 ? '-' : '.', tono(FUOCO, 0.36 + 0.4 * p))
  }
  const dur = 80 + r(k, 2) * 90

  return attraversa(emetti(g), y, verso > 0 ? -lungo : W + 2, verso > 0 ? W + 2 : -lungo, dur, r(k, 3) * dur)
}

export const eclissi: Scena = {
  cielo: ['#05040a', '#03020a'],
  defs:
    gradienteAlone('aloneEclissi', '#ff8a24', 0.34) +
    gradienteAlone('aloneBianco', '#ffe2b0', 0.5) +
    filtroAlone('fuoco', 0, 0, px(W), py(H), 4, 16, 2.6),
  corpo: () => {
    const { nucleo, a, b } = strati()
    const polvere = new Grid(W, H)

    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const rr = Math.hypot((x - MX) / ASP, y - MY)

        if (rr > RS * 1.5 && hash(x, y, 7) < 0.011 + 0.01 * fbm(x * 0.05, y * 0.12, 2, 3)) {
          polvere.put(x, y, hash(x, y, 8) < 0.7 ? '.' : '·', hash(x, y, 9) < 0.6 ? '#3b3350' : '#5a4f72')
        }
      }
    }
    let stelle = ''

    for (let k = 0; k < 34; k++) {
      const x = Math.floor(r(k, 11) * W)
      const y = Math.floor(r(k, 12) * H)

      if (Math.hypot((x - MX) / ASP, y - MY) > RS * 1.5) {
        stelle += brilla(x, y, r(k, 13) < 0.3 ? '*' : r(k, 13) < 0.6 ? '+' : '·', r(k, 14) < 0.5 ? '#f3e6ff' : '#ffd9a8', 3 + r(k, 15) * 6, r(k, 16) * 9)
      }
    }
    const cx = px(MX) + 6
    const cy = py(MY) + 11.5
    const ombra = `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(RS * 0.99 * 23)}" ry="${f(RS * 0.99 * 23)}" fill="#000"/>`
    const striscie =
      [4, 6, 9, 36, 40, 43].map((y, k) => striscia(k, y, -1)).join('') + [21, 22, 24, 25, 26, 27, 29].map((y, k) => striscia(k + 10, y, 1)).join('') + [18, 19, 20, 23].map((y, k) => striscia(k + 20, y, -1)).join('')

    return (
      `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="760" ry="470" fill="url(#aloneEclissi)">${anima('opacity', '.75;1;.75', 11, 0, morbido(3))}</ellipse>` +
      ombra +
      emetti(polvere) +
      stelle +
      // Il nucleo fermo, con il bagliore che respira.
      `<g id="nucleoEclissi">${emetti(nucleo)}</g>` +
      `<g opacity=".7">${anima('opacity', '.4;.8;.4', 9, 0, morbido(3))}<g filter="url(#fuoco)"><use href="#nucleoEclissi"/></g></g>` +
      // Le due varianti del disco si sfumano piano; il bagliore fermo sta sotto, preso dalla prima.
      `<g opacity=".5"><g filter="url(#fuoco)"><use href="#discoEclissi"/></g></g>` +
      `<g>${anima('opacity', '1;0;1', 16, 0, morbido(3))}<g id="discoEclissi">${emetti(a)}</g></g>` +
      `<g opacity="0">${anima('opacity', '0;1;0', 16, 0, morbido(3))}${emetti(b)}</g>` +
      striscie
    )
  },
}
