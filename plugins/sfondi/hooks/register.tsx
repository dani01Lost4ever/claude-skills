import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { SCENE_IDS, isSceneId } from './scene'
import type { SceneId } from './scene'
import { anteprimaDi } from './anteprime'
import { conCss, senzaFiltri } from './css'
import { DISEGNI, disegnoDi, svgDisegno } from './disegni'
import { ESEMPI, esempioDi, lookEsempio, svgEsempio } from './esempi'
import { stileDello, tintaDi } from './stili'
import { scena } from './svg'
import { TINTE, VELI, conStile, conVelo, look, lookDi } from './temi'
import type { Stile } from './temi'

// Sfondi ASCII animati per l'app desktop, con un pannello (/sfondi) per scegliere
// il tema. La scelta resta tra le sessioni ($.store) e vive nella sessione ($.state).

const PANNELLO = 'sfondi'
const SPENTO = 'nessuno'
const PREDEFINITO: SceneId = 'notte'

const scelta = atom({ plugin: 'sfondi', key: 'scena' } as const, PREDEFINITO as string)
// I colori del tema scelto: li legge la barra della sessione, per stare in tinta con ogni sfondo.
const tinta = atom({ plugin: 'sfondi', key: 'tinta' } as const, null)
// Il velo dietro al testo: «tema» (quello pensato per lo sfondo) o la sua opacita' in centesimi.
const velo = atom({ plugin: 'sfondi', key: 'velo' } as const, 'tema')
// Il pannello mostra un gruppo e una pagina alla volta: tutte le anteprime insieme
// (circa 1,4 MB) sono troppe per un solo disegno nell'app.
const vista = atom({ plugin: 'sfondi', key: 'vista' } as const, 'ascii')
const pagina = atom({ plugin: 'sfondi', key: 'pagina' } as const, 0)
const PER_PAGINA = 6

// Il velo che l'app stende sopra lo sfondo va rifatto a ogni fotogramma che cambia, e con lui
// tutto il testo della scena: piu' caratteri ha la scena, meno ne regge. Provato nell'app: sotto
// i 6 mila caratteri scorre liscia; pioggia e aurora (7-9 mila) reggono trenta scatti al secondo.
const SCATTI: Partial<Record<SceneId, number>> = { pioggia: 30, aurora: 30 }

// Stagno, camino ed eclissi in ASCII (8-11 mila caratteri) nell'app si fermano dopo pochi
// fotogrammi a qualunque ritmo: nel pannello ci sono le loro versioni disegnate (disegni.ts).
const FERME: ReadonlySet<string> = new Set(['koi', 'camino', 'eclissi'])
const ASCII = SCENE_IDS.filter(id => !FERME.has(id))
const VETRO = { blur: 10, opacity: 0.4 }

// L'SVG di una scena ASCII si compone una volta per scena: animato col CSS e senza
// sfocature, come i temi di theme-examples (lo SMIL nell'app si ferma dopo pochi fotogrammi).
const composte = new Map<string, string>()
const svgDi = (id: SceneId): string => {
  const pronto = composte.get(id) ?? conCss(senzaFiltri(scena(id, TINTE[id].base)), SCATTI[id] ?? 0)

  composte.set(id, pronto)

  return pronto
}

const valido = (id: unknown): id is string => (isSceneId(id) && !FERME.has(id)) || esempioDi(id) !== undefined || disegnoDi(id) !== undefined

// La versione della mod: sta nel pannello e nella traccia, per capire quale copia e' caricata.
const VERSIONE = '0.5.0'

type Argomenti = Parameters<EngineInterface['theme']['set']>[0]

/** In una riga, com'e' andato un `$.theme.set`. */
const esitoDi = (esito: { isDrawn?: boolean; reason?: string } | undefined, nota: string): string =>
  esito?.isDrawn === false ? `${nota}, non disegnato: ${esito.reason ?? ''}` : nota

