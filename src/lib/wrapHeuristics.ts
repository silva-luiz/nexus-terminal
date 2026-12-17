import type { Terminal } from "@xterm/xterm";

interface CoreWithHeuristics {
  _enableWindowsWrappingHeuristics?: () => void;
}

/**
 * Programas que quebram o texto sozinhos na largura da janela (com \r\n ou posicionando
 * o cursor) deixam a linha seguinte sem a marca de continuação: o link só abre a primeira
 * parte e a cópia sai com quebra no meio. Liga a heurística do xterm que marca a linha como
 * continuação quando a anterior termina com texto na última coluna.
 *
 * A opção pública (`windowsPty` com build antigo) também faria isso, mas desliga o reflow,
 * então o método é chamado direto. Os testes acusam se ele sumir numa atualização do xterm.
 */
export function enableWrapHeuristics(term: Terminal): void {
  const core = (term as unknown as { _core?: CoreWithHeuristics })._core;
  core?._enableWindowsWrappingHeuristics?.();
}
