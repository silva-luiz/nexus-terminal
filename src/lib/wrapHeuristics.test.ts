import { Terminal } from "@xterm/xterm";
import { describe, expect, it } from "vitest";
import { enableWrapHeuristics } from "./wrapHeuristics";

const COLS = 50;
const url = `https://example.com/${"a".repeat(100)}`;

const write = (term: Terminal, data: string) =>
  new Promise<void>((resolve) => term.write(data, resolve));

const wrappedRows = (term: Terminal, count: number) =>
  Array.from({ length: count }, (_, i) => term.buffer.active.getLine(i)?.isWrapped ?? false);

const newTerm = () => {
  const term = new Terminal({ allowProposedApi: true, cols: COLS, rows: 10 });
  enableWrapHeuristics(term);
  return term;
};

describe("enableWrapHeuristics", () => {
  it("trata como continuação a linha quebrada pelo programa na largura da janela", async () => {
    const term = newTerm();
    // Programa que quebra o texto sozinho (\r\n exatamente na última coluna).
    await write(term, `${url.slice(0, COLS)}\r\n${url.slice(COLS, 2 * COLS)}\r\n${url.slice(2 * COLS)}\r\n`);
    expect(wrappedRows(term, 3)).toEqual([false, true, true]);
  });

  it("também quando o ConPTY desce de linha posicionando o cursor", async () => {
    const term = newTerm();
    await write(term, `${url.slice(0, COLS)}\x1b[2;1H${url.slice(COLS, 2 * COLS)}\x1b[4;1Hprompt>`);
    expect(wrappedRows(term, 2)).toEqual([false, true]);
  });

  it("não junta linhas que não chegam ao fim da janela", async () => {
    const term = newTerm();
    await write(term, "git status\r\nOn branch main\r\n");
    expect(wrappedRows(term, 2)).toEqual([false, false]);
  });

  it("mantém o reflow ao redimensionar", async () => {
    const term = newTerm();
    await write(term, `${url}\r\n`);
    term.resize(COLS * 3, 10);
    expect(term.buffer.active.getLine(0)?.translateToString(true)).toBe(url);
  });
});
