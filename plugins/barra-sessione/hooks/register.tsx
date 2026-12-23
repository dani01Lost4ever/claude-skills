import { atom, read, update } from 'claude-code'
import type { BoxProps, ButtonProps, ElementConstructor, EngineInterface, Register, RenderElement, TextProps } from 'claude-code'

import type { BarraGit, BarraInviato, BarraScelte, BarraSfondo, BarraSnapshot, BarraTask, BarraTinta, BarraTurno } from '../types'
import { disegnaCruscottoSvg, disegnaCruscottoTesto, festaDel } from './cruscotto'
import type { DatiCruscotto, Festa, Forma } from './cruscotto'
import { disegnaBarraFissa, disegnaBarraSvg, schiarisci } from './disegno'
import type { SfondoProps } from './disegno'

// ---------------------------------------------------------------- stato

const snapshot = atom({ plugin: 'barra-sessione', key: 'snapshot' } as const, null)
const turno = atom({ plugin: 'barra-sessione', key: 'turno' } as const, null)
const git = atom({ plugin: 'barra-sessione', key: 'git' } as const, null)
const task = atom({ plugin: 'barra-sessione', key: 'task' } as const, { created: 0, completed: 0 })
/** Animazione, tema e altezza scelti con /barra: null finche' valgono quelli del manifest. */
const scelte = atom({ plugin: 'barra-sessione', key: 'scelte' } as const, null)
/** I tuoi ultimi messaggi con l'ora di invio, per l'intestazione della bolla. */
const inviati = atom({ plugin: 'barra-sessione', key: 'inviati' } as const, [])
/**
 * La scena scelta con la mod `sfondi`: si legge soltanto (qualunque plugin legge lo stato di un
 * altro, lo scrive il proprietario). Letta mentre si disegna, ridisegna il cruscotto quando cambia.
 */
const SCENA_SFONDI = { plugin: 'sfondi', key: 'scena' } as const
/** I colori del tema scelto con `sfondi` (fondo, tinta, chiaro o scuro), quando la mod li dice. */
const TINTA_SFONDI = { plugin: 'sfondi', key: 'tinta' } as const
/** Gli stessi due valori letti fuori dal disegno, con la loro versione: vedi `aggiornaSfondo`. */
const sfondo = atom({ plugin: 'barra-sessione', key: 'sfondo' } as const, null)

// ---------------------------------------------------------------- aspetto

type Tema = { sfondo?: string }

const NOTTE: Tema = { sfondo: '#1e1b4b' }

const TEMI: Record<string, Tema> = {
  notte: NOTTE,
  aurora: { sfondo: '#4c1d95' },
  neutro: {},
}

// Le scelte della barra: i valori dei campi userConfig del manifest, nello stesso ordine.
const STILI = ['cruscotto', 'classica']
const ANIMAZIONI = ['fluido', 'aurora', 'pixel', 'matrix', 'stelle', 'fiamme', 'spenta']
const NOMI_TEMI = ['notte', 'aurora', 'neutro']
const SCRITTE = ['colorate', 'trasparenti']
const ALTEZZE = ['auto', '1', '3', '5', '7']
const BOLLE = ['info', 'indaco', 'chat', 'normale']
/**
 * Le feste nel cruscotto: calendario segue le date (Natale, Capodanno, Befana, Pasqua), una festa
 * per nome la tiene sempre, no-feste mai.
 */
const FESTE = ['calendario', 'natale', 'capodanno', 'befana', 'pasqua', 'no-feste']
const FESTE_FISSE: readonly string[] = ['natale', 'capodanno', 'befana', 'pasqua']
const festaScelta = (scelta: string, adesso: number): Festa | null =>
  scelta === 'calendario' ? festaDel(adesso) : FESTE_FISSE.includes(scelta) ? (scelta as Festa) : null
/** Le bolle disegnate dalla mod: l'app non ci mette i suoi controlli (fork, «invia ora»). */
const BOLLE_DISEGNATE = ['indaco', 'chat']
const VALORI: Record<keyof BarraScelte, string[]> = {
  stile: STILI,
  animazione: ANIMAZIONI,
  tema: NOMI_TEMI,
  scritte: SCRITTE,
  altezza: ALTEZZE,
  bolla: BOLLE,
  festa: FESTE,
}
/** Da dove arrivano i messaggi scritti da te: il composer del terminale, l'app (sdk), il telefono (bridge). */
const ORIGINI_TUE = ['composer', 'sdk', 'bridge']
const PANNELLO = 'barra-impostazioni'
/** Inizio della risposta di /barra e /bolla quando le impostazioni vanno nella riga del comando. */
const SCHEDA_BARRA = 'Impostazioni della barra qui sotto'
const SCHEDA_BOLLA = 'Bolla dei tuoi messaggi: scegli qui sotto'
/** La versione del manifest: /barra la dice, cosi' si vede quale codice gira nella sessione. */
const VERSIONE = '0.14.0'
const COMANDI = [
  {
    name: 'barra',
    description: 'Barra della sessione: senza argomenti apre le impostazioni; oppure /barra <scelta>, es. /barra cruscotto o /barra matrix',
  },
  {
    name: 'bolla',
    description: 'Stile della bolla dei tuoi messaggi: info, indaco, chat o normale (senza argomenti apre le impostazioni)',
  },
]
const CHIAVE_STORE = 'scelte'

