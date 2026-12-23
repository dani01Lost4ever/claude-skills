import { Grid, hash } from './scene'

// Gli attrezzi comuni delle scene fitte: la rampa di luminanza, i colori a
// gradiente, il rumore, il testo SVG compatto e il movimento (SMIL). Ogni scena
// e' un solo SVG che si anima da se': il fondale si disegna una volta, le parti
// che si muovono sono pezzi a parte con un giro lungo e una partenza sfasata.

export const W = 150
export const H = 46
export const CX = 12
export const CY = 23
export const BASE = 18
export const FONT = 20
export const TESTO = '#c8c6d2'
/** Una cella e' piu' alta che larga: per fare un cerchio in celle si divide x per questo. */
export const ASP = CY / CX

export const px = (x: number): number => Math.round(x * CX)
export const py = (y: number): number => Math.round(y * CY)
export const f = (n: number): string => String(Math.round(n * 100) / 100)
export const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const r = (k: number, s: number): number => hash(k, s, 97)
export const lim = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v))
/** Salita morbida da 0 a 1 fra a e b. */
export const passo = (a: number, b: number, v: number): number => {
  const t = lim((v - a) / (b - a))

  return t * t * (3 - 2 * t)
}

// --- Colore ----------------------------------------------------------------

type Rgb = readonly [number, number, number]

const aRgb = (c: string): Rgb => {
  const v = Number.parseInt(c.slice(1), 16)

  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}
const aHex = (c: Rgb): string => `#${c.map(x => Math.round(lim(x, 0, 255)).toString(16).padStart(2, '0')).join('')}`

/** Mescola due colori (t = 0 da a, t = 1 da b). */
export const mescola = (a: string, b: string, t: number): string => {
  const [ar, ag, ab] = aRgb(a)
  const [br, bg, bb] = aRgb(b)

  return aHex([ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t])
}

/** Un colore preso da un gradiente a piu' tappe, con t in 0..1. */
export const sfuma = (tappe: readonly string[], t: number): string => {
  const n = tappe.length - 1
  const p = lim(t) * n
  const i = Math.min(n - 1, Math.floor(p))

  return mescola(tappe[i] ?? '#000000', tappe[i + 1] ?? '#ffffff', p - i)
}

/** Un gradiente ridotto a `n` toni: pochi colori distinti, cosi' il testo resta corto. */
export const toni = (tappe: readonly string[], n: number): string[] => Array.from({ length: n }, (_, i) => sfuma(tappe, n === 1 ? 0 : i / (n - 1)))

/** Il tono di una tavolozza per un valore in 0..1. */
export const tono = (pal: readonly string[], v: number): string => pal[Math.max(0, Math.min(pal.length - 1, Math.floor(lim(v) * pal.length)))] ?? ''

// --- Rampa di luminanza ----------------------------------------------------

export const RAMPA = ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$'

/** Il carattere per una luminosita' in 0..1; `da` e `a` restringono la parte di rampa usata. */
export const glifo = (v: number, da = 0, a = 1): string => RAMPA[Math.round((da + (a - da) * lim(v)) * (RAMPA.length - 1))] ?? ' '

/** Una cella della rampa: il carattere dalla luminosita' `v`, il colore dalla tavolozza per `t`. */
export const cella = (g: Grid, x: number, y: number, v: number, pal: readonly string[], t = v, da = 0, a = 1): void => {
  if (v > 0.02) {
    g.put(x, y, glifo(v, da, a), tono(pal, t))
  }
}

// --- Rumore ----------------------------------------------------------------

const liscia = (t: number): number => t * t * (3 - 2 * t)

/** Rumore di valore liscio in [0, 1); `giro` rende il rumore periodico in x (in celle del reticolo). */
export const rumore = (x: number, y: number, seme = 0, giro = 0): number => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const fx = liscia(x - xi)
  const fy = liscia(y - yi)
  const m = (v: number): number => (giro > 0 ? ((v % giro) + giro) % giro : v)
  const a = hash(m(xi), yi, seme)
  const b = hash(m(xi + 1), yi, seme)
  const c = hash(m(xi), yi + 1, seme)
  const d = hash(m(xi + 1), yi + 1, seme)

  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy
}

