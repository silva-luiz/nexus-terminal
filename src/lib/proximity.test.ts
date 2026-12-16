import { describe, expect, it } from "vitest";
import { isNearRect } from "./proximity";

describe("isNearRect", () => {
  const rect = { left: 100, top: 100, right: 200, bottom: 140 };

  it("ponto dentro do retângulo está perto", () => {
    expect(isNearRect(rect, 150, 120, 40)).toBe(true);
  });

  it("a margem conta como perto, inclusive no limite", () => {
    expect(isNearRect(rect, 60, 120, 40)).toBe(true);
    expect(isNearRect(rect, 240, 180, 40)).toBe(true);
  });

  it("fora da margem está longe", () => {
    expect(isNearRect(rect, 59, 120, 40)).toBe(false);
    expect(isNearRect(rect, 150, 181, 40)).toBe(false);
  });
});