/**
 * Applica il tema. Con uno stile dei messaggi prova prima con quello: un motore che non lo conosce
 * (prima della 2.1.330) rifiuta l'attributo, e allora il tema va senza.
 */
const metti = async ($: EngineInterface, args: Argomenti, stile?: Stile): Promise<string> => {
  let rifiuto = ''

  if (stile !== undefined) {
    try {
      return esitoDi(await $.theme.set(conStile(args, stile)), 'con lo stile dei messaggi')
    } catch (errore) {
      rifiuto = ` (stile rifiutato: ${String(errore).slice(0, 200)})`
    }
  }

  return esitoDi(await $.theme.set(args), `senza stile${rifiuto}`)
}

const applicaTema = async ($: EngineInterface, id: string, fitto: string): Promise<string> => {
  const esempio = esempioDi(id)
  const disegno = disegnoDi(id)

  if (isSceneId(id)) {
    return metti($, conVelo(look(id), fitto), stileDello(id))
  }
  if (disegno !== undefined) {
    // I colori dell'interfaccia: quelli della scena ASCII con lo stesso soggetto, o la tinta del disegno.
    const tinta = typeof disegno.tinta === 'string' ? TINTE[disegno.tinta] : disegno.tinta

    return metti($, conVelo({ ...lookDi(tinta, id), backdrop: { scene: id, glass: VETRO } }, fitto), stileDello(id))
  }
  if (esempio !== undefined) {
    return metti($, conVelo(lookEsempio(esempio), fitto), stileDello(id))
  }
  await $.theme.clear()

  return 'tema tolto'
}

// La cartella della sessione: lo store e' di tutte le sessioni, la traccia deve dire chi ha scritto.
let dove = ''

/**
 * Aggiunge una riga alla cronologia nello store (`traccia`, le ultime venti): quale sessione, da dove
 * e' partito il cambio, com'e' andato `$.theme.set` e quali superfici erano attaccate.
 */
const annota = async ($: EngineInterface, da: string, id: string, esito: string): Promise<void> => {
  try {
    let superfici = '?'

    try {
      superfici = (await $.session.surfaces()).join(',') || 'nessuna'
    } catch {
      // Un motore senza `surfaces()`: resta il punto di domanda.
    }
    const prima = await $.store.get('traccia')
    const righe = Array.isArray(prima) ? prima.slice(-19) : []

    await $.store.set('traccia', [...righe, { quando: new Date(await $.clock.now()).toISOString(), v: VERSIONE, dove, da, scena: id, superfici, esito }])
  } catch {
    // La traccia e' un aiuto: se non si scrive, lo sfondo resta comunque.
  }
}

/** Applica lo sfondo `id` e annota com'e' andata: `da` dice se all'avvio, da un clic o dal velo. */
const applica = async ($: EngineInterface, id: string, da: string): Promise<void> => {
  let esito = 'non arrivato a theme.set'

  try {
    esito = await applicaTema($, id, await read($, velo))
  } catch (errore) {
    esito = `errore: ${String(errore).slice(0, 300)}`
    throw errore
  } finally {
    await annota($, da, id, esito)
  }
}

const scegli = async ($: EngineInterface, id: string): Promise<void> => {
  // Prima lo store, poi lo stato: un giro di `segui` fra i due trova gia' la scelta nuova.
  await $.store.set('scena', id)
  await update($, scelta, () => id)
  await update($, tinta, () => tintaDi(id))
  await applica($, id, 'clic')
}

const scegliVelo = async ($: EngineInterface, misura: string): Promise<void> => {
  await $.store.set('velo', misura)
  await update($, velo, () => misura)
  await applica($, await read($, scelta), 'velo')
}

/** Lo sfondo salvato nello store, come lo usa la sessione: le tre scene ferme diventano il loro disegno. */
const scenaSalvata = (salvata: unknown): string => {
  const id = typeof salvata === 'string' && FERME.has(salvata) ? `dis-${salvata}` : salvata

  return valido(id) || id === SPENTO ? id : PREDEFINITO
}

