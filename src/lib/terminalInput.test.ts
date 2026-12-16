import { Terminal } from "@xterm/xterm";
import { describe, expect, it } from "vitest";
import { isShiftEnter, programHandlesRightClick, shiftEnterSequence } from "./terminalInput";

const key = (over: Partial<KeyboardEvent> = {}) => ({
  key: "Enter",
  shiftKey: true,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  isComposing: false,
  ...over,
});

const termWith = async (output: string) => {
  const term = new Terminal({ allowProposedApi: true });
  await new Promise<void>((resolve) => term.write(output, resolve));
  return term;
};

describe("isShiftEnter", () => {
  it("aceita só Shift+Enter, sem outros modificadores nem composição", () => {
    expect(isShiftEnter(key())).toBe(true);
    expect(isShiftEnter(key({ shiftKey: false }))).toBe(false);
    expect(isShiftEnter(key({ ctrlKey: true }))).toBe(false);
    expect(isShiftEnter(key({ altKey: true }))).toBe(false);
    expect(isShiftEnter(key({ isComposing: true }))).toBe(false);
    expect(isShiftEnter(key({ key: "a" }))).toBe(false);
  });
});

describe("shiftEnterSequence", () => {
  it("envia ESC CR a programas com bracketed paste (Claude Code)", async () => {
    expect(shiftEnterSequence(await termWith("\x1b[?2004h"), "windows")).toBe("\x1b\r");
    expect(shiftEnterSequence(await termWith("\x1b[?2004h"), "linux")).toBe("\x1b\r");
  });

  it("envia a tecla real do Windows aos demais (PowerShell)", async () => {
    expect(shiftEnterSequence(await termWith(""), "windows")).toBe(
      "\x1b[13;28;13;1;16;1_\x1b[13;28;13;0;16;1_",
    );
  });

  it("no Linux, sem bracketed paste, deixa o Enter comum seguir", async () => {
    expect(shiftEnterSequence(await termWith(""), "linux")).toBeNull();
  });
});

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