/** Rumore a ottave, in [0, 1). */
export const fbm = (x: number, y: number, seme = 0, ottave = 4, giro = 0): number => {
  let v = 0
  let a = 0.5
  let tot = 0
  let fr = 1

  for (let o = 0; o < ottave; o++) {
    v += a * rumore(x * fr, y * fr, seme + o * 31, giro > 0 ? giro * fr : 0)
    tot += a
    a *= 0.5
    fr *= 2
  }

  return v / tot
}

/** Rumore di valore in 3 dimensioni (per la sfera dei pianeti), in [0, 1). */
export const rumore3 = (x: number, y: number, z: number, seme = 0): number => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const zi = Math.floor(z)
  const fx = liscia(x - xi)
  const fy = liscia(y - yi)
  const fz = liscia(z - zi)
  const h = (a: number, b: number, c: number): number => hash(a + c * 131, b + c * 17, seme + 5)
  const piano = (c: number): number => {
    const a = h(xi, yi, zi + c)
    const b = h(xi + 1, yi, zi + c)
    const d = h(xi, yi + 1, zi + c)
    const e = h(xi + 1, yi + 1, zi + c)

    return a + (b - a) * fx + (d - a) * fy + (a - b - d + e) * fx * fy
  }
  const p0 = piano(0)

  return p0 + (piano(1) - p0) * fz
}

export const fbm3 = (x: number, y: number, z: number, seme = 0, ottave = 4): number => {
  let v = 0
  let a = 0.5
  let tot = 0
  let fr = 1

  for (let o = 0; o < ottave; o++) {
    v += a * rumore3(x * fr, y * fr, z * fr, seme + o * 17)
    tot += a
    a *= 0.5
    fr *= 2
  }

  return v / tot
}

// --- Testo SVG -------------------------------------------------------------

/** Le celle come <text>: un tratto per gruppo di celle vicine, un <tspan> per ogni cambio di colore. */
const emettiTspan = (g: Grid): string => {
  let out = ''

  for (let y = 0; y < g.h; y++) {
    const ch = (x: number): string => g.ch[y * g.w + x] ?? ' '
    const co = (x: number): string => g.co[y * g.w + x] ?? ''
    let x = 0

    while (x < g.w) {
      if (ch(x) === ' ') {
        x++
        continue
      }
      const da = x
      let fine = x
      let a = x

      // Dentro un tratto al massimo uno spazio di fila: due o piu' spazi si fonderebbero in uno solo.
      while (a < g.w && (ch(a) !== ' ' || a - fine <= 1)) {
        if (ch(a) !== ' ') {
          fine = a
        }
        a++
      }
      let corpo = ''
      let i = da

      while (i <= fine) {
        const c = co(i)
        let s = ''

        while (i <= fine && (co(i) === c || ch(i) === ' ')) {
          s += ch(i)
          i++
        }
        corpo += c === '' ? esc(s) : `<tspan fill="${c}">${esc(s)}</tspan>`
      }
      const n = fine - da + 1

      out += `<text x="${px(da)}" y="${py(y) + BASE}"${n > 8 ? ` textLength="${n * CX}"` : ''}>${corpo}</text>`
      x = fine + 1
    }
  }

  return out
}

/** Le celle di una griglia come testo SVG: un <text> per gruppo di celle vicine, un <tspan> per ogni cambio di colore. */
export const emetti = (g: Grid): string => emettiTspan(g)

