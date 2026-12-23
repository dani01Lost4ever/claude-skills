import type { SfondiTinta } from '../types'
import { disegnoDi } from './disegni'
import { esempioDi, tintaEsempio } from './esempi'
import { isSceneId } from './scene'
import { TINTE } from './temi'
import type { Stile } from './temi'

// Lo stile dei messaggi di ogni sfondo (motore 2.1.330 in poi): la bolla di chi scrive e il riquadro
// degli strumenti prendono i colori dello sfondo, e alcuni sfondi cambiano anche il carattere.
//
// Sopra uno sfondo l'app tiene i colori di una regola solo se il testo resta leggibile (3:1) su
// qualunque cosa ci sia dietro, dal nero al bianco; altrimenti disegna quel messaggio con i suoi
// colori e tiene soltanto il carattere. Percio' i fondi sono quasi pieni e vengono scuriti o
// schiariti finche' la regola regge, e risposte e titoli, che non hanno un fondo loro, non
// dichiarano un colore.

/** Fondo e tinta del tema `id`, e se e' chiaro; null senza sfondo. */
export const tintaDi = (id: string): SfondiTinta | null => {
  const disegno = disegnoDi(id)
  const esempio = esempioDi(id)

  if (isSceneId(id)) {
    return { base: TINTE[id].base, accento: TINTE[id].accento, chiaro: false }
  }
  if (disegno !== undefined) {
    const t = typeof disegno.tinta === 'string' ? TINTE[disegno.tinta] : disegno.tinta

    return { base: t.base, accento: t.accento, chiaro: false }
  }

  return esempio === undefined ? null : tintaEsempio(esempio)
}

type Carattere = 'sans' | 'serif' | 'mono'

// Il carattere delle risposte: con le grazie dove lo sfondo e' caldo o di carta, a spaziatura fissa
// dove imita uno schermo; altrove resta quello dell'app.
const CARATTERI: Readonly<Record<string, Carattere>> = {
  laguna: 'serif',
  sakura: 'serif',
  'dis-koi': 'serif',
  'dis-natale': 'serif',
  'te-ember': 'serif',
  'te-halftone-dusk': 'serif',
  'te-halftone-dawn': 'serif',
  'te-paper-garden': 'serif',
  'te-paper-garden-kraft': 'serif',
  'te-koi-mosaic': 'serif',
  'te-departure-board': 'mono',
  'te-teletext-clouds': 'mono',
  'te-vector-range': 'mono',
  'te-blueprint': 'mono',
}

type Rgb = readonly [number, number, number]

const NERO: Rgb = [0, 0, 0]
const BIANCO: Rgb = [255, 255, 255]

const rgbDi = (esa: string): Rgb => {
  const v = Number.parseInt(esa.slice(1), 16)

  return [(v >> 16) & 255, (v >> 8) & 255, v & 255]
}

const mescola = (a: Rgb, b: Rgb, quanto: number): Rgb => [a[0] + (b[0] - a[0]) * quanto, a[1] + (b[1] - a[1]) * quanto, a[2] + (b[2] - a[2]) * quanto]

const canale = (v: number): number => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)

const luce = ([r, g, b]: Rgb): number => 0.2126 * canale(r) + 0.7152 * canale(g) + 0.0722 * canale(b)

const esaDi = (c: Rgb): string => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`

const rgbaDi = (c: Rgb, alfa: number): string => `rgba(${c.map(v => Math.round(v)).join(',')},${alfa})`

// Il margine sopra il minimo dell'app (0,1): la sua misura conta anche il passaggio del mouse.
const MARGINE = 0.16

/** Il testo regge il 3:1 su questo fondo, steso con quell'alfa sia sul nero sia sul bianco? */
const regge = (testo: Rgb, fondo: Rgb, alfa: number): boolean => {
  const sulNero = luce(mescola(NERO, fondo, alfa))
  const sulBianco = luce(mescola(BIANCO, fondo, alfa))
  const t = luce(testo)

  return t - 3 * Math.max(sulNero, sulBianco) >= MARGINE || Math.min(sulNero, sulBianco) - 3 * t >= MARGINE
}

/** Spinge il fondo verso `verso` finche' il testo regge. */
const finoAReggere = (fondo: Rgb, testo: Rgb, alfa: number, verso: Rgb): Rgb => {
  let f = fondo

  for (let giro = 0; giro < 12 && !regge(testo, f, alfa); giro += 1) {
    f = mescola(f, verso, 0.18)
  }

  return f
}

const ALFA_BOLLA = 0.92
const ALFA_STRUMENTI = 0.85

const RAGGI: Readonly<Record<Carattere, readonly [number, number, number, number]>> = {
  sans: [16, 16, 6, 16],
  serif: [14, 14, 4, 14],
  mono: [4, 4, 4, 4],
}

/** Lo stile dei messaggi per un fondo, una tinta e un carattere. */
export const stileDi = (tinta: SfondiTinta, carattere: Carattere = 'sans'): Stile => {
  const base = rgbDi(tinta.base)
  const accento = rgbDi(tinta.accento)
  const verso = tinta.chiaro ? BIANCO : NERO
  // Il testo della bolla: quasi bianco su un tema scuro, quasi nero su uno chiaro, con un filo di tinta.
  const testo = tinta.chiaro ? mescola(NERO, accento, 0.3) : mescola(BIANCO, accento, 0.12)
  const bolla = finoAReggere(mescola(base, accento, tinta.chiaro ? 0.16 : 0.3), testo, ALFA_BOLLA, verso)
  // Sul riquadro degli strumenti il testo lo sceglie l'app: bianco su un fondo scuro, nero su uno chiaro.
  const strumenti = finoAReggere(mescola(base, verso, tinta.chiaro ? 0.5 : 0.35), tinta.chiaro ? NERO : BIANCO, ALFA_STRUMENTI, verso)
  const scritto =
    carattere === 'serif'
      ? { AssistantMessage: { fontFamily: ['serif'], fontSize: 15, lineHeight: 24 }, Heading: { fontFamily: ['serif'], fontWeight: 'semibold' } }
      : carattere === 'mono'
        ? { AssistantMessage: { fontFamily: ['mono'], fontSize: 13, lineHeight: 21 }, Heading: { fontFamily: ['mono'], fontWeight: 'bold' } }
        : {}

  return {
    UserMessage: {
      color: esaDi(testo),
      backgroundColor: rgbaDi(bolla, ALFA_BOLLA),
      borderColor: esaDi(accento),
      borderWidth: 1,
      radius: [...RAGGI[carattere]],
      paddingX: 14,
      paddingY: 10,
      ...(carattere === 'mono' ? { fontFamily: ['mono'] } : {}),
    },
    ...scritto,
    ToolUse: { fontFamily: ['mono'], backgroundColor: rgbaDi(strumenti, ALFA_STRUMENTI), borderColor: rgbaDi(accento, 0.35), borderWidth: 1, radius: carattere === 'mono' ? 4 : 8 },
  }
}

const pronti = new Map<string, Stile | undefined>()

/** Lo stile dei messaggi dello sfondo `id`: quello scritto a mano dove c'e', altrimenti dai suoi colori. */
export const stileDello = (id: string): Stile | undefined => {
  if (pronti.has(id)) {
    return pronti.get(id)
  }
  const tinta = tintaDi(id)
  const stile = disegnoDi(id)?.stile ?? (tinta === null ? undefined : stileDi(tinta, CARATTERI[id] ?? 'sans'))

  pronti.set(id, stile)

  return stile
}
