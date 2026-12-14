import { describe, expect, it } from "vitest";
import { LIKELY_REAL_MIN, LIKELY_SYNTHETIC_MAX, interpret } from "@/lib/interpret";
import type { Verdict, VelmaFrame } from "@/lib/velma";

const frame = (start: number, end: number, verdict: Verdict, confidence = 0.9): VelmaFrame => ({
  start_time_ms: start,
  end_time_ms: end,
  verdict,
  confidence,
});

describe("interpret", () => {
  it("reports no-speech when there are no frames or only no-content frames", () => {
    expect(interpret([], 3000).label).toBe("no-speech");
    const silent = interpret([frame(0, 3000, "no-content", 0.99)], 3000);
    expect(silent).toMatchObject({ label: "no-speech", naturalShare: null, meanConfidence: null, speechMs: 0 });
    expect(silent.frameCount).toBe(1);
  });

  it("reports no-speech when speech frames have zero length", () => {
    expect(interpret([frame(1000, 1000, "synthetic")], 3000).label).toBe("no-speech");
  });

  it("weights by duration, not by frame count", () => {
    // Three short synthetic frames (3 x 100 ms) against one long natural frame (3000 ms).
    const frames = [
      frame(0, 100, "synthetic"),
      frame(100, 200, "synthetic"),
      frame(200, 300, "synthetic"),
      frame(300, 3300, "non-synthetic"),
    ];
    const result = interpret(frames, 3300);
    expect(result.naturalShare).toBeCloseTo(3000 / 3300);
    expect(result.label).toBe("real");
  });

  it("ignores no-content time when computing the share", () => {
    const frames = [frame(0, 1000, "non-synthetic"), frame(1000, 9000, "no-content"), frame(9000, 10000, "synthetic")];
    const result = interpret(frames, 10_000);
    expect(result.speechMs).toBe(2000);
    expect(result.naturalShare).toBe(0.5);
    expect(result.speechFrameCount).toBe(2);
    expect(result.frameCount).toBe(3);
  });

  it("applies the label cut-offs inclusively at both edges", () => {
    // Shares of exactly LIKELY_REAL_MIN and LIKELY_SYNTHETIC_MAX, built from a 100 ms grid.
    const atReal = interpret([frame(0, 75, "non-synthetic"), frame(75, 100, "synthetic")], 100);
    expect(atReal.naturalShare).toBe(LIKELY_REAL_MIN);
    expect(atReal.label).toBe("real");

    const atSynthetic = interpret([frame(0, 25, "non-synthetic"), frame(25, 100, "synthetic")], 100);
    expect(atSynthetic.naturalShare).toBe(LIKELY_SYNTHETIC_MAX);
    expect(atSynthetic.label).toBe("synthetic");

    const between = interpret([frame(0, 50, "non-synthetic"), frame(50, 100, "synthetic")], 100);
    expect(between.label).toBe("unsure");
  });

  it("averages confidence over speech time, weighted by duration", () => {
    const frames = [frame(0, 1000, "synthetic", 1), frame(1000, 4000, "synthetic", 0.5), frame(4000, 9000, "no-content", 0)];
    expect(interpret(frames, 9000).meanConfidence).toBeCloseTo((1 * 1000 + 0.5 * 3000) / 4000);
  });
});