/** Le scelte salvate, se ancora valide; un valore sconosciuto torna a quello di base. */
const scelteValide = (salvate: unknown, base: BarraScelte): BarraScelte => {
  const s = (salvate ?? {}) as Partial<Record<keyof BarraScelte, unknown>>
  const campo = (k: keyof BarraScelte) => {
    const v = s[k]
    return typeof v === 'string' && VALORI[k].includes(v) ? v : base[k]
  }
  return {
    stile: campo('stile'),
    animazione: campo('animazione'),
    tema: campo('tema'),
    scritte: campo('scritte'),
    altezza: campo('altezza'),
    bolla: campo('bolla'),
    festa: campo('festa'),
  }
}

const COLORI = {
  modello: '#475569',
  tempo: '#4f46e5',
  task: '#0284c7',
  branch: '#7c3aed',
  giro: '#db2777',
  ultimoGiro: '#64748b',
  ok: '#059669',
  medio: '#d97706',
  alto: '#dc2626',
}

// Soglie: oltre «medio» il riquadro diventa ambra, oltre «alto» rosso.
const COSTO = { medio: 5, alto: 20 }
const PERCENTUALE = { medio: 60, alto: 85 }

const livello = (valore: number, soglie: { medio: number; alto: number }) =>
  valore >= soglie.alto ? COLORI.alto : valore >= soglie.medio ? COLORI.medio : COLORI.ok

// ---------------------------------------------------------------- formati

const durata = (ms: number) => {
  const minuti = Math.floor(Math.max(0, ms) / 60000)
  if (minuti < 1) return `${Math.floor(Math.max(0, ms) / 1000)}s`
  if (minuti < 60) return `${minuti}m`
  return `${Math.floor(minuti / 60)}h ${String(minuti % 60).padStart(2, '0')}m`
}

const durataGiro = (ms: number) => {
  const secondi = Math.floor(Math.max(0, ms) / 1000)
  return secondi < 60 ? `${secondi}s` : `${Math.floor(secondi / 60)}m ${String(secondi % 60).padStart(2, '0')}s`
}