/** Una griglia a un solo colore, una <text> per riga intera: per gli strati fitti come la pioggia. */
export const emettiRighe = (g: Grid): string => {
  let out = ''

  for (let y = 0; y < g.h; y++) {
    const riga = g.ch.slice(y * g.w, (y + 1) * g.w).join('')
    const da = riga.search(/\S/)

    if (da < 0) {
      continue
    }
    const testo = riga.trimEnd().slice(da)

    out += `<text x="${px(da)}" y="${py(y) + BASE}" textLength="${testo.length * CX}">${esc(testo)}</text>`
  }

  return out
}

/** Una griglia disegnata a parte, per un pezzo che si muove. */
export const pezzo = (w: number, h: number, disegna: (g: Grid) => void): string => {
  const g = new Grid(w, h)

  disegna(g)

  return emetti(g)
}

/** Un solo carattere, nell'origine del suo gruppo. */
export const segno = (ch: string, c: string, extra = ''): string => `<text x="0" y="${BASE}" fill="${c}"${extra}>${esc(ch)}</text>`

// --- Movimento (SMIL) ------------------------------------------------------

export const morbido = (n: number): string =>
  ` calcMode="spline" keyTimes="${Array.from({ length: n }, (_, i) => f(i / (n - 1))).join(';')}" keySplines="${Array.from({ length: n - 1 }, () => '.45 0 .55 1').join(';')}"`

export const anima = (attr: string, valori: string, dur: number, fase: number, extra = ''): string =>
  `<animate attributeName="${attr}" values="${valori}" dur="${f(dur)}s" begin="${f(-fase)}s" repeatCount="indefinite"${extra}/>`

export const sposta = (valori: string, dur: number, fase: number, extra = ''): string =>
  `<animateTransform attributeName="transform" type="translate" values="${valori}" dur="${f(dur)}s" begin="${f(-fase)}s" repeatCount="indefinite"${extra}/>`

/** Un carattere che pulsa piano, da pieno a quasi spento e ritorno. */
export const brilla = (x: number, y: number, ch: string, c: string, dur: number, fase: number, basso = 0.12): string =>
  `<text x="${px(x)}" y="${py(y) + BASE}" fill="${c}">${esc(ch)}${anima('opacity', `1;${basso};1`, dur, fase, morbido(3))}</text>`

/** Un pezzo che respira: l'opacita' va e viene piano. */
export const respira = (contenuto: string, dur: number, fase: number, basso = 0.55, alto = 1): string =>
  `<g>${anima('opacity', `${f(alto)};${f(basso)};${f(alto)}`, dur, fase, morbido(3))}${contenuto}</g>`

/** Due pezzi che si sfumano uno nell'altro, a turno, senza salti. */
export const dissolvi = (a: string, b: string, dur: number, fase: number): string =>
  `<g>${anima('opacity', '1;0;1', dur, fase, morbido(3))}${a}</g><g opacity="0">${anima('opacity', '0;1;0', dur, fase, morbido(3))}${b}</g>`

/** Un pezzo che attraversa la scena in orizzontale, da fuori a fuori, con un'onda verticale facoltativa. */
export const attraversa = (contenuto: string, y: number, x0: number, x1: number, dur: number, fase: number, onda?: { dy: number; dur: number }): string => {
  const dentro = onda === undefined ? contenuto : `<g>${sposta(`0 0;0 ${f(onda.dy * CY)};0 0`, onda.dur, fase, morbido(3))}${contenuto}</g>`

  return `<g>${sposta(`${px(x0)} ${py(y)};${px(x1)} ${py(y)}`, dur, fase)}${dentro}</g>`
}

/** Un carattere che cade (o sale) da (x0, y0) a (x1, y1), ondeggiando di `dondolo` celle. */
export const cade = (ch: string, c: string, x0: number, y0: number, x1: number, y1: number, dur: number, fase: number, dondolo = 0, ritmo = 4, sfuma_ = false): string => {
  const dentro = dondolo === 0 ? segno(ch, c) : `<g>${sposta(`0 0;${f(dondolo * CX)} 0;0 0`, ritmo, fase, morbido(3))}${segno(ch, c)}</g>`
  const luce = sfuma_ ? anima('opacity', '0;1;1;0', dur, fase, ' keyTimes="0;.1;.6;1"') : ''

  return `<g>${sposta(`${px(x0)} ${py(y0)};${px(x1)} ${py(y1)}`, dur, fase)}${luce}${dentro}</g>`
}

