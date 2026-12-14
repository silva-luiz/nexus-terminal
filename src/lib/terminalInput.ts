import type { Terminal } from "@xterm/xterm";

/**
 * Um programa que captura o mouse já recebe o clique direito (o Claude Code cola por conta
 * própria); agir também no app colaria duas vezes. Com Shift, o clique é sempre do app.
 */
export function programHandlesRightClick(
  term: Terminal,
  event: Pick<MouseEvent, "shiftKey">,
): boolean {
  return term.modes.mouseTrackingMode !== "none" && !event.shiftKey;
}