/** Ora locale «14:32» da un istante in millisecondi. */
const oraBreve = (ms: number) => {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/**
 * Token stimati di un testo, «~6 token»: circa 4 caratteri per token, la stessa stima locale
 * che Claude Code usa per /context. Le mod non hanno un conteggio esatto per un testo qualsiasi.
 */
const tokenStimati = (testo: string) => `~${Math.max(1, Math.ceil(testo.length / 4))} token`

const nomeModello = (id: string) => {
  const [, famiglia, maggiore, minore] = /claude-([a-z]+)-(\d+)-(\d+)/.exec(id) ?? []
  return famiglia && maggiore && minore
    ? `${famiglia.charAt(0).toUpperCase()}${famiglia.slice(1)} ${maggiore}.${minore}`
    : id
}

// ---------------------------------------------------------------- letture

const aggiornaCifre = async ($: EngineInterface) => {
  try {
    const [usage, model, now] = await Promise.all([
      $.session.usage(),
      $.session.model().catch(() => null),
      $.clock.now(),
    ])
    const limite = (kind: string): number | null =>
      usage.rateLimits.find(r => r.kind === kind)?.percentUsed ?? null
    /** Quando si azzera la finestra, in millisecondi; null se il motore non lo dice. */
    const azzeramento = (kind: string): number | null => {
      const quando = Date.parse(usage.rateLimits.find(r => r.kind === kind)?.resetsAt ?? '')
      return Number.isFinite(quando) ? quando : null
    }
    const cifre: BarraSnapshot = {
      now,
      startedAt: usage.startedAt,
      costUsd: usage.cost?.usd ?? null,
      contextPercent: usage.context.percent ?? null,
      contextTokens: usage.context.tokens ?? null,
      contextWindow: usage.context.window > 0 ? usage.context.window : null,
      limit5h: limite('five_hour'),
      limit7d: limite('seven_day'),
      reset5h: azzeramento('five_hour'),
      reset7d: azzeramento('seven_day'),
      model,
    }
    await update($, snapshot, () => cifre)
  } catch {
    // Una lettura persa non vale un errore a video: il prossimo giro del timer riprova.
  }
}

const tintaValida = (v: unknown): v is BarraTinta =>
  typeof v === 'object' && v !== null && typeof (v as BarraTinta).base === 'string' && typeof (v as BarraTinta).accento === 'string'

/**
 * Rilegge da `sfondi` la scena e i colori del tema, fuori dal disegno: all'avvio, a ogni giro del
 * timer e quando `sfondi` li cambia. Nell'app la lettura fatta mentre si disegna restava ferma al
 * primo sfondo; questa copia, con la versione, la corregge. `via` dice chi l'ha chiesta, e finisce
 * nello store accanto a quello che si e' letto: serve a capire cosa arriva quando i colori non tornano.
 */
const aggiornaSfondo = async ($: EngineInterface, via: string) => {
  try {
    const [a, b] = await Promise.all([$.state.get(SCENA_SFONDI), $.state.get(TINTA_SFONDI)])
    const nuovo: BarraSfondo = {
      scena: typeof a.value === 'string' ? a.value : null,
      vScena: a.version,
      tinta: tintaValida(b.value) ? { base: b.value.base, accento: b.value.accento, chiaro: b.value.chiaro === true } : null,
      vTinta: b.version,
    }
    const ora = await read($, sfondo)
    if (ora && ora.vScena === nuovo.vScena && ora.vTinta === nuovo.vTinta) return
    await update($, sfondo, () => nuovo)
    await $.store.set('sfondo', { ...nuovo, via, quando: new Date(await $.clock.now()).toISOString() })
  } catch {
    // Una lettura persa non vale un errore: il prossimo giro del timer riprova.
  }
}

const aggiornaGit = async ($: EngineInterface) => {
  try {
    const ramo = await $.process.run(['git', 'branch', '--show-current'], { timeoutMs: 5000 })
    if (ramo.exitCode !== 0) {
      await update($, git, () => null)
      return
    }
    let branch = ramo.stdout.trim()
    if (!branch) {
      const testa = await $.process.run(['git', 'rev-parse', '--short', 'HEAD'], { timeoutMs: 5000 })
      branch = `@${testa.stdout.trim()}`
    }
    const stato = await $.process.run(['git', 'status', '--porcelain', '--untracked-files=no'], { timeoutMs: 8000 })
    const modificati = stato.exitCode === 0 ? stato.stdout.split('\n').filter(riga => riga.trim().length > 0).length : 0
    // Una sola chiamata in piu', leggera: l'istante dell'ultimo commit (nulla in un repo senza commit).
    const ultimo = await $.process.run(['git', 'log', '-1', '--format=%ct'], { timeoutMs: 5000 })
    const secondi = ultimo.exitCode === 0 ? Number(ultimo.stdout.trim()) : Number.NaN
    const info: BarraGit = {
      branch,
      isDirty: modificati > 0,
      changed: modificati,
      lastCommitAt: Number.isFinite(secondi) && secondi > 0 ? secondi * 1000 : null,
    }
    await update($, git, () => info)
  } catch {
    await update($, git, () => null)
  }
}

/**
 * Cambia una scelta: la barra la applica subito (stato della sessione) e resta per le prossime
 * sessioni (store della mod). Non passa dal menu /config, che nell'app desktop non elenca le
 * mod caricate da cartella («impostazione non trovata»).
 */
const imposta = async ($: EngineInterface, campo: keyof BarraScelte, valore: string, base: BarraScelte) => {
  const nuove: BarraScelte = { ...((await read($, scelte)) ?? base), [campo]: valore }
  await update($, scelte, () => nuove)
  try {
    await $.store.set(CHIAVE_STORE, nuove)
  } catch {
    $.ui.toast('barra: scelta applicata, ma non salvata per le prossime sessioni')
  }
}

type Elementi = {
  Box: ElementConstructor<BoxProps>
  Button: ElementConstructor<ButtonProps>
  Text: ElementConstructor<TextProps>
}

/**
 * Le impostazioni: le stesse nel pannello (terminale) e nella riga di /barra e /bolla (app).
 * Con `soloBolla` solo il gruppo della bolla, per /bolla.
 */
const impostazioni = async ($: EngineInterface, el: Elementi, base: BarraScelte, soloBolla: boolean): Promise<RenderElement> => {
  const { Box, Button, Text } = el
  const attuali = (await read($, scelte)) ?? base
  const gruppo = (titolo: string, campo: keyof BarraScelte, valori: string[]) => (
    <Box key={campo} flexDirection="column" marginBottom={1}>
      <Text bold>{titolo}</Text>
      <Box flexDirection="row" flexWrap="wrap" columnGap={1}>
        {valori.map(v => (
          <Button
            key={`${campo}-${v}`}
            label={v}
            variant={attuali[campo] === v ? 'primary' : 'secondary'}
            onPress={() => imposta($, campo, v, base)}
          />
        ))}
      </Box>
    </Box>
  )
  const bolla = [
    gruppo('Bolla dei tuoi messaggi', 'bolla', BOLLE),
    <Box key="nota-bolla" marginBottom={1}>
      <Text dimColor>info: la bolla dell'app con i suoi controlli, più ora e token. indaco e chat le disegna la mod: senza fork né «invia ora».</Text>
    </Box>,
  ]
  return (
    <Box flexDirection="column" paddingX={1}>
      {soloBolla ? null : gruppo('Stile della barra', 'stile', STILI)}
      {soloBolla ? null : (
        <Box key="nota-stile" marginBottom={1}>
          <Text dimColor>cruscotto: pannello con mascotte, colori dello sfondo scelto con /sfondi. Animazione, scritte e sfondo fisso valgono per la classica; l’altezza per tutte e due (nel cruscotto: 1 = una riga, 3 = ridotto a tre righe, 5 e 7 = pannello intero).</Text>
        </Box>
      )}
      {soloBolla ? null : gruppo('Feste nel cruscotto (calendario: Natale da dicembre, Capodanno, Befana, Pasqua fino a Pasquetta)', 'festa', FESTE)}
      {soloBolla ? null : gruppo('Animazione dello sfondo', 'animazione', ANIMAZIONI)}
      {soloBolla ? null : gruppo('Scritte', 'scritte', SCRITTE)}
      {soloBolla ? null : gruppo('Altezza (auto: grande se c’è posto, tre righe con più sessioni affiancate)', 'altezza', ALTEZZE)}
      {bolla}
      {soloBolla ? null : gruppo('Sfondo fisso (con animazione spenta)', 'tema', NOMI_TEMI)}
      <Text dimColor>La scelta evidenziata e' quella attiva.</Text>
    </Box>
  )
}

/**
 * Apre le impostazioni. Nel terminale nel pannello; nell'app desktop no: li' un pannello puo'
 * restare aperto senza essere disposto (per esempio con la finestra divisa in piu' sessioni) e
 * il comando sembrerebbe non fare nulla, quindi la scheda va nella riga del comando. Vale anche
 * per il terminale quando il pannello non trova posto. Restituisce true se e' nel pannello.
 */
const apriImpostazioni = async ($: EngineInterface): Promise<boolean> => {
  let nellApp = false
  try {
    nellApp = (await $.session.surfaces()).some(s => s !== 'terminal')
  } catch {
    // Superficie ignota: si prova il pannello.
  }
  if (nellApp) return false
  const esito = await $.ui.open({ id: PANNELLO, title: 'Barra della sessione', focus: true, closeOnEscape: true, rows: 24 })
  if (esito.isPlaced) return true
  try {
    await $.ui.close({ id: PANNELLO })
  } catch {
    // Resta in attesa: non disturba.
  }
  return false
}

/**
 * Registra i comandi che mancano (con `tutti`, tutti: registrarne uno di nuovo lo sostituisce);
 * restituisce i problemi. All'avvio tutti: durante un ricaricamento l'elenco mostra ancora i
 * comandi dell'istanza che se ne va, e saltarli li faceva sparire con lei (/barra sparito dopo
 * la v0.7.0). Poi ogni minuto e a ogni /barra solo quelli che mancano.
 */
const assicuraComandi = async ($: EngineInterface, tutti = false): Promise<string[]> => {
  let presenti: string[] = []
  try {
    if (!tutti) presenti = (await $.command.list()).map(c => c.name)
  } catch {
    // Elenco non disponibile: si registrano tutti.
  }
  const problemi: string[] = []
  for (const comando of COMANDI) {
    if (presenti.includes(comando.name)) continue
    try {
      await $.command.register(comando)
    } catch (err) {
      problemi.push(`/${comando.name}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }
  return problemi
}

// Sotto queste misure la sessione ha poco posto, per esempio quando la finestra dell'app ne mostra
// quattro insieme: con l'altezza «auto» la barra si riduce a una riga, altrimenti resta grande.
const RIGHE_STRETTE = 28
const COLONNE_STRETTE = 64
const pocoPosto = (righe: number | undefined, colonne: number) =>
  (righe !== undefined && righe > 0 && righe < RIGHE_STRETTE) || (colonne > 0 && colonne < COLONNE_STRETTE)

/** Le scelte all'avvio: quelle salvate con /barra, altrimenti quelle del manifest. */
const caricaScelte = async ($: EngineInterface, base: BarraScelte) => {
  let salvate: unknown = null
  try {
    salvate = await $.store.get(CHIAVE_STORE)
  } catch {
    // Store non leggibile: valgono le scelte del manifest.
  }
  const lette = scelteValide(salvate, base)
  // Scelte salvate prima della 0.9 (senza lo stile): l'altezza diventa automatica, una volta sola.
  const vecchie = typeof salvate === 'object' && salvate !== null && !('stile' in salvate)
  const valide: BarraScelte = vecchie ? { ...lette, altezza: 'auto' } : lette
  await update($, scelte, () => valide)
  try {
    if (vecchie) await $.store.set(CHIAVE_STORE, valide)
    // Quale codice gira e con che stile: si legge dal file dello store quando la barra non torna.
    await $.store.set('avvio', { versione: VERSIONE, stile: valide.stile, altezza: valide.altezza, quando: new Date(await $.clock.now()).toISOString() })
  } catch {
    // Store non scrivibile: le scelte valgono lo stesso per questa sessione.
  }
}

// ---------------------------------------------------------------- hook

export const register: Register = (on, options) => {
  // I valori del manifest (o di /config dove c'e'): la base, finche' /barra non sceglie altro.
  const base = scelteValide(
    { stile: options.stile, animazione: options.animazione, tema: options.tema, scritte: options.scritte, altezza: options.altezza, bolla: options.bolla, festa: options.festa },
    { stile: 'cruscotto', animazione: 'fluido', tema: 'notte', scritte: 'colorate', altezza: 'auto', bolla: 'info', festa: 'calendario' },
  )

  on('session.start', async ($, e, next) => {
    const avvio = await next(e)
    await caricaScelte($, base)
    await aggiornaCifre($)
    await aggiornaSfondo($, 'avvio')
    const problemi = await assicuraComandi($, true)
    if (problemi.length > 0) $.ui.toast(`barra: comandi non registrati: ${problemi.join('; ')}`)
    void aggiornaGit($)
    let battiti = 0
    $.clock.every(5000, () => {
      battiti += 1
      void aggiornaCifre($)
      void aggiornaSfondo($, 'timer')
      if (battiti % 12 === 0) void aggiornaGit($)
      // Rimette i comandi persi da un ricaricamento, anche quando /barra stesso non c'e' piu'.
      if (battiti === 1 || battiti % 12 === 0) void assicuraComandi($)
    })
    return avvio
  })

  // Quando `sfondi` cambia scena o colori la barra li rilegge subito, senza aspettare il timer.
  on('state.set', { plugin: 'sfondi' }, async ($, e, next) => {
    const esito = await next(e)
    void aggiornaSfondo($, 'evento')
    return esito
  })

  on('session.end', async ($, e, next) => {
    if (e.reason === 'clear') {
      await update($, turno, () => null)
      await update($, task, (): BarraTask => ({ created: 0, completed: 0 }))
    }
    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    const now = await $.clock.now()
    await update($, turno, (t): BarraTurno => ({
      startedAt: now,
      tools: 0,
      isRunning: true,
      lastMs: t?.lastMs ?? null,
      turni: t?.turni ?? 0,
      toolsTotali: t?.toolsTotali ?? 0,
      strumento: null,
    }))
    if (typeof e.text === 'string' && e.text.trim()) {
      const voce: BarraInviato = { testo: e.text, ora: now }
      await update($, inviati, l => [...l, voce].slice(-200))
    }
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    await update($, turno, (t): BarraTurno | null =>
      t && t.isRunning ? { ...t, tools: t.tools + 1, toolsTotali: (t.toolsTotali ?? 0) + 1, strumento: String(e.tool) } : t,
    )
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      await update($, turno, (t): BarraTurno => ({
        startedAt: t?.startedAt ?? 0,
        tools: t?.tools ?? 0,
        isRunning: false,
        lastMs: e.durationMs,
        turni: (t?.turni ?? 0) + 1,
        toolsTotali: t?.toolsTotali ?? 0,
        strumento: null,
      }))
      void aggiornaCifre($)
      void aggiornaGit($)
    }
    return next(e)
  })

  on('classic.TaskCreated', async ($, e, next) => {
    await update($, task, t => ({ ...t, created: t.created + 1 }))
    return next(e)
  })

  on('classic.TaskCompleted', async ($, e, next) => {
    await update($, task, t => ({ ...t, completed: t.completed + 1 }))
    return next(e)
  })

  on('command.run', { command: 'barra' }, async ($, e) => {
    // Rimette i comandi persi da un ricaricamento (es. /bolla) e dice cosa non e' andato.
    const problemi = await assicuraComandi($)
    const nota = problemi.length > 0 ? ` Comandi non registrati: ${problemi.join('; ')}.` : ''
    const scelta = e.args.trim().toLowerCase()
    if (!scelta) {
      const nelPannello = await apriImpostazioni($)
      return { text: `${nelPannello ? 'Impostazioni della barra aperte' : SCHEDA_BARRA} (v${VERSIONE}).${nota}` }
    }
    const campo: keyof BarraScelte | null = STILI.includes(scelta)
      ? 'stile'
      : ANIMAZIONI.includes(scelta)
        ? 'animazione'
        : NOMI_TEMI.includes(scelta)
          ? 'tema'
          : SCRITTE.includes(scelta)
            ? 'scritte'
            : ALTEZZE.includes(scelta)
              ? 'altezza'
              : BOLLE.includes(scelta)
                ? 'bolla'
                : FESTE.includes(scelta)
                  ? 'festa'
                  : null
    if (!campo) {
      return {
        text: `Scelta sconosciuta: «${scelta}». Stile: ${STILI.join(' o ')}. Animazioni: ${ANIMAZIONI.join(', ')}. Sfondo fisso: ${NOMI_TEMI.join(', ')}. Scritte: ${SCRITTE.join(' o ')}. Altezza: ${ALTEZZE.join(', ')} righe. Bolla: ${BOLLE.join(', ')}. Feste: ${FESTE.join(', ')}.`,
      }
    }
    await imposta($, campo, scelta, base)
    return { text: `Barra: ${campo} = ${scelta}.` }
  })

  on('command.run', { command: 'bolla' }, async ($, e) => {
    const scelta = e.args.trim().toLowerCase()
    if (!scelta) {
      const nelPannello = await apriImpostazioni($)
      return { text: nelPannello ? 'Impostazioni della barra aperte (gruppo «Bolla dei tuoi messaggi»).' : `${SCHEDA_BOLLA}.` }
    }
    if (!BOLLE.includes(scelta)) return { text: `Stile sconosciuto: «${scelta}». Stili: ${BOLLE.join(', ')}.` }
    await imposta($, 'bolla', scelta, base)
    const avviso = BOLLE_DISEGNATE.includes(scelta) ? ' La disegna la mod: niente fork né «invia ora» dell\'app (/bolla info li riporta).' : ''
    return { text: `Bolla dei messaggi: ${scelta}.${avviso}` }
  })

  // La bolla dei tuoi messaggi: solo quelli scritti da te, non notifiche, agenti o pianificati.
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    if (!ORIGINI_TUE.includes(e.props.origin.kind)) return next(e)
    const stile = ((await read($, scelte)) ?? base).bolla
    if (stile === 'normale') return next(e)

    const testo = e.props.text
    const voce = [...(await read($, inviati))].reverse().find(v => v.testo === testo)
    const ora = voce ? oraBreve(voce.ora) : null
    const lunghezza = tokenStimati(testo)

    // «info»: la riga resta quella dell'app, con i suoi controlli (fork, «invia ora», modifica), e
    // cambia solo il testo mostrato. Il messaggio salvato, e quello che legge il modello, restano com'erano.
    if (stile === 'info') {
      const intestazione = ora ? `🕑 ${ora} · ${lunghezza}` : lunghezza
      return next({ ...e, props: { ...e.props, text: `${intestazione}\n${testo}` } })
    }

    // «indaco» e «chat» le disegna la mod: l'app non ci mette i suoi controlli, che le mod non possono chiamare.
    const { Box, Text } = $.ui.resolve(e)

    if (stile === 'chat') {
      return (
        <Box key="bolla" flexDirection="row" justifyContent="flex-end" width="100%">
          <Box key="nuvola" flexDirection="column" backgroundColor="#d9fdd3" borderStyle="round" borderColor="#25d366" paddingX={1}>
            <Text color="#111b21">{testo}</Text>
            <Box flexDirection="row" justifyContent="flex-end" columnGap={1}>
              <Text color="#667781">{lunghezza}</Text>
              {ora ? <Text color="#667781">{ora}</Text> : null}
              <Text color="#53bdeb">✓✓</Text>
            </Box>
          </Box>
        </Box>
      )
    }

    return (
      <Box key="bolla" flexDirection="column" backgroundColor="#1e1b4b" borderStyle="round" borderColor="#7c3aed" paddingX={1}>
        <Box flexDirection="row" columnGap={1}>
          <Text color="#a5b4fc" bold>
            👤 Tu
          </Text>
          {ora ? <Text color="#a5b4fc">{`· ${ora}`}</Text> : null}
          <Text color="#a5b4fc">{`· ${lunghezza}`}</Text>
        </Box>
        <Text color="#e0e7ff">{testo}</Text>
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANNELLO }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    return impostazioni($, { Box, Button, Text }, base, false)
  })

  // Le impostazioni nella riga del comando, dove il pannello non c'e' (app desktop, terminale stretto).
  on('ui.render', { component: 'CommandOutput', props: { command: 'barra' } }, async ($, e, next) => {
    if (e.props.isErrored || !e.props.text.includes(SCHEDA_BARRA)) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box key="scheda" flexDirection="column" borderStyle="round" borderColor="#7c3aed" paddingX={1}>
        <Text bold color="#a78bfa">{`Barra della sessione · v${VERSIONE}`}</Text>
        {e.viewport ? <Text dimColor>{`Riquadro della sessione: ${e.viewport.columns}×${e.viewport.rows} celle (sotto ${COLONNE_STRETTE} colonne o ${RIGHE_STRETTE} righe l’altezza auto passa a tre righe)`}</Text> : null}
        {await impostazioni($, { Box, Button, Text }, base, false)}
      </Box>
    )
  })

  on('ui.render', { component: 'CommandOutput', props: { command: 'bolla' } }, async ($, e, next) => {
    if (e.props.isErrored || !e.props.text.includes(SCHEDA_BOLLA)) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box key="scheda" flexDirection="column" borderStyle="round" borderColor="#7c3aed" paddingX={1}>
        {await impostazioni($, { Box, Button, Text }, base, true)}
      </Box>
    )
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)

    const [cifre, giro, ramo, compiti] = await Promise.all([
      read($, snapshot),
      read($, turno),
      read($, git),
      read($, task),
    ])
    if (!cifre) return next(e)

    const attuali = (await read($, scelte)) ?? base
    const animazione = attuali.animazione
    const stretta = pocoPosto(e.viewport?.rows, e.props.bodyColumns)
    const righe = attuali.altezza === 'auto' ? (stretta ? 1 : 3) : Math.max(1, Number(attuali.altezza) || 3)
    const trasparenti = attuali.scritte === 'trasparenti'
    const tema = TEMI[attuali.tema] ?? NOTTE

    // Stile cruscotto: un pannello solo, i colori vengono dallo sfondo scelto con `sfondi`. Sul
    // desktop e' un Svg che anima il browser (nessun ridisegno a tempo); altrove, Box e Text.
    if (attuali.stile === 'cruscotto') {
      // Scena e colori di `sfondi`: la lettura diretta, o la copia fatta fuori dal disegno se e' piu' recente.
      const [a, b, copia] = await Promise.all([$.state.get(SCENA_SFONDI), $.state.get(TINTA_SFONDI), read($, sfondo)])
      const nome = copia && copia.vScena > a.version ? copia.scena : a.value
      const tinta = copia && copia.vTinta > b.version ? copia.tinta : b.value
      // Con i colori del tema il cruscotto segue ogni sfondo, anche i temi copiati e quelli chiari.
      const scena = tintaValida(tinta) ? { id: nome, ...tinta } : nome
      const dati: DatiCruscotto = {
        adesso: cifre.now,
        inizio: cifre.startedAt,
        contesto: cifre.contextPercent,
        token: cifre.contextTokens ?? null,
        finestra: cifre.contextWindow ?? null,
        limite5h: cifre.limit5h,
        reset5h: cifre.reset5h ?? null,
        limite7g: cifre.limit7d,
        reset7g: cifre.reset7d ?? null,
        costo: cifre.costUsd,
        branch: ramo ? ramo.branch : null,
        modificati: ramo && typeof ramo.changed === 'number' ? ramo.changed : null,
        sporco: ramo ? ramo.isDirty : false,
        ultimoCommit: ramo?.lastCommitAt ?? null,
        turni: giro?.turni ?? 0,
        strumenti: giro?.toolsTotali ?? 0,
        ultimoGiro: giro?.lastMs ?? null,
        inLavoro: e.props.isWorking,
        strumento: e.props.isWorking && giro?.isRunning ? (giro.strumento ?? null) : null,
        modello: cifre.model ? nomeModello(cifre.model) : null,
        task: compiti.created > 0 ? { fatti: compiti.completed, totali: compiti.created } : null,
        giro: e.props.isWorking && giro?.isRunning ? { durata: cifre.now - giro.startedAt, strumenti: giro.tools } : null,
        festa: festaScelta(attuali.festa, cifre.now),
      }
      if (e.surface === 'desktop') {
        const { Box, Svg } = $.ui.resolve(e)
        const secondi = (await $.clock.now()) / 1000
        // Con «auto»: il pannello intero se c'e' posto, quello ridotto a tre righe se la sessione e' stretta.
        // A mano: 1 la riga sola, 3 il ridotto, 5 e 7 l'intero.
        const forma: Forma =
          attuali.altezza === 'auto' ? (stretta ? 'ridotto' : 'intero') : attuali.altezza === '1' ? 'riga' : attuali.altezza === '3' ? 'ridotto' : 'intero'
        return disegnaCruscottoSvg({ Box, Svg }, dati, scena, e.props.bodyColumns, secondi, forma)
      }
      const { Box, Text } = $.ui.resolve(e)
      return disegnaCruscottoTesto({ Box, Text }, dati, scena, e.props.bodyColumns)
    }

    const pillole: { key: string; colore: string; testo: string }[] = []

    if (cifre.model) pillole.push({ key: 'modello', colore: COLORI.modello, testo: `🤖 ${nomeModello(cifre.model)}` })
    pillole.push({ key: 'tempo', colore: COLORI.tempo, testo: `⏱ ${durata(cifre.now - cifre.startedAt)}` })
    if (cifre.costUsd !== null)
      pillole.push({ key: 'costo', colore: livello(cifre.costUsd, COSTO), testo: `💲 ${cifre.costUsd.toFixed(2)}` })
    if (cifre.contextPercent !== null)
      pillole.push({ key: 'contesto', colore: livello(cifre.contextPercent, PERCENTUALE), testo: `🧠 ${cifre.contextPercent}%` })
    if (cifre.limit5h !== null) {
      const settimana = cifre.limit7d !== null ? ` · 7g ${Math.round(cifre.limit7d)}%` : ''
      pillole.push({
        key: 'limiti',
        colore: livello(Math.max(cifre.limit5h, cifre.limit7d ?? 0), PERCENTUALE),
        testo: `⏳ 5h ${Math.round(cifre.limit5h)}%${settimana}`,
      })
    }
    if (compiti.created > 0)
      pillole.push({ key: 'task', colore: COLORI.task, testo: `✅ ${compiti.completed}/${compiti.created}` })
    if (ramo) {
      const nome = ramo.branch.length > 32 ? `${ramo.branch.slice(0, 31)}…` : ramo.branch
      pillole.push({ key: 'branch', colore: COLORI.branch, testo: `🌿 ${nome}${ramo.isDirty ? ' ●' : ''}` })
    }
    if (giro && e.props.isWorking && giro.isRunning)
      pillole.push({ key: 'giro', colore: COLORI.giro, testo: `⚡ ${durataGiro(cifre.now - giro.startedAt)} · ${giro.tools} tool` })
    else if (giro && giro.lastMs !== null)
      pillole.push({ key: 'giro', colore: COLORI.ultimoGiro, testo: `↺ ${durataGiro(giro.lastMs)} · ${giro.tools} tool` })

    // App desktop: lo sfondo e' un Svg che anima il browser, liscio (il Client disegnerebbe celle).
    // Nessun fotogramma da ridisegnare: la barra si ridisegna solo quando cambiano le cifre, e il
    // disegno riparte dal punto dell'orologio.
    if (animazione !== 'spenta' && e.surface === 'desktop') {
      const { Box, Text, Svg } = $.ui.resolve(e)
      const secondi = (await $.clock.now()) / 1000
      return disegnaBarraSvg({ Box, Text, Svg }, pillole, animazione, righe, e.props.bodyColumns, e.props.isWorking, secondi, attuali.scritte)
    }

    // Terminale: l'animazione e' un Client, che gira sul thread di disegno col suo orologio.
    if (animazione !== 'spenta' && e.surface === 'terminal') {
      const { Box, Client } = $.ui.resolve(e)
      const dati: SfondoProps = { pillole, effetto: animazione, attivo: e.props.isWorking, righe, scritte: attuali.scritte }
      return (
        <Box width="100%" height={righe}>
          <Client key="sfondo" module="./sfondo.tsx" props={dati} width="100%" height={righe} />
        </Box>
      )
    }

    const { Box, Text } = $.ui.resolve(e)

    // Sul desktop il fondo copre la cornice dell'app, con gli angoli arrotondati, come la barra animata.
    if (tema.sfondo && e.surface === 'desktop') return disegnaBarraFissa({ Box, Text }, pillole, tema.sfondo, attuali.scritte)

    return (
      <Box
        flexDirection="row"
        flexWrap="wrap"
        columnGap={1}
        backgroundColor={tema.sfondo}
        paddingX={tema.sfondo ? 1 : 0}
      >
        {pillole.map(p => (
          <Box key={p.key} {...(trasparenti ? {} : { backgroundColor: p.colore })} paddingX={1} flexShrink={0}>
            <Text color={trasparenti ? schiarisci(p.colore) : '#ffffff'} bold>
              {p.testo}
            </Text>
          </Box>
        ))}
      </Box>
    )
  })
}
