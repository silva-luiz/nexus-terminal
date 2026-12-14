import { Terminal } from "@xterm/xterm";
import { describe, expect, it } from "vitest";
import { programHandlesRightClick } from "./terminalInput";

const termWith = async (output: string) => {
  const term = new Terminal({ allowProposedApi: true });
  await new Promise<void>((resolve) => term.write(output, resolve));
  return term;
};

describe("programHandlesRightClick", () => {
  it("deixa o clique com o programa que captura o mouse, salvo com Shift", async () => {
    const term = await termWith("\x1b[?1000h\x1b[?1006h");
    expect(programHandlesRightClick(term, { shiftKey: false })).toBe(true);
    expect(programHandlesRightClick(term, { shiftKey: true })).toBe(false);
  });

  it("o app cuida do clique quando o programa não captura o mouse", async () => {
    expect(programHandlesRightClick(await termWith(""), { shiftKey: false })).toBe(false);
  });
});