const veloSalvato = (salvato: unknown): string => (typeof salvato === 'string' && (VELI as readonly string[]).includes(salvato) ? salvato : 'tema')

// Ogni quanto una sessione guarda se lo sfondo e' stato cambiato da un'altra.
const GIRO_MS = 3000

/**
 * Segue la scelta fatta in un'altra sessione. Lo store e' di tutte le sessioni, lo stato no; e in una
 * finestra con piu' sessioni affiancate lo sfondo lo disegna una sola. Cosi' chi sceglie da una
 * sessione qualsiasi lo cambia anche in quella che disegna.
 */
const segui = async ($: EngineInterface): Promise<void> => {
  try {
    const [scenaStore, veloStore] = await Promise.all([$.store.get('scena'), $.store.get('velo')])

    // Uno store ancora vuoto non comanda: resta quello che la sessione ha.
    if (scenaStore === undefined && veloStore === undefined) {
      return
    }
    const [ora, fitto] = await Promise.all([read($, scelta), read($, velo)])
    const id = scenaStore === undefined ? ora : scenaSalvata(scenaStore)
    const misura = veloStore === undefined ? fitto : veloSalvato(veloStore)

    if (id === ora && misura === fitto) {
      return
    }
    await update($, velo, () => misura)
    await update($, scelta, () => id)
    await update($, tinta, () => tintaDi(id))
    await applica($, id, 'altra sessione')
  } catch {
    // Una lettura persa non vale un errore: il prossimo giro riprova.
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    dove = e.cwd.split(/[\\/]/).filter(Boolean).pop() ?? ''
    await $.command.register({ name: 'sfondi', description: 'Scegli lo sfondo animato' })
    const id = scenaSalvata(await $.store.get('scena'))
    const misura = veloSalvato(await $.store.get('velo'))

    await update($, velo, () => misura)
    await update($, scelta, () => id)
    await update($, tinta, () => tintaDi(id))
    try {
      await applica($, id, 'avvio')
    } catch {
      // Senza interfaccia (claude -p) il tema non c'e': niente da applicare.
    }
    $.clock.every(GIRO_MS, () => {
      void segui($)
    })

    return next(e)
  })

  on('command.run', { command: 'sfondi' }, async $ => {
    await $.ui.open({ id: PANNELLO, title: 'Sfondi' })

    return { text: 'Pannello degli sfondi aperto.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANNELLO }, async ($, e) => {
    const t = $.ui.resolve(e)
    const { Box, Text, Button } = t
    const attuale = await read($, scelta)
    const fitto = await read($, velo)
    type Voce = { id: string; nome: string; descrizione: string; anteprima?: string | undefined }
    // Sul desktop ogni voce e' una scheda con l'anteprima (una JPEG ferma): un Button tiene
    // solo testo, quindi il bottone col nome sta sotto l'immagine.
    const schede = e.surface === 'desktop'
    const voce = (v: Voce) => {
      const bottone = (
        <Button key={`sfondo-${v.id}`} variant={v.id === attuale ? 'primary' : undefined} onPress={() => scegli($, v.id)}>
          {v.id === attuale ? `● ${v.nome}` : `○ ${v.nome}`}
        </Button>
      )

      if (schede && 'Svg' in t && v.anteprima !== undefined) {
        const { Svg } = t

        return (
          // L'Svg non si preme e un Button tiene solo testo: il bottone sta sopra
          // l'immagine, nell'angolo in basso, come un'etichetta.
          <Box key={`voce-${v.id}`} position="relative">
            <Svg source={v.anteprima} alt={v.descrizione} width={200} height={112} />
            <Box key={`etichetta-${v.id}`} position="absolute" bottom={0} left={0}>
              {bottone}
            </Box>
          </Box>
        )
      }

      return (
        <Box key={`voce-${v.id}`} flexDirection="column">
          {bottone}
          <Text dimColor>{v.descrizione}</Text>
        </Box>
      )
    }
    const esempi = (finestra: 'dark' | 'light'): Voce[] =>
      ESEMPI.filter(x => x.finestra === finestra).map(x => ({ id: x.id, nome: x.nome, descrizione: x.descrizione, anteprima: anteprimaDi(x.id) }))
    const gruppi: Array<{ id: string; nome: string; voci: Voce[] }> = [
      { id: 'ascii', nome: 'ASCII', voci: ASCII.map(id => ({ id, nome: TINTE[id].nome, descrizione: TINTE[id].descrizione, anteprima: anteprimaDi(id) })) },
      { id: 'disegni', nome: 'Disegnati', voci: DISEGNI.map(d => ({ id: d.id, nome: d.nome, descrizione: d.descrizione, anteprima: anteprimaDi(d.id) })) },
      { id: 'scuri', nome: 'Scuri', voci: esempi('dark') },
      { id: 'chiari', nome: 'Chiari', voci: esempi('light') },
    ]
    const scheda = await read($, vista)
    const ora = gruppi.find(g => g.id === scheda) ?? gruppi[0]!
    const pagine = schede ? Math.ceil(ora.voci.length / PER_PAGINA) : 1
    const n = Math.min(await read($, pagina), pagine - 1)
    const visibili = schede ? ora.voci.slice(n * PER_PAGINA, (n + 1) * PER_PAGINA) : ora.voci

    return (
      <Box flexDirection="column" gap={1}>
        <Text dimColor>Scegli lo sfondo: la scelta resta anche nelle prossime sessioni.</Text>
        <Box flexDirection="row" gap={1}>
          {gruppi.map(g => (
            <Button
              key={`vista-${g.id}`}
              variant={g.id === ora.id ? 'primary' : 'secondary'}
              onPress={async () => {
                await update($, vista, () => g.id)
                await update($, pagina, () => 0)
              }}
            >
              {g.nome}
            </Button>
          ))}
        </Box>
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          <Text dimColor>Velo dietro al testo:</Text>
          {VELI.map(v => (
            <Button key={`velo-${v}`} variant={v === fitto ? 'primary' : 'secondary'} onPress={() => scegliVelo($, v)}>
              {v === 'tema' ? 'del tema' : `${v}%`}
            </Button>
          ))}
          <Text dimColor>sfondi v{VERSIONE}</Text>
        </Box>
        <Box flexDirection={schede ? 'row' : 'column'} flexWrap="wrap" gap={1}>
          {visibili.map(voce)}
        </Box>
        {pagine > 1 ? (
          <Box flexDirection="row" gap={1}>
            <Button key="pagina-prima" variant="secondary" onPress={() => update($, pagina, p => Math.max(0, Math.min(p, pagine - 1) - 1))}>
              ‹
            </Button>
            <Text dimColor>{`${n + 1} / ${pagine}`}</Text>
            <Button key="pagina-dopo" variant="secondary" onPress={() => update($, pagina, p => Math.min(pagine - 1, p + 1))}>
              ›
            </Button>
          </Box>
        ) : null}
        {voce({ id: SPENTO, nome: 'Nessuno', descrizione: 'Il tema normale dell’app' })}
      </Box>
    )
  })

  // Un Client li' non appare e ridisegnare un Svg a ogni fotogramma fa lampeggiare
  // l'interfaccia: l'Svg e' uno solo, nel riquadro interattivo, e si anima da se' col CSS.
  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const id = e.props.scene
    const esempio = esempioDi(id)

    if (e.props.plugin !== 'sfondi' || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    if (isSceneId(id)) {
      return <Svg isInteractive source={svgDi(id)} alt={TINTE[id].descrizione} />
    }
    const disegno = disegnoDi(id)

    if (disegno !== undefined) {
      return <Svg isInteractive source={svgDisegno(disegno)} alt={disegno.descrizione} />
    }
    // I temi copiati si animano col CSS, che gira nel riquadro interattivo (come nell'originale).
    if (esempio !== undefined) {
      return <Svg isInteractive source={svgEsempio(esempio)} alt={esempio.descrizione} />
    }

    return next(e)
  })
}
