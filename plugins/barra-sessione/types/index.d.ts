/** Le cifre della sessione, rilette dal timer. */
export type BarraSnapshot = {
  now: number
  startedAt: number
  costUsd: number | null
  contextPercent: number | null
  /** Token del contesto e finestra del modello: mancano finche' non c'e' la prima risposta. */
  contextTokens?: number | null
  contextWindow?: number | null
  limit5h: number | null
  limit7d: number | null
  /** Quando si azzerano le finestre dei limiti, in millisecondi (se il motore lo dice). */
  reset5h?: number | null
  reset7d?: number | null
  model: string | null
}

/** Il giro in corso (o l'ultimo concluso), coi totali della sessione per lo stile cruscotto. */
export type BarraTurno = {
  startedAt: number
  tools: number
  isRunning: boolean
  lastMs: number | null
  /** Giri conclusi dalla sessione (o da quando la mod e' caricata). */
  turni?: number
  /** Strumenti chiamati in tutta la sessione. */
  toolsTotali?: number
  /** L'ultimo strumento chiamato nel giro in corso. */
  strumento?: string | null
}

export type BarraGit = {
  branch: string
  isDirty: boolean
  /** File modificati (senza i non tracciati). */
  changed?: number
  /** Istante dell'ultimo commit, in millisecondi. */
  lastCommitAt?: number | null
}

export type BarraTask = { created: number; completed: number }

/** Le scelte fatte con /barra: valori dei campi userConfig del manifest. */
export type BarraScelte = { stile: string; animazione: string; tema: string; scritte: string; altezza: string; bolla: string; festa: string }

/** I colori del tema scelto con `sfondi`: fondo, tinta, e se e' un tema chiaro. */
export type BarraTinta = { base: string; accento: string; chiaro: boolean }

/**
 * Scena e colori di `sfondi` come la barra li ha letti fuori dal disegno (a tempo e a ogni cambio),
 * ognuno con la versione a cui stava: nel disegno vale la lettura piu' recente fra questa e quella diretta.
 */
export type BarraSfondo = { scena: string | null; vScena: number; tinta: BarraTinta | null; vTinta: number }

/** Un tuo messaggio appena inviato: per l'ora nella bolla (la riga della conversazione non la porta). */
export type BarraInviato = { testo: string; ora: number }

declare module 'claude-code' {
  interface PluginState {
    'barra-sessione': {
      snapshot: BarraSnapshot | null
      turno: BarraTurno | null
      git: BarraGit | null
      task: BarraTask
      scelte: BarraScelte | null
      sfondo: BarraSfondo | null
      inviati: BarraInviato[]
    }
    /**
     * Letto soltanto, mai scritto: lo stato della mod `sfondi` col nome della scena scelta
     * (`notte`, `laguna`, …, `nessuno`). Qualunque plugin puo' leggere lo stato di un altro; lo
     * scrive solo il proprietario. Il cruscotto ne prende i colori.
     */
    sfondi: {
      scena: string
      /** I colori del tema scelto, o null senza sfondo (e assente con una `sfondi` piu' vecchia). */
      tinta: BarraTinta | null
    }
  }
}
