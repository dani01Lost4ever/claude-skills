/** L'id della scena scelta, o `nessuno`. */
export type SfondiScena = string

/** I colori del tema scelto, per le mod che disegnano sopra (la barra della sessione): fondo, tinta, e se e' un tema chiaro. */
export type SfondiTinta = { base: string; accento: string; chiaro: boolean }

declare module 'claude-code' {
  interface PluginState {
    sfondi: { scena: SfondiScena; tinta: SfondiTinta | null; velo: string; vista: string; pagina: number }
  }
}
