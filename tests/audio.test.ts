import { describe, expect, it } from "vitest";
import { extFromMime, formatBytes, formatDuration } from "@/lib/audio";

describe("formatBytes", () => {
  it("switches from bytes to whole kilobytes at 1024 bytes", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(1023)).toBe("1023 B");
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1536)).toBe("2 KB");
    expect(formatBytes(2048)).toBe("2 KB");
  });

  it("shows one decimal place starting at one megabyte", () => {
    expect(formatBytes(1024 * 1024 - 1)).toBe("1024 KB");
    expect(formatBytes(1024 * 1024)).toBe("1.0 MB");
    expect(formatBytes(1.5 * 1024 * 1024)).toBe("1.5 MB");
  });
});

describe("formatDuration", () => {
  it("truncates fractions and pads seconds without wrapping minutes at an hour", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(59.9)).toBe("0:59");
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(3600)).toBe("60:00");
  });

  it("shows a placeholder when the duration is not finite", () => {
    expect(formatDuration(NaN)).toBe("--:--");
    expect(formatDuration(Infinity)).toBe("--:--");
  });
});

describe("extFromMime", () => {
  it("maps browser recording types to filename extensions", () => {
    expect(extFromMime("audio/webm;codecs=opus")).toBe("webm");
    expect(extFromMime("audio/ogg")).toBe("ogg");
    expect(extFromMime("audio/ogg;codecs=opus")).toBe("ogg");
    expect(extFromMime("audio/mp4")).toBe("m4a");
  });

  it("falls back to webm for unknown types", () => {
    expect(extFromMime("audio/unknown")).toBe("webm");
  });
});
