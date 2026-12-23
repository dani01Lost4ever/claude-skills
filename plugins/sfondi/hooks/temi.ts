import type { ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import type { SceneId } from './scene'

// Il nome nel pannello e le tinte di ogni tema: superfici scure tinte col colore
// della scena, cosi' i pannelli sopra lo sfondo restano in tono.
export type Tinta = { nome: string; descrizione: string; base: string; accento: string }

export const TINTE: Record<SceneId, Tinta> = {
  notte: { nome: 'Notte', descrizione: 'Falce di luna, nuvole e stelle cadenti', base: '#0b0f24', accento: '#7f8fd0' },
  laguna: { nome: 'Laguna', descrizione: 'Venezia di notte, onde e una gondola', base: '#0a0f22', accento: '#4f7fd0' },
  koi: { nome: 'Stagno koi', descrizione: 'Carpe, ninfee e cerchi nell’acqua', base: '#071a1e', accento: '#2fa3a8' },
  camino: { nome: 'Camino', descrizione: 'Fuoco scoppiettante tra i mattoni', base: '#140a08', accento: '#e8742e' },
  sakura: { nome: 'Sakura', descrizione: 'Ciliegio in fiore e petali al vento', base: '#140c16', accento: '#e07a9a' },
  pioggia: { nome: 'Pioggia lo-fi', descrizione: 'Pioggia sulla citta’ illuminata', base: '#0a0d16', accento: '#6f8fd6' },
  aurora: { nome: 'Aurora', descrizione: 'Aurora boreale sulle montagne', base: '#060d16', accento: '#2fc79a' },
  eclissi: { nome: 'Eclissi', descrizione: 'Un buco nero, l’anello di luce e la materia che gli gira intorno', base: '#05040a', accento: '#ff9a2e' },
  terra: { nome: 'Terra', descrizione: 'Il pianeta Terra che gira, con i continenti e l’alba sull’orizzonte', base: '#03060f', accento: '#4fa3ff' },
}

/** Mescola `hex` verso il bianco di `amount` (0..1). */
const lighten = (hex: string, amount: number): string => {
  const v = Number.parseInt(hex.slice(1), 16)
  const mix = (c: number): string =>
    Math.round(c + (255 - c) * amount)
      .toString(16)
      .padStart(2, '0')

  return `#${mix((v >> 16) & 255)}${mix((v >> 8) & 255)}${mix(v & 255)}`
}

/** L'aspetto dell'interfaccia per una tinta, con lo sfondo `scena`. */
export const lookDi = (tinta: Tinta, scena: string): ThemeSetArgs => {
  const { theme } = makeColors({
    label: `Sfondi: ${tinta.nome}`,
    only: 'dark',
    roles: { accent: tinta.accento, danger: '#d0524a', success: '#5fae6a', warning: '#d49a3a', pro: '#9b7ad6' },
    dark: {
      gray: {
        anchors: {
          'surface-0': tinta.base,
          'surface-1': lighten(tinta.base, 0.035),
          'surface-2': lighten(tinta.base, 0.06),
          'surface-3': lighten(tinta.base, 0.085),
          'text-primary': '#ecebf2',
          'text-secondary': '#c8c6d2',
          'text-muted': '#a3a0ae',
        },
      },
    },
  })

  return {
    colors: theme,
    backdrop: { scene: scena, glass: { blur: 2, opacity: 0.45 } },
  }
}

export const look = (id: SceneId): ThemeSetArgs => lookDi(TINTE[id], id)

/** Quanto e' fitto il velo che l'app stende dietro al testo: quello del tema, o una misura fissa. */
export const VELI = ['tema', '60', '75', '90'] as const

/** Il look con il velo scelto: «tema» lo lascia com'e', un numero ne fissa l'opacita' (in centesimi). */
export const conVelo = (args: ThemeSetArgs, velo: string): ThemeSetArgs => {
  const sfondo = args.backdrop
  const vetro = sfondo?.glass
  const misura = Number(velo)

  if (sfondo === undefined || typeof vetro !== 'object' || vetro === null || !Number.isFinite(misura) || misura <= 0) {
    return args
  }

  return { ...args, backdrop: { ...sfondo, glass: { ...vetro, opacity: Math.min(1, misura / 100) } } }
}

/** Lo stile dei messaggi di un tema (dal motore 2.1.330): carattere e bolla di ogni parte della conversazione. */
export type Stile = Partial<Record<'Text' | 'Heading' | 'UserMessage' | 'AssistantMessage' | 'ToolUse', Record<string, unknown>>>

/** Il look con lo stile dei messaggi. I tipi di un motore piu' vecchio non conoscono `style`: da qui il cast. */
export const conStile = (args: ThemeSetArgs, stile: Stile | undefined): ThemeSetArgs =>
  stile === undefined ? args : ({ ...args, style: stile } as ThemeSetArgs)
