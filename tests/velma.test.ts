import { describe, expect, it } from "vitest";
import { ALLOWED_EXTENSIONS, MAX_UPLOAD_BYTES, extensionOf } from "@/lib/velma";

describe("extensionOf", () => {
  it("returns the lower-cased extension after the last dot", () => {
    expect(extensionOf("Call.WAV")).toBe("wav");
    expect(extensionOf("a.b.c.mp3")).toBe("mp3");
  });

  it("uses the last dot even at the start or end of the filename", () => {
    expect(extensionOf(".hidden")).toBe("hidden");
    expect(extensionOf("recording.wav.")).toBe("");
  });

  it("returns an empty string when there is no extension", () => {
    expect(extensionOf("recording")).toBe("");
    expect(extensionOf("")).toBe("");
  });
});

describe("upload limits", () => {
  it("stays under Vercel's 4.5 MB request body limit", () => {
    expect(MAX_UPLOAD_BYTES).toBeLessThan(4.5 * 1024 * 1024);
  });

  it("allows the formats browser recordings produce", () => {
    expect(ALLOWED_EXTENSIONS).toEqual(expect.arrayContaining(["webm", "ogg", "wav"]));
  });
});