/** Pose che si alternano a scatti (fiamme, cerchi): ognuna accesa per la sua fetta del giro. */
export const pose = (gruppi: string[], dur: number, fase = 0): string => {
  const n = gruppi.length

  return gruppi
    .map((contenuto, k) => {
      const valori = Array.from({ length: n + 1 }, (_, i) => (i === k ? '1' : '0'))
      const tempi = Array.from({ length: n + 1 }, (_, i) => f(i / n))

      return `<g opacity="${k === 0 ? 1 : 0}">${anima('opacity', valori.join(';'), dur, fase, ` calcMode="discrete" keyTimes="${tempi.join(';')}"`)}${contenuto}</g>`
    })
    .join('')
}

/** Una striscia che si ripete ogni `p` colonne e scorre di un periodo a giro: un nastro senza fine. */
export const nastro = (y: number, righe: number, p: number, dur: number, disegna: (g: Grid, larghezza: number) => void, verso: 1 | -1 = -1, fase = 0): string => {
  const g = new Grid(W + p, righe)

  disegna(g, W + p)
  const da = verso < 0 ? 0 : -px(p)
  const a = verso < 0 ? -px(p) : 0

  return `<g>${sposta(`${da} ${py(y)};${a} ${py(y)}`, dur, fase)}${emetti(g)}</g>`
}

/** Come `nastro`, ma a un solo colore e con una riga di testo intera per riga: per gli strati sparsi (riflessi, scintille). */
export const nastroRighe = (y: number, righe: number, p: number, dur: number, disegna: (g: Grid, larghezza: number) => void, colore: string, verso: 1 | -1 = -1, fase = 0): string => {
  const g = new Grid(W + p, righe)

  disegna(g, W + p)
  const da = verso < 0 ? 0 : -px(p)
  const a = verso < 0 ? -px(p) : 0

  return `<g fill="${colore}">${sposta(`${da} ${py(y)};${a} ${py(y)}`, dur, fase)}${emettiRighe(g)}</g>`
}

/** Una stella cadente: invisibile quasi sempre, una scia per un attimo. */
export const cometa = (x0: number, y0: number, dur: number, fase: number, c: string): string => {
  const scia = `<text x="0" y="${BASE}" fill="${c}">*<tspan fill-opacity=".7">--</tspan><tspan fill-opacity=".4">..</tspan></text>`

  return (
    `<g opacity="0">${sposta(`${px(x0)} ${py(y0)};${px(x0)} ${py(y0)};${px(x0 - 30)} ${py(y0 + 10)};${px(x0 - 30)} ${py(y0 + 10)}`, dur, fase, ' keyTimes="0;.85;.92;1"')}` +
    `${anima('opacity', '0;0;1;0;0', dur, fase, ' keyTimes="0;.85;.87;.92;1"')}<g transform="rotate(18)">${scia}</g></g>`
  )
}

// --- Pezzi comuni ----------------------------------------------------------

/** Stelle ferme, poche e fioche, nel fondale. */
export const cielo = (g: Grid, densita: number, maxY: number, tonalita: readonly [string, string], seme = 7): void => {
  for (let y = 0; y < maxY; y++) {
    for (let x = 0; x < W; x++) {
      if (hash(x, y, seme) < densita) {
        g.put(x, y, hash(x, y, seme + 1) < 0.7 ? '.' : '·', hash(x, y, seme + 2) < 0.6 ? tonalita[0] : tonalita[1])
      }
    }
  }
}

