import type { ClientModule } from 'claude-code'

import { disegnaBarra } from './disegno'
import type { SfondoProps } from './disegno'

// Modulo di superficie (terminale): disegna la barra animata sul thread di disegno, col suo
// orologio a fotogrammi. Sull'app desktop non si usa: li' lo sfondo e' un `Svg` animato dal
// browser, liscio, mentre un Client disegna solo celle (v. register.tsx e svg.ts).

type Stato = { t: number }

// Letto dal timer: le props della prima chiamata resterebbero ferme nella sua chiusura.
let attivoOra = false

const Sfondo: ClientModule<SfondoProps, Stato> = (props, surface) => {
  attivoOra = props.attivo

  if (surface.state === undefined) {
    let battito = 0
    surface.every(100, () => {
      battito += 1
      // A riposo mezzo passo: meno lavoro per il thread di disegno.
      if (!attivoOra && battito % 2 === 1) return
      // Mentre Claude lavora lo sfondo corre: 2,4 volte la velocita' di riposo.
      surface.setState({ t: (surface.state?.t ?? 0) + (attivoOra ? 0.24 : 0.2) })
    })
    surface.setState({ t: 0 })
  }

  const { Box, Text } = surface.elements
  return disegnaBarra({ Box, Text }, props.pillole, props.effetto, props.righe, surface.columns, surface.state?.t ?? 0, props.scritte)
}

export default Sfondo
