import type { Terminal } from "@xterm/xterm";
import { platform, type Platform } from "./platform";

type EnterEvent = Pick<
  KeyboardEvent,
  "key" | "shiftKey" | "ctrlKey" | "altKey" | "metaKey" | "isComposing"
>;

export function isShiftEnter(event: EnterEvent): boolean {
  return (
    event.key === "Enter" &&
    event.shiftKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    !event.isComposing
  );
}

/**
 * O xterm envia o mesmo `\r` para Enter e Shift+Enter. Programas que usam bracketed paste
 * (Claude Code e outros) entendem ESC CR como nova linha. No Windows, os demais (como o
 * PowerShell) recebem a tecla real (pressionar e soltar) no formato win32-input-mode do
 * ConPTY. Fora do Windows esse formato não existe: `null` deixa o Enter comum seguir.
 */
export function shiftEnterSequence(term: Terminal, os: Platform = platform): string | null {
  if (term.modes.bracketedPasteMode) return "\x1b\r";
  return os === "windows" ? "\x1b[13;28;13;1;16;1_\x1b[13;28;13;0;16;1_" : null;
}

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