/** Stelle che pulsano, sopra il fondale. */
export const scintille = (n: number, maxY: number, seme: number, tonalita: readonly string[], minY = 0): string => {
  let out = ''

  for (let k = 0; k < n; k++) {
    const x = Math.floor(r(k, seme) * W)
    const y = minY + Math.floor(r(k, seme + 1) * (maxY - minY))
    const ch = r(k, seme + 2) < 0.25 ? '*' : r(k, seme + 2) < 0.6 ? '+' : '·'

    out += brilla(x, y, ch, tonalita[k % tonalita.length] ?? TESTO, 3 + r(k, seme + 3) * 6, r(k, seme + 4) * 9)
  }

  return out
}

/** Finestre accese che ogni tanto si spengono e riaccendono, lentamente. */
export const finestre = (punti: Array<[number, number, string]>, seme: number): string =>
  punti.map(([x, y, c], k) => brilla(x, y, r(k, seme) < 0.5 ? '#' : '@', c, 8 + r(k, seme + 1) * 14, r(k, seme + 2) * 20, 0.25)).join('')

// --- Bagliore --------------------------------------------------------------

/**
 * Un filtro di bagliore: due sfocature (stretta e larga) fuse col disegno. Va dato a un gruppo
 * che non cambia (o cambia di rado): la sfocatura si rifa solo se il contenuto cambia.
 */
export const filtroAlone = (id: string, x: number, y: number, w: number, h: number, stretta = 5, larga = 18, forza = 2.4): string =>
  `<filter id="${id}" filterUnits="userSpaceOnUse" x="${x}" y="${y}" width="${w}" height="${h}" color-interpolation-filters="sRGB">` +
  `<feGaussianBlur in="SourceGraphic" stdDeviation="${stretta}" result="a"/>` +
  `<feGaussianBlur in="SourceGraphic" stdDeviation="${larga}" result="b"/>` +
  `<feColorMatrix in="a" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${f(forza)} 0" result="c"/>` +
  `<feColorMatrix in="b" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 ${f(forza * 0.8)} 0" result="d"/>` +
  `<feMerge><feMergeNode in="d"/><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`

/** Un contenuto col bagliore dato dal filtro `id`. */
export const conAlone = (id: string, contenuto: string): string => `<g filter="url(#${id})">${contenuto}</g>`

/** Un'ellisse sfumata (un alone) in pixel: colore al centro, trasparente ai bordi. */
export const alone = (cx: number, cy: number, rx: number, ry: number, opacita: number, id: string): string =>
  `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="url(#${id})" opacity="${f(opacita)}"/>`

/** Il gradiente radiale di un alone, da definire in <defs>. */
export const gradienteAlone = (id: string, c: string, centro = 0.55, bordo = 0): string =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${f(centro)}"/><stop offset=".45" stop-color="${c}" stop-opacity="${f(centro * 0.4)}"/><stop offset="1" stop-color="${c}" stop-opacity="${f(bordo)}"/></radialGradient>`

export type Scena = {
  /** Il cielo sfumato dietro il testo: colore in alto e in basso. */
  cielo?: readonly [string, string]
  /** Gradienti e filtri della scena. */
  defs?: string
  /** Il disegno: fondale e pezzi animati, gia' in SVG. */
  corpo: () => string
}

/** L'SVG intero di una scena: cielo sfumato, poi il testo col suo carattere a spaziatura fissa. */
export const componi = (s: Scena, sfondo: string): string => {
  const [alto, basso] = s.cielo ?? [sfondo, sfondo]

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${px(W)} ${py(H)}" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${alto}"/><stop offset="1" stop-color="${basso}"/></linearGradient>${s.defs ?? ''}</defs>` +
    `<rect width="100%" height="100%" fill="url(#cielo)"/>` +
    `<g font-family="'Cascadia Mono',Consolas,Menlo,monospace" font-size="${FONT}" xml:space="preserve" style="white-space:pre" fill="${TESTO}">` +
    s.corpo() +
    '</g></svg>'
  )
}
