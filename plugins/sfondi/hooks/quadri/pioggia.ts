import { Grid, hash } from '../scene'
import { H, W, anima, brilla, emetti, emettiRighe, f, fbm, filtroAlone, finestre, glifo, gradienteAlone, mescola, morbido, px, py, r, sposta, toni, tono } from '../ascii'
import type { Scena } from '../ascii'

// Pioggia lo-fi: una citta' di notte sotto la pioggia, in tre file di palazzi che si
// perdono nella foschia, con le finestre accese di colori diversi, le insegne al
// neon e i fari sfocati (il bokeh). La strada bagnata riflette le luci in strisce
// verticali; tre strati di gocce a velocita' diverse e ogni tanto un lampo.

const STRADA = H - 5
const CALDE = ['#f0c674', '#ffd89a', '#f4b45a']
const FREDDE = ['#7fd8ff', '#9fe8ff', '#e8f0ff']
const ROSA = ['#ff7ad9', '#ff5fb0']
const LONTANI = toni(['#1c2440', '#2a3556', '#3a476c'], 5)
const MEDI = toni(['#0f1528', '#182036', '#242e4a'], 5)
const VICINI = toni(['#070a14', '#0c1120', '#141a30'], 5)
const ASFALTO = toni(['#05070d', '#0a0f1c', '#121a30', '#1e2a4a'], 5)

type Antenna = { x: number; y: number }

/** Una fila di palazzi: muro a trama, finestre di vari colori accese o spente, tetto e antenne. */
const palazzi = (g: Grid, seme: number, alti: readonly [number, number], larghi: readonly [number, number], pal: readonly string[], base: number, accese: number, antenne: Antenna[], masse: string[], pieno: string, presenza: number): void => {
  let x = -Math.floor(hash(seme, 1, 2) * 8)
  let k = 0

  while (x < W) {
    const w = larghi[0] + Math.floor(hash(k, seme, 3) * (larghi[1] - larghi[0] + 1))
    const alto = alti[0] + Math.floor(hash(k, seme, 4) * (alti[1] - alti[0] + 1))
    const cima = STRADA - alto

    if (hash(k, seme, 11) > presenza) {
      x += w
      k++
      continue
    }
    masse.push(`<rect x="${px(x)}" y="${py(cima)}" width="${px(w)}" height="${py(alto + 1)}" fill="${pieno}"/>`)
    for (let y = cima; y < STRADA; y++) {
      for (let xx = Math.max(0, x); xx < Math.min(W, x + w); xx++) {
        const finestra = (xx - x) % 3 === 1 && (y - cima) % 3 === 1 && y > cima + 1 && xx < x + w - 1 && y < STRADA - 2

        if (finestra) {
          const acceso = hash(xx, y, seme + 6) < accese
          const colori = hash(xx, y, seme + 7) < 0.55 ? CALDE : hash(xx, y, seme + 7) < 0.85 ? FREDDE : ROSA

          g.put(xx, y, acceso ? '#' : ':', acceso ? (colori[Math.floor(hash(xx, y, seme + 8) * colori.length)] ?? '#f0c674') : tono(pal, base + 0.04))
        } else {
          g.put(xx, y, y === cima ? '_' : glifo(0.5 + 0.35 * hash(xx, y, seme + 1), 0.5, 0.92), tono(pal, base + (xx === x ? 0.14 : 0) + (y === cima ? 0.25 : 0)))
        }
      }
    }
    if (hash(k, seme, 9) < 0.35 && x + 2 < W) {
      const ax = x + Math.floor(w / 2)

      for (let y = cima - 4; y < cima; y++) {
        g.put(ax, y, '|', tono(pal, 0.4))
      }
      antenne.push({ x: ax, y: cima - 4 })
    }
    x += w + (hash(k, seme, 10) < 0.3 ? 1 : 0)
    k++
  }
}

type Insegna = { x: number; colore: string }

