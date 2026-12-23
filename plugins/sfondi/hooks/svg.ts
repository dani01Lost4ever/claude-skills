import { componi } from './ascii'
import type { Scena } from './ascii'
import type { SceneId } from './scene'
import { aurora } from './quadri/aurora'
import { camino } from './quadri/camino'
import { eclissi } from './quadri/eclissi'
import { koi } from './quadri/koi'
import { laguna } from './quadri/laguna'
import { notte } from './quadri/notte'
import { pioggia } from './quadri/pioggia'
import { sakura } from './quadri/sakura'
import { terra } from './quadri/terra'

// Le scene ASCII come un solo SVG che si anima da se' con SMIL, come gli esempi
// di theme-examples: il fondale si disegna una volta (ogni cella e' un carattere
// della rampa di luminanza, colorato da un gradiente a pochi toni), ogni cosa che
// si muove e' un pezzo a parte con il suo giro (stelle che brillano, nuvole e
// barche che attraversano da fuori a fuori, petali e gocce che cadono, fiamme a
// pose, nastri che scorrono di un periodo). Ogni giro torna esattamente dove
// parte, con durate lunghe e partenze sfasate: niente salti e nessun ridisegno
// dell'interfaccia. Gli attrezzi comuni stanno in ascii.ts, le scene in quadri/.

const SCENE: Record<SceneId, Scena> = { notte, laguna, koi, camino, sakura, pioggia, aurora, eclissi, terra }

/** L'SVG intero di una scena (fondale e pezzi animati insieme): per test e anteprime. */
export const scena = (id: SceneId, sfondo: string): string => componi(SCENE[id], sfondo)
