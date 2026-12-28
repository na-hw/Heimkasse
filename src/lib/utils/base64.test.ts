import { describe, expect, it } from "vitest";
import { fromBase64, toBase64 } from "./base64";

describe("base64", () => {
  it("round-trips data larger than one chunk", () => {
    const bytes = Uint8Array.from({ length: 70_000 }, (_, i) => i % 256);
    expect(fromBase64(toBase64(bytes))).toEqual(bytes);
  });
  it("encodes like the standard alphabet", () => {
    expect(toBase64(new Uint8Array([255, 239, 190]))).toBe("/+++");
    expect(toBase64(new Uint8Array())).toBe("");
  });
});