export const pioggia: Scena = {
  cielo: ['#0b0f1e', '#1c1a34'],
  defs:
    gradienteAlone('cittaGlow', '#ff7ab8', 0.34) +
    gradienteAlone('lampaGlow', '#ffd27a', 0.6) +
    filtroAlone('neon', 0, 0, px(W), py(H), 3, 12, 2) +
    `<filter id="bokeh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>`,
  corpo: () => {
    const antenne: Antenna[] = []
    const citta = new Grid(W, H)

    const masse: string[] = []

    palazzi(citta, 51, [12, 20], [8, 14], LONTANI, 0.55, 0.07, antenne, masse, '#18203c', 1)
    palazzi(citta, 56, [17, 28], [9, 15], MEDI, 0.7, 0.13, antenne, masse, '#0c1226', 0.8)
    palazzi(citta, 61, [24, 36], [10, 17], VICINI, 0.75, 0.2, antenne, masse, '#05070f', 0.5)
    // La strada bagnata e le pozzanghere.
    for (let y = STRADA; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const pozza = fbm(x * 0.07, y * 0.8, 71, 3) > 0.58

        citta.put(x, y, pozza ? (hash(x, y, 72) < 0.5 ? '~' : '=') : glifo(0.4 + 0.3 * hash(x, y, 73), 0.35, 0.7), tono(ASFALTO, pozza ? 0.7 : 0.15 + 0.25 * (y - STRADA) / 5))
      }
    }
    // Il lampione con il suo cono di luce.
    const lx = 118

    for (let y = STRADA - 16; y < STRADA; y++) {
      citta.put(lx, y, '|', '#3a4058')
    }
    citta.sprite(lx - 2, STRADA - 17, ['_/¯\\_'], '#4a5070')
    for (let y = STRADA - 15; y < STRADA; y++) {
      const largo = (y - (STRADA - 16)) * 0.9

      for (let x = Math.floor(lx - largo * 1.6); x <= lx + largo * 1.6; x++) {
        if (x !== lx && hash(x, y, 74) < 0.35) {
          citta.put(x, y, hash(x, y, 75) < 0.5 ? '.' : ':', '#6a5a3a')
        }
      }
    }
    // Le insegne al neon sui palazzi di mezzo, e il loro riflesso sulla strada.
    const insegne: Insegna[] = [{ x: 26, colore: '#ff4fb0' }, { x: 66, colore: '#5fe8ff' }, { x: 94, colore: '#ff9a4a' }]
    const neon = new Grid(W, H)

    for (const { x, colore } of insegne) {
      for (let y = STRADA - 14; y < STRADA - 7; y++) {
        neon.put(x, y, 'H', colore)
        neon.put(x + 1, y, '|', colore)
      }
      for (let y = STRADA; y < H; y++) {
        if (hash(x, y, 76) < 0.8) {
          neon.put(x, y, y === STRADA ? '|' : ':', mescola(colore, '#05070d', 0.55))
        }
      }
    }
    // Il bokeh: fari e insegne fuori fuoco, cerchi sfumati che respirano.
    let bokeh = ''

    for (let k = 0; k < 14; k++) {
      const cx = px(8 + r(k, 31) * (W - 16))
      const cy = py(20 + r(k, 32) * 18)
      const c = (['#ffb860', '#ff7ad9', '#5fd8ff', '#ffd27a'] as const)[k % 4]

      bokeh += `<circle cx="${cx}" cy="${cy}" r="${f(14 + r(k, 33) * 26)}" fill="${c}" opacity=".1">${anima('opacity', '.05;.17;.05', 6 + r(k, 34) * 8, r(k, 35) * 9, morbido(3))}</circle>`
    }
    // Un colore per strato: ogni riga e' un solo <text>.
    const strato = (p: number, densita: number, seme: number, tonalita: string): string => {
      const g = new Grid(W + 16, H + p + 4)

      for (let c = -8; c < W + 16; c++) {
        for (let fase = 0; fase < p; fase++) {
          if (hash(c, fase, seme) >= densita) {
            continue
          }
          for (let yy = fase; yy < g.h + 3; yy += p) {
            g.put(c + Math.floor((yy * 3) / p), yy, '|', '')
            g.put(c + Math.floor(((yy - 1) * 3) / p), yy - 1, '|', '')
            g.put(c + Math.floor(((yy - 2) * 3) / p), yy - 2, '.', '')
          }
        }
      }

      return `<g fill="${tonalita}">${emettiRighe(g)}</g>`
    }
    const caduta = (p: number, dur: number, contenuto: string): string => `<g>${sposta(`${px(-10)} ${py(-p - 3)};${px(-7)} ${py(-3)}`, dur, 0)}${contenuto}</g>`
    let schizzi = ''

    for (let k = 0; k < 30; k++) {
      schizzi += brilla(Math.floor(r(k, 71) * W), STRADA + Math.floor(r(k, 72) * 4), r(k, 73) < 0.5 ? '.' : "'", '#9fb4e0', 0.9 + r(k, 74) * 1.2, r(k, 75) * 2, 0)
    }
    let lucine = ''

    for (let k = 0; k < antenne.length; k++) {
      const a = antenne[k]

      if (a !== undefined) {
        lucine += brilla(a.x, a.y, '*', '#ff4a4a', 1.4 + r(k, 36) * 1.2, r(k, 37) * 2, 0.1)
      }
    }
    const lampo = `<rect width="100%" height="100%" fill="#c8d6ff" opacity="0">${anima('opacity', '0;0;.18;0;.1;0;0', 23, 9, ' keyTimes="0;.9;.905;.915;.925;.94;1"')}</rect>`

    return (
      `<ellipse cx="900" cy="${py(34)}" rx="900" ry="420" fill="url(#cittaGlow)"/>` +
      masse.join('') +
      emetti(citta) +
      `<g filter="url(#bokeh)">${bokeh}</g>` +
      `<g filter="url(#neon)">${emetti(neon)}</g>` +
      `<ellipse cx="${px(lx) + 6}" cy="${py(STRADA - 15)}" rx="170" ry="190" fill="url(#lampaGlow)">${anima('opacity', '.6;.9;.6', 6, 0, morbido(3))}</ellipse>` +
      brilla(lx, STRADA - 17, '@', '#ffe2a0', 6, 0, 0.6) +
      lucine +
      finestre(Array.from({ length: 24 }, (_, k) => [1 + Math.floor(r(k, 81) * (W / 3)) * 3, STRADA - 7 - Math.floor(r(k, 82) * 12) * 2 + 1, r(k, 83) < 0.6 ? '#f0c674' : '#7fb8ff'] as [number, number, string]), 84) +
      lampo +
      caduta(16, 3.6, strato(16, 0.026, 1, '#2f3a5a')) +
      caduta(16, 2.4, strato(16, 0.022, 2, '#55699a')) +
      caduta(16, 1.7, strato(16, 0.012, 3, '#9fb3e0')) +
      schizzi
    )
  },
}
